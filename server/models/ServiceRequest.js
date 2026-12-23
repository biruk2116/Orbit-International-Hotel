const mongoose = require('mongoose');
const { SERVICE_REQUEST_TYPES, SERVICE_REQUEST_STATUSES, DEPARTMENTS } = require('../utils/constants');

const serviceRequestSchema = new mongoose.Schema(
  {
    requestNumber: {
      type: String,
      required: true,
      unique: true,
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
    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation',
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
    },
    type: {
      type: String,
      enum: SERVICE_REQUEST_TYPES,
      default: 'concierge',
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
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
    chargeAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    billedToInvoice: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: SERVICE_REQUEST_STATUSES,
      default: 'new',
    },
    department: {
      type: String,
      enum: DEPARTMENTS,
      default: 'concierge',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancelledReason: { type: String, default: '' },
    staffNotes: { type: String, default: '' },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);
