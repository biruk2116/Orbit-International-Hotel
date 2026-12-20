const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Reservation = require('../models/Reservation');
const Guest = require('../models/Guest');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const {
  syncInvoiceForReservation,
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

    const updated = await addChargeToReservationInvoice(invoice.reservationId, req.body);
    await updated.populate('guestId reservationId');

    await logActivity({
      actor: req.user,
      action: 'ADD_INVOICE_CHARGE',
      module: 'billing',
      entityType: 'Invoice',
      entityId: updated._id,
      description: `Added ${req.body.type} charge ($${(req.body.quantity * req.body.unitPrice).toFixed(2)}) to ${updated.invoiceNumber}`,
    });

    ApiResponse.success(res, { invoice: updated }, 'Charge added to folio.');
  } catch (error) {
    next(error);
  }
};

const applyDiscount = async (req, res, next) => {
  try {
    const { discountAmount } = req.body;
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return ApiResponse.notFound(res, 'Invoice not found.');

    invoice.discountAmount = Math.max(0, Number(discountAmount) || 0);
    const updated = await recalculateInvoiceTotals(invoice);
    ApiResponse.success(res, { invoice: updated }, 'Discount updated.');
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
        { $match: { status: 'completed', paidAt: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', paidAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Invoice.aggregate([
        { $match: { balanceDue: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$balanceDue' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed' } },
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
  recordPayment,
  getPayments,
  downloadInvoicePdf,
  getFinancialSummary,
};
