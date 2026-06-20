const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Payment = require('../models/Payment');
const ApiResponse = require('../utils/ApiResponse');
const { sendEmail } = require('../utils/sendEmail');
const { bookingConfirmationEmail, cancellationEmail } = require('../utils/emailTemplates');

// @POST /api/bookings — customer
const createBooking = async (req, res, next) => {
  try {
    const { roomId, checkIn, checkOut, adults, children, specialRequests, guestInfo, services, currency } = req.body;

    // Check room exists and available
    const room = await Room.findById(roomId).populate('roomTypeId');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');
    if (room.status === 'maintenance') return ApiResponse.error(res, 'Room is under maintenance.');

    // Check date conflict
    const conflict = await Booking.findOne({
      roomId,
      status: { $in: ['pending', 'confirmed', 'checked_in'] },
      $or: [{ checkIn: { $lt: new Date(checkOut) }, checkOut: { $gt: new Date(checkIn) } }],
    });
    if (conflict) return ApiResponse.error(res, 'Room is not available for the selected dates.');

    const roomRate = room.priceOverride || room.roomTypeId.basePricePerNight;
    const servicesTotal = (services || []).reduce((sum, s) => sum + (s.price * s.quantity), 0);

    const booking = await Booking.create({
      customerId: req.user._id,
      roomId,
      checkIn,
      checkOut,
      adults,
      children: children || 0,
      roomRate,
      currency: currency || 'USD',
      servicesTotal,
      guestInfo: guestInfo || { name: req.user.name, email: req.user.email, phone: req.user.phone },
      specialRequests,
      services: services || [],
      status: 'confirmed',
      paymentStatus: 'unpaid',
    });

    await booking.populate([{ path: 'roomId', populate: 'roomTypeId' }, { path: 'customerId' }]);

    // Update room status to reserved
    await Room.findByIdAndUpdate(roomId, { status: 'reserved' });

    // Send confirmation email
    sendEmail({
      to: req.user.email,
      subject: `Booking Confirmed - ${booking.bookingRef} | Orbit International Hotel`,
      html: bookingConfirmationEmail(booking, req.user),
    }).catch(console.error);

    ApiResponse.created(res, { booking }, 'Booking confirmed! Confirmation sent to your email.');
  } catch (error) { next(error); }
};

// @GET /api/bookings/my — customer
const getMyBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { customerId: req.user._id };
    if (status) filter.status = status;

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
      .populate({ path: 'roomId', populate: { path: 'roomTypeId', select: 'name images' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    ApiResponse.paginated(res, bookings, total, page, limit);
  } catch (error) { next(error); }
};

// @GET /api/bookings/:id — customer (own) or admin
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({ path: 'roomId', populate: 'roomTypeId' })
      .populate('customerId', 'name email phone');

    if (!booking) return ApiResponse.notFound(res, 'Booking not found.');
    if (req.user.role === 'customer' && booking.customerId._id.toString() !== req.user._id.toString()) {
      return ApiResponse.forbidden(res, 'Access denied.');
    }
    ApiResponse.success(res, { booking });
  } catch (error) { next(error); }
};

// @PATCH /api/bookings/:id/cancel — customer or admin
const cancelBooking = async (req, res, next) => {
  try {
    const { cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id).populate('customerId');
    if (!booking) return ApiResponse.notFound(res, 'Booking not found.');

    if (req.user.role === 'customer' && booking.customerId._id.toString() !== req.user._id.toString()) {
      return ApiResponse.forbidden(res, 'Access denied.');
    }
    if (['cancelled', 'checked_out'].includes(booking.status)) {
      return ApiResponse.error(res, `Cannot cancel a booking with status '${booking.status}'.`);
    }

    booking.status = 'cancelled';
    booking.cancellationReason = cancellationReason || 'Cancelled by customer';
    booking.cancelledAt = new Date();
    await booking.save();

    // Free the room
    await Room.findByIdAndUpdate(booking.roomId, { status: 'available' });

    // Send cancellation email
    sendEmail({
      to: booking.customerId.email,
      subject: `Booking Cancelled - ${booking.bookingRef} | Orbit International Hotel`,
      html: cancellationEmail(booking, booking.customerId),
    }).catch(console.error);

    ApiResponse.success(res, { booking }, 'Booking cancelled successfully.');
  } catch (error) { next(error); }
};

// @GET /api/bookings — admin
const getAllBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 15, search, startDate, endDate } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (startDate && endDate) filter.checkIn = { $gte: new Date(startDate), $lte: new Date(endDate) };

    let query = Booking.find(filter)
      .populate('customerId', 'name email phone')
      .populate({ path: 'roomId', populate: { path: 'roomTypeId', select: 'name' } })
      .sort({ createdAt: -1 });

    const total = await Booking.countDocuments(filter);
    const bookings = await query.skip((page - 1) * limit).limit(parseInt(limit));
    ApiResponse.paginated(res, bookings, total, page, limit);
  } catch (error) { next(error); }
};

// @PATCH /api/bookings/:id/status — admin/staff
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, confirmedBy } = req.body;
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status,
        ...(status === 'checked_in' && { checkedInAt: new Date() }),
        ...(status === 'checked_out' && { checkedOutAt: new Date() }),
        ...(confirmedBy && { confirmedBy }),
      },
      { new: true }
    ).populate('customerId', 'name email').populate('roomId');

    if (!booking) return ApiResponse.notFound(res, 'Booking not found.');

    // Update room status based on booking status
    let roomStatus = 'reserved';
    if (status === 'checked_in') roomStatus = 'occupied';
    if (['checked_out', 'cancelled'].includes(status)) roomStatus = 'available';
    await Room.findByIdAndUpdate(booking.roomId._id, { status: roomStatus });

    ApiResponse.success(res, { booking }, `Booking status updated to ${status}.`);
  } catch (error) { next(error); }
};

module.exports = { createBooking, getMyBookings, getBookingById, cancelBooking, getAllBookings, updateBookingStatus };
