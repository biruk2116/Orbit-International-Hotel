const Reservation = require('../models/Reservation');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const HousekeepingTask = require('../models/HousekeepingTask');
const ApiResponse = require('../utils/ApiResponse');
const { STAFF_ROLES, ROLES } = require('../config/roles');
const { syncInvoiceForReservation, generateUniqueNumber, DEFAULT_TAX_RATE } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const calculateNights = (checkIn, checkOut) => {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
};

const hasOverlap = async (roomId, checkIn, checkOut, excludeReservationId = null) => {
  const query = {
    roomId,
    status: { $in: ['pending', 'confirmed', 'checked_in'] },
    checkIn: { $lt: new Date(checkOut) },
    checkOut: { $gt: new Date(checkIn) },
  };
  if (excludeReservationId) {
    query._id = { $ne: excludeReservationId };
  }
  return Reservation.findOne(query);
};

const resolveGuestForBooking = async (req) => {
  if (req.body.guestId) {
    const existing = await Guest.findById(req.body.guestId);
    if (existing) return existing;
  }

  if (req.user.role === ROLES.GUEST) {
    let guest = await Guest.findOne({ userId: req.user._id });
    if (!guest) {
      const parts = req.user.name.split(/\s+/);
      guest = await Guest.create({
        userId: req.user._id,
        firstName: parts[0] || req.user.name,
        lastName: parts.slice(1).join(' ') || 'Guest',
        email: req.user.email,
        phone: req.user.phone || 'N/A',
      });
    }
    return guest;
  }

  if (req.body.guestDetails) {
    const gd = req.body.guestDetails;
    let guest = await Guest.findOne({ email: gd.email.toLowerCase() });
    if (!guest) {
      guest = await Guest.create(gd);
    }
    return guest;
  }

  return null;
};

const createReservation = async (req, res, next) => {
  try {
    const { roomId, checkIn, checkOut, adults, children, discountAmount = 0, source, specialRequests } = req.body;

    const room = await Room.findById(roomId).populate('categoryId');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');
    if (room.status === 'maintenance') {
      return ApiResponse.error(res, `Room ${room.roomNumber} is currently under maintenance.`);
    }

    const conflict = await hasOverlap(roomId, checkIn, checkOut);
    if (conflict) {
      return ApiResponse.error(
        res,
        `Room ${room.roomNumber} is already reserved between ${new Date(conflict.checkIn).toLocaleDateString()} and ${new Date(conflict.checkOut).toLocaleDateString()}.`,
        409
      );
    }

    const guest = await resolveGuestForBooking(req);
    if (!guest) {
      return ApiResponse.error(res, 'Guest information is required to create a reservation.');
    }

    const nights = calculateNights(checkIn, checkOut);
    const ratePerNight = room.priceOverride ?? room.categoryId.basePricePerNight;
    const roomCharges = Number((nights * ratePerNight).toFixed(2));
    const safeDiscount = Math.min(roomCharges, Number(discountAmount) || 0);
    const taxable = Math.max(0, roomCharges - safeDiscount);
    const taxAmount = Number((taxable * DEFAULT_TAX_RATE).toFixed(2));
    const totalAmount = Number((taxable + taxAmount).toFixed(2));

    const initialStatus = req.user.role === ROLES.GUEST ? 'confirmed' : (source === 'walk_in' ? 'confirmed' : 'confirmed');

    const reservation = await Reservation.create({
      bookingRef: generateUniqueNumber('ORB'),
      guestId: guest._id,
      userId: guest.userId || req.user._id,
      roomId: room._id,
      categoryId: room.categoryId._id,
      checkIn,
      checkOut,
      nights,
      adults,
      children,
      ratePerNight,
      roomCharges,
      taxAmount,
      discountAmount: safeDiscount,
      totalAmount,
      status: initialStatus,
      source: source || (req.user.role === ROLES.GUEST ? 'online' : 'walk_in'),
      specialRequests,
      createdBy: req.user._id,
      history: [
        {
          status: initialStatus,
          changedBy: req.user._id,
          note: `Reservation created (${source || 'online'})`,
        },
      ],
    });

    // If check-in is today or earlier, mark room reserved (unless already occupied)
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (new Date(checkIn) <= today && room.status === 'available') {
      room.status = 'reserved';
      await room.save();
    }

    const invoice = await syncInvoiceForReservation(reservation._id);

    await reservation.populate([
      { path: 'guestId' },
      { path: 'roomId' },
      { path: 'categoryId' },
    ]);

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
      type: 'new_reservation',
      title: `New Reservation ${reservation.bookingRef}`,
      message: `${guest.firstName} ${guest.lastName} booked Room ${room.roomNumber} (${room.categoryId.name}) for ${nights} night(s).`,
      link: '/portal/reservations',
      metadata: { reservationId: reservation._id, bookingRef: reservation.bookingRef },
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_RESERVATION',
      module: 'reservations',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Created reservation ${reservation.bookingRef} for Room ${room.roomNumber}`,
    });

    ApiResponse.created(res, { reservation, invoice }, `Reservation ${reservation.bookingRef} confirmed.`);
  } catch (error) {
    next(error);
  }
};

const getReservations = async (req, res, next) => {
  try {
    const { status, search, startDate, endDate, page = 1, limit = 15 } = req.query;
    const filter = {};

    if (req.user.role === ROLES.GUEST) {
      const guest = await Guest.findOne({ userId: req.user._id });
      filter.$or = [{ userId: req.user._id }, ...(guest ? [{ guestId: guest._id }] : [])];
    }

    if (status) filter.status = status;
    if (startDate && endDate) {
      filter.checkIn = { $lte: new Date(endDate) };
      filter.checkOut = { $gte: new Date(startDate) };
    }

    if (search) {
      const matchingGuests = await Guest.find({
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ],
      }).distinct('_id');

      const searchOr = [
        { bookingRef: { $regex: search, $options: 'i' } },
        { guestId: { $in: matchingGuests } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 15;
    const total = await Reservation.countDocuments(filter);

    const reservations = await Reservation.find(filter)
      .populate('guestId')
      .populate('roomId')
      .populate('categoryId', 'name basePricePerNight images')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, reservations, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const getReservationById = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id)
      .populate('guestId')
      .populate('roomId')
      .populate('categoryId')
      .populate('history.changedBy', 'name role');

    if (!reservation) return ApiResponse.notFound(res, 'Reservation not found.');

    if (req.user.role === ROLES.GUEST) {
      const isOwner =
        reservation.userId?.toString() === req.user._id.toString() ||
        reservation.guestId?.userId?.toString() === req.user._id.toString();
      if (!isOwner) return ApiResponse.forbidden(res, 'Access denied.');
    }

    const invoice = await syncInvoiceForReservation(reservation._id);
    ApiResponse.success(res, { reservation, invoice });
  } catch (error) {
    next(error);
  }
};

const updateReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return ApiResponse.notFound(res, 'Reservation not found.');

    if (['checked_out', 'cancelled'].includes(reservation.status)) {
      return ApiResponse.error(res, `Cannot modify a ${reservation.status} reservation.`);
    }

    const newRoomId = req.body.roomId || reservation.roomId;
    const newCheckIn = req.body.checkIn ? new Date(req.body.checkIn) : reservation.checkIn;
    const newCheckOut = req.body.checkOut ? new Date(req.body.checkOut) : reservation.checkOut;

    if (newCheckOut <= newCheckIn) {
      return ApiResponse.error(res, 'Check-out date must be after check-in date.');
    }

    const conflict = await hasOverlap(newRoomId, newCheckIn, newCheckOut, reservation._id);
    if (conflict) {
      return ApiResponse.error(res, 'Selected room is unavailable for the updated dates.', 409);
    }

    const room = await Room.findById(newRoomId).populate('categoryId');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    const nights = calculateNights(newCheckIn, newCheckOut);
    const ratePerNight = room.priceOverride ?? room.categoryId.basePricePerNight;
    const roomCharges = Number((nights * ratePerNight).toFixed(2));

    // Free old room if room changed and currently checked_in/reserved
    if (newRoomId.toString() !== reservation.roomId.toString()) {
      await Room.findByIdAndUpdate(reservation.roomId, {
        status: 'available',
      });
      if (reservation.status === 'checked_in') {
        await Room.findByIdAndUpdate(newRoomId, { status: 'occupied' });
      }
    }

    reservation.roomId = newRoomId;
    reservation.categoryId = room.categoryId._id;
    reservation.checkIn = newCheckIn;
    reservation.checkOut = newCheckOut;
    reservation.nights = nights;
    reservation.ratePerNight = ratePerNight;
    reservation.roomCharges = roomCharges;
    if (req.body.adults !== undefined) reservation.adults = req.body.adults;
    if (req.body.children !== undefined) reservation.children = req.body.children;
    if (req.body.specialRequests !== undefined) reservation.specialRequests = req.body.specialRequests;
    if (req.body.discountAmount !== undefined) reservation.discountAmount = req.body.discountAmount;

    reservation.history.push({
      status: reservation.status,
      changedBy: req.user._id,
      note: 'Reservation details modified',
    });

    await reservation.save();
    const invoice = await syncInvoiceForReservation(reservation._id);
    await reservation.populate(['guestId', 'roomId', 'categoryId']);

    await logActivity({
      actor: req.user,
      action: 'UPDATE_RESERVATION',
      module: 'reservations',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Modified reservation ${reservation.bookingRef}`,
    });

    ApiResponse.success(res, { reservation, invoice }, 'Reservation updated.');
  } catch (error) {
    next(error);
  }
};

const transitionReservationStatus = async (req, res, next) => {
  try {
    const { status, note, cancellationReason } = req.body;
    const reservation = await Reservation.findById(req.params.id).populate('guestId roomId');
    if (!reservation) return ApiResponse.notFound(res, 'Reservation not found.');

    // Guests can only cancel their own pending/confirmed bookings
    if (req.user.role === ROLES.GUEST) {
      const isOwner =
        reservation.userId?.toString() === req.user._id.toString() ||
        reservation.guestId?.userId?.toString() === req.user._id.toString();
      if (!isOwner) return ApiResponse.forbidden(res, 'Access denied.');
      if (status !== 'cancelled') {
        return ApiResponse.forbidden(res, 'Guests may only cancel reservations.');
      }
      if (!['pending', 'confirmed'].includes(reservation.status)) {
        return ApiResponse.error(res, 'Checked-in or completed reservations cannot be cancelled online.');
      }
    }

    reservation.status = status;

    if (status === 'checked_in') {
      reservation.checkedInAt = new Date();
      await Room.findByIdAndUpdate(reservation.roomId._id, { status: 'occupied' });
    } else if (status === 'checked_out') {
      reservation.checkedOutAt = new Date();
      await Room.findByIdAndUpdate(reservation.roomId._id, {
        status: 'available',
        cleaningStatus: 'dirty',
      });
      await Guest.findByIdAndUpdate(reservation.guestId._id, {
        $inc: { totalStays: 1, totalSpent: reservation.totalAmount, loyaltyPoints: Math.round(reservation.totalAmount / 10) },
      });
      // Automatically queue checkout housekeeping task
      await HousekeepingTask.create({
        roomId: reservation.roomId._id,
        assignedBy: req.user._id,
        taskType: 'checkout_clean',
        priority: 'high',
        cleaningStatus: 'dirty',
        notes: `Checkout cleaning required after ${reservation.bookingRef}`,
      });
      await createNotification({
        recipientRoles: [ROLES.HOUSEKEEPING, ROLES.HOTEL_MANAGER],
        type: 'housekeeping_assignment',
        title: `Checkout Cleaning: Room ${reservation.roomId.roomNumber}`,
        message: `Guest checked out (${reservation.bookingRef}). Room ${reservation.roomId.roomNumber} is ready for turnover cleaning.`,
        link: '/portal/housekeeping',
      });
    } else if (['cancelled', 'no_show'].includes(status)) {
      reservation.cancelledAt = new Date();
      reservation.cancellationReason = cancellationReason || note || `Marked ${status}`;
      await Room.findByIdAndUpdate(reservation.roomId._id, { status: 'available' });

      await createNotification({
        recipientRoles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
        type: 'booking_cancelled',
        title: `Reservation ${status === 'cancelled' ? 'Cancelled' : 'No Show'}: ${reservation.bookingRef}`,
        message: `${reservation.guestId?.firstName || 'Guest'} ${reservation.guestId?.lastName || ''} - Room ${reservation.roomId?.roomNumber}.`,
        link: '/portal/reservations',
      });
    }

    reservation.history.push({
      status,
      changedBy: req.user._id,
      note: note || cancellationReason || `Status changed to ${status}`,
    });
    await reservation.save();

    await logActivity({
      actor: req.user,
      action: `RESERVATION_${status.toUpperCase()}`,
      module: 'reservations',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Reservation ${reservation.bookingRef} marked as ${status}`,
    });

    ApiResponse.success(res, { reservation }, `Reservation marked as ${status.replace('_', ' ')}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReservation,
  getReservations,
  getReservationById,
  updateReservation,
  transitionReservationStatus,
};
