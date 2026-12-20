const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    recipientRoles: {
      type: [String],
      default: [],
      index: true,
    },
    type: {
      type: String,
      enum: [
        'new_reservation',
        'booking_cancelled',
        'upcoming_checkin',
        'upcoming_checkout',
        'service_request',
        'housekeeping_assignment',
        'maintenance_report',
        'restaurant_order',
        'payment_confirmation',
        'system',
      ],
      default: 'system',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    readBy: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
