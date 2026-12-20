const express = require('express');
const { getReport, exportReport } = require('../controllers/report.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', protect, authorizePermissions(PERMISSIONS.REPORTS_VIEW), getReport);
router.get('/export', protect, authorizePermissions(PERMISSIONS.REPORTS_EXPORT), exportReport);

module.exports = router;
