const mongoose = require('mongoose');
const { PAYMENT_STATUSES } = require('../utils/constants');

const lineItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['room', 'restaurant', 'service', 'fee', 'tax', 'discount', 'other'],
      required: true,
    },
    sourceModule: {
      type: String,
      enum: ['reservation', 'restaurant', 'service_request', 'manual_folio', 'system'],
      default: 'system',
    },
    description: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    unitPrice: { type: Number, required: true },
    amount: { type: Number, required: true },
    referenceId: { type: mongoose.Schema.Types.ObjectId },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDisputed: { type: Boolean, default: false },
    disputeReason: { type: String, default: '' },
    disputeStatus: {
      type: String,
      enum: ['none', 'open', 'resolved_kept', 'resolved_adjusted'],
      default: 'none',
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation',
      required: true,
      unique: true,
    },
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guest',
      required: true,
    },
    roomCharges: { type: Number, default: 0 },
    restaurantCharges: { type: Number, default: 0 },
    serviceCharges: { type: Number, default: 0 },
    feesAmount: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0.12 },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    balanceDue: { type: Number, default: 0 },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'unpaid',
    },
    lineItems: {
      type: [lineItemSchema],
      default: [],
    },
    notes: { type: String, default: '' },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date },
  },
  { timestamps: true }
);

invoiceSchema.index({ guestId: 1, status: 1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
