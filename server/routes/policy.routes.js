const express = require('express');
const {
  getPolicies,
  updatePolicies,
  getExceptions,
  createExceptionRequest,
  reviewExceptionRequest,
} = require('../controllers/policy.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', getPolicies);
router.put('/', protect, authorizePermissions(PERMISSIONS.POLICY_MANAGE), updatePolicies);

router.get('/exceptions', protect, authorizePermissions(PERMISSIONS.RESERVATIONS_VIEW), getExceptions);
router.post('/exceptions', protect, authorizePermissions(PERMISSIONS.RESERVATIONS_VIEW), createExceptionRequest);
router.patch('/exceptions/:id', protect, authorizePermissions(PERMISSIONS.EXCEPTIONS_APPROVE), reviewExceptionRequest);

module.exports = router;
