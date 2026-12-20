const express = require('express');
const {
  getMaintenanceRequests,
  createMaintenanceRequest,
  updateMaintenanceRequest,
} = require('../controllers/maintenance.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { maintenanceSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', protect, authorizePermissions(PERMISSIONS.MAINTENANCE_VIEW), getMaintenanceRequests);
router.post('/', protect, authorizePermissions(PERMISSIONS.MAINTENANCE_REPORT), validate(maintenanceSchema), createMaintenanceRequest);
router.patch('/:id', protect, authorizePermissions(PERMISSIONS.MAINTENANCE_MANAGE), updateMaintenanceRequest);

module.exports = router;
