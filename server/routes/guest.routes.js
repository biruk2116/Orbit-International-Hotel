const express = require('express');
const {
  getGuests,
  getGuestById,
  createGuest,
  updateGuest,
  getMyProfile,
  updateMyProfile,
} = require('../controllers/guest.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/me/profile', protect, getMyProfile);
router.put('/me/profile', protect, updateMyProfile);

router.get('/', protect, authorizePermissions(PERMISSIONS.GUESTS_VIEW), getGuests);
router.post('/', protect, authorizePermissions(PERMISSIONS.GUESTS_MANAGE), createGuest);
router.get('/:id', protect, authorizePermissions(PERMISSIONS.GUESTS_VIEW), getGuestById);
router.put('/:id', protect, authorizePermissions(PERMISSIONS.GUESTS_MANAGE), updateGuest);

module.exports = router;
