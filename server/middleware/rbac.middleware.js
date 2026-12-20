const { ROLE_PERMISSIONS, ROLES } = require('../config/roles');
const Role = require('../models/Role');
const ApiResponse = require('../utils/ApiResponse');

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return ApiResponse.unauthorized(res, 'Authentication required.');
  }
  if (!allowedRoles.includes(req.user.role)) {
    return ApiResponse.forbidden(
      res,
      `Access denied for role '${req.user.role}'.`
    );
  }
  next();
};

const authorizePermissions = (...requiredPermissions) => async (req, res, next) => {
  try {
    if (!req.user) {
      return ApiResponse.unauthorized(res, 'Authentication required.');
    }
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    let granted = ROLE_PERMISSIONS[req.user.role] || [];
    const roleDoc = await Role.findOne({ name: req.user.role }).lean();
    if (roleDoc && Array.isArray(roleDoc.permissions)) {
      granted = roleDoc.permissions;
    }

    const hasAll = requiredPermissions.every((perm) => granted.includes(perm));
    if (!hasAll) {
      return ApiResponse.forbidden(res, 'You do not have permission to perform this action.');
    }
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { authorizeRoles, authorizePermissions };
