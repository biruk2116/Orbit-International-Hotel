const express = require('express');
const {
  getCurrentReconciliation,
  getShiftReports,
  createShiftReport,
  addDiscrepancy,
  submitHandover,
  reconcileShift,
} = require('../controllers/shift.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.use(protect, authorizePermissions(PERMISSIONS.SHIFT_MANAGE));

router.get('/reconciliation', getCurrentReconciliation);
router.get('/', getShiftReports);
router.post('/', createShiftReport);
router.post('/:id/discrepancies', addDiscrepancy);
router.post('/:id/handover', submitHandover);
router.patch('/:id/reconcile', authorizePermissions(PERMISSIONS.EXCEPTIONS_APPROVE), reconcileShift);

module.exports = router;
