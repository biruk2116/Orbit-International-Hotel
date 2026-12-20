const ServiceRequest = require('../models/ServiceRequest');
const Reservation = require('../models/Reservation');
const Guest = require('../models/Guest');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { addChargeToReservationInvoice, generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getServiceRequests = async (req, res, next) => {
  try {
    const { status, type, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;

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
      .populate('reservationId', 'bookingRef')
      .populate('assignedTo', 'name role')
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
    const { reservationId, roomId, type, title, description, priority, chargeAmount } = req.body;
    let guest = await Guest.findOne({ userId: req.user._id });
    let reservation = reservationId ? await Reservation.findById(reservationId) : null;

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

    const request = await ServiceRequest.create({
      requestNumber: generateUniqueNumber('SRV'),
      guestId: guest._id,
      userId: req.user._id,
      reservationId: reservation?._id || null,
      roomId: roomId || reservation?.roomId || null,
      type,
      title,
      description,
      priority,
      chargeAmount: chargeAmount || 0,
    });

    await request.populate('guestId roomId reservationId');

    await createNotification({
      recipientRoles: [ROLES.RECEPTIONIST, ROLES.HOTEL_MANAGER, ROLES.HOUSEKEEPING],
      type: 'service_request',
      title: `Guest Service Request: ${title}`,
      message: `${guest.firstName} ${guest.lastName} requested ${type.replace('_', ' ')} (${priority} priority).`,
      link: '/portal/service-requests',
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_SERVICE_REQUEST',
      module: 'services',
      entityType: 'ServiceRequest',
      entityId: request._id,
      description: `Submitted service request ${request.requestNumber}: ${title}`,
    });

    ApiResponse.created(res, { request }, `Service request ${request.requestNumber} received.`);
  } catch (error) {
    next(error);
  }
};

const updateServiceRequest = async (req, res, next) => {
  try {
    const { status, assignedTo, staffNotes, chargeAmount, postToFolio } = req.body;
    const request = await ServiceRequest.findById(req.params.id);
    if (!request) return ApiResponse.notFound(res, 'Service request not found.');

    if (status) {
      request.status = status;
      if (status === 'completed') request.completedAt = new Date();
    }
    if (assignedTo !== undefined) request.assignedTo = assignedTo || null;
    if (staffNotes !== undefined) request.staffNotes = staffNotes;
    if (chargeAmount !== undefined) request.chargeAmount = Number(chargeAmount);

    if (postToFolio && request.reservationId && request.chargeAmount > 0 && !request.billedToInvoice) {
      await addChargeToReservationInvoice(request.reservationId, {
        type: 'service',
        description: `Concierge/Service: ${request.title} (${request.requestNumber})`,
        quantity: 1,
        unitPrice: request.chargeAmount,
        referenceId: request._id,
      });
      request.billedToInvoice = true;
    }

    await request.save();
    await request.populate('guestId roomId reservationId assignedTo');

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
