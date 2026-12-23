const mongoose = require('mongoose');
const { CLEANING_STATUSES } = require('../utils/constants');

const housekeepingTaskSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    taskType: {
      type: String,
      enum: ['checkout_clean', 'daily_refresh', 'deep_clean', 'turndown', 'inspection'],
      default: 'daily_refresh',
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
    cleaningStatus: {
      type: String,
      enum: CLEANING_STATUSES,
      default: 'dirty',
    },
    scheduledFor: {
      type: Date,
      default: Date.now,
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    inspectedAt: { type: Date },
    notes: { type: String, default: '' },
    history: {
      type: [
        {
          status: String,
          changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          reason: { type: String, default: '' },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    damagedItemsReported: {
      type: [
        {
          item: String,
          description: String,
          estimatedCost: { type: Number, default: 0 },
          reportedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

housekeepingTaskSchema.index({ roomId: 1, cleaningStatus: 1 });
housekeepingTaskSchema.index({ assignedTo: 1, scheduledFor: -1 });

module.exports = mongoose.model('HousekeepingTask', housekeepingTaskSchema);
