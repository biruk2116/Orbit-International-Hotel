const mongoose = require('mongoose');

const discrepancySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['cash_short', 'cash_over', 'card_mismatch', 'folio_variance', 'other'],
      required: true,
    },
    expectedAmount: { type: Number, default: 0 },
    actualAmount: { type: Number, default: 0 },
    variance: { type: Number, default: 0 },
    description: { type: String, required: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolved: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const unresolvedIssueSchema = new mongoose.Schema(
  {
    category: { type: String, default: 'front_desk' },
    reference: { type: String, default: '' },
    summary: { type: String, required: true },
    assignedDepartment: { type: String, default: 'front_desk' },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    handedOverTo: { type: String, default: '' },
    resolved: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const shiftReportSchema = new mongoose.Schema(
  {
    shiftNumber: { type: String, required: true, unique: true },
    shiftDate: { type: Date, required: true, default: Date.now },
    shiftName: {
      type: String,
      enum: ['morning', 'afternoon', 'night'],
      default: 'morning',
    },
    checklist: {
      arrivalsReviewed: { type: Boolean, default: false },
      departuresReviewed: { type: Boolean, default: false },
      roomReadinessReviewed: { type: Boolean, default: false },
      unresolvedRequestsReviewed: { type: Boolean, default: false },
      cashDrawerCounted: { type: Boolean, default: false },
      reconciliationCompleted: { type: Boolean, default: false },
    },
    discrepancies: { type: [discrepancySchema], default: [] },
    unresolvedIssues: { type: [unresolvedIssueSchema], default: [] },
    reconciliationSnapshot: {
      roomRevenue: { type: Number, default: 0 },
      restaurantRevenue: { type: Number, default: 0 },
      serviceRevenue: { type: Number, default: 0 },
      paymentsCollected: { type: Number, default: 0 },
      refundsIssued: { type: Number, default: 0 },
      totalDiscrepancy: { type: Number, default: 0 },
      occupiedRooms: { type: Number, default: 0 },
      salableRooms: { type: Number, default: 0 },
      occupancyRate: { type: Number, default: 0 },
      unpaidBalances: { type: Number, default: 0 },
    },
    handoverNotes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['open', 'handed_over', 'reconciled'],
      default: 'open',
    },
    preparedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    acknowledgedAt: { type: Date },
  },
  { timestamps: true }
);

shiftReportSchema.index({ shiftDate: -1, shiftName: 1 });

module.exports = mongoose.model('ShiftReport', shiftReportSchema);
