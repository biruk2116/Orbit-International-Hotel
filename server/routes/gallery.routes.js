const express = require('express');
const { getGallery, addGalleryItem, updateGalleryItem, deleteGalleryItem } = require('../controllers/gallery.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { uploadGallery } = require('../middleware/upload.middleware');

const router = express.Router();
router.get('/', getGallery);
router.post('/', protect, authorize('admin'), uploadGallery.single('image'), addGalleryItem);
router.put('/:id', protect, authorize('admin'), updateGalleryItem);
router.delete('/:id', protect, authorize('admin'), deleteGalleryItem);

module.exports = router;
