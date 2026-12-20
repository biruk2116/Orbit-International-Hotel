const RoomCategory = require('../models/RoomCategory');
const Room = require('../models/Room');
const ApiResponse = require('../utils/ApiResponse');
const { logActivity } = require('../services/activity.service');

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const getCategories = async (req, res, next) => {
  try {
    const { activeOnly } = req.query;
    const filter = {};
    if (activeOnly === 'true') filter.isActive = true;

    const categories = await RoomCategory.find(filter).sort({ basePricePerNight: 1 }).lean();

    // Attach room counts per category
    const counts = await Room.aggregate([
      {
        $group: {
          _id: '$categoryId',
          totalRooms: { $sum: 1 },
          availableRooms: {
            $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = counts.reduce((acc, c) => {
      acc[c._id.toString()] = c;
      return acc;
    }, {});

    const enriched = categories.map((cat) => ({
      ...cat,
      totalRooms: countMap[cat._id.toString()]?.totalRooms || 0,
      availableRooms: countMap[cat._id.toString()]?.availableRooms || 0,
    }));

    ApiResponse.success(res, { categories: enriched });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const payload = { ...req.body, slug: toSlug(req.body.name) };
    const category = await RoomCategory.create(payload);

    await logActivity({
      actor: req.user,
      action: 'CREATE_CATEGORY',
      module: 'rooms',
      entityType: 'RoomCategory',
      entityId: category._id,
      description: `Created room category: ${category.name} ($${category.basePricePerNight}/night)`,
    });

    ApiResponse.created(res, { category }, 'Room category created.');
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.name) updates.slug = toSlug(updates.name);
    const category = await RoomCategory.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!category) return ApiResponse.notFound(res, 'Room category not found.');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_CATEGORY',
      module: 'rooms',
      entityType: 'RoomCategory',
      entityId: category._id,
      description: `Updated room category: ${category.name}`,
    });

    ApiResponse.success(res, { category }, 'Room category updated.');
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const linkedRooms = await Room.countDocuments({ categoryId: req.params.id });
    if (linkedRooms > 0) {
      return ApiResponse.error(
        res,
        `Cannot delete category with ${linkedRooms} assigned room(s). Reassign rooms first.`
      );
    }
    const category = await RoomCategory.findByIdAndDelete(req.params.id);
    if (!category) return ApiResponse.notFound(res, 'Room category not found.');

    ApiResponse.success(res, {}, 'Room category deleted.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
