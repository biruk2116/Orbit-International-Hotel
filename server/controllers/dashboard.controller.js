const Room = require('../models/Room');
const Reservation = require('../models/Reservation');
const Payment = require('../models/Payment');
const Invoice = require('../models/Invoice');
const HousekeepingTask = require('../models/HousekeepingTask');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const RestaurantOrder = require('../models/RestaurantOrder');
const ServiceRequest = require('../models/ServiceRequest');
const ExceptionApproval = require('../models/ExceptionApproval');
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
      allRooms,
      activeReservations,
      inHouseGuests,
      todaysCheckIns,
      todaysCheckOuts,
      revenueAgg,
      periodRevenueAgg,
      unpaidAgg,
      pendingExceptions,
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
      Room.find().select('status cleaningStatus').lean(),
      Reservation.countDocuments({ status: { $in: ['pending', 'confirmed', 'checked_in'] } }),
      Reservation.countDocuments({ status: 'checked_in' }),
      Reservation.countDocuments({
        status: { $in: ['pending', 'confirmed', 'checked_in'] },
        checkIn: { $gte: startOfToday, $lte: endOfToday },
      }),
      Reservation.countDocuments({
        status: { $in: ['checked_in', 'checked_out'] },
        checkOut: { $gte: startOfToday, $lte: endOfToday },
      }),
      Payment.aggregate([
        { $match: { status: 'completed', transactionType: { $ne: 'refund' } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', transactionType: { $ne: 'refund' }, paidAt: { $gte: rangeStart, $lte: rangeEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Invoice.aggregate([
        { $match: { balanceDue: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$balanceDue' }, count: { $sum: 1 } } },
      ]),
      ExceptionApproval.countDocuments({ status: 'pending' }),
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
      HousekeepingTask.countDocuments({ cleaningStatus: { $in: ['dirty', 'cleaning_in_progress', 'clean'] } }),
      MaintenanceRequest.countDocuments({ status: { $in: ['open', 'assigned', 'in_progress'] } }),
      RestaurantOrder.countDocuments({ status: { $in: ['pending', 'preparing', 'ready'] } }),
      ServiceRequest.countDocuments({ status: { $in: ['new', 'open', 'assigned', 'in_progress'] } }),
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

    const roomMap = {
      total: allRooms.length,
      available: 0,
      occupied: 0,
      reserved: 0,
      maintenance: 0,
      out_of_service: 0,
      vacantReadyRooms: 0,
      vacantDirtyRooms: 0,
      outOfServiceRooms: 0,
    };

    const cleaningBreakdown = {};

    allRooms.forEach((r) => {
      roomMap[r.status] = (roomMap[r.status] || 0) + 1;
      cleaningBreakdown[r.cleaningStatus] = (cleaningBreakdown[r.cleaningStatus] || 0) + 1;

      if (['maintenance', 'out_of_service'].includes(r.status)) {
        roomMap.outOfServiceRooms += 1;
      } else if (['available', 'reserved'].includes(r.status)) {
        if (['ready_for_guest', 'inspected'].includes(r.cleaningStatus)) {
          roomMap.vacantReadyRooms += 1;
        } else {
          roomMap.vacantDirtyRooms += 1;
        }
      }
    });

    const salableRooms = Math.max(0, roomMap.total - roomMap.outOfServiceRooms);
    const occupancyRate = salableRooms > 0 ? Number(((roomMap.occupied / salableRooms) * 100).toFixed(1)) : 0;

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
        salableRooms,
        availableRooms: roomMap.available,
        occupiedRooms: roomMap.occupied,
        reservedRooms: roomMap.reserved,
        maintenanceRooms: roomMap.maintenance + roomMap.out_of_service,
        outOfServiceRooms: roomMap.outOfServiceRooms,
        vacantReadyRooms: roomMap.vacantReadyRooms,
        vacantDirtyRooms: roomMap.vacantDirtyRooms,
        occupancyRate,
        totalRevenue: Number((revenueAgg[0]?.total || 0).toFixed(2)),
        periodRevenue: Number((periodRevenueAgg[0]?.total || 0).toFixed(2)),
        unpaidBalances: Number((unpaidAgg[0]?.total || 0).toFixed(2)),
        unpaidInvoiceCount: unpaidAgg[0]?.count || 0,
        todaysCheckIns,
        todaysCheckOuts,
        inHouseGuests,
        activeReservations,
        openHousekeeping,
        openMaintenance,
        pendingOrders,
        openServiceRequests,
        pendingExceptions,
      },
      metricDefinitions: {
        occupancyRate: 'Occupied rooms ÷ rooms available for sale (Total minus Out-of-Service/Maintenance rooms).',
        vacantReadyRooms: 'Vacant or reserved rooms inspected and ready for immediate guest check-in.',
        vacantDirtyRooms: 'Vacant rooms awaiting housekeeping cleaning or final ready sign-off.',
      },
      cleaningBreakdown,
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
