const ShiftReport = require('../models/ShiftReport');
const Room = require('../models/Room');
const Reservation = require('../models/Reservation');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const HousekeepingTask = require('../models/HousekeepingTask');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const ServiceRequest = require('../models/ServiceRequest');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const computeReconciliationSnapshot = async (targetDate = new Date()) => {
  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate);
  dayEnd.setHours(23, 59, 59, 999);

  const [
    rooms,
    arrivalsExpected,
    departuresExpected,
    openHousekeeping,
    openMaintenance,
    unresolvedRequests,
    openInvoices,
    dayPayments,
    activeInvoices,
  ] = await Promise.all([
    Room.find().lean(),
    Reservation.countDocuments({ status: { $in: ['pending', 'confirmed'] }, checkIn: { $gte: dayStart, $lte: dayEnd } }),
    Reservation.countDocuments({ status: 'checked_in', checkOut: { $gte: dayStart, $lte: dayEnd } }),
    HousekeepingTask.countDocuments({ cleaningStatus: { $in: ['dirty', 'cleaning_in_progress', 'clean'] } }),
    MaintenanceRequest.countDocuments({ status: { $in: ['open', 'assigned', 'in_progress'] } }),
    ServiceRequest.countDocuments({ status: { $in: ['new', 'open', 'assigned', 'in_progress'] } }),
    Invoice.find({ balanceDue: { $gt: 0 } }).select('balanceDue').lean(),
    Payment.find({ paidAt: { $gte: dayStart, $lte: dayEnd }, status: 'completed' }).lean(),
    Invoice.find({ updatedAt: { $gte: dayStart, $lte: dayEnd } }).select('roomCharges restaurantCharges serviceCharges').lean(),
  ]);

  let occupiedRooms = 0;
  let outOfServiceRooms = 0;
  let vacantReadyRooms = 0;
  let vacantDirtyRooms = 0;

  rooms.forEach((r) => {
    if (r.status === 'occupied') occupiedRooms += 1;
    else if (['maintenance', 'out_of_service'].includes(r.status)) outOfServiceRooms += 1;
    else if (['ready_for_guest', 'inspected'].includes(r.cleaningStatus)) vacantReadyRooms += 1;
    else vacantDirtyRooms += 1;
  });

  const salableRooms = Math.max(0, rooms.length - outOfServiceRooms);
  const occupancyRate = salableRooms > 0 ? Number(((occupiedRooms / salableRooms) * 100).toFixed(1)) : 0;

  const paymentsCollected = Number(
    dayPayments
      .filter((p) => p.transactionType !== 'refund')
      .reduce((s, p) => s + p.amount, 0)
      .toFixed(2)
  );
  const refundsIssued = Number(
    dayPayments
      .filter((p) => p.transactionType === 'refund')
      .reduce((s, p) => s + p.amount, 0)
      .toFixed(2)
  );
  const roomRevenue = Number(activeInvoices.reduce((s, i) => s + (i.roomCharges || 0), 0).toFixed(2));
  const restaurantRevenue = Number(activeInvoices.reduce((s, i) => s + (i.restaurantCharges || 0), 0).toFixed(2));
  const serviceRevenue = Number(activeInvoices.reduce((s, i) => s + (i.serviceCharges || 0), 0).toFixed(2));
  const unpaidBalances = Number(openInvoices.reduce((s, i) => s + (i.balanceDue || 0), 0).toFixed(2));

  return {
    briefing: {
      arrivalsExpected,
      departuresExpected,
      vacantReadyRooms,
      vacantDirtyRooms,
      outOfServiceRooms,
      openHousekeeping,
      openMaintenance,
      unresolvedRequests,
    },
    snapshot: {
      roomRevenue,
      restaurantRevenue,
      serviceRevenue,
      paymentsCollected,
      refundsIssued,
      totalDiscrepancy: 0,
      occupiedRooms,
      salableRooms,
      occupancyRate,
      unpaidBalances,
    },
  };
};

const getCurrentReconciliation = async (req, res, next) => {
  try {
    const targetDate = req.query.date ? new Date(req.query.date) : new Date();
    const data = await computeReconciliationSnapshot(targetDate);
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
};

const getShiftReports = async (req, res, next) => {
  try {
    const reports = await ShiftReport.find()
      .populate('preparedBy', 'name role')
      .populate('acknowledgedBy', 'name role')
      .populate('discrepancies.reportedBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(30);
    ApiResponse.success(res, { reports });
  } catch (error) {
    next(error);
  }
};

const createShiftReport = async (req, res, next) => {
  try {
    const { shiftName = 'morning', checklist = {}, discrepancies = [], unresolvedIssues = [], handoverNotes = '' } = req.body;
    const { snapshot } = await computeReconciliationSnapshot(new Date());

    const enrichedDiscrepancies = discrepancies.map((d) => {
      const exp = Number(d.expectedAmount) || 0;
      const act = Number(d.actualAmount) || 0;
      return {
        ...d,
        expectedAmount: exp,
        actualAmount: act,
        variance: Number((act - exp).toFixed(2)),
        reportedBy: req.user._id,
      };
    });

    const totalDiscrepancy = Number(
      enrichedDiscrepancies.reduce((sum, d) => sum + (d.variance || 0), 0).toFixed(2)
    );

    const report = await ShiftReport.create({
      shiftNumber: generateUniqueNumber('SHF'),
      shiftDate: new Date(),
      shiftName,
      checklist,
      discrepancies: enrichedDiscrepancies,
      unresolvedIssues,
      reconciliationSnapshot: { ...snapshot, totalDiscrepancy },
      handoverNotes,
      preparedBy: req.user._id,
      status: 'open',
    });

    await report.populate('preparedBy acknowledgedBy');

    await logActivity({
      actor: req.user,
      action: 'CREATE_SHIFT_REPORT',
      module: 'shifts',
      entityType: 'ShiftReport',
      entityId: report._id,
      description: `Opened ${shiftName} shift log ${report.shiftNumber}`,
    });

    ApiResponse.created(res, { report }, `Shift log ${report.shiftNumber} saved.`);
  } catch (error) {
    next(error);
  }
};

const addDiscrepancy = async (req, res, next) => {
  try {
    const { type, expectedAmount = 0, actualAmount = 0, description } = req.body;
    if (!description || description.trim().length < 3) {
      return ApiResponse.error(res, 'Discrepancy description is required.');
    }

    const report = await ShiftReport.findById(req.params.id);
    if (!report) return ApiResponse.notFound(res, 'Shift report not found.');

    const exp = Number(expectedAmount) || 0;
    const act = Number(actualAmount) || 0;
    report.discrepancies.push({
      type,
      expectedAmount: exp,
      actualAmount: act,
      variance: Number((act - exp).toFixed(2)),
      description: description.trim(),
      reportedBy: req.user._id,
    });
    report.reconciliationSnapshot.totalDiscrepancy = Number(
      report.discrepancies.reduce((s, d) => s + (d.variance || 0), 0).toFixed(2)
    );
    await report.save();
    await report.populate('preparedBy acknowledgedBy discrepancies.reportedBy');

    await logActivity({
      actor: req.user,
      action: 'SHIFT_DISCREPANCY',
      module: 'shifts',
      entityType: 'ShiftReport',
      entityId: report._id,
      description: `Logged ${type} discrepancy ($${(act - exp).toFixed(2)}) on ${report.shiftNumber}`,
    });

    ApiResponse.success(res, { report }, 'Payment discrepancy logged.');
  } catch (error) {
    next(error);
  }
};

const submitHandover = async (req, res, next) => {
  try {
    const { checklist, unresolvedIssues, handoverNotes } = req.body;
    const report = await ShiftReport.findById(req.params.id);
    if (!report) return ApiResponse.notFound(res, 'Shift report not found.');

    if (checklist) report.checklist = { ...report.checklist, ...checklist };
    if (unresolvedIssues) report.unresolvedIssues = unresolvedIssues;
    if (handoverNotes !== undefined) report.handoverNotes = handoverNotes;
    report.status = 'handed_over';

    const { snapshot } = await computeReconciliationSnapshot(report.shiftDate);
    const totalDiscrepancy = report.discrepancies.reduce((s, d) => s + (d.variance || 0), 0);
    report.reconciliationSnapshot = { ...snapshot, totalDiscrepancy: Number(totalDiscrepancy.toFixed(2)) };

    await report.save();
    await report.populate('preparedBy acknowledgedBy');

    await createNotification({
      recipientRoles: [ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
      type: 'system',
      title: `Shift Handover Submitted: ${report.shiftNumber}`,
      message: `${req.user.name} handed over ${report.shiftName} shift (${report.unresolvedIssues.length} unresolved item(s)).`,
      link: '/portal/shifts',
    });

    await logActivity({
      actor: req.user,
      action: 'SHIFT_HANDOVER',
      module: 'shifts',
      entityType: 'ShiftReport',
      entityId: report._id,
      description: `Handed over ${report.shiftNumber} (${report.shiftName} shift)`,
    });

    ApiResponse.success(res, { report }, `Shift ${report.shiftNumber} handed over.`);
  } catch (error) {
    next(error);
  }
};

const reconcileShift = async (req, res, next) => {
  try {
    const report = await ShiftReport.findById(req.params.id);
    if (!report) return ApiResponse.notFound(res, 'Shift report not found.');

    const { snapshot } = await computeReconciliationSnapshot(report.shiftDate);
    const totalDiscrepancy = report.discrepancies.reduce((s, d) => s + (d.variance || 0), 0);
    report.reconciliationSnapshot = { ...snapshot, totalDiscrepancy: Number(totalDiscrepancy.toFixed(2)) };
    report.checklist.reconciliationCompleted = true;
    report.status = 'reconciled';
    report.acknowledgedBy = req.user._id;
    report.acknowledgedAt = new Date();

    await report.save();
    await report.populate('preparedBy acknowledgedBy');

    await logActivity({
      actor: req.user,
      action: 'SHIFT_RECONCILE',
      module: 'shifts',
      entityType: 'ShiftReport',
      entityId: report._id,
      description: `Completed daily reconciliation for ${report.shiftNumber}`,
    });

    ApiResponse.success(res, { report }, `Daily reconciliation completed (${report.shiftNumber}).`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCurrentReconciliation,
  getShiftReports,
  createShiftReport,
  addDiscrepancy,
  submitHandover,
  reconcileShift,
};
