const Room = require('../models/Room');
const RoomCategory = require('../models/RoomCategory');
const Reservation = require('../models/Reservation');
const ApiResponse = require('../utils/ApiResponse');
const { resolveMultipleImages } = require('../services/storage.service');
const { logActivity } = require('../services/activity.service');

const getRooms = async (req, res, next) => {
  try {
    const {
      categoryId,
      category,
      status,
      cleaningStatus,
      floor,
      minPrice,
      maxPrice,
      adults,
      checkIn,
      checkOut,
      search,
      sortBy = 'roomNumber',
      sortOrder = 'asc',
      page = 1,
      limit = 24,
    } = req.query;

    const filter = {};
    if (categoryId) filter.categoryId = categoryId;
    if (status) filter.status = status;
    if (cleaningStatus) filter.cleaningStatus = cleaningStatus;
    if (floor) filter.floor = parseInt(floor, 10);
    if (search) {
      filter.$or = [
        { roomNumber: { $regex: search, $options: 'i' } },
        { viewType: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) {
      const catDoc = await RoomCategory.findOne({ slug: category.toLowerCase() });
      if (catDoc) filter.categoryId = catDoc._id;
    }

    // Exclude rooms with overlapping active reservations if dates are provided
    if (checkIn && checkOut) {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      if (start < end) {
        const overlapping = await Reservation.find({
          status: { $in: ['pending', 'confirmed', 'checked_in'] },
          checkIn: { $lt: end },
          checkOut: { $gt: start },
        }).distinct('roomId');
        filter._id = { $nin: overlapping };
        filter.status = { $nin: ['maintenance', 'out_of_service'] };
      }
    }

    const allRooms = await Room.find(filter)
      .populate('categoryId')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .lean();

    // Apply category-derived filters (price & capacity)
    const filtered = allRooms.filter((r) => {
      const effectivePrice = r.priceOverride ?? r.categoryId?.basePricePerNight ?? 0;
      if (minPrice && effectivePrice < Number(minPrice)) return false;
      if (maxPrice && effectivePrice > Number(maxPrice)) return false;
      if (adults && (r.categoryId?.maxAdults || 2) < Number(adults)) return false;
      return true;
    }).map((r) => ({
      ...r,
      effectivePrice: r.priceOverride ?? r.categoryId?.basePricePerNight ?? 0,
      effectiveImages: (r.images && r.images.length > 0) ? r.images : (r.categoryId?.images || []),
      effectiveAmenities: (r.amenities && r.amenities.length > 0) ? r.amenities : (r.categoryId?.amenities || []),
    }));

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 24;
    const total = filtered.length;
    const paginated = filtered.slice((pageNum - 1) * perPage, pageNum * perPage);

    ApiResponse.paginated(res, paginated, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('categoryId')
      .populate('statusHistory.changedBy', 'name role')
      .lean();
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    const upcomingReservations = await Reservation.find({
      roomId: room._id,
      status: { $in: ['pending', 'confirmed', 'checked_in'] },
      checkOut: { $gte: new Date() },
    })
      .select('bookingRef checkIn checkOut status')
      .sort({ checkIn: 1 });

    ApiResponse.success(res, {
      room: {
        ...room,
        effectivePrice: room.priceOverride ?? room.categoryId?.basePricePerNight ?? 0,
        effectiveImages: (room.images && room.images.length > 0) ? room.images : (room.categoryId?.images || []),
        effectiveAmenities: (room.amenities && room.amenities.length > 0) ? room.amenities : (room.categoryId?.amenities || []),
      },
      upcomingReservations,
    });
  } catch (error) {
    next(error);
  }
};

const createRoom = async (req, res, next) => {
  try {
    const category = await RoomCategory.findById(req.body.categoryId);
    if (!category) return ApiResponse.notFound(res, 'Selected room category not found.');

    const uploadedUrls = req.files?.length ? await resolveMultipleImages(req.files, 'rooms') : [];
    const payload = {
      ...req.body,
      priceOverride: req.body.priceOverride === '' ? null : req.body.priceOverride,
      images: uploadedUrls.length > 0 ? uploadedUrls : (req.body.images || []),
    };

    const room = await Room.create(payload);
    await room.populate('categoryId');

    await logActivity({
      actor: req.user,
      action: 'CREATE_ROOM',
      module: 'rooms',
      entityType: 'Room',
      entityId: room._id,
      description: `Added Room ${room.roomNumber} (${category.name}) on Floor ${room.floor}`,
    });

    ApiResponse.created(res, { room }, `Room ${room.roomNumber} created.`);
  } catch (error) {
    next(error);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const existing = await Room.findById(req.params.id);
    if (!existing) return ApiResponse.notFound(res, 'Room not found.');

    const updates = { ...req.body };
    if (updates.priceOverride === '') updates.priceOverride = null;

    const statusChanged = updates.status && updates.status !== existing.status;
    const cleaningChanged = updates.cleaningStatus && updates.cleaningStatus !== existing.cleaningStatus;

    if (statusChanged || cleaningChanged) {
      const reason = (req.body.statusReason || '').trim();
      if (!reason) {
        return ApiResponse.error(
          res,
          'A reason is required when manually changing room occupancy or housekeeping status.'
        );
      }

      if (statusChanged && updates.status === 'available') {
        const activeRes = await Reservation.findOne({ roomId: existing._id, status: 'checked_in' });
        if (activeRes) {
          return ApiResponse.error(
            res,
            `Room ${existing.roomNumber} has checked-in reservation ${activeRes.bookingRef}. Check out the guest before marking it available.`
          );
        }
      }

      existing.statusHistory.push({
        previousStatus: existing.status,
        newStatus: updates.status || existing.status,
        previousCleaningStatus: existing.cleaningStatus,
        newCleaningStatus: updates.cleaningStatus || existing.cleaningStatus,
        reason,
        changedBy: req.user._id,
      });
      updates.statusHistory = existing.statusHistory;

      if (['maintenance', 'out_of_service'].includes(updates.status)) {
        updates.outOfServiceReason = reason;
        updates.maintenanceNotes = reason;
      } else if (updates.status === 'available') {
        updates.outOfServiceReason = '';
      }
    }

    if (req.files?.length) {
      const uploadedUrls = await resolveMultipleImages(req.files, 'rooms');
      updates.images = [...(existing?.images || []), ...uploadedUrls];
    }

    delete updates.statusReason;

    const room = await Room.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate('categoryId')
      .populate('statusHistory.changedBy', 'name role');
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_ROOM',
      module: 'rooms',
      entityType: 'Room',
      entityId: room._id,
      description: `Updated Room ${room.roomNumber} (status: ${room.status}, cleaning: ${room.cleaningStatus})${req.body.statusReason ? ` — ${req.body.statusReason}` : ''}`,
    });

    ApiResponse.success(res, { room }, `Room ${room.roomNumber} updated.`);
  } catch (error) {
    next(error);
  }
};

const uploadImagesToRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return ApiResponse.notFound(res, 'Room not found.');
    if (!req.files || req.files.length === 0) {
      return ApiResponse.error(res, 'Please select at least one image file to upload.');
    }

    const urls = await resolveMultipleImages(req.files, 'rooms');
    room.images = [...(room.images || []), ...urls];
    await room.save();
    await room.populate('categoryId');

    ApiResponse.success(res, { room, uploaded: urls }, 'Room images uploaded.');
  } catch (error) {
    next(error);
  }
};

const deleteRoom = async (req, res, next) => {
  try {
    const activeBookings = await Reservation.countDocuments({
      roomId: req.params.id,
      status: { $in: ['pending', 'confirmed', 'checked_in'] },
    });
    if (activeBookings > 0) {
      return ApiResponse.error(res, 'Cannot delete room with active or upcoming reservations.');
    }
    const room = await Room.findByIdAndDelete(req.params.id);
    if (!room) return ApiResponse.notFound(res, 'Room not found.');

    await logActivity({
      actor: req.user,
      action: 'DELETE_ROOM',
      module: 'rooms',
      entityType: 'Room',
      entityId: room._id,
      description: `Deleted Room ${room.roomNumber}`,
    });

    ApiResponse.success(res, {}, `Room ${room.roomNumber} removed.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  uploadImagesToRoom,
  deleteRoom,
};
