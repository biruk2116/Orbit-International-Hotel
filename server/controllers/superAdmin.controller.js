const mongoose = require('mongoose');
const User = require('../models/User');
const Staff = require('../models/Staff');
const Guest = require('../models/Guest');
const Room = require('../models/Room');
const Reservation = require('../models/Reservation');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const HousekeepingTask = require('../models/HousekeepingTask');
const ServiceRequest = require('../models/ServiceRequest');
const RestaurantOrder = require('../models/RestaurantOrder');
const ActivityLog = require('../models/ActivityLog');
const ExceptionApproval = require('../models/ExceptionApproval');
const Notification = require('../models/Notification');
const Department = require('../models/Department');
const SystemConfig = require('../models/SystemConfig');
const ServiceCatalogItem = require('../models/ServiceCatalogItem');
const SystemErrorLog = require('../models/SystemErrorLog');
const pkg = require('../package.json');
const env = require('../config/env');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { getHotelPolicy } = require('../services/policy.service');
const { resolveUploadedImage } = require('../services/storage.service');
const { buildCSV } = require('../services/csv.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getOrCreateSystemConfig = async () => {
  let config = await SystemConfig.findOne({ key: 'default' });
  if (!config) {
    config = await SystemConfig.create({ key: 'default' });
  }
  return config;
};

const getPublicHotelConfig = async (req, res, next) => {
  try {
    const config = await getOrCreateSystemConfig();
    ApiResponse.success(res, {
      config: {
        hotelName: config.hotelName,
        logoUrl: config.logoUrl,
        faviconUrl: config.faviconUrl,
        description: config.description,
        address: config.address,
        city: config.city,
        country: config.country,
        contactEmail: config.contactEmail,
        phone: config.phone,
        website: config.website,
        classification: config.classification,
        currency: config.currency,
        timeZone: config.timeZone,
        checkInTime: config.checkInTime,
        checkOutTime: config.checkOutTime,
        branding: config.branding,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAdminOverview = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const now = new Date();
    const rangeStart = startDate ? new Date(startDate) : new Date(now.getTime() - 14 * 86400000);
    const rangeEnd = endDate ? new Date(endDate) : now;
    rangeEnd.setHours(23, 59, 59, 999);

    const [
      staffUsers,
      totalRooms,
      activeReservations,
      registeredGuests,
      openMaintenanceIssues,
      systemActivityCount,
      staffByRoleRaw,
      activityTrendRaw,
      recentAdminActivities,
      pendingApprovals,
      recentNotifications,
      recentErrorsCount,
    ] = await Promise.all([
      User.find({ role: { $ne: ROLES.GUEST } }).select('role isActive').lean(),
      Room.countDocuments(),
      Reservation.countDocuments({ status: { $in: ['pending', 'confirmed', 'checked_in'] } }),
      Guest.countDocuments(),
      MaintenanceRequest.countDocuments({ status: { $in: ['open', 'assigned', 'in_progress'] } }),
      ActivityLog.countDocuments({ createdAt: { $gte: rangeStart, $lte: rangeEnd } }),
      User.aggregate([
        { $match: { role: { $ne: ROLES.GUEST } } },
        {
          $group: {
            _id: '$role',
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
      ]),
      ActivityLog.aggregate([
        { $match: { createdAt: { $gte: rangeStart, $lte: rangeEnd } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            events: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      ActivityLog.find({ createdAt: { $gte: rangeStart, $lte: rangeEnd } })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      ExceptionApproval.find({ status: 'pending' })
        .populate('requestedBy', 'name role')
        .populate('reservationId', 'bookingRef')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Notification.find({
        $or: [{ recipientUserId: req.user._id }, { recipientRoles: ROLES.SUPER_ADMIN }],
      })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      SystemErrorLog.countDocuments({ createdAt: { $gte: new Date(now.getTime() - 24 * 3600000) } }),
    ]);

    const totalStaffAccounts = staffUsers.length;
    const activeStaffAccounts = staffUsers.filter((u) => u.isActive).length;
    const inactiveStaffAccounts = totalStaffAccounts - activeStaffAccounts;

    const dbState = mongoose.connection.readyState;
    const databaseStatus = dbState === 1 ? 'Operational' : dbState === 2 ? 'Degraded' : 'Unavailable';
    const smtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

    ApiResponse.success(res, {
      stats: {
        totalStaffAccounts,
        activeStaffAccounts,
        inactiveStaffAccounts,
        totalRooms,
        activeReservations,
        registeredGuests,
        openMaintenanceIssues,
        systemActivityCount,
      },
      staffByRole: staffByRoleRaw.map((r) => ({
        role: r._id.replace('_', ' '),
        rawRole: r._id,
        total: r.total,
        active: r.active,
      })),
      systemActivityTrend: activityTrendRaw.map((d) => ({
        date: d._id,
        events: d.events,
      })),
      recentAdminActivities,
      pendingApprovals,
      recentNotifications: recentNotifications.map((n) => ({
        ...n,
        isRead: (n.readBy || []).some((id) => id.toString() === req.user._id.toString()),
      })),
      systemHealthSummary: {
        apiStatus: 'Operational',
        databaseStatus,
        emailServiceStatus: smtpConfigured ? 'Operational' : 'Unavailable',
        version: pkg.version || '1.0.0',
        recentErrors24h: recentErrorsCount,
        lastCheckedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getSystemHealth = async (req, res, next) => {
  try {
    const dbState = mongoose.connection.readyState;
    const databaseStatus = dbState === 1 ? 'Operational' : dbState === 2 ? 'Degraded' : 'Unavailable';
    const smtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
    const recentErrors = await SystemErrorLog.find().populate('actorId', 'name role').sort({ createdAt: -1 }).limit(20).lean();

    ApiResponse.success(res, {
      health: {
        apiStatus: 'Operational',
        uptimeSeconds: Math.round(process.uptime()),
        databaseStatus,
        databaseName: mongoose.connection.name || 'orbit_hotel',
        emailServiceStatus: smtpConfigured ? 'Operational' : 'Unavailable',
        emailNotice: smtpConfigured
          ? 'SMTP transport credentials configured.'
          : 'SMTP host/credentials not configured in environment.',
        appVersion: pkg.version || '1.0.0',
        nodeVersion: process.version,
        environment: env.nodeEnv,
        lastCheckedAt: new Date().toISOString(),
        recentErrors,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAdminConfig = async (req, res, next) => {
  try {
    const [config, policy] = await Promise.all([getOrCreateSystemConfig(), getHotelPolicy()]);
    ApiResponse.success(res, { config, policy });
  } catch (error) {
    next(error);
  }
};

const updateHotelInfo = async (req, res, next) => {
  try {
    const config = await getOrCreateSystemConfig();
    const policy = await getHotelPolicy();

    const editable = [
      'hotelName',
      'description',
      'address',
      'city',
      'country',
      'contactEmail',
      'phone',
      'website',
      'classification',
      'checkInTime',
      'checkOutTime',
      'currency',
      'timeZone',
      'logoUrl',
    ];

    editable.forEach((field) => {
      if (req.body[field] !== undefined) {
        config[field] = req.body[field];
      }
    });

    if (req.file) {
      config.logoUrl = await resolveUploadedImage(req.file, 'branding');
    }

    config.updatedBy = req.user._id;
    await config.save();

    if (req.body.checkInTime) policy.checkInTime = req.body.checkInTime;
    if (req.body.checkOutTime) policy.checkOutTime = req.body.checkOutTime;
    policy.updatedBy = req.user._id;
    await policy.save();

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER],
      type: 'system',
      title: 'Hotel Profile Updated',
      message: `${req.user.name} updated hotel profile details (${config.hotelName}, ${config.currency}).`,
      link: '/admin/hotel-info',
    });

    await logActivity({
      actor: req.user,
      action: 'UPDATE_HOTEL_INFO',
      module: 'hotel_info',
      entityType: 'SystemConfig',
      entityId: config._id,
      description: `Updated hotel profile: ${config.hotelName} (${config.city}, ${config.country}, Currency: ${config.currency})`,
    });

    ApiResponse.success(res, { config, policy }, 'Hotel information saved.');
  } catch (error) {
    next(error);
  }
};

const updateSystemSettings = async (req, res, next) => {
  try {
    const config = await getOrCreateSystemConfig();
    const policy = await getHotelPolicy();

    const directFields = [
      'hotelName',
      'defaultLanguage',
      'currency',
      'timeZone',
      'dateFormat',
      'timeFormat',
      'checkInTime',
      'checkOutTime',
      'cancellationPolicySummary',
      'reservationExpirationHours',
      'noShowPolicySummary',
      'enabledPaymentMethods',
      'invoicePrefix',
      'logoUrl',
      'faviconUrl',
    ];

    directFields.forEach((f) => {
      if (req.body[f] !== undefined) config[f] = req.body[f];
    });

    if (req.body.notifications) {
      config.notifications = { ...config.notifications.toObject?.(), ...config.notifications, ...req.body.notifications };
    }
    if (req.body.accountSecurity) {
      config.accountSecurity = { ...config.accountSecurity.toObject?.(), ...config.accountSecurity, ...req.body.accountSecurity };
    }
    if (req.body.branding) {
      config.branding = { ...config.branding.toObject?.(), ...config.branding, ...req.body.branding };
    }

    config.updatedBy = req.user._id;
    await config.save();

    if (req.body.policyUpdates) {
      const pu = req.body.policyUpdates;
      const allowedPolicy = [
        'taxRate',
        'serviceFeeType',
        'serviceFeeValue',
        'cancellationFeePercent',
        'freeCancellationHours',
        'noShowFeeNights',
        'requireIdVerificationAtCheckIn',
        'requireReadyRoomForCheckIn',
        'blockUnpaidCheckout',
        'allowUnpaidCheckoutWithManagerApproval',
        'maxReceptionDiscountPercent',
        'maxReceptionRefundAmount',
      ];
      allowedPolicy.forEach((k) => {
        if (pu[k] !== undefined) policy[k] = pu[k];
      });
    }
    if (req.body.checkInTime) policy.checkInTime = req.body.checkInTime;
    if (req.body.checkOutTime) policy.checkOutTime = req.body.checkOutTime;
    policy.updatedBy = req.user._id;
    await policy.save();

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN],
      type: 'system',
      title: 'System Settings Modified',
      message: `${req.user.name} saved changes to centralized system configuration.`,
      link: '/admin/settings',
    });

    await logActivity({
      actor: req.user,
      action: 'UPDATE_SYSTEM_SETTINGS',
      module: 'settings',
      entityType: 'SystemConfig',
      entityId: config._id,
      description: `Updated centralized system settings (Currency: ${config.currency}, Tax: ${(policy.taxRate * 100).toFixed(1)}%)`,
    });

    ApiResponse.success(res, { config, policy }, 'System settings saved.');
  } catch (error) {
    next(error);
  }
};

// Departments Management
const getDepartments = async (req, res, next) => {
  try {
    const [departments, staffList, hkOpen, mntOpen, srvOpen, ordOpen] = await Promise.all([
      Department.find().populate({ path: 'headStaffId', populate: { path: 'userId', select: 'name email role' } }).sort({ name: 1 }).lean(),
      Staff.find().populate('userId', 'name email role isActive').lean(),
      HousekeepingTask.countDocuments({ cleaningStatus: { $in: ['dirty', 'cleaning_in_progress', 'clean'] } }),
      MaintenanceRequest.countDocuments({ status: { $in: ['open', 'assigned', 'in_progress'] } }),
      ServiceRequest.countDocuments({ status: { $in: ['new', 'open', 'assigned', 'in_progress'] } }),
      RestaurantOrder.countDocuments({ status: { $in: ['pending', 'preparing', 'ready'] } }),
    ]);

    const taskCountsByCode = {
      housekeeping: hkOpen,
      maintenance: mntOpen,
      front_desk: srvOpen,
      food_beverage: ordOpen,
      administration: 0,
      executive: 0,
      finance: 0,
    };

    const enriched = departments.map((dept) => {
      const members = staffList.filter(
        (s) => s.department === dept.code || (dept.code === 'administration' && s.department === 'executive')
      );
      return {
        ...dept,
        staffCount: members.length,
        activeStaffCount: members.filter((m) => m.userId?.isActive).length,
        activeTasks: taskCountsByCode[dept.code] || 0,
        members: members.map((m) => ({
          _id: m._id,
          employeeCode: m.employeeCode,
          name: m.userId?.name,
          role: m.userId?.role,
          jobTitle: m.jobTitle,
          isActive: m.userId?.isActive,
        })),
      };
    });

    ApiResponse.success(res, { departments: enriched });
  } catch (error) {
    next(error);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, headStaffId, status = 'active' } = req.body;
    const normalizedCode = (code || name.toLowerCase().replace(/[^a-z0-9]+/g, '_')).trim();
    const dept = await Department.create({
      name,
      code: normalizedCode,
      description: description || '',
      headStaffId: headStaffId || null,
      status,
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_DEPARTMENT',
      module: 'departments',
      entityType: 'Department',
      entityId: dept._id,
      description: `Created department ${dept.name} (${dept.code})`,
    });

    ApiResponse.created(res, { department: dept }, `Department '${dept.name}' created.`);
  } catch (error) {
    next(error);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const { name, description, headStaffId, status } = req.body;
    const dept = await Department.findByIdAndUpdate(
      req.params.id,
      {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(headStaffId !== undefined ? { headStaffId: headStaffId || null } : {}),
        ...(status !== undefined ? { status } : {}),
      },
      { new: true }
    ).populate({ path: 'headStaffId', populate: { path: 'userId', select: 'name email' } });

    if (!dept) return ApiResponse.notFound(res, 'Department not found.');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_DEPARTMENT',
      module: 'departments',
      entityType: 'Department',
      entityId: dept._id,
      description: `Updated department ${dept.name}`,
    });

    ApiResponse.success(res, { department: dept }, `Updated '${dept.name}'.`);
  } catch (error) {
    next(error);
  }
};

const assignStaffToDepartment = async (req, res, next) => {
  try {
    const { staffId } = req.body;
    const dept = await Department.findById(req.params.id);
    if (!dept) return ApiResponse.notFound(res, 'Department not found.');

    const staff = await Staff.findByIdAndUpdate(staffId, { department: dept.code }, { new: true }).populate('userId', 'name');
    if (!staff) return ApiResponse.notFound(res, 'Staff record not found.');

    await logActivity({
      actor: req.user,
      action: 'ASSIGN_DEPARTMENT_STAFF',
      module: 'departments',
      entityType: 'Department',
      entityId: dept._id,
      description: `Assigned ${staff.userId?.name} (${staff.employeeCode}) to ${dept.name}`,
    });

    ApiResponse.success(res, { staff }, `${staff.userId?.name} assigned to ${dept.name}.`);
  } catch (error) {
    next(error);
  }
};

// Service Catalog Configuration
const getServicesCatalog = async (req, res, next) => {
  try {
    const services = await ServiceCatalogItem.find().sort({ name: 1 }).lean();
    ApiResponse.success(res, { services });
  } catch (error) {
    next(error);
  }
};

const createServiceCatalogItem = async (req, res, next) => {
  try {
    const item = await ServiceCatalogItem.create(req.body);
    await logActivity({
      actor: req.user,
      action: 'CREATE_SERVICE_ITEM',
      module: 'services',
      entityType: 'ServiceCatalogItem',
      entityId: item._id,
      description: `Added service catalog item ${item.name} ($${item.defaultPrice})`,
    });
    ApiResponse.created(res, { service: item }, `Service '${item.name}' created.`);
  } catch (error) {
    next(error);
  }
};

const updateServiceCatalogItem = async (req, res, next) => {
  try {
    const item = await ServiceCatalogItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return ApiResponse.notFound(res, 'Service item not found.');
    await logActivity({
      actor: req.user,
      action: 'UPDATE_SERVICE_ITEM',
      module: 'services',
      entityType: 'ServiceCatalogItem',
      entityId: item._id,
      description: `Updated service catalog item ${item.name}`,
    });
    ApiResponse.success(res, { service: item }, `Service '${item.name}' updated.`);
  } catch (error) {
    next(error);
  }
};

const deleteServiceCatalogItem = async (req, res, next) => {
  try {
    const item = await ServiceCatalogItem.findByIdAndDelete(req.params.id);
    if (!item) return ApiResponse.notFound(res, 'Service item not found.');
    await logActivity({
      actor: req.user,
      action: 'DELETE_SERVICE_ITEM',
      module: 'services',
      entityType: 'ServiceCatalogItem',
      entityId: item._id,
      description: `Removed service catalog item ${item.name}`,
    });
    ApiResponse.success(res, {}, 'Service removed.');
  } catch (error) {
    next(error);
  }
};

// Audit Logs & Export
const buildAuditFilter = ({ startDate, endDate, actorId, module, action, search }) => {
  const filter = {};
  if (module) filter.module = module;
  if (actorId) filter.actorId = actorId;
  if (action) filter.action = { $regex: action, $options: 'i' };
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (search) {
    filter.$or = [
      { description: { $regex: search, $options: 'i' } },
      { actorName: { $regex: search, $options: 'i' } },
      { action: { $regex: search, $options: 'i' } },
    ];
  }
  return filter;
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 25 } = req.query;
    const filter = buildAuditFilter(req.query);
    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 25;
    const total = await ActivityLog.countDocuments(filter);
    const logs = await ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage)
      .lean();
    ApiResponse.paginated(res, logs, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const exportAuditLogs = async (req, res, next) => {
  try {
    const filter = buildAuditFilter(req.query);
    const logs = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(500).lean();
    const columns = [
      { key: 'timestamp', label: 'Timestamp' },
      { key: 'actorName', label: 'Staff Member' },
      { key: 'actorRole', label: 'Role' },
      { key: 'action', label: 'Action' },
      { key: 'module', label: 'Module' },
      { key: 'description', label: 'Description' },
      { key: 'result', label: 'Result' },
    ];
    const rows = logs.map((l) => ({
      timestamp: new Date(l.createdAt).toISOString(),
      actorName: l.actorName,
      actorRole: l.actorRole,
      action: l.action,
      module: l.module,
      description: l.description,
      result: l.result || 'success',
    }));
    const csv = buildCSV(columns, rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="orbit-audit-logs.csv"');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicHotelConfig,
  getAdminOverview,
  getSystemHealth,
  getAdminConfig,
  updateHotelInfo,
  updateSystemSettings,
  getDepartments,
  createDepartment,
  updateDepartment,
  assignStaffToDepartment,
  getServicesCatalog,
  createServiceCatalogItem,
  updateServiceCatalogItem,
  deleteServiceCatalogItem,
  getAuditLogs,
  exportAuditLogs,
};
