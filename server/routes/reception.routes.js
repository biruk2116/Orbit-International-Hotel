const express = require('express');
const { getFrontDeskOverview, assignRoom } = require('../controllers/reception.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/overview', protect, authorizePermissions(PERMISSIONS.CHECKIN_OUT), getFrontDeskOverview);
router.post('/assign-room', protect, authorizePermissions(PERMISSIONS.CHECKIN_OUT), assignRoom);

module.exports = router;
