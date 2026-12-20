const express = require('express');
const { sendContactMessage, getAllMessages, updateMessageStatus } = require('../controllers/contact.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/rbac.middleware');
const { ROLES } = require('../config/roles');

const router = express.Router();

router.post('/', sendContactMessage);
router.get('/', protect, authorizeRoles(ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST), getAllMessages);
router.patch('/:id', protect, authorizeRoles(ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST), updateMessageStatus);

module.exports = router;
