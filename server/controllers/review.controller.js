const Review = require('../models/Review');
const Guest = require('../models/Guest');
const ApiResponse = require('../utils/ApiResponse');
const { STAFF_ROLES } = require('../config/roles');

const getReviews = async (req, res, next) => {
  try {
    const { categoryId, includeUnpublished, page = 1, limit = 15 } = req.query;
    const filter = {};
    if (categoryId) filter.categoryId = categoryId;
    if (!(includeUnpublished === 'true' && req.user && STAFF_ROLES.includes(req.user.role))) {
      filter.isPublished = true;
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 15;
    const total = await Review.countDocuments(filter);

    const reviews = await Review.find(filter)
      .populate('guestId', 'firstName lastName vipStatus')
      .populate('categoryId', 'name')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    const statsAgg = await Review.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    ApiResponse.paginated(res, reviews, total, pageNum, perPage, 'Success', {
      stats: {
        averageRating: Number((statsAgg[0]?.avgRating || 0).toFixed(1)),
        totalReviews: statsAgg[0]?.count || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

const createReview = async (req, res, next) => {
  try {
    let guest = await Guest.findOne({ userId: req.user._id });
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

    const review = await Review.create({
      guestId: guest._id,
      userId: req.user._id,
      reservationId: req.body.reservationId || null,
      categoryId: req.body.categoryId || null,
      rating: req.body.rating,
      title: req.body.title,
      comment: req.body.comment,
    });

    await review.populate('guestId categoryId');
    ApiResponse.created(res, { review }, 'Thank you for sharing your review.');
  } catch (error) {
    next(error);
  }
};

const respondToReview = async (req, res, next) => {
  try {
    const { staffResponse, isPublished } = req.body;
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      {
        ...(staffResponse !== undefined ? { staffResponse } : {}),
        ...(isPublished !== undefined ? { isPublished } : {}),
      },
      { new: true }
    ).populate('guestId categoryId');
    if (!review) return ApiResponse.notFound(res, 'Review not found.');
    ApiResponse.success(res, { review }, 'Review updated.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getReviews, createReview, respondToReview };
