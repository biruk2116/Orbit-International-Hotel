const mongoose = require('mongoose');
const { MAINTENANCE_SEVERITIES, MAINTENANCE_STATUSES } = require('../utils/constants');

const maintenanceRequestSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ['plumbing', 'electrical', 'hvac', 'furniture', 'appliance', 'structural', 'other'],
      default: 'other',
    },
    severity: {
      type: String,
      enum: MAINTENANCE_SEVERITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: MAINTENANCE_STATUSES,
      default: 'open',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    estimatedCost: { type: Number, default: 0 },
    putRoomOutOfService: { type: Boolean, default: false },
    resolutionNotes: { type: String, default: '' },
    resolvedAt: { type: Date },
    returnedToServiceAt: { type: Date },
    returnedToServiceBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);
