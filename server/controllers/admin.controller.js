const Booking = require('../models/Booking');
const Room = require('../models/Room');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');

const getDashboardStats = async (req, res, next) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    const [totalBookings, totalCustomers, totalRooms, monthlyBookings, pendingBookings, checkedIn, roomStatusStats] = await Promise.all([
      Booking.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      Room.countDocuments(),
      Booking.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'checked_in' }),
      Room.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const [monthlyRevenue, yearlyRevenue] = await Promise.all([
      Booking.aggregate([
        { $match: { status: { $in: ['confirmed','checked_in','checked_out'] }, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Booking.aggregate([
        { $match: { status: { $in: ['confirmed','checked_in','checked_out'] }, createdAt: { $gte: startOfYear } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    const recentBookings = await Booking.find()
      .populate('customerId', 'name email')
      .populate({ path: 'roomId', populate: { path: 'roomTypeId', select: 'name' } })
      .sort({ createdAt: -1 }).limit(5);

    ApiResponse.success(res, {
      overview: {
        totalBookings, totalCustomers, totalRooms, monthlyBookings,
        monthlyRevenue: monthlyRevenue[0]?.total || 0,
        yearlyRevenue: yearlyRevenue[0]?.total || 0,
        checkedIn, pendingBookings,
      },
      roomStatus: roomStatusStats.reduce((acc, i) => { acc[i._id] = i.count; return acc; }, {}),
      recentBookings,
    });
  } catch (error) { next(error); }
};

const getRevenueData = async (req, res, next) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const startDate = new Date(parseInt(year), 0, 1);
    const endDate = new Date(parseInt(year), 11, 31);

    const data = await Booking.aggregate([
      { $match: { status: { $in: ['confirmed','checked_in','checked_out'] }, createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: { _id: { month: { $month: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, bookings: { $sum: 1 } } },
      { $sort: { '_id.month': 1 } },
    ]);

    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const formatted = months.map((m, i) => {
      const found = data.find(d => d._id.month === i + 1);
      return { month: m, revenue: found?.revenue || 0, bookings: found?.bookings || 0 };
    });

    ApiResponse.success(res, { revenue: formatted });
  } catch (error) { next(error); }
};

const getAllCustomers = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, search } = req.query;
    const filter = { role: 'customer' };
    if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    const total = await User.countDocuments(filter);
    const customers = await User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(parseInt(limit));
    ApiResponse.paginated(res, customers, total, page, limit);
  } catch (error) { next(error); }
};

const getCustomerById = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id);
    if (!customer) return ApiResponse.notFound(res, 'Customer not found.');
    const bookings = await Booking.find({ customerId: req.params.id })
      .populate({ path: 'roomId', populate: { path: 'roomTypeId', select: 'name' } })
      .sort({ createdAt: -1 });
    ApiResponse.success(res, { customer, bookings });
  } catch (error) { next(error); }
};

const toggleCustomerStatus = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id);
    if (!customer) return ApiResponse.notFound(res, 'Customer not found.');
    customer.isActive = !customer.isActive;
    await customer.save({ validateBeforeSave: false });
    ApiResponse.success(res, { customer }, `Customer ${customer.isActive ? 'activated' : 'deactivated'}.`);
  } catch (error) { next(error); }
};

module.exports = { getDashboardStats, getRevenueData, getAllCustomers, getCustomerById, toggleCustomerStatus };
