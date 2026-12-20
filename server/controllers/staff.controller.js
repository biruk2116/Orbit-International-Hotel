const User = require('../models/User');
const Staff = require('../models/Staff');
const Role = require('../models/Role');
const ActivityLog = require('../models/ActivityLog');
const ApiResponse = require('../utils/ApiResponse');
const { STAFF_ROLES, ROLE_PERMISSIONS, ROLE_DISPLAY_NAMES, ALL_PERMISSIONS } = require('../config/roles');
const { logActivity } = require('../services/activity.service');

const getAllStaff = async (req, res, next) => {
  try {
    const { department, role, status, search, page = 1, limit = 20 } = req.query;
    const staffList = await Staff.find()
      .populate('userId', 'name email phone role isActive lastLogin avatar')
      .sort({ createdAt: -1 })
      .lean();

    const filtered = staffList.filter((s) => {
      if (!s.userId) return false;
      if (department && s.department !== department) return false;
      if (role && s.userId.role !== role) return false;
      if (status && s.status !== status) return false;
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

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = filtered.length;
    const paginated = filtered.slice((pageNum - 1) * perPage, pageNum * perPage);

    ApiResponse.paginated(res, paginated, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const createStaffMember = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, department, jobTitle, shift, salary } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return ApiResponse.error(res, 'An account with this email already exists.', 409);

    const roleDoc = await Role.findOne({ name: role });
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      phone,
      role,
      roleId: roleDoc?._id,
    });

    const count = await Staff.countDocuments();
    const employeeCode = `ORB-EMP-${String(count + 101).padStart(3, '0')}`;

    const staff = await Staff.create({
      userId: user._id,
      employeeCode,
      department,
      jobTitle,
      shift,
      salary: salary || 0,
    });

    await staff.populate('userId', 'name email phone role isActive');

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
    const { role, department, jobTitle, shift, salary, status, isActive, name, phone } = req.body;
    const staff = await Staff.findById(req.params.id);
    if (!staff) return ApiResponse.notFound(res, 'Staff record not found.');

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
      await User.findByIdAndUpdate(staff.userId, userUpdates);
    }

    await staff.populate('userId', 'name email phone role isActive lastLogin');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_STAFF',
      module: 'staff',
      entityType: 'Staff',
      entityId: staff._id,
      description: `Updated staff member ${staff.userId?.name} (${staff.employeeCode})`,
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
    await User.findByIdAndUpdate(staff.userId._id, { isActive: newActive });
    staff.status = newActive ? 'active' : 'inactive';
    await staff.save();
    await staff.populate('userId', 'name email phone role isActive');

    await logActivity({
      actor: req.user,
      action: newActive ? 'ACTIVATE_STAFF' : 'DEACTIVATE_STAFF',
      module: 'staff',
      entityType: 'Staff',
      entityId: staff._id,
      description: `${newActive ? 'Activated' : 'Deactivated'} staff account ${staff.userId.name}`,
    });

    ApiResponse.success(res, { staff }, `Staff account ${newActive ? 'activated' : 'deactivated'}.`);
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
    ApiResponse.success(res, { roles, allPermissions: ALL_PERMISSIONS });
  } catch (error) {
    next(error);
  }
};

const updateRolePermissions = async (req, res, next) => {
  try {
    const { permissions } = req.body;
    const role = await Role.findOneAndUpdate(
      { name: req.params.roleName },
      { permissions },
      { new: true }
    );
    if (!role) return ApiResponse.notFound(res, 'Role not found.');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_ROLE_PERMISSIONS',
      module: 'staff',
      entityType: 'Role',
      entityId: role._id,
      description: `Updated permissions for role ${role.displayName}`,
    });

    ApiResponse.success(res, { role }, `Updated permissions for ${role.displayName}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllStaff,
  createStaffMember,
  updateStaffMember,
  toggleStaffActive,
  getActivityLogs,
  getRolesMatrix,
  updateRolePermissions,
};
