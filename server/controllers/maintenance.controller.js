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
      .populate('returnedToServiceBy', 'name role')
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
    const { roomId, title, description, category, severity, assignedTo, estimatedCost, putRoomUnderMaintenance, putRoomOutOfService } = req.body;
    const room = await Room.findById(roomId);
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    const blockRoom = Boolean(putRoomUnderMaintenance || putRoomOutOfService || severity === 'critical');

    const ticket = await MaintenanceRequest.create({
      ticketNumber: generateUniqueNumber('MNT'),
      roomId,
      title,
      description,
      category,
      severity,
      status: assignedTo ? 'assigned' : 'open',
      reportedBy: req.user._id,
      assignedTo: assignedTo || null,
      estimatedCost: estimatedCost || 0,
      putRoomOutOfService: blockRoom,
    });

    if (blockRoom) {
      const prevStatus = room.status;
      const targetStatus = putRoomOutOfService ? 'out_of_service' : 'maintenance';
      room.status = targetStatus;
      room.maintenanceNotes = title;
      room.outOfServiceReason = `${ticket.ticketNumber}: ${title}`;
      room.statusHistory.push({
        previousStatus: prevStatus,
        newStatus: targetStatus,
        previousCleaningStatus: room.cleaningStatus,
        newCleaningStatus: room.cleaningStatus,
        reason: `Maintenance ticket ${ticket.ticketNumber}: ${title}`,
        changedBy: req.user._id,
      });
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
      description: `Reported maintenance ${ticket.ticketNumber} for Room ${room.roomNumber}: ${title}`,
    });

    ApiResponse.created(res, { request: ticket }, `Maintenance ticket ${ticket.ticketNumber} created.`);
  } catch (error) {
    next(error);
  }
};

const updateMaintenanceRequest = async (req, res, next) => {
  try {
    const { status, assignedTo, resolutionNotes, estimatedCost, returnToService } = req.body;
    const ticket = await MaintenanceRequest.findById(req.params.id).populate('roomId');
    if (!ticket) return ApiResponse.notFound(res, 'Maintenance request not found.');

    if (assignedTo !== undefined) {
      ticket.assignedTo = assignedTo || null;
      if (!status && assignedTo && ticket.status === 'open') {
        ticket.status = 'assigned';
      }
    }

    if (status) {
      ticket.status = status;
      if (['resolved', 'closed'].includes(status)) {
        ticket.resolvedAt = ticket.resolvedAt || new Date();
      }
    }

    const room = await Room.findById(ticket.roomId._id);
    if (
      room &&
      ['maintenance', 'out_of_service'].includes(room.status) &&
      (returnToService || ['resolved', 'closed'].includes(status))
    ) {
      const otherBlocking = await MaintenanceRequest.countDocuments({
        roomId: room._id,
        _id: { $ne: ticket._id },
        status: { $in: ['open', 'assigned', 'in_progress'] },
        $or: [{ severity: 'critical' }, { putRoomOutOfService: true }],
      });

      if (otherBlocking === 0) {
        const prevStatus = room.status;
        room.status = 'available';
        room.maintenanceNotes = '';
        room.outOfServiceReason = '';
        room.statusHistory.push({
          previousStatus: prevStatus,
          newStatus: 'available',
          previousCleaningStatus: room.cleaningStatus,
          newCleaningStatus: room.cleaningStatus,
          reason: `Returned to service after ${ticket.ticketNumber}`,
          changedBy: req.user._id,
        });
        await room.save();
        ticket.returnedToServiceAt = new Date();
        ticket.returnedToServiceBy = req.user._id;
      }
    }

    if (resolutionNotes !== undefined) ticket.resolutionNotes = resolutionNotes;
    if (estimatedCost !== undefined) ticket.estimatedCost = estimatedCost;

    await ticket.save();
    await ticket.populate('roomId reportedBy assignedTo returnedToServiceBy');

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
