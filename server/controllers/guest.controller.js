const Guest = require('../models/Guest');
const User = require('../models/User');
const Reservation = require('../models/Reservation');
const ApiResponse = require('../utils/ApiResponse');
const { logActivity } = require('../services/activity.service');

const getGuests = async (req, res, next) => {
  try {
    const { search, vipStatus, page = 1, limit = 15 } = req.query;
    const filter = {};
    if (vipStatus) filter.vipStatus = vipStatus;
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 15;
    const total = await Guest.countDocuments(filter);
    const guests = await Guest.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, guests, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const getGuestById = async (req, res, next) => {
  try {
    const guest = await Guest.findById(req.params.id);
    if (!guest) return ApiResponse.notFound(res, 'Guest not found.');
    const reservations = await Reservation.find({ guestId: guest._id })
      .populate('roomId categoryId')
      .sort({ createdAt: -1 });
    ApiResponse.success(res, { guest, reservations });
  } catch (error) {
    next(error);
  }
};

const createGuest = async (req, res, next) => {
  try {
    const existing = await Guest.findOne({ email: req.body.email.toLowerCase() });
    if (existing) {
      return ApiResponse.error(res, 'A guest with this email already exists.', 409);
    }
    const guest = await Guest.create(req.body);

    await logActivity({
      actor: req.user,
      action: 'CREATE_GUEST',
      module: 'guests',
      entityType: 'Guest',
      entityId: guest._id,
      description: `Registered guest profile: ${guest.firstName} ${guest.lastName}`,
    });

    ApiResponse.created(res, { guest }, 'Guest profile created.');
  } catch (error) {
    next(error);
  }
};

const updateGuest = async (req, res, next) => {
  try {
    const guest = await Guest.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!guest) return ApiResponse.notFound(res, 'Guest not found.');
    ApiResponse.success(res, { guest }, 'Guest profile updated.');
  } catch (error) {
    next(error);
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    let guest = await Guest.findOne({ userId: req.user._id });
    if (!guest) {
      const parts = req.user.name.split(/\s+/);
      guest = await Guest.create({
        userId: req.user._id,
        firstName: parts[0] || req.user.name,
        lastName: parts.slice(1).join(' ') || 'Guest',
        email: req.user.email,
        phone: req.user.phone || '',
      });
    }
    ApiResponse.success(res, { user: req.user, guest });
  } catch (error) {
    next(error);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phone, nationality, idType, idNumber, address, preferences } = req.body;
    const guest = await Guest.findOneAndUpdate(
      { userId: req.user._id },
      { firstName, lastName, phone, nationality, idType, idNumber, address, preferences },
      { new: true, upsert: true }
    );

    if (firstName || lastName || phone) {
      const fullName = `${firstName || guest.firstName} ${lastName || guest.lastName}`.trim();
      await User.findByIdAndUpdate(req.user._id, {
        name: fullName,
        ...(phone ? { phone } : {}),
      });
    }

    ApiResponse.success(res, { guest }, 'Profile updated successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGuests,
  getGuestById,
  createGuest,
  updateGuest,
  getMyProfile,
  updateMyProfile,
};
