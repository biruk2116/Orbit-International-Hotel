const Reservation = require('../models/Reservation');
const Payment = require('../models/Payment');
const Room = require('../models/Room');
const Staff = require('../models/Staff');
const Role = require('../models/Role');
const Department = require('../models/Department');
const ActivityLog = require('../models/ActivityLog');
const ApiResponse = require('../utils/ApiResponse');
const { buildReportPDF } = require('../services/pdf.service');
const { buildCSV } = require('../services/csv.service');

const buildReportDataset = async (type, startDate, endDate, filters = {}) => {
  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    dateFilter.$lte = end;
  }

  switch (type) {
    case 'daily_revenue':
    case 'monthly_revenue':
    case 'annual_revenue': {
      const match = { status: 'completed', ...(Object.keys(dateFilter).length ? { paidAt: dateFilter } : {}) };
      const groupId =
        type === 'daily_revenue'
          ? { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } }
          : type === 'monthly_revenue'
          ? { $dateToString: { format: '%Y-%m', date: '$paidAt' } }
          : { $dateToString: { format: '%Y', date: '$paidAt' } };

      const agg = await Payment.aggregate([
        { $match: match },
        {
          $group: {
            _id: groupId,
            transactions: { $sum: 1 },
            totalRevenue: { $sum: '$amount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);

      const grandTotal = agg.reduce((s, r) => s + r.totalRevenue, 0);
      return {
        title: `${type.replace('_', ' ').toUpperCase()} REPORT`,
        columns: [
          { key: 'period', label: 'Period' },
          { key: 'transactions', label: 'Transactions' },
          { key: 'totalRevenue', label: 'Revenue ($)' },
        ],
        rows: agg.map((r) => ({
          period: r._id,
          transactions: r.transactions,
          totalRevenue: Number(r.totalRevenue.toFixed(2)),
        })),
        summary: [
          { label: 'Total Periods', value: agg.length },
          { label: 'Total Revenue', value: `$${grandTotal.toFixed(2)}` },
        ],
      };
    }

    case 'occupancy':
    case 'room_performance': {
      const rooms = await Room.find().populate('categoryId', 'name basePricePerNight').lean();
      const resAgg = await Reservation.aggregate([
        {
          $match: {
            status: { $in: ['confirmed', 'checked_in', 'checked_out'] },
            ...(Object.keys(dateFilter).length ? { checkIn: dateFilter } : {}),
          },
        },
        {
          $group: {
            _id: '$roomId',
            bookings: { $sum: 1 },
            nightsSold: { $sum: '$nights' },
            revenue: { $sum: '$totalAmount' },
          },
        },
      ]);

      const resMap = resAgg.reduce((acc, r) => {
        acc[r._id.toString()] = r;
        return acc;
      }, {});

      const rows = rooms.map((room) => {
        const stats = resMap[room._id.toString()] || { bookings: 0, nightsSold: 0, revenue: 0 };
        return {
          roomNumber: room.roomNumber,
          category: room.categoryId?.name || '—',
          status: room.status,
          bookings: stats.bookings,
          nightsSold: stats.nightsSold,
          revenue: Number(stats.revenue.toFixed(2)),
        };
      });

      return {
        title: type === 'occupancy' ? 'OCCUPANCY REPORT' : 'ROOM PERFORMANCE REPORT',
        columns: [
          { key: 'roomNumber', label: 'Room' },
          { key: 'category', label: 'Category' },
          { key: 'status', label: 'Current Status' },
          { key: 'bookings', label: 'Bookings' },
          { key: 'nightsSold', label: 'Nights Sold' },
          { key: 'revenue', label: 'Revenue ($)' },
        ],
        rows,
        summary: [
          { label: 'Total Rooms', value: rooms.length },
          { label: 'Total Nights Sold', value: rows.reduce((s, r) => s + r.nightsSold, 0) },
          { label: 'Total Room Revenue', value: `$${rows.reduce((s, r) => s + r.revenue, 0).toFixed(2)}` },
        ],
      };
    }

    case 'cancellations': {
      const filter = {
        status: { $in: ['cancelled', 'no_show'] },
        ...(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}),
      };
      const items = await Reservation.find(filter)
        .populate('guestId', 'firstName lastName email')
        .populate('roomId', 'roomNumber')
        .sort({ updatedAt: -1 })
        .lean();

      return {
        title: 'CANCELLATIONS & NO-SHOW REPORT',
        columns: [
          { key: 'bookingRef', label: 'Booking Ref' },
          { key: 'guestName', label: 'Guest' },
          { key: 'roomNumber', label: 'Room' },
          { key: 'status', label: 'Status' },
          { key: 'reason', label: 'Reason' },
          { key: 'amount', label: 'Booking Value ($)' },
        ],
        rows: items.map((i) => ({
          bookingRef: i.bookingRef,
          guestName: i.guestId ? `${i.guestId.firstName} ${i.guestId.lastName}` : '—',
          roomNumber: i.roomId?.roomNumber || '—',
          status: i.status,
          reason: i.cancellationReason || '—',
          amount: Number((i.totalAmount || 0).toFixed(2)),
        })),
        summary: [
          { label: 'Total Cancelled/No-Show', value: items.length },
          { label: 'Lost Revenue', value: `$${items.reduce((s, i) => s + (i.totalAmount || 0), 0).toFixed(2)}` },
        ],
      };
    }

    case 'payments': {
      const filter = Object.keys(dateFilter).length ? { paidAt: dateFilter } : {};
      const payments = await Payment.find(filter)
        .populate('guestId', 'firstName lastName')
        .populate('invoiceId', 'invoiceNumber')
        .sort({ paidAt: -1 })
        .lean();

      return {
        title: 'PAYMENTS & COLLECTIONS REPORT',
        columns: [
          { key: 'receiptNumber', label: 'Receipt #' },
          { key: 'invoiceNumber', label: 'Invoice #' },
          { key: 'guestName', label: 'Guest' },
          { key: 'method', label: 'Method' },
          { key: 'paidAt', label: 'Paid Date' },
          { key: 'amount', label: 'Amount ($)' },
        ],
        rows: payments.map((p) => ({
          receiptNumber: p.receiptNumber,
          invoiceNumber: p.invoiceId?.invoiceNumber || '—',
          guestName: p.guestId ? `${p.guestId.firstName} ${p.guestId.lastName}` : '—',
          method: p.method.replace('_', ' '),
          paidAt: new Date(p.paidAt).toISOString().slice(0, 10),
          amount: Number(p.amount.toFixed(2)),
        })),
        summary: [
          { label: 'Payments Count', value: payments.length },
          { label: 'Total Collected', value: `$${payments.reduce((s, p) => s + p.amount, 0).toFixed(2)}` },
        ],
      };
    }

    case 'staff_activity':
    case 'audit_report': {
      const filter = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};
      if (filters.status) filter.result = filters.status;
      const logs = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(300).lean();
      return {
        title: type === 'audit_report' ? 'ADMINISTRATIVE AUDIT REPORT' : 'STAFF ACTIVITY AUDIT REPORT',
        columns: [
          { key: 'timestamp', label: 'Timestamp' },
          { key: 'actorName', label: 'Staff Member' },
          { key: 'actorRole', label: 'Role' },
          { key: 'module', label: 'Module' },
          { key: 'action', label: 'Action' },
          { key: 'description', label: 'Description' },
          { key: 'result', label: 'Result' },
        ],
        rows: logs.map((l) => ({
          timestamp: new Date(l.createdAt).toISOString().replace('T', ' ').slice(0, 19),
          actorName: l.actorName,
          actorRole: l.actorRole,
          module: l.module,
          action: l.action,
          description: l.description,
          result: l.result || 'success',
        })),
        summary: [{ label: 'Logged Events', value: logs.length }],
      };
    }

    case 'staff_accounts': {
      const staff = await Staff.find().populate('userId', 'name email role isActive lastLogin createdAt').lean();
      const filtered = staff.filter((s) => {
        if (!s.userId) return false;
        if (filters.department && s.department !== filters.department) return false;
        if (filters.status === 'active' && !s.userId.isActive) return false;
        if (filters.status === 'inactive' && s.userId.isActive) return false;
        return true;
      });
      return {
        title: 'STAFF ACCOUNTS REPORT',
        columns: [
          { key: 'employeeCode', label: 'Staff ID' },
          { key: 'name', label: 'Full Name' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role' },
          { key: 'department', label: 'Department' },
          { key: 'status', label: 'Account Status' },
        ],
        rows: filtered.map((s) => ({
          employeeCode: s.employeeCode,
          name: s.userId.name,
          email: s.userId.email,
          role: s.userId.role,
          department: s.department,
          status: s.userId.isActive ? 'Active' : 'Inactive',
        })),
        summary: [
          { label: 'Total Staff', value: filtered.length },
          { label: 'Active Accounts', value: filtered.filter((s) => s.userId.isActive).length },
        ],
      };
    }

    case 'roles_permissions': {
      const roles = await Role.find().sort({ name: 1 }).lean();
      return {
        title: 'ROLES & PERMISSIONS REPORT',
        columns: [
          { key: 'displayName', label: 'Role' },
          { key: 'description', label: 'Scope' },
          { key: 'permissionCount', label: 'Permissions Count' },
        ],
        rows: roles.map((r) => ({
          displayName: r.displayName,
          description: r.description,
          permissionCount: (r.permissions || []).length,
        })),
        summary: [{ label: 'System Roles', value: roles.length }],
      };
    }

    case 'room_inventory': {
      const rooms = await Room.find().populate('categoryId', 'name basePricePerNight').sort({ roomNumber: 1 }).lean();
      const filtered = filters.status ? rooms.filter((r) => r.status === filters.status) : rooms;
      return {
        title: 'HOTEL ROOM INVENTORY REPORT',
        columns: [
          { key: 'roomNumber', label: 'Room' },
          { key: 'floor', label: 'Floor' },
          { key: 'category', label: 'Category' },
          { key: 'rate', label: 'Rate' },
          { key: 'status', label: 'Occupancy Status' },
          { key: 'cleaningStatus', label: 'Housekeeping' },
        ],
        rows: filtered.map((r) => ({
          roomNumber: r.roomNumber,
          floor: r.floor,
          category: r.categoryId?.name || '—',
          rate: `$${r.priceOverride ?? r.categoryId?.basePricePerNight ?? 0}`,
          status: r.status,
          cleaningStatus: r.cleaningStatus,
        })),
        summary: [
          { label: 'Rooms Listed', value: filtered.length },
          { label: 'Available', value: filtered.filter((r) => r.status === 'available').length },
        ],
      };
    }

    case 'department_activity': {
      const [depts, logs] = await Promise.all([
        Department.find().populate({ path: 'headStaffId', populate: { path: 'userId', select: 'name' } }).lean(),
        ActivityLog.find(Object.keys(dateFilter).length ? { createdAt: dateFilter } : {}).lean(),
      ]);
      const staff = await Staff.find().select('department').lean();
      return {
        title: 'DEPARTMENT ACTIVITY REPORT',
        columns: [
          { key: 'name', label: 'Department' },
          { key: 'code', label: 'Code' },
          { key: 'head', label: 'Department Head' },
          { key: 'staffCount', label: 'Staff Count' },
          { key: 'status', label: 'Status' },
        ],
        rows: depts.map((d) => ({
          name: d.name,
          code: d.code,
          head: d.headStaffId?.userId?.name || 'Unassigned',
          staffCount: staff.filter((s) => s.department === d.code).length,
          status: d.status,
        })),
        summary: [
          { label: 'Departments', value: depts.length },
          { label: 'Period Activity Logs', value: logs.length },
        ],
      };
    }

    case 'reservation_summary':
    case 'guest_history':
    default: {
      const filter = Object.keys(dateFilter).length ? { checkIn: dateFilter } : {};
      const reservations = await Reservation.find(filter)
        .populate('guestId', 'firstName lastName email')
        .populate('roomId', 'roomNumber')
        .populate('categoryId', 'name')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      return {
        title: 'GUEST BOOKING HISTORY REPORT',
        columns: [
          { key: 'bookingRef', label: 'Ref' },
          { key: 'guestName', label: 'Guest' },
          { key: 'room', label: 'Room' },
          { key: 'checkIn', label: 'Check-In' },
          { key: 'checkOut', label: 'Check-Out' },
          { key: 'status', label: 'Status' },
          { key: 'totalAmount', label: 'Total ($)' },
        ],
        rows: reservations.map((r) => ({
          bookingRef: r.bookingRef,
          guestName: r.guestId ? `${r.guestId.firstName} ${r.guestId.lastName}` : '—',
          room: `${r.roomId?.roomNumber || '—'} (${r.categoryId?.name || ''})`,
          checkIn: new Date(r.checkIn).toISOString().slice(0, 10),
          checkOut: new Date(r.checkOut).toISOString().slice(0, 10),
          status: r.status,
          totalAmount: Number((r.totalAmount || 0).toFixed(2)),
        })),
        summary: [
          { label: 'Reservations', value: reservations.length },
          { label: 'Gross Value', value: `$${reservations.reduce((s, r) => s + (r.totalAmount || 0), 0).toFixed(2)}` },
        ],
      };
    }
  }
};

const getReport = async (req, res, next) => {
  try {
    const { type = 'daily_revenue', startDate, endDate, department, status } = req.query;
    const report = await buildReportDataset(type, startDate, endDate, { department, status });
    ApiResponse.success(res, { report, type, startDate, endDate });
  } catch (error) {
    next(error);
  }
};

const exportReport = async (req, res, next) => {
  try {
    const { type = 'daily_revenue', format = 'csv', startDate, endDate, department, status } = req.query;
    const report = await buildReportDataset(type, startDate, endDate, { department, status });

    if (format === 'pdf') {
      const subtitle = startDate && endDate ? `${startDate} to ${endDate}` : 'All Time';
      const pdfBuffer = await buildReportPDF({
        title: report.title,
        subtitle,
        columns: report.columns,
        rows: report.rows,
        summary: report.summary,
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="orbit-${type}-report.pdf"`);
      return res.send(pdfBuffer);
    }

    const csv = buildCSV(report.columns, report.rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="orbit-${type}-report.csv"`);
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = { getReport, exportReport };
