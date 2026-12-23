const mongoose = require('mongoose');
const { ROOM_STATUSES, CLEANING_STATUSES } = require('../utils/constants');

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    floor: {
      type: Number,
      required: true,
      min: 1,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomCategory',
      required: true,
    },
    priceOverride: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ROOM_STATUSES,
      default: 'available',
    },
    cleaningStatus: {
      type: String,
      enum: CLEANING_STATUSES,
      default: 'ready_for_guest',
    },
    viewType: {
      type: String,
      default: 'City Skyline View',
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      default: '',
    },
    smokingAllowed: {
      type: Boolean,
      default: false,
    },
    lastCleanedAt: {
      type: Date,
    },
    lastInspectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    maintenanceNotes: {
      type: String,
      default: '',
    },
    outOfServiceReason: {
      type: String,
      default: '',
    },
    statusHistory: {
      type: [
        {
          previousStatus: String,
          newStatus: String,
          previousCleaningStatus: String,
          newCleaningStatus: String,
          reason: { type: String, default: '' },
          changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

roomSchema.index({ status: 1, cleaningStatus: 1, categoryId: 1 });

module.exports = mongoose.model('Room', roomSchema);
