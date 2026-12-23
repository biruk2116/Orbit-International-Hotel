const mongoose = require('mongoose');

const exceptionApprovalSchema = new mongoose.Schema(
  {
    requestNumber: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      enum: ['unpaid_checkout', 'discount_override', 'refund', 'charge_dispute', 'room_status_override'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation' },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
    guestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guest' },
    lineItemId: { type: mongoose.Schema.Types.ObjectId },
    requestedAmount: { type: Number, default: 0 },
    requestedPercent: { type: Number, default: 0 },
    reason: { type: String, required: true, trim: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    decisionNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

exceptionApprovalSchema.index({ status: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('ExceptionApproval', exceptionApprovalSchema);
