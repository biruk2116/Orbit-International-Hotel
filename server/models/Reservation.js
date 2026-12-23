const mongoose = require('mongoose');
const { RESERVATION_STATUSES, PAYMENT_STATUSES, PAYMENT_ARRANGEMENTS } = require('../utils/constants');

const historyEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reservationSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guest',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomCategory',
      required: true,
    },
    checkIn: {
      type: Date,
      required: true,
    },
    checkOut: {
      type: Date,
      required: true,
    },
    nights: {
      type: Number,
      required: true,
      min: 1,
    },
    adults: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    children: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratePerNight: {
      type: Number,
      required: true,
      min: 0,
    },
    roomCharges: {
      type: Number,
      required: true,
      min: 0,
    },
    feesAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxAmount: {
      type: Number,
      default: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'unpaid',
    },
    paymentArrangement: {
      type: String,
      enum: PAYMENT_ARRANGEMENTS,
      default: 'pay_at_checkin',
    },
    idVerification: {
      verified: { type: Boolean, default: false },
      idType: { type: String, default: 'passport' },
      idNumber: { type: String, default: '' },
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      verifiedAt: { type: Date },
      notes: { type: String, default: '' },
    },
    source: {
      type: String,
      enum: ['online', 'walk_in', 'phone', 'corporate'],
      default: 'online',
    },
    specialRequests: {
      type: String,
      default: '',
    },
    checkedInAt: { type: Date },
    checkedOutAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },
    modificationReason: { type: String, default: '' },
    lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedExceptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExceptionApproval' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

reservationSchema.index({ roomId: 1, checkIn: 1, checkOut: 1, status: 1 });
reservationSchema.index({ guestId: 1, createdAt: -1 });

module.exports = mongoose.model('Reservation', reservationSchema);
