const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Reservation = require('../models/Reservation');
const Guest = require('../models/Guest');
const ExceptionApproval = require('../models/ExceptionApproval');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { getHotelPolicy } = require('../services/policy.service');
const {
  recalculateInvoiceTotals,
  addChargeToReservationInvoice,
  generateUniqueNumber,
} = require('../services/billing.service');
const { buildInvoicePDF } = require('../services/pdf.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getInvoices = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 15 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    if (req.user.role === ROLES.GUEST) {
      const guest = await Guest.findOne({ userId: req.user._id });
      if (!guest) return ApiResponse.paginated(res, [], 0, 1, 15);
      filter.guestId = guest._id;
    }

    if (search) {
      const guests = await Guest.find({
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ],
      }).distinct('_id');
      filter.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { guestId: { $in: guests } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 15;
    const total = await Invoice.countDocuments(filter);

    const invoices = await Invoice.find(filter)
      .populate('guestId', 'firstName lastName email phone vipStatus')
      .populate({
        path: 'reservationId',
        select: 'bookingRef checkIn checkOut nights status roomId',
        populate: { path: 'roomId', select: 'roomNumber' },
      })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, invoices, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('guestId')
      .populate('lineItems.addedBy', 'name role')
      .populate({
        path: 'reservationId',
        populate: [{ path: 'roomId' }, { path: 'categoryId' }],
      });
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    if (req.user.role === ROLES.GUEST) {
      const guest = await Guest.findOne({ userId: req.user._id });
      if (!guest || invoice.guestId._id.toString() !== guest._id.toString()) {
        return ApiResponse.forbidden(res, 'Access denied.');
      }
    }

    const payments = await Payment.find({ invoiceId: invoice._id })
      .populate('recordedBy', 'name')
      .populate('approvedBy', 'name')
      .sort({ paidAt: -1 });

    ApiResponse.success(res, { invoice, payments });
  } catch (error) {
    next(error);
  }
};

const addCharge = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    const updated = await addChargeToReservationInvoice(invoice.reservationId, {
      ...req.body,
      sourceModule: req.body.sourceModule || 'manual_folio',
      addedBy: req.user._id,
    });
    await updated.populate('guestId reservationId');

    await logActivity({
      actor: req.user,
      action: 'ADD_INVOICE_CHARGE',
      module: 'billing',
      entityType: 'Invoice',
      entityId: updated._id,
      description: `Added ${req.body.type} charge ($${(req.body.quantity * req.body.unitPrice).toFixed(2)}) to ${updated.invoiceNumber}`,
    });

    ApiResponse.success(res, { invoice: updated }, 'Charge posted to folio.');
  } catch (error) {
    next(error);
  }
};

const applyDiscount = async (req, res, next) => {
  try {
    const { discountAmount, reason } = req.body;
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    const requested = Math.max(0, Number(discountAmount) || 0);
    const policy = await getHotelPolicy();
    const base = invoice.subtotal || 1;
    const pct = (requested / base) * 100;

    if (req.user.role === ROLES.RECEPTIONIST && pct > policy.maxReceptionDiscountPercent) {
      const approved = await ExceptionApproval.findOne({
        invoiceId: invoice._id,
        type: 'discount_override',
        status: 'approved',
      });
      if (!approved) {
        return ApiResponse.forbidden(
          res,
          `Discount (${pct.toFixed(1)}%) exceeds receptionist authority (${policy.maxReceptionDiscountPercent}%). Request Hotel Manager exception approval.`
        );
      }
    }

    invoice.discountAmount = requested;
    if (reason) invoice.notes = reason;
    const updated = await recalculateInvoiceTotals(invoice);

    await logActivity({
      actor: req.user,
      action: 'APPLY_DISCOUNT',
      module: 'billing',
      entityType: 'Invoice',
      entityId: updated._id,
      description: `Applied $${requested.toFixed(2)} discount on ${updated.invoiceNumber}${reason ? ` (${reason})` : ''}`,
    });

    ApiResponse.success(res, { invoice: updated }, 'Discount updated.');
  } catch (error) {
    next(error);
  }
};

const disputeLineItem = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason || reason.trim().length < 3) {
      return ApiResponse.error(res, 'Please enter a reason for flagging this disputed charge.');
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    const item = invoice.lineItems.id(req.params.itemId);
    if (!item) return ApiResponse.notFound(res, 'Line item not found on folio.');

    item.isDisputed = true;
    item.disputeReason = reason.trim();
    item.disputeStatus = 'open';
    await invoice.save();

    await createNotification({
      recipientRoles: [ROLES.HOTEL_MANAGER, ROLES.SUPER_ADMIN],
      type: 'system',
      title: `Disputed Charge Flagged: ${invoice.invoiceNumber}`,
      message: `${req.user.name} flagged "${item.description}" ($${item.amount.toFixed(2)}): ${reason.trim()}`,
      link: '/portal/billing',
    });

    await logActivity({
      actor: req.user,
      action: 'DISPUTE_CHARGE',
      module: 'billing',
      entityType: 'Invoice',
      entityId: invoice._id,
      description: `Flagged disputed charge on ${invoice.invoiceNumber}: ${item.description} (${reason.trim()})`,
    });

    ApiResponse.success(res, { invoice }, 'Charge flagged for manager dispute review.');
  } catch (error) {
    next(error);
  }
};

const resolveDispute = async (req, res, next) => {
  try {
    const { resolution, adjustedAmount } = req.body;
    if (!['resolved_kept', 'resolved_adjusted'].includes(resolution)) {
      return ApiResponse.error(res, 'Resolution must be resolved_kept or resolved_adjusted.');
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    const item = invoice.lineItems.id(req.params.itemId);
    if (!item) return ApiResponse.notFound(res, 'Line item not found.');

    if (resolution === 'resolved_adjusted') {
      const nextAmt = Math.max(0, Number(adjustedAmount) || 0);
      item.amount = Number(nextAmt.toFixed(2));
      item.unitPrice = Number((nextAmt / (item.quantity || 1)).toFixed(2));
    }
    item.isDisputed = false;
    item.disputeStatus = resolution;

    const updated = await recalculateInvoiceTotals(invoice);

    await logActivity({
      actor: req.user,
      action: 'RESOLVE_DISPUTE',
      module: 'billing',
      entityType: 'Invoice',
      entityId: updated._id,
      description: `Resolved disputed charge on ${updated.invoiceNumber} (${resolution})`,
    });

    ApiResponse.success(res, { invoice: updated }, 'Dispute resolved and folio recalculated.');
  } catch (error) {
    next(error);
  }
};

const recordPayment = async (req, res, next) => {
  try {
    const { invoiceId, amount, method, referenceCode, notes } = req.body;
    const invoice = await Invoice.findById(invoiceId).populate('guestId reservationId');
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    if (amount > invoice.balanceDue + 0.01) {
      return ApiResponse.error(res, `Payment exceeds remaining balance due ($${invoice.balanceDue.toFixed(2)}).`);
    }

    const payment = await Payment.create({
      receiptNumber: generateUniqueNumber('RCT'),
      invoiceId: invoice._id,
      reservationId: invoice.reservationId._id,
      guestId: invoice.guestId._id,
      transactionType: 'payment',
      amount: Number(amount),
      method,
      referenceCode: referenceCode || '',
      notes: notes || '',
      recordedBy: req.user._id,
      paidAt: new Date(),
    });

    const updatedInvoice = await recalculateInvoiceTotals(invoice);

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
      type: 'payment_confirmation',
      title: `Payment Received: $${Number(amount).toFixed(2)}`,
      message: `${payment.receiptNumber} via ${method.replace('_', ' ')} for ${invoice.invoiceNumber}.`,
      link: '/portal/billing',
    });

    await logActivity({
      actor: req.user,
      action: 'RECORD_PAYMENT',
      module: 'billing',
      entityType: 'Payment',
      entityId: payment._id,
      description: `Recorded $${Number(amount).toFixed(2)} (${method}) on ${invoice.invoiceNumber}`,
    });

    ApiResponse.created(res, { payment, invoice: updatedInvoice }, `Payment recorded (${payment.receiptNumber}).`);
  } catch (error) {
    next(error);
  }
};

const recordRefund = async (req, res, next) => {
  try {
    const { invoiceId, amount, method = 'card', refundReason } = req.body;
    if (!refundReason || refundReason.trim().length < 4) {
      return ApiResponse.error(res, 'Refund reason is required.');
    }

    const invoice = await Invoice.findById(invoiceId).populate('guestId reservationId');
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    const safeAmount = Number(amount);
    if (!safeAmount || safeAmount <= 0 || safeAmount > invoice.paidAmount + 0.01) {
      return ApiResponse.error(res, `Refund must be between $0.01 and net paid amount ($${invoice.paidAmount.toFixed(2)}).`);
    }

    const policy = await getHotelPolicy();
    if (req.user.role === ROLES.RECEPTIONIST && safeAmount > policy.maxReceptionRefundAmount) {
      const approved = await ExceptionApproval.findOne({
        invoiceId: invoice._id,
        type: 'refund',
        status: 'approved',
      });
      if (!approved) {
        return ApiResponse.forbidden(
          res,
          `Refund ($${safeAmount.toFixed(2)}) exceeds receptionist limit ($${policy.maxReceptionRefundAmount}). Request Hotel Manager approval.`
        );
      }
    }

    const refund = await Payment.create({
      receiptNumber: generateUniqueNumber('RFD'),
      invoiceId: invoice._id,
      reservationId: invoice.reservationId._id,
      guestId: invoice.guestId._id,
      transactionType: 'refund',
      amount: safeAmount,
      method,
      refundReason: refundReason.trim(),
      notes: `Refund: ${refundReason.trim()}`,
      approvedBy: [ROLES.HOTEL_MANAGER, ROLES.SUPER_ADMIN].includes(req.user.role) ? req.user._id : null,
      recordedBy: req.user._id,
      paidAt: new Date(),
    });

    const updatedInvoice = await recalculateInvoiceTotals(invoice);

    await logActivity({
      actor: req.user,
      action: 'RECORD_REFUND',
      module: 'billing',
      entityType: 'Payment',
      entityId: refund._id,
      description: `Issued refund of $${safeAmount.toFixed(2)} on ${invoice.invoiceNumber}: ${refundReason.trim()}`,
    });

    ApiResponse.created(res, { payment: refund, invoice: updatedInvoice }, `Refund recorded (${refund.receiptNumber}).`);
  } catch (error) {
    next(error);
  }
};

const getPayments = async (req, res, next) => {
  try {
    const { method, startDate, endDate, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (method) filter.method = method;
    if (startDate || endDate) {
      filter.paidAt = {};
      if (startDate) filter.paidAt.$gte = new Date(startDate);
      if (endDate) filter.paidAt.$lte = new Date(endDate);
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = await Payment.countDocuments(filter);

    const payments = await Payment.find(filter)
      .populate('guestId', 'firstName lastName email')
      .populate('invoiceId', 'invoiceNumber')
      .populate('reservationId', 'bookingRef')
      .populate('recordedBy', 'name')
      .sort({ paidAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, payments, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const downloadInvoicePdf = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('guestId')
      .populate({
        path: 'reservationId',
        populate: [{ path: 'roomId' }, { path: 'categoryId' }],
      });
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    if (req.user.role === ROLES.GUEST) {
      const guest = await Guest.findOne({ userId: req.user._id });
      if (!guest || invoice.guestId._id.toString() !== guest._id.toString()) {
        return ApiResponse.forbidden(res, 'Access denied.');
      }
    }

    const payments = await Payment.find({ invoiceId: invoice._id }).sort({ paidAt: -1 });
    const pdfBuffer = await buildInvoicePDF(invoice, invoice.reservationId, invoice.guestId, payments);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

const getFinancialSummary = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [dailyPayments, monthlyPayments, outstandingInvoices, methodBreakdown] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'completed', transactionType: { $ne: 'refund' }, paidAt: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', transactionType: { $ne: 'refund' }, paidAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Invoice.aggregate([
        { $match: { balanceDue: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$balanceDue' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', transactionType: { $ne: 'refund' } } },
        { $group: { _id: '$method', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
    ]);

    ApiResponse.success(res, {
      dailyRevenue: dailyPayments[0]?.total || 0,
      dailyTransactions: dailyPayments[0]?.count || 0,
      monthlyRevenue: monthlyPayments[0]?.total || 0,
      monthlyTransactions: monthlyPayments[0]?.count || 0,
      outstandingBalance: outstandingInvoices[0]?.total || 0,
      unpaidInvoiceCount: outstandingInvoices[0]?.count || 0,
      methodBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
