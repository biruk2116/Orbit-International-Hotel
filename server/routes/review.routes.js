const express = require('express');
const { getReviews, createReview, respondToReview } = require('../controllers/review.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { reviewSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', optionalAuth, getReviews);
router.post('/', protect, validate(reviewSchema), createReview);
router.patch('/:id', protect, authorizePermissions(PERMISSIONS.REVIEWS_MODERATE), respondToReview);

module.exports = router;
