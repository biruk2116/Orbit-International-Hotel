const ServiceRequest = require('../models/ServiceRequest');
const Reservation = require('../models/Reservation');
const Guest = require('../models/Guest');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { addChargeToReservationInvoice, generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const resolveDepartmentForType = (type) => {
  if (['housekeeping', 'extra_amenities', 'laundry'].includes(type)) return 'housekeeping';
  if (type === 'maintenance') return 'maintenance';
  if (['airport_transfer', 'wake_up_call', 'concierge'].includes(type)) return 'concierge';
  return 'front_desk';
};

const getServiceRequests = async (req, res, next) => {
  try {
    const { status, type, department, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (department) filter.department = department;

    if (req.user.role === ROLES.GUEST) {
      const guest = await Guest.findOne({ userId: req.user._id });
      filter.$or = [{ userId: req.user._id }, ...(guest ? [{ guestId: guest._id }] : [])];
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = await ServiceRequest.countDocuments(filter);

    const requests = await ServiceRequest.find(filter)
      .populate('guestId', 'firstName lastName email phone')
      .populate('roomId', 'roomNumber')
      .populate('reservationId', 'bookingRef status')
      .populate('assignedTo', 'name role')
      .populate('assignedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, requests, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const createServiceRequest = async (req, res, next) => {
  try {
    const { reservationId, roomId, type, department, title, description, priority, chargeAmount } = req.body;
    let guest = await Guest.findOne({ userId: req.user._id });
    const reservation = reservationId ? await Reservation.findById(reservationId) : null;

    if (!guest && reservation) {
      guest = await Guest.findById(reservation.guestId);
    }
    if (!guest) {
      const parts = req.user.name.split(/\s+/);
      guest = await Guest.create({
        userId: req.user._id,
        firstName: parts[0] || req.user.name,
        lastName: parts.slice(1).join(' ') || 'Guest',
        email: req.user.email,
        phone: req.user.phone || 'N/A',
      });
    }

    const routedDepartment = department || resolveDepartmentForType(type);

    const request = await ServiceRequest.create({
      requestNumber: generateUniqueNumber('SRV'),
      guestId: guest._id,
      userId: req.user._id,
      reservationId: reservation?._id || null,
      roomId: roomId || reservation?.roomId || null,
      type,
      department: routedDepartment,
      status: 'new',
      title,
      description,
      priority,
      chargeAmount: chargeAmount || 0,
    });

    await request.populate('guestId roomId reservationId');

    const targetRoles =
      routedDepartment === 'housekeeping'
        ? [ROLES.HOUSEKEEPING, ROLES.HOTEL_MANAGER]
        : [ROLES.RECEPTIONIST, ROLES.HOTEL_MANAGER];

    await createNotification({
      recipientRoles: targetRoles,
      type: 'service_request',
      title: `[${routedDepartment.replace('_', ' ').toUpperCase()}] ${title}`,
      message: `${guest.firstName} ${guest.lastName} requested ${type.replace('_', ' ')} (${priority} priority).`,
      link: '/portal/service-requests',
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_SERVICE_REQUEST',
      module: 'services',
      entityType: 'ServiceRequest',
      entityId: request._id,
      description: `Submitted service request ${request.requestNumber} -> ${routedDepartment}: ${title}`,
    });

    ApiResponse.created(res, { request }, `Service request ${request.requestNumber} routed to ${routedDepartment.replace('_', ' ')}.`);
  } catch (error) {
    next(error);
  }
};

const updateServiceRequest = async (req, res, next) => {
  try {
    const { status, assignedTo, department, staffNotes, cancelledReason, chargeAmount, postToFolio } = req.body;
    const request = await ServiceRequest.findById(req.params.id);
    if (!request) return ApiResponse.notFound(res, 'Service request not found.');

    if (department) request.department = department;
    if (assignedTo !== undefined) {
      request.assignedTo = assignedTo || null;
      request.assignedBy = req.user._id;
      if (!status && assignedTo && ['new', 'open'].includes(request.status)) {
        request.status = 'assigned';
      }
    }
    if (status) {
      request.status = status;
      if (status === 'completed') request.completedAt = new Date();
      if (status === 'cancelled' && cancelledReason) request.cancelledReason = cancelledReason;
    }
    if (staffNotes !== undefined) request.staffNotes = staffNotes;
    if (chargeAmount !== undefined) request.chargeAmount = Number(chargeAmount);

    if (postToFolio && request.reservationId && request.chargeAmount > 0 && !request.billedToInvoice) {
      const resDoc = await Reservation.findById(request.reservationId);
      if (!resDoc || !['confirmed', 'checked_in'].includes(resDoc.status)) {
        return ApiResponse.error(res, 'Service charges can only be posted to an active confirmed or checked-in reservation.');
      }
      await addChargeToReservationInvoice(request.reservationId, {
        type: 'service',
        sourceModule: 'service_request',
        description: `Guest Service: ${request.title} (${request.requestNumber})`,
        quantity: 1,
        unitPrice: request.chargeAmount,
        referenceId: request._id,
        addedBy: req.user._id,
      });
      request.billedToInvoice = true;
    }

    await request.save();
    await request.populate('guestId roomId reservationId assignedTo assignedBy');

    if (request.userId) {
      await createNotification({
        recipientUserId: request.userId,
        type: 'service_request',
        title: `Service Request ${request.requestNumber} Updated`,
        message: `Status changed to ${request.status.replace('_', ' ')}.`,
        link: '/guest/requests',
      });
    }

    ApiResponse.success(res, { request }, 'Service request updated.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getServiceRequests, createServiceRequest, updateServiceRequest };
