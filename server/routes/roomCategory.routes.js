const express = require('express');
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/roomCategory.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { roomCategorySchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', getCategories);
router.post('/', protect, authorizePermissions(PERMISSIONS.CATEGORIES_MANAGE), validate(roomCategorySchema), createCategory);
router.put('/:id', protect, authorizePermissions(PERMISSIONS.CATEGORIES_MANAGE), updateCategory);
router.delete('/:id', protect, authorizePermissions(PERMISSIONS.CATEGORIES_MANAGE), deleteCategory);

module.exports = router;
