const HotelPolicy = require('../models/HotelPolicy');
const ExceptionApproval = require('../models/ExceptionApproval');
const Reservation = require('../models/Reservation');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { getHotelPolicy } = require('../services/policy.service');
const { generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getPolicies = async (req, res, next) => {
  try {
    const policy = await getHotelPolicy();
    ApiResponse.success(res, { policy });
  } catch (error) {
    next(error);
  }
};

const updatePolicies = async (req, res, next) => {
  try {
    const policy = await getHotelPolicy();
    const editableFields = [
      'taxRate',
      'serviceFeeType',
      'serviceFeeValue',
      'cancellationFeePercent',
      'freeCancellationHours',
      'noShowFeeNights',
      'requireIdVerificationAtCheckIn',
      'requireReadyRoomForCheckIn',
      'blockUnpaidCheckout',
      'allowUnpaidCheckoutWithManagerApproval',
      'maxReceptionDiscountPercent',
      'maxReceptionRefundAmount',
      'checkInTime',
      'checkOutTime',
    ];

    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        policy[field] = req.body[field];
      }
    });
    policy.updatedBy = req.user._id;
    await policy.save();

    await logActivity({
      actor: req.user,
      action: 'UPDATE_HOTEL_POLICY',
      module: 'policies',
      entityType: 'HotelPolicy',
      entityId: policy._id,
      description: `Updated operating policies (tax ${(policy.taxRate * 100).toFixed(1)}%, max reception discount ${policy.maxReceptionDiscountPercent}%)`,
    });

    ApiResponse.success(res, { policy }, 'Hotel operating policies updated.');
  } catch (error) {
    next(error);
  }
};

const getExceptions = async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;

    if (![ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(req.user.role)) {
      filter.requestedBy = req.user._id;
    }

    const exceptions = await ExceptionApproval.find(filter)
      .populate('requestedBy', 'name role')
      .populate('reviewedBy', 'name role')
      .populate('reservationId', 'bookingRef status')
      .populate('invoiceId', 'invoiceNumber balanceDue totalAmount')
      .populate('guestId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(50);

    ApiResponse.success(res, { exceptions });
  } catch (error) {
    next(error);
  }
};

const createExceptionRequest = async (req, res, next) => {
  try {
    const {
      type,
      reservationId,
      invoiceId,
      paymentId,
      roomId,
      guestId,
      lineItemId,
      requestedAmount = 0,
      requestedPercent = 0,
      reason,
    } = req.body;

    if (!reason || reason.trim().length < 5) {
      return ApiResponse.error(res, 'Please provide a clear reason (at least 5 characters) for manager review.');
    }

    const exception = await ExceptionApproval.create({
      requestNumber: generateUniqueNumber('EXC'),
      type,
      reservationId: reservationId || null,
      invoiceId: invoiceId || null,
      paymentId: paymentId || null,
      roomId: roomId || null,
      guestId: guestId || null,
      lineItemId: lineItemId || null,
      requestedAmount: Number(requestedAmount) || 0,
      requestedPercent: Number(requestedPercent) || 0,
      reason: reason.trim(),
      requestedBy: req.user._id,
    });

    await exception.populate('requestedBy reservationId invoiceId guestId');

    await createNotification({
      recipientRoles: [ROLES.HOTEL_MANAGER, ROLES.SUPER_ADMIN],
      type: 'system',
      title: `Approval Required: ${exception.requestNumber}`,
      message: `${req.user.name} requested ${type.replace(/_/g, ' ')} approval: ${reason.trim()}`,
      link: '/portal/policies',
    });

    await logActivity({
      actor: req.user,
      action: 'REQUEST_EXCEPTION_APPROVAL',
      module: 'policies',
      entityType: 'ExceptionApproval',
      entityId: exception._id,
      description: `Requested ${type.replace(/_/g, ' ')} (${exception.requestNumber}): ${reason.trim()}`,
    });

    ApiResponse.created(res, { exception }, `Exception request ${exception.requestNumber} sent to Hotel Manager.`);
  } catch (error) {
    next(error);
  }
};

const reviewExceptionRequest = async (req, res, next) => {
  try {
    const { status, decisionNotes } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return ApiResponse.error(res, 'Decision status must be approved or rejected.');
    }

    const exception = await ExceptionApproval.findById(req.params.id);
    if (!exception) return ApiResponse.notFound(res, 'Exception request not found.');
    if (exception.status !== 'pending') {
      return ApiResponse.error(res, `This exception was already ${exception.status}.`);
    }

    exception.status = status;
    exception.reviewedBy = req.user._id;
    exception.reviewedAt = new Date();
    exception.decisionNotes = decisionNotes || '';
    await exception.save();

    if (status === 'approved' && exception.type === 'unpaid_checkout' && exception.reservationId) {
      await Reservation.findByIdAndUpdate(exception.reservationId, {
        approvedExceptionId: exception._id,
      });
    }

    await createNotification({
      recipientUserId: exception.requestedBy,
      type: 'system',
      title: `Exception ${status.toUpperCase()}: ${exception.requestNumber}`,
      message: `${req.user.name} ${status} your ${exception.type.replace(/_/g, ' ')} request.`,
      link: '/portal/reception',
    });

    await logActivity({
      actor: req.user,
      action: `EXCEPTION_${status.toUpperCase()}`,
      module: 'policies',
      entityType: 'ExceptionApproval',
      entityId: exception._id,
      description: `${status.toUpperCase()} exception ${exception.requestNumber} (${exception.type})`,
    });

    await exception.populate('requestedBy reviewedBy reservationId invoiceId guestId');
    ApiResponse.success(res, { exception }, `Exception ${status}.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPolicies,
  updatePolicies,
  getExceptions,
  createExceptionRequest,
  reviewExceptionRequest,
};
