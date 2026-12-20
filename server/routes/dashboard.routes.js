const express = require('express');
const { getDashboardOverview } = require('../controllers/dashboard.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/overview', protect, authorizePermissions(PERMISSIONS.DASHBOARD_VIEW), getDashboardOverview);

module.exports = router;
