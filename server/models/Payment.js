const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../utils/constants');

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
      required: true,
    },
    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation',
      required: true,
    },
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guest',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    referenceCode: {
      type: String,
      default: '',
      trim: true,
    },
    transactionType: {
      type: String,
      enum: ['payment', 'refund'],
      default: 'payment',
    },
    status: {
      type: String,
      enum: ['completed', 'pending', 'refunded', 'failed'],
      default: 'completed',
    },
    notes: {
      type: String,
      default: '',
    },
    refundReason: {
      type: String,
      default: '',
    },
    parentPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ paidAt: -1, method: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
