const express = require('express');
const {
  getInvoices,
  getInvoiceById,
  addCharge,
  applyDiscount,
  disputeLineItem,
  resolveDispute,
  recordPayment,
  recordRefund,
  getPayments,
  downloadInvoicePdf,
  getFinancialSummary,
} = require('../controllers/billing.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { paymentSchema, addInvoiceChargeSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/summary', protect, authorizePermissions(PERMISSIONS.BILLING_VIEW), getFinancialSummary);
router.get('/payments', protect, authorizePermissions(PERMISSIONS.BILLING_VIEW), getPayments);
router.post('/payments', protect, authorizePermissions(PERMISSIONS.PAYMENTS_RECORD), validate(paymentSchema), recordPayment);
router.post('/refunds', protect, authorizePermissions(PERMISSIONS.PAYMENTS_RECORD), recordRefund);

router.get('/invoices', protect, getInvoices);
router.get('/invoices/:id', protect, getInvoiceById);
router.get('/invoices/:id/pdf', protect, downloadInvoicePdf);
router.post('/invoices/:id/charges', protect, authorizePermissions(PERMISSIONS.BILLING_MANAGE), validate(addInvoiceChargeSchema), addCharge);
router.patch('/invoices/:id/discount', protect, authorizePermissions(PERMISSIONS.BILLING_MANAGE), applyDiscount);
router.patch('/invoices/:id/items/:itemId/dispute', protect, authorizePermissions(PERMISSIONS.BILLING_MANAGE), disputeLineItem);
router.patch('/invoices/:id/items/:itemId/resolve-dispute', protect, authorizePermissions(PERMISSIONS.EXCEPTIONS_APPROVE), resolveDispute);

module.exports = router;
