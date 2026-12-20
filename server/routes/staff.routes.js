const express = require('express');
const {
  getAllStaff,
  createStaffMember,
  updateStaffMember,
  toggleStaffActive,
  getActivityLogs,
  getRolesMatrix,
  updateRolePermissions,
} = require('../controllers/staff.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { staffCreateSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/roles', protect, authorizePermissions(PERMISSIONS.STAFF_VIEW), getRolesMatrix);
router.put('/roles/:roleName', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), updateRolePermissions);
router.get('/activity-logs', protect, authorizePermissions(PERMISSIONS.ACTIVITY_LOGS_VIEW), getActivityLogs);

router.get('/', protect, authorizePermissions(PERMISSIONS.STAFF_VIEW), getAllStaff);
router.post('/', protect, authorizePermissions(PERMISSIONS.STAFF_MANAGE), validate(staffCreateSchema), createStaffMember);
router.put('/:id', protect, authorizePermissions(PERMISSIONS.STAFF_MANAGE), updateStaffMember);
router.patch('/:id/toggle-active', protect, authorizePermissions(PERMISSIONS.STAFF_MANAGE), toggleStaffActive);

module.exports = router;
