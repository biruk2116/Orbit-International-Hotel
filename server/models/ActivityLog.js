const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    actorName: { type: String, default: 'System' },
    actorRole: { type: String, default: 'system' },
    action: { type: String, required: true },
    module: {
      type: String,
      enum: [
        'auth',
        'rooms',
        'reservations',
        'reception',
        'housekeeping',
        'maintenance',
        'restaurant',
        'billing',
        'staff',
        'guests',
        'services',
        'reviews',
        'reports',
        'policies',
        'shifts',
      ],
      required: true,
    },
    entityType: { type: String, default: '' },
    entityId: { type: String, default: '' },
    description: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1, module: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
