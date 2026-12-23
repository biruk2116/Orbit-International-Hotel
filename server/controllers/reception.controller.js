const Reservation = require('../models/Reservation');
const Room = require('../models/Room');
const Invoice = require('../models/Invoice');
const ApiResponse = require('../utils/ApiResponse');
const { getHotelPolicy } = require('../services/policy.service');
const { syncInvoiceForReservation } = require('../services/billing.service');

const getFrontDeskOverview = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const [arrivalsRaw, departuresRaw, inHouseRaw, rooms, openInvoices] = await Promise.all([
      Reservation.find({
        status: { $in: ['pending', 'confirmed'] },
        checkIn: { $gte: startOfToday, $lte: endOfToday },
      })
        .populate('guestId roomId categoryId')
        .sort({ checkIn: 1 })
        .lean(),
      Reservation.find({
        status: 'checked_in',
        checkOut: { $gte: startOfToday, $lte: endOfToday },
      })
        .populate('guestId roomId categoryId')
        .sort({ checkOut: 1 })
        .lean(),
      Reservation.find({ status: 'checked_in' })
        .populate('guestId roomId categoryId')
        .sort({ checkOut: 1 })
        .lean(),
      Room.find().populate('categoryId', 'name basePricePerNight').sort({ roomNumber: 1 }).lean(),
      Invoice.find().select('reservationId balanceDue totalAmount status').lean(),
    ]);

    const invMap = openInvoices.reduce((acc, inv) => {
      acc[inv.reservationId?.toString()] = inv;
      return acc;
    }, {});

    const attachFolio = (list) =>
      list.map((r) => ({
        ...r,
        balanceDue: invMap[r._id?.toString()]?.balanceDue ?? 0,
        invoiceStatus: invMap[r._id?.toString()]?.status || r.paymentStatus,
      }));

    const roomCounts = rooms.reduce(
      (acc, r) => {
        acc.total += 1;
        acc[r.status] = (acc[r.status] || 0) + 1;
        const isOut = ['maintenance', 'out_of_service'].includes(r.status);
        const isReady = ['ready_for_guest', 'inspected'].includes(r.cleaningStatus);
        if (isOut) {
          acc.outOfService += 1;
        } else if (r.status === 'available' || r.status === 'reserved') {
          if (isReady) acc.vacantReady += 1;
          else acc.vacantDirty += 1;
        }
        return acc;
      },
      {
        total: 0,
        available: 0,
        occupied: 0,
        reserved: 0,
        maintenance: 0,
        out_of_service: 0,
        vacantReady: 0,
        vacantDirty: 0,
        outOfService: 0,
      }
    );

    ApiResponse.success(res, {
      arrivalsToday: attachFolio(arrivalsRaw),
      departuresToday: attachFolio(departuresRaw),
      inHouse: attachFolio(inHouseRaw),
      rooms,
      roomCounts,
    });
  } catch (error) {
    next(error);
  }
};

const assignRoom = async (req, res, next) => {
  try {
    const { reservationId, roomId, reason } = req.body;
    const reservation = await Reservation.findById(reservationId);
    if (!reservation) return ApiResponse.notFound(res, 'Reservation not found.');

    const newRoom = await Room.findById(roomId).populate('categoryId');
    if (!newRoom) return ApiResponse.notFound(res, 'Target room not found.');
    if (['maintenance', 'out_of_service'].includes(newRoom.status)) {
      return ApiResponse.error(
        res,
        `Room ${newRoom.roomNumber} is currently ${newRoom.status.replace(/_/g, ' ')} and blocked from assignment.`
      );
    }

    const policy = await getHotelPolicy();
    if (
      reservation.status === 'checked_in' &&
      policy.requireReadyRoomForCheckIn &&
      !['ready_for_guest', 'inspected'].includes(newRoom.cleaningStatus)
    ) {
      return ApiResponse.error(
        res,
        `Room ${newRoom.roomNumber} is ${newRoom.cleaningStatus.replace(/_/g, ' ')}. Select a ready room or wait for housekeeping.`
      );
    }

    const conflict = await Reservation.findOne({
      _id: { $ne: reservation._id },
      roomId,
      status: { $in: ['pending', 'confirmed', 'checked_in'] },
      checkIn: { $lt: reservation.checkOut },
      checkOut: { $gt: reservation.checkIn },
    });
    if (conflict) {
      return ApiResponse.error(res, `Room ${newRoom.roomNumber} has a conflicting reservation (${conflict.bookingRef}).`, 409);
    }

    const oldRoomId = reservation.roomId;
    reservation.roomId = newRoom._id;
    reservation.categoryId = newRoom.categoryId._id;
    reservation.lastModifiedBy = req.user._id;
    reservation.modificationReason = reason || `Room reassigned to ${newRoom.roomNumber}`;
    reservation.history.push({
      status: reservation.status,
      changedBy: req.user._id,
      note: `${req.user.name}: Assigned Room ${newRoom.roomNumber}${reason ? ` (${reason})` : ''}`,
    });
    await reservation.save();

    if (oldRoomId.toString() !== newRoom._id.toString()) {
      const oldRoom = await Room.findById(oldRoomId);
      if (oldRoom) {
        const prev = oldRoom.status;
        oldRoom.status = 'available';
        if (reservation.status === 'checked_in') oldRoom.cleaningStatus = 'dirty';
        oldRoom.statusHistory.push({
          previousStatus: prev,
          newStatus: 'available',
          previousCleaningStatus: oldRoom.cleaningStatus,
          newCleaningStatus: oldRoom.cleaningStatus,
          reason: `Guest moved from ${oldRoom.roomNumber} to ${newRoom.roomNumber} (${reservation.bookingRef})`,
          changedBy: req.user._id,
        });
        await oldRoom.save();
      }
      if (reservation.status === 'checked_in') {
        newRoom.statusHistory.push({
          previousStatus: newRoom.status,
          newStatus: 'occupied',
          previousCleaningStatus: newRoom.cleaningStatus,
          newCleaningStatus: newRoom.cleaningStatus,
          reason: `In-house move (${reservation.bookingRef})`,
          changedBy: req.user._id,
        });
        newRoom.status = 'occupied';
        await newRoom.save();
      }
    }

    await syncInvoiceForReservation(reservation._id);
    await reservation.populate('guestId roomId categoryId');

    ApiResponse.success(res, { reservation }, `Assigned Room ${newRoom.roomNumber} to ${reservation.bookingRef}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = { getFrontDeskOverview, assignRoom };
