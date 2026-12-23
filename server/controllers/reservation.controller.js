const Reservation = require('../models/Reservation');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const HousekeepingTask = require('../models/HousekeepingTask');
const ExceptionApproval = require('../models/ExceptionApproval');
const ApiResponse = require('../utils/ApiResponse');
const { STAFF_ROLES, ROLES } = require('../config/roles');
const { getHotelPolicy, calculateNights, calculateStayPricing } = require('../services/policy.service');
const { syncInvoiceForReservation, generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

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
    } else if (gd.idNumber && !guest.idNumber) {
      guest.idType = gd.idType || guest.idType;
      guest.idNumber = gd.idNumber;
      await guest.save();
    }
    return guest;
  }

  return null;
};

const previewReservationCost = async (req, res, next) => {
  try {
    const { roomId, checkIn, checkOut, discountAmount = 0 } = req.query;
    if (!roomId || !checkIn || !checkOut) {
      return ApiResponse.error(res, 'roomId, checkIn, and checkOut are required.');
    }

    const start = new Date(checkIn);
    const end = new Date(checkOut);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return ApiResponse.error(res, 'Check-out date must be after check-in date.');
    }

    const room = await Room.findById(roomId).populate('categoryId');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    const policy = await getHotelPolicy();
    const nights = calculateNights(start, end);
    const ratePerNight = room.priceOverride ?? room.categoryId.basePricePerNight;
    const pricing = calculateStayPricing({ ratePerNight, nights, discountAmount, policy });

    let available = true;
    let conflictReason = '';
    if (['maintenance', 'out_of_service'].includes(room.status)) {
      available = false;
      conflictReason = `Room ${room.roomNumber} is currently ${room.status.replace(/_/g, ' ')}.`;
    } else {
      const conflict = await hasOverlap(roomId, start, end);
      if (conflict) {
        available = false;
        conflictReason = `Room ${room.roomNumber} is already reserved (${conflict.bookingRef}).`;
      }
    }

    ApiResponse.success(res, {
      available,
      conflictReason,
      pricing,
      policy: {
        taxRate: policy.taxRate,
        serviceFeeType: policy.serviceFeeType,
        serviceFeeValue: policy.serviceFeeValue,
        freeCancellationHours: policy.freeCancellationHours,
        cancellationFeePercent: policy.cancellationFeePercent,
        checkInTime: policy.checkInTime,
        checkOutTime: policy.checkOutTime,
      },
    });
  } catch (error) {
    next(error);
  }
};

const createReservation = async (req, res, next) => {
  try {
    const {
      roomId,
      checkIn,
      checkOut,
      adults,
      children,
      discountAmount = 0,
      source,
      specialRequests,
      paymentArrangement = 'pay_at_checkin',
    } = req.body;

    const room = await Room.findById(roomId).populate('categoryId');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');
    if (['maintenance', 'out_of_service'].includes(room.status)) {
      return ApiResponse.error(
        res,
        `Room ${room.roomNumber} is currently ${room.status.replace(/_/g, ' ')} and blocked from new assignments.`
      );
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

    const policy = await getHotelPolicy();
    const nights = calculateNights(checkIn, checkOut);
    const ratePerNight = room.priceOverride ?? room.categoryId.basePricePerNight;
    const pricing = calculateStayPricing({ ratePerNight, nights, discountAmount, policy });

    if (req.user.role === ROLES.RECEPTIONIST && pricing.discountAmount > 0) {
      const pct = pricing.roomCharges > 0 ? (pricing.discountAmount / pricing.roomCharges) * 100 : 0;
      if (pct > policy.maxReceptionDiscountPercent) {
        return ApiResponse.forbidden(
          res,
          `Discount (${pct.toFixed(1)}%) exceeds receptionist limit (${policy.maxReceptionDiscountPercent}%). Request Hotel Manager approval.`
        );
      }
    }

    const requestedStatus = req.body.initialStatus === 'pending' ? 'pending' : 'confirmed';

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
      ratePerNight: pricing.ratePerNight,
      roomCharges: pricing.roomCharges,
      feesAmount: pricing.feesAmount,
      taxAmount: pricing.taxAmount,
      discountAmount: pricing.discountAmount,
      totalAmount: pricing.totalAmount,
      status: requestedStatus,
      paymentArrangement,
      source: source || (req.user.role === ROLES.GUEST ? 'online' : 'walk_in'),
      specialRequests,
      createdBy: req.user._id,
      history: [
        {
          status: requestedStatus,
          changedBy: req.user._id,
          note: `Reservation created (${source || 'online'}, ${paymentArrangement.replace(/_/g, ' ')})`,
        },
      ],
    });

    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (new Date(checkIn) <= today && room.status === 'available') {
      room.status = 'reserved';
      room.statusHistory.push({
        previousStatus: 'available',
        newStatus: 'reserved',
        previousCleaningStatus: room.cleaningStatus,
        newCleaningStatus: room.cleaningStatus,
        reason: `Reserved for ${reservation.bookingRef}`,
        changedBy: req.user._id,
      });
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
      description: `Created reservation ${reservation.bookingRef} for Room ${room.roomNumber} (${requestedStatus})`,
    });

    ApiResponse.created(res, { reservation, invoice, pricing }, `Reservation ${reservation.bookingRef} ${requestedStatus}.`);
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
      .populate('lastModifiedBy', 'name role')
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
      .populate('lastModifiedBy', 'name role')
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

    if (['checked_out', 'cancelled', 'no_show'].includes(reservation.status)) {
      return ApiResponse.error(res, `Cannot modify a ${reservation.status.replace('_', ' ')} reservation.`);
    }

    const newRoomId = req.body.roomId || reservation.roomId;
    const newCheckIn = req.body.checkIn ? new Date(req.body.checkIn) : reservation.checkIn;
    const newCheckOut = req.body.checkOut ? new Date(req.body.checkOut) : reservation.checkOut;

    if (newCheckOut <= newCheckIn) {
      return ApiResponse.error(res, 'Check-out date must be after check-in date.');
    }

    const room = await Room.findById(newRoomId).populate('categoryId');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');
    if (['maintenance', 'out_of_service'].includes(room.status)) {
      return ApiResponse.error(res, `Room ${room.roomNumber} is out of service and cannot be assigned.`);
    }

    const conflict = await hasOverlap(newRoomId, newCheckIn, newCheckOut, reservation._id);
    if (conflict) {
      return ApiResponse.error(res, 'Selected room is unavailable for the updated dates.', 409);
    }

    const policy = await getHotelPolicy();
    const nights = calculateNights(newCheckIn, newCheckOut);
    const ratePerNight = room.priceOverride ?? room.categoryId.basePricePerNight;
    const requestedDiscount = req.body.discountAmount !== undefined ? req.body.discountAmount : reservation.discountAmount;
    const pricing = calculateStayPricing({
      ratePerNight,
      nights,
      discountAmount: requestedDiscount,
      policy,
    });

    if (req.user.role === ROLES.RECEPTIONIST && pricing.discountAmount > 0) {
      const pct = pricing.roomCharges > 0 ? (pricing.discountAmount / pricing.roomCharges) * 100 : 0;
      if (pct > policy.maxReceptionDiscountPercent) {
        return ApiResponse.forbidden(
          res,
          `Discount (${pct.toFixed(1)}%) exceeds receptionist limit (${policy.maxReceptionDiscountPercent}%). Request Hotel Manager approval.`
        );
      }
    }

    if (newRoomId.toString() !== reservation.roomId.toString()) {
      await Room.findByIdAndUpdate(reservation.roomId, {
        status: 'available',
      });
      if (reservation.status === 'checked_in') {
        if (policy.requireReadyRoomForCheckIn && !['ready_for_guest', 'inspected'].includes(room.cleaningStatus)) {
          return ApiResponse.error(
            res,
            `Room ${room.roomNumber} is ${room.cleaningStatus.replace(/_/g, ' ')}. Select a ready room for an in-house move.`
          );
        }
        await Room.findByIdAndUpdate(newRoomId, { status: 'occupied' });
      }
    }

    const modificationReason = req.body.modificationReason || 'Reservation details modified';

    reservation.roomId = newRoomId;
    reservation.categoryId = room.categoryId._id;
    reservation.checkIn = newCheckIn;
    reservation.checkOut = newCheckOut;
    reservation.nights = pricing.nights;
    reservation.ratePerNight = pricing.ratePerNight;
    reservation.roomCharges = pricing.roomCharges;
    reservation.feesAmount = pricing.feesAmount;
    reservation.taxAmount = pricing.taxAmount;
    reservation.discountAmount = pricing.discountAmount;
    reservation.totalAmount = pricing.totalAmount;
    if (req.body.adults !== undefined) reservation.adults = req.body.adults;
    if (req.body.children !== undefined) reservation.children = req.body.children;
    if (req.body.specialRequests !== undefined) reservation.specialRequests = req.body.specialRequests;
    if (req.body.paymentArrangement !== undefined) reservation.paymentArrangement = req.body.paymentArrangement;
    reservation.lastModifiedBy = req.user._id;
    reservation.modificationReason = modificationReason;

    reservation.history.push({
      status: reservation.status,
      changedBy: req.user._id,
      note: `${req.user.name}: ${modificationReason}`,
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
      description: `Modified ${reservation.bookingRef}: ${modificationReason}`,
    });

    ApiResponse.success(res, { reservation, invoice }, 'Reservation updated.');
  } catch (error) {
    next(error);
  }
};

const transitionReservationStatus = async (req, res, next) => {
  try {
    const { status, note, cancellationReason, idVerification, paymentArrangement, managerOverrideReason } = req.body;
    const reservation = await Reservation.findById(req.params.id).populate('guestId roomId');
    if (!reservation) return ApiResponse.notFound(res, 'Reservation not found.');

    // Enforce backend RBAC strictly for staff vs guest actions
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
    } else if (![ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST].includes(req.user.role)) {
      return ApiResponse.forbidden(res, 'Only Front Desk Reception, Hotel Manager, or Super Admin may update reservation status.');
    }

    const policy = await getHotelPolicy();
    const room = await Room.findById(reservation.roomId._id);
    const guest = reservation.guestId;

    if (status === 'confirmed') {
      if (reservation.status !== 'pending') {
        return ApiResponse.error(res, `Only pending reservations can be confirmed (current: ${reservation.status}).`);
      }
      reservation.status = 'confirmed';
    } else if (status === 'checked_in') {
      if (!['pending', 'confirmed'].includes(reservation.status)) {
        return ApiResponse.error(res, `Cannot check in a reservation that is ${reservation.status.replace(/_/g, ' ')}.`);
      }
      if (['maintenance', 'out_of_service'].includes(room.status)) {
        return ApiResponse.error(
          res,
          `Room ${room.roomNumber} is currently ${room.status.replace(/_/g, ' ')}. Select another ready room first.`
        );
      }
      if (room.status === 'occupied') {
        return ApiResponse.error(
          res,
          `Room ${room.roomNumber} is still occupied. Check out the previous guest or assign another room first.`
        );
      }

      if (policy.requireReadyRoomForCheckIn && !['ready_for_guest', 'inspected'].includes(room.cleaningStatus)) {
        const cleanMsg =
          room.cleaningStatus === 'cleaning_in_progress'
            ? `Room ${room.roomNumber} is still being cleaned. Select another ready room or wait for housekeeping.`
            : room.cleaningStatus === 'clean'
            ? `Room ${room.roomNumber} is cleaned but awaits housekeeping Ready sign-off before check-in.`
            : `Room ${room.roomNumber} is dirty and awaiting housekeeping. Select another ready room or mark it ready first.`;
        return ApiResponse.error(res, cleanMsg);
      }

      if (policy.requireIdVerificationAtCheckIn) {
        const passedIdNum = idVerification?.idNumber?.trim();
        const existingIdNum = guest?.idNumber?.trim();
        if (!passedIdNum && !existingIdNum) {
          return ApiResponse.error(
            res,
            'Identity verification required: enter and verify guest Passport or ID number before check-in.'
          );
        }
        const resolvedIdType = idVerification?.idType || guest?.idType || 'passport';
        const resolvedIdNumber = passedIdNum || existingIdNum;
        if (guest && (!guest.idNumber || (passedIdNum && passedIdNum !== guest.idNumber))) {
          guest.idType = resolvedIdType;
          guest.idNumber = resolvedIdNumber;
          await guest.save();
        }
        reservation.idVerification = {
          verified: true,
          idType: resolvedIdType,
          idNumber: resolvedIdNumber,
          verifiedBy: req.user._id,
          verifiedAt: new Date(),
          notes: idVerification?.notes || 'Verified at front desk check-in',
        };
      }

      if (paymentArrangement) reservation.paymentArrangement = paymentArrangement;
      reservation.status = 'checked_in';
      reservation.checkedInAt = new Date();

      const prevStatus = room.status;
      room.status = 'occupied';
      room.statusHistory.push({
        previousStatus: prevStatus,
        newStatus: 'occupied',
        previousCleaningStatus: room.cleaningStatus,
        newCleaningStatus: room.cleaningStatus,
        reason: `Guest check-in (${reservation.bookingRef})`,
        changedBy: req.user._id,
      });
      await room.save();
    } else if (status === 'checked_out') {
      if (reservation.status !== 'checked_in') {
        return ApiResponse.error(res, `Only currently checked-in guests can be checked out (current: ${reservation.status.replace(/_/g, ' ')}).`);
      }

      const invoice = await syncInvoiceForReservation(reservation._id);
      if (policy.blockUnpaidCheckout && invoice && invoice.balanceDue > 0.01) {
        const approvedOverride = await ExceptionApproval.findOne({
          reservationId: reservation._id,
          type: 'unpaid_checkout',
          status: 'approved',
        });

        const isManagerWithReason =
          [ROLES.HOTEL_MANAGER, ROLES.SUPER_ADMIN].includes(req.user.role) &&
          managerOverrideReason?.trim();

        if (!approvedOverride && !isManagerWithReason) {
          return ApiResponse.error(
            res,
            `Checkout blocked: Guest folio ${invoice.invoiceNumber} has an unpaid balance of $${invoice.balanceDue.toFixed(2)}. Collect payment or obtain Hotel Manager exception approval.`
          );
        }
      }

      reservation.status = 'checked_out';
      reservation.checkedOutAt = new Date();

      const prevStatus = room.status;
      const prevClean = room.cleaningStatus;
      room.status = 'available';
      room.cleaningStatus = 'dirty';
      room.statusHistory.push({
        previousStatus: prevStatus,
        newStatus: 'available',
        previousCleaningStatus: prevClean,
        newCleaningStatus: 'dirty',
        reason: `Guest check-out (${reservation.bookingRef}) — marked Vacant-Dirty`,
        changedBy: req.user._id,
      });
      await room.save();

      await Guest.findByIdAndUpdate(reservation.guestId._id, {
        $inc: { totalStays: 1, totalSpent: reservation.totalAmount, loyaltyPoints: Math.round(reservation.totalAmount / 10) },
      });

      await HousekeepingTask.create({
        roomId: room._id,
        assignedBy: req.user._id,
        taskType: 'checkout_clean',
        priority: 'high',
        cleaningStatus: 'dirty',
        notes: `Checkout turnover required after ${reservation.bookingRef}`,
        history: [
          {
            status: 'dirty',
            changedBy: req.user._id,
            reason: `Auto-queued on guest check-out (${reservation.bookingRef})`,
          },
        ],
      });

      await createNotification({
        recipientRoles: [ROLES.HOUSEKEEPING, ROLES.HOTEL_MANAGER],
        type: 'housekeeping_assignment',
        title: `Checkout Cleaning: Room ${room.roomNumber}`,
        message: `Guest checked out (${reservation.bookingRef}). Room ${room.roomNumber} is Vacant-Dirty and needs cleaning before next check-in.`,
        link: '/portal/housekeeping',
      });
    } else if (['cancelled', 'no_show'].includes(status)) {
      if (['checked_in', 'checked_out'].includes(reservation.status)) {
        return ApiResponse.error(res, `Cannot mark a ${reservation.status.replace(/_/g, ' ')} stay as ${status}.`);
      }
      if (!cancellationReason && !note && STAFF_ROLES.includes(req.user.role)) {
        reservation.cancellationReason = `Marked ${status} by ${req.user.name}`;
      } else {
        reservation.cancellationReason = cancellationReason || note || `Marked ${status}`;
      }
      reservation.status = status;
      reservation.cancelledAt = new Date();

      if (room.status === 'reserved') {
        const prevStatus = room.status;
        room.status = 'available';
        room.statusHistory.push({
          previousStatus: prevStatus,
          newStatus: 'available',
          previousCleaningStatus: room.cleaningStatus,
          newCleaningStatus: room.cleaningStatus,
          reason: `${status}: ${reservation.cancellationReason}`,
          changedBy: req.user._id,
        });
        await room.save();
      }

      await createNotification({
        recipientRoles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
        type: 'booking_cancelled',
        title: `Reservation ${status === 'cancelled' ? 'Cancelled' : 'No Show'}: ${reservation.bookingRef}`,
        message: `${guest?.firstName || 'Guest'} ${guest?.lastName || ''} - Room ${room?.roomNumber}.`,
        link: '/portal/reservations',
      });
    } else {
      reservation.status = status;
    }

    reservation.lastModifiedBy = req.user._id;
    reservation.history.push({
      status: reservation.status,
      changedBy: req.user._id,
      note: note || cancellationReason || managerOverrideReason || `Status changed to ${reservation.status} by ${req.user.name}`,
    });
    await reservation.save();

    await logActivity({
      actor: req.user,
      action: `RESERVATION_${reservation.status.toUpperCase()}`,
      module: 'reservations',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Reservation ${reservation.bookingRef} marked as ${reservation.status}`,
    });

    await reservation.populate('guestId roomId categoryId');
    ApiResponse.success(res, { reservation }, `Reservation marked as ${reservation.status.replace('_', ' ')}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  previewReservationCost,
  createReservation,
  getReservations,
  getReservationById,
  updateReservation,
  transitionReservationStatus,
};
