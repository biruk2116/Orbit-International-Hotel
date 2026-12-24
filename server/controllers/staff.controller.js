const User = require('../models/User');
const Staff = require('../models/Staff');
const Role = require('../models/Role');
const ActivityLog = require('../models/ActivityLog');
const ApiResponse = require('../utils/ApiResponse');
const {
  ROLES,
  STAFF_ROLES,
  ROLE_PERMISSIONS,
  ROLE_DISPLAY_NAMES,
  ALL_PERMISSIONS,
  PERMISSIONS,
} = require('../config/roles');
const { buildCSV } = require('../services/csv.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getAllStaff = async (req, res, next) => {
  try {
    const {
      department,
      role,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
    } = req.query;

    const staffList = await Staff.find()
      .populate('userId', 'name email phone role isActive lastLogin avatar createdAt')
      .lean();

    let filtered = staffList.filter((s) => {
      if (!s.userId) return false;
      if (department && s.department !== department) return false;
      if (role && s.userId.role !== role) return false;
      if (status) {
        if (status === 'active' && !s.userId.isActive) return false;
        if (status === 'inactive' && s.userId.isActive) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const match =
          s.userId.name.toLowerCase().includes(q) ||
          s.userId.email.toLowerCase().includes(q) ||
          s.employeeCode.toLowerCase().includes(q) ||
          s.jobTitle.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    const dir = sortOrder === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      if (sortBy === 'name') return a.userId.name.localeCompare(b.userId.name) * dir;
      if (sortBy === 'role') return a.userId.role.localeCompare(b.userId.role) * dir;
      if (sortBy === 'lastLogin') {
        return ((new Date(a.userId.lastLogin || 0)).getTime() - (new Date(b.userId.lastLogin || 0)).getTime()) * dir;
      }
      return ((new Date(a.createdAt)).getTime() - (new Date(b.createdAt)).getTime()) * dir;
    });

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = filtered.length;
    const paginated = filtered.slice((pageNum - 1) * perPage, pageNum * perPage);

    ApiResponse.paginated(res, paginated, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const exportStaffCSV = async (req, res, next) => {
  try {
    const staffList = await Staff.find()
      .populate('userId', 'name email phone role isActive lastLogin createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const columns = [
      { key: 'employeeCode', label: 'Staff ID' },
      { key: 'name', label: 'Full Name' },
      { key: 'email', label: 'Email' },
      { key: 'role', label: 'Role' },
      { key: 'department', label: 'Department' },
      { key: 'status', label: 'Status' },
      { key: 'createdAt', label: 'Created Date' },
      { key: 'lastLogin', label: 'Last Login' },
    ];

    const rows = staffList
      .filter((s) => s.userId)
      .map((s) => ({
        employeeCode: s.employeeCode,
        name: s.userId.name,
        email: s.userId.email,
        role: ROLE_DISPLAY_NAMES[s.userId.role] || s.userId.role,
        department: s.department,
        status: s.userId.isActive ? 'Active' : 'Inactive',
        createdAt: new Date(s.createdAt).toISOString().slice(0, 10),
        lastLogin: s.userId.lastLogin ? new Date(s.userId.lastLogin).toISOString().slice(0, 10) : 'Never',
      }));

    const csv = buildCSV(columns, rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="orbit-staff-accounts.csv"');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

const createStaffMember = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, department, jobTitle, shift, salary, status = 'active' } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return ApiResponse.error(res, 'An account with this email already exists.', 409);

    if (role === ROLES.SUPER_ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
      return ApiResponse.forbidden(res, 'Only a Super Admin can provision another Super Admin account.');
    }

    const roleDoc = await Role.findOne({ name: role });
    const isActive = status !== 'inactive';
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      phone,
      role,
      roleId: roleDoc?._id,
      isActive,
    });

    const count = await Staff.countDocuments();
    const employeeCode = `ORB-EMP-${String(count + 101).padStart(3, '0')}`;

    const staff = await Staff.create({
      userId: user._id,
      employeeCode,
      department,
      jobTitle,
      shift,
      status: isActive ? 'active' : 'inactive',
      salary: salary || 0,
    });

    await staff.populate('userId', 'name email phone role isActive lastLogin createdAt');

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN],
      type: 'system',
      title: `New Staff Account: ${name}`,
      message: `${employeeCode} (${ROLE_DISPLAY_NAMES[role]}) created by ${req.user.name}.`,
      link: '/admin/staff',
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_STAFF',
      module: 'staff',
      entityType: 'Staff',
      entityId: staff._id,
      description: `Registered staff member ${name} (${ROLE_DISPLAY_NAMES[role]}) — ${employeeCode}`,
    });

    ApiResponse.created(res, { staff }, `Staff account created (${employeeCode}).`);
  } catch (error) {
    next(error);
  }
};

const updateStaffMember = async (req, res, next) => {
  try {
    const { role, department, jobTitle, shift, salary, status, isActive, name, phone, reason } = req.body;
    const staff = await Staff.findById(req.params.id).populate('userId');
    if (!staff) return ApiResponse.notFound(res, 'Staff record not found.');

    if (role && role !== staff.userId.role) {
      if (role === ROLES.SUPER_ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
        return ApiResponse.forbidden(res, 'Only a Super Admin can assign the Super Admin role.');
      }
      if (staff.userId.role === ROLES.SUPER_ADMIN) {
        const activeSuperAdmins = await User.countDocuments({ role: ROLES.SUPER_ADMIN, isActive: true });
        if (activeSuperAdmins <= 1) {
          return ApiResponse.error(res, 'Cannot downgrade the last active Super Admin account.', 400);
        }
      }
    }

    if (isActive === false && staff.userId.role === ROLES.SUPER_ADMIN) {
      const activeSuperAdmins = await User.countDocuments({ role: ROLES.SUPER_ADMIN, isActive: true });
      if (activeSuperAdmins <= 1) {
        return ApiResponse.error(res, 'Cannot deactivate the last active Super Admin account.', 400);
      }
    }

    if (department) staff.department = department;
    if (jobTitle) staff.jobTitle = jobTitle;
    if (shift) staff.shift = shift;
    if (salary !== undefined) staff.salary = salary;
    if (status) staff.status = status;
    await staff.save();

    const userUpdates = {};
    if (role && STAFF_ROLES.includes(role)) {
      const roleDoc = await Role.findOne({ name: role });
      userUpdates.role = role;
      if (roleDoc) userUpdates.roleId = roleDoc._id;
    }
    if (isActive !== undefined) userUpdates.isActive = isActive;
    if (name) userUpdates.name = name;
    if (phone) userUpdates.phone = phone;

    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(staff.userId._id, userUpdates);
    }

    await staff.populate('userId', 'name email phone role isActive lastLogin createdAt');

    await logActivity({
      actor: req.user,
      action: role && role !== staff.userId.role ? 'ASSIGN_STAFF_ROLE' : 'UPDATE_STAFF',
      module: 'staff',
      entityType: 'Staff',
      entityId: staff._id,
      description: `Updated staff member ${staff.userId?.name} (${staff.employeeCode})${reason ? ` — ${reason}` : ''}`,
    });

    ApiResponse.success(res, { staff }, 'Staff record updated.');
  } catch (error) {
    next(error);
  }
};

const toggleStaffActive = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id).populate('userId');
    if (!staff) return ApiResponse.notFound(res, 'Staff member not found.');

    const newActive = !staff.userId.isActive;
    if (!newActive && staff.userId.role === ROLES.SUPER_ADMIN) {
      const activeSuperAdmins = await User.countDocuments({ role: ROLES.SUPER_ADMIN, isActive: true });
      if (activeSuperAdmins <= 1) {
        return ApiResponse.error(res, 'Cannot deactivate the last active Super Admin account.', 400);
      }
    }

    await User.findByIdAndUpdate(staff.userId._id, {
      isActive: newActive,
      ...(newActive ? {} : { refreshToken: null }),
    });
    staff.status = newActive ? 'active' : 'inactive';
    await staff.save();
    await staff.populate('userId', 'name email phone role isActive lastLogin createdAt');

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN],
      type: 'system',
      title: `Staff Account ${newActive ? 'Activated' : 'Deactivated'}`,
      message: `${staff.userId.name} (${staff.employeeCode}) status set to ${newActive ? 'Active' : 'Inactive'}.`,
      link: '/admin/staff',
    });

    await logActivity({
      actor: req.user,
      action: newActive ? 'ACTIVATE_STAFF' : 'DEACTIVATE_STAFF',
      module: 'staff',
      entityType: 'Staff',
      entityId: staff._id,
      description: `${newActive ? 'Activated' : 'Deactivated'} staff account ${staff.userId.name} (${req.body?.reason || 'Admin action'})`,
    });

    ApiResponse.success(res, { staff }, `Staff account ${newActive ? 'activated' : 'deactivated'}.`);
  } catch (error) {
    next(error);
  }
};

const resetStaffPassword = async (req, res, next) => {
  try {
    const { newPassword, reason } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return ApiResponse.error(res, 'New password must be at least 6 characters.');
    }

    const staff = await Staff.findById(req.params.id).populate('userId');
    if (!staff || !staff.userId) return ApiResponse.notFound(res, 'Staff member not found.');

    if (staff.userId.role === ROLES.SUPER_ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
      return ApiResponse.forbidden(res, 'Only Super Admin can reset a Super Admin password.');
    }

    const user = await User.findById(staff.userId._id).select('+passwordHash');
    user.passwordHash = newPassword;
    user.refreshToken = null;
    await user.save();

    await logActivity({
      actor: req.user,
      action: 'RESET_STAFF_PASSWORD',
      module: 'staff',
      entityType: 'Staff',
      entityId: staff._id,
      description: `Reset password for ${user.name} (${staff.employeeCode})${reason ? ` — ${reason}` : ''}`,
    });

    ApiResponse.success(res, {}, `Password reset completed for ${user.name}.`);
  } catch (error) {
    next(error);
  }
};

const getStaffMemberActivity = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id).populate('userId', 'name email role isActive lastLogin createdAt');
    if (!staff) return ApiResponse.notFound(res, 'Staff member not found.');

    const logs = await ActivityLog.find({ actorId: staff.userId?._id }).sort({ createdAt: -1 }).limit(30).lean();
    ApiResponse.success(res, { staff, logs });
  } catch (error) {
    next(error);
  }
};

const getActivityLogs = async (req, res, next) => {
  try {
    const { module, actorId, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (module) filter.module = module;
    if (actorId) filter.actorId = actorId;

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 25;
    const total = await ActivityLog.countDocuments(filter);
    const logs = await ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, logs, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const getRolesMatrix = async (req, res, next) => {
  try {
    let roles = await Role.find().sort({ name: 1 }).lean();
    if (roles.length === 0) {
      roles = Object.keys(ROLE_DISPLAY_NAMES).map((name) => ({
        name,
        displayName: ROLE_DISPLAY_NAMES[name],
        permissions: ROLE_PERMISSIONS[name] || [],
      }));
    }
    const countsRaw = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);
    const countsMap = countsRaw.reduce((acc, c) => {
      acc[c._id] = c.count;
      return acc;
    }, {});

    ApiResponse.success(res, {
      roles: roles.map((r) => ({ ...r, assignedUsersCount: countsMap[r.name] || 0 })),
      allPermissions: ALL_PERMISSIONS,
    });
  } catch (error) {
    next(error);
  }
};

const updateRolePermissions = async (req, res, next) => {
  try {
    const { permissions, reason } = req.body;
    if (req.params.roleName === ROLES.SUPER_ADMIN && !permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
      return ApiResponse.error(res, 'Super Admin role must retain system roles:manage permission.');
    }

    const role = await Role.findOneAndUpdate(
      { name: req.params.roleName },
      { permissions },
      { new: true }
    );
    if (!role) return ApiResponse.notFound(res, 'Role not found.');

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN],
      type: 'system',
      title: `Permissions Updated: ${role.displayName}`,
      message: `${req.user.name} updated ${permissions.length} permission(s) on ${role.displayName}.`,
      link: '/admin/roles',
    });

    await logActivity({
      actor: req.user,
      action: 'UPDATE_ROLE_PERMISSIONS',
      module: 'staff',
      entityType: 'Role',
      entityId: role._id,
      description: `Updated permissions for role ${role.displayName}${reason ? ` (${reason})` : ''}`,
    });

    ApiResponse.success(res, { role }, `Updated permissions for ${role.displayName}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllStaff,
  exportStaffCSV,
  createStaffMember,
  updateStaffMember,
  toggleStaffActive,
  resetStaffPassword,
  getStaffMemberActivity,
  getActivityLogs,
  getRolesMatrix,
  updateRolePermissions,
};
