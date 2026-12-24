const express = require('express');
const {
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
} = require('../controllers/superAdmin.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { uploadAvatar } = require('../middleware/upload.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/public-config', getPublicHotelConfig);

// Strictly Super Admin administrative governance
router.get('/overview', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), getAdminOverview);
router.get('/health', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), getSystemHealth);
router.get('/config', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), getAdminConfig);
router.put(
  '/hotel-info',
  protect,
  authorizePermissions(PERMISSIONS.ROLES_MANAGE),
  uploadAvatar.single('logo'),
  updateHotelInfo
);
router.put('/settings', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), updateSystemSettings);

router.get('/departments', protect, authorizePermissions(PERMISSIONS.STAFF_VIEW), getDepartments);
router.post('/departments', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), createDepartment);
router.put('/departments/:id', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), updateDepartment);
router.patch('/departments/:id/assign-staff', protect, authorizePermissions(PERMISSIONS.STAFF_MANAGE), assignStaffToDepartment);

router.get('/services', protect, authorizePermissions(PERMISSIONS.ROOMS_VIEW), getServicesCatalog);
router.post('/services', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), createServiceCatalogItem);
router.put('/services/:id', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), updateServiceCatalogItem);
router.delete('/services/:id', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), deleteServiceCatalogItem);

router.get('/audit-logs', protect, authorizePermissions(PERMISSIONS.ACTIVITY_LOGS_VIEW), getAuditLogs);
router.get('/audit-logs/export', protect, authorizePermissions(PERMISSIONS.ROLES_MANAGE), exportAuditLogs);

module.exports = router;
