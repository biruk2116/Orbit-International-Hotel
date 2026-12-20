const Room = require('../models/Room');
const Reservation = require('../models/Reservation');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const HousekeepingTask = require('../models/HousekeepingTask');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const RestaurantOrder = require('../models/RestaurantOrder');
const ServiceRequest = require('../models/ServiceRequest');
const ActivityLog = require('../models/ActivityLog');
const ApiResponse = require('../utils/ApiResponse');

const getDashboardOverview = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const rangeStart = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const rangeEnd = endDate ? new Date(endDate) : endOfToday;

    const [
      roomStats,
      cleaningStats,
      activeReservations,
      todaysCheckIns,
      todaysCheckOuts,
      revenueAgg,
      periodRevenueAgg,
      recentBookings,
      recentTransactions,
      staffActivity,
      openHousekeeping,
      openMaintenance,
      pendingOrders,
      openServiceRequests,
      monthlyTrendsRaw,
      categoryPerformance,
    ] = await Promise.all([
      Room.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Room.aggregate([{ $group: { _id: '$cleaningStatus', count: { $sum: 1 } } }]),
      Reservation.countDocuments({ status: { $in: ['pending', 'confirmed', 'checked_in'] } }),
      Reservation.countDocuments({
        status: { $in: ['pending', 'confirmed', 'checked_in'] },
        checkIn: { $gte: startOfToday, $lte: endOfToday },
      }),
      Reservation.countDocuments({
        status: { $in: ['checked_in', 'checked_out'] },
        checkOut: { $gte: startOfToday, $lte: endOfToday },
      }),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', paidAt: { $gte: rangeStart, $lte: rangeEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Reservation.find()
        .populate('guestId', 'firstName lastName email')
        .populate('roomId', 'roomNumber')
        .populate('categoryId', 'name')
        .sort({ createdAt: -1 })
        .limit(6),
      Payment.find({ status: 'completed' })
        .populate('guestId', 'firstName lastName')
        .populate('invoiceId', 'invoiceNumber')
        .sort({ paidAt: -1 })
        .limit(6),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8),
      HousekeepingTask.countDocuments({ cleaningStatus: { $in: ['dirty', 'cleaning_in_progress'] } }),
      MaintenanceRequest.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      RestaurantOrder.countDocuments({ status: { $in: ['pending', 'preparing', 'ready'] } }),
      ServiceRequest.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      Reservation.aggregate([
        {
          $match: {
            createdAt: { $gte: rangeStart, $lte: rangeEnd },
            status: { $ne: 'cancelled' },
          },
        },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            bookings: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
            nights: { $sum: '$nights' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Reservation.aggregate([
        { $match: { status: { $in: ['confirmed', 'checked_in', 'checked_out'] } } },
        {
          $lookup: {
            from: 'roomcategories',
            localField: 'categoryId',
            foreignField: '_id',
            as: 'cat',
          },
        },
        { $unwind: '$cat' },
        {
          $group: {
            _id: '$cat.name',
            bookings: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
    ]);

    const roomMap = roomStats.reduce(
      (acc, r) => {
        acc[r._id] = r.count;
        acc.total += r.count;
        return acc;
      },
      { total: 0, available: 0, occupied: 0, reserved: 0, maintenance: 0 }
    );

    const occupancyRate =
      roomMap.total > 0 ? Number((((roomMap.occupied + roomMap.reserved) / roomMap.total) * 100).toFixed(1)) : 0;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const revenueTrends = monthlyTrendsRaw.map((item) => ({
      label: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      bookings: item.bookings,
      revenue: Number(item.revenue.toFixed(2)),
      nights: item.nights,
    }));

    ApiResponse.success(res, {
      metrics: {
        totalRooms: roomMap.total,
        availableRooms: roomMap.available,
        occupiedRooms: roomMap.occupied,
        reservedRooms: roomMap.reserved,
        maintenanceRooms: roomMap.maintenance,
        occupancyRate,
        totalRevenue: Number((revenueAgg[0]?.total || 0).toFixed(2)),
        periodRevenue: Number((periodRevenueAgg[0]?.total || 0).toFixed(2)),
        todaysCheckIns,
        todaysCheckOuts,
        activeReservations,
        openHousekeeping,
        openMaintenance,
        pendingOrders,
        openServiceRequests,
      },
      cleaningBreakdown: cleaningStats.reduce((acc, c) => {
        acc[c._id] = c.count;
        return acc;
      }, {}),
      revenueTrends,
      categoryPerformance,
      recentBookings,
      recentTransactions,
      staffActivity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardOverview };
