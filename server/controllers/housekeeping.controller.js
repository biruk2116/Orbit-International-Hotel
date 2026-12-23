const HousekeepingTask = require('../models/HousekeepingTask');
const Room = require('../models/Room');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');
const { generateUniqueNumber } = require('../services/billing.service');

const getTasks = async (req, res, next) => {
  try {
    const { cleaningStatus, assignedTo, priority, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (cleaningStatus) filter.cleaningStatus = cleaningStatus;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (req.user.role === ROLES.HOUSEKEEPING && req.query.mine === 'true') {
      filter.assignedTo = req.user._id;
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = await HousekeepingTask.countDocuments(filter);

    const tasks = await HousekeepingTask.find(filter)
      .populate({ path: 'roomId', populate: { path: 'categoryId', select: 'name' } })
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, tasks, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { roomId, assignedTo, taskType, priority, cleaningStatus, scheduledFor, notes } = req.body;
    const room = await Room.findById(roomId);
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    const initialStatus = cleaningStatus || room.cleaningStatus;
    const task = await HousekeepingTask.create({
      roomId,
      assignedTo: assignedTo || null,
      assignedBy: req.user._id,
      taskType,
      priority,
      cleaningStatus: initialStatus,
      scheduledFor,
      notes,
      history: [
        {
          status: initialStatus,
          changedBy: req.user._id,
          reason: notes || `Task created (${taskType})`,
        },
      ],
    });

    if (cleaningStatus && cleaningStatus !== room.cleaningStatus) {
      room.statusHistory.push({
        previousStatus: room.status,
        newStatus: room.status,
        previousCleaningStatus: room.cleaningStatus,
        newCleaningStatus: cleaningStatus,
        reason: `Housekeeping task queued (${taskType})`,
        changedBy: req.user._id,
      });
      room.cleaningStatus = cleaningStatus;
      await room.save();
    }

    await task.populate([
      { path: 'roomId', populate: { path: 'categoryId', select: 'name' } },
      { path: 'assignedTo', select: 'name email' },
    ]);

    if (assignedTo) {
      await createNotification({
        recipientUserId: assignedTo,
        type: 'housekeeping_assignment',
        title: `Housekeeping Assigned: Room ${room.roomNumber}`,
        message: `Task (${taskType.replace('_', ' ')}) assigned with ${priority} priority.`,
        link: '/portal/housekeeping',
      });
    } else {
      await createNotification({
        recipientRoles: [ROLES.HOUSEKEEPING],
        type: 'housekeeping_assignment',
        title: `New Housekeeping Task: Room ${room.roomNumber}`,
        message: `${taskType.replace('_', ' ')} queued for Room ${room.roomNumber}.`,
        link: '/portal/housekeeping',
      });
    }

    await logActivity({
      actor: req.user,
      action: 'CREATE_HOUSEKEEPING_TASK',
      module: 'housekeeping',
      entityType: 'HousekeepingTask',
      entityId: task._id,
      description: `Created ${taskType} task for Room ${room.roomNumber}`,
    });

    ApiResponse.created(res, { task }, 'Housekeeping task created.');
  } catch (error) {
    next(error);
  }
};

const updateTaskStatus = async (req, res, next) => {
  try {
    const { cleaningStatus, assignedTo, notes, reason, damagedItem } = req.body;
    const task = await HousekeepingTask.findById(req.params.id).populate('roomId');
    if (!task) return ApiResponse.notFound(res, 'Housekeeping task not found.');

    const room = await Room.findById(task.roomId._id);

    if (cleaningStatus) {
      if (
        ['inspected', 'ready_for_guest'].includes(cleaningStatus) &&
        room &&
        ['maintenance', 'out_of_service'].includes(room.status)
      ) {
        return ApiResponse.error(
          res,
          `Room ${room.roomNumber} is currently ${room.status.replace(/_/g, ' ')}. Resolve maintenance and return it to service before marking ready for guests.`
        );
      }

      if (cleaningStatus === 'ready_for_guest') {
        const openCritical = await MaintenanceRequest.countDocuments({
          roomId: task.roomId._id,
          status: { $in: ['open', 'assigned', 'in_progress'] },
          severity: 'critical',
        });
        if (openCritical > 0) {
          return ApiResponse.error(
            res,
            `Room ${task.roomId.roomNumber} has an open critical maintenance ticket and cannot be marked ready.`
          );
        }
      }

      const prevCleaning = task.cleaningStatus;
      task.cleaningStatus = cleaningStatus;
      if (cleaningStatus === 'cleaning_in_progress' && !task.startedAt) {
        task.startedAt = new Date();
      }
      if (['clean', 'inspected', 'ready_for_guest'].includes(cleaningStatus)) {
        task.completedAt = task.completedAt || new Date();
      }
      if (['inspected', 'ready_for_guest'].includes(cleaningStatus)) {
        task.inspectedAt = new Date();
      }

      task.history.push({
        status: cleaningStatus,
        changedBy: req.user._id,
        reason: reason || `Moved from ${prevCleaning} to ${cleaningStatus}`,
      });

      if (room) {
        room.statusHistory.push({
          previousStatus: room.status,
          newStatus: room.status,
          previousCleaningStatus: room.cleaningStatus,
          newCleaningStatus: cleaningStatus,
          reason: reason || `Housekeeping step: ${cleaningStatus.replace(/_/g, ' ')}`,
          changedBy: req.user._id,
        });
        room.cleaningStatus = cleaningStatus;
        if (cleaningStatus === 'ready_for_guest') room.lastCleanedAt = new Date();
        if (['inspected', 'ready_for_guest'].includes(cleaningStatus)) room.lastInspectedBy = req.user._id;
        await room.save();
      }
    }

    if (assignedTo !== undefined) task.assignedTo = assignedTo || null;
    if (notes !== undefined) task.notes = notes;

    if (damagedItem && damagedItem.item) {
      task.damagedItemsReported.push({
        item: damagedItem.item,
        description: damagedItem.description || '',
        estimatedCost: Number(damagedItem.estimatedCost) || 0,
      });

      await MaintenanceRequest.create({
        ticketNumber: generateUniqueNumber('MNT'),
        roomId: task.roomId._id,
        title: `Damaged Item: ${damagedItem.item}`,
        description: damagedItem.description || `Reported during housekeeping in Room ${task.roomId.roomNumber}`,
        category: 'furniture',
        severity: 'medium',
        reportedBy: req.user._id,
        estimatedCost: Number(damagedItem.estimatedCost) || 0,
      });

      await createNotification({
        recipientRoles: [ROLES.HOTEL_MANAGER, ROLES.SUPER_ADMIN, ROLES.RECEPTIONIST],
        type: 'maintenance_report',
        title: `Damage Reported in Room ${task.roomId.roomNumber}`,
        message: `${damagedItem.item}: ${damagedItem.description || 'Reported by housekeeping'}`,
        link: '/portal/maintenance',
      });
    }

    await task.save();
    await task.populate([
      { path: 'roomId', populate: { path: 'categoryId', select: 'name' } },
      { path: 'assignedTo', select: 'name email' },
    ]);

    await logActivity({
      actor: req.user,
      action: 'UPDATE_HOUSEKEEPING',
      module: 'housekeeping',
      entityType: 'HousekeepingTask',
      entityId: task._id,
      description: `Room ${task.roomId?.roomNumber} cleaning status set to ${task.cleaningStatus}`,
    });

    ApiResponse.success(res, { task }, `Room ${task.roomId?.roomNumber} marked as ${task.cleaningStatus.replace(/_/g, ' ')}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, createTask, updateTaskStatus };
