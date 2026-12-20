const Reservation = require('../models/Reservation');
const Room = require('../models/Room');
const Guest = require('../models/Guest');
const Invoice = require('../models/Invoice');
const ApiResponse = require('../utils/ApiResponse');
const { syncInvoiceForReservation } = require('../services/billing.service');

const getFrontDeskOverview = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const [arrivalsToday, departuresToday, inHouse, rooms] = await Promise.all([
      Reservation.find({
        status: { $in: ['pending', 'confirmed'] },
        checkIn: { $gte: startOfToday, $lte: endOfToday },
      })
        .populate('guestId roomId categoryId')
        .sort({ checkIn: 1 }),
      Reservation.find({
        status: 'checked_in',
        checkOut: { $gte: startOfToday, $lte: endOfToday },
      })
        .populate('guestId roomId categoryId')
        .sort({ checkOut: 1 }),
      Reservation.find({ status: 'checked_in' })
        .populate('guestId roomId categoryId')
        .sort({ checkOut: 1 }),
      Room.find().populate('categoryId', 'name basePricePerNight').sort({ roomNumber: 1 }),
    ]);

    const roomCounts = rooms.reduce(
      (acc, r) => {
        acc.total += 1;
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      },
      { total: 0, available: 0, occupied: 0, reserved: 0, maintenance: 0 }
    );

    ApiResponse.success(res, {
      arrivalsToday,
      departuresToday,
      inHouse,
      rooms,
      roomCounts,
    });
  } catch (error) {
    next(error);
  }
};

const assignRoom = async (req, res, next) => {
  try {
    const { reservationId, roomId } = req.body;
    const reservation = await Reservation.findById(reservationId);
    if (!reservation) return ApiResponse.notFound(res, 'Reservation not found.');

    const newRoom = await Room.findById(roomId).populate('categoryId');
    if (!newRoom) return ApiResponse.notFound(res, 'Target room not found.');
    if (newRoom.status === 'maintenance') {
      return ApiResponse.error(res, 'Cannot assign a room that is under maintenance.');
    }

    const conflict = await Reservation.findOne({
      _id: { $ne: reservation._id },
      roomId,
      status: { $in: ['pending', 'confirmed', 'checked_in'] },
      checkIn: { $lt: reservation.checkOut },
      checkOut: { $gt: reservation.checkIn },
    });
    if (conflict) {
      return ApiResponse.error(res, `Room ${newRoom.roomNumber} has a conflicting reservation.`, 409);
    }

    const oldRoomId = reservation.roomId;
    reservation.roomId = newRoom._id;
    reservation.categoryId = newRoom.categoryId._id;
    reservation.history.push({
      status: reservation.status,
      changedBy: req.user._id,
      note: `Room reassigned to ${newRoom.roomNumber}`,
    });
    await reservation.save();

    if (oldRoomId.toString() !== newRoom._id.toString()) {
      await Room.findByIdAndUpdate(oldRoomId, { status: 'available' });
      if (reservation.status === 'checked_in') {
        await Room.findByIdAndUpdate(newRoom._id, { status: 'occupied' });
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
