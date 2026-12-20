const MaintenanceRequest = require('../models/MaintenanceRequest');
const Room = require('../models/Room');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getMaintenanceRequests = async (req, res, next) => {
  try {
    const { status, severity, roomId, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (roomId) filter.roomId = roomId;

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = await MaintenanceRequest.countDocuments(filter);

    const requests = await MaintenanceRequest.find(filter)
      .populate({ path: 'roomId', populate: { path: 'categoryId', select: 'name' } })
      .populate('reportedBy', 'name role')
      .populate('assignedTo', 'name role')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, requests, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const createMaintenanceRequest = async (req, res, next) => {
  try {
    const { roomId, title, description, category, severity, assignedTo, estimatedCost, putRoomUnderMaintenance } = req.body;
    const room = await Room.findById(roomId);
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    const ticket = await MaintenanceRequest.create({
      ticketNumber: generateUniqueNumber('MNT'),
      roomId,
      title,
      description,
      category,
      severity,
      reportedBy: req.user._id,
      assignedTo: assignedTo || null,
      estimatedCost: estimatedCost || 0,
    });

    if (putRoomUnderMaintenance || severity === 'critical') {
      room.status = 'maintenance';
      room.maintenanceNotes = title;
      await room.save();
    }

    await ticket.populate('roomId reportedBy assignedTo');

    await createNotification({
      recipientRoles: [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST],
      type: 'maintenance_report',
      title: `Maintenance Issue (${severity.toUpperCase()}): Room ${room.roomNumber}`,
      message: `${title} — reported by ${req.user.name}.`,
      link: '/portal/maintenance',
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_MAINTENANCE',
      module: 'maintenance',
      entityType: 'MaintenanceRequest',
      entityId: ticket._id,
      description: `Reported maintenance issue ${ticket.ticketNumber} for Room ${room.roomNumber}: ${title}`,
    });

    ApiResponse.created(res, { request: ticket }, `Maintenance ticket ${ticket.ticketNumber} created.`);
  } catch (error) {
    next(error);
  }
};

const updateMaintenanceRequest = async (req, res, next) => {
  try {
    const { status, assignedTo, resolutionNotes, estimatedCost } = req.body;
    const ticket = await MaintenanceRequest.findById(req.params.id).populate('roomId');
    if (!ticket) return ApiResponse.notFound(res, 'Maintenance request not found.');

    if (status) {
      ticket.status = status;
      if (['resolved', 'closed'].includes(status)) {
        ticket.resolvedAt = new Date();
        // Restore room to available if no other open critical tickets keep it in maintenance
        const otherOpen = await MaintenanceRequest.countDocuments({
          roomId: ticket.roomId._id,
          _id: { $ne: ticket._id },
          status: { $in: ['open', 'in_progress'] },
          severity: 'critical',
        });
        if (otherOpen === 0 && ticket.roomId.status === 'maintenance') {
          await Room.findByIdAndUpdate(ticket.roomId._id, { status: 'available', maintenanceNotes: '' });
        }
      }
    }
    if (assignedTo !== undefined) ticket.assignedTo = assignedTo || null;
    if (resolutionNotes !== undefined) ticket.resolutionNotes = resolutionNotes;
    if (estimatedCost !== undefined) ticket.estimatedCost = estimatedCost;

    await ticket.save();
    await ticket.populate('roomId reportedBy assignedTo');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_MAINTENANCE',
      module: 'maintenance',
      entityType: 'MaintenanceRequest',
      entityId: ticket._id,
      description: `Updated maintenance ticket ${ticket.ticketNumber} (${ticket.status})`,
    });

    ApiResponse.success(res, { request: ticket }, 'Maintenance ticket updated.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getMaintenanceRequests, createMaintenanceRequest, updateMaintenanceRequest };
