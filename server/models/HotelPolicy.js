const mongoose = require('mongoose');

const hotelPolicySchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    taxRate: {
      type: Number,
      default: 0.12,
      min: 0,
      max: 0.5,
    },
    serviceFeeType: {
      type: String,
      enum: ['percentage', 'flat_per_night', 'flat_per_stay'],
      default: 'percentage',
    },
    serviceFeeValue: {
      type: Number,
      default: 0.05,
      min: 0,
    },
    cancellationFeePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    freeCancellationHours: {
      type: Number,
      default: 24,
      min: 0,
    },
    noShowFeeNights: {
      type: Number,
      default: 1,
      min: 0,
    },
    requireIdVerificationAtCheckIn: {
      type: Boolean,
      default: true,
    },
    requireReadyRoomForCheckIn: {
      type: Boolean,
      default: true,
    },
    blockUnpaidCheckout: {
      type: Boolean,
      default: true,
    },
    allowUnpaidCheckoutWithManagerApproval: {
      type: Boolean,
      default: true,
    },
    maxReceptionDiscountPercent: {
      type: Number,
      default: 15,
      min: 0,
      max: 100,
    },
    maxReceptionRefundAmount: {
      type: Number,
      default: 100,
      min: 0,
    },
    checkInTime: {
      type: String,
      default: '14:00',
    },
    checkOutTime: {
      type: String,
      default: '11:00',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HotelPolicy', hotelPolicySchema);
