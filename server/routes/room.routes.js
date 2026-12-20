const express = require('express');
const {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  uploadImagesToRoom,
  deleteRoom,
} = require('../controllers/room.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { uploadRoomImages } = require('../middleware/upload.middleware');
const { validate } = require('../middleware/validate.middleware');
const { roomSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/', getRooms);
router.get('/:id', getRoomById);
router.post(
  '/',
  protect,
  authorizePermissions(PERMISSIONS.ROOMS_MANAGE),
  uploadRoomImages.array('images', 6),
  validate(roomSchema),
  createRoom
);
router.put(
  '/:id',
  protect,
  authorizePermissions(PERMISSIONS.ROOMS_MANAGE),
  uploadRoomImages.array('images', 6),
  updateRoom
);
router.post(
  '/:id/images',
  protect,
  authorizePermissions(PERMISSIONS.ROOMS_MANAGE),
  uploadRoomImages.array('images', 6),
  uploadImagesToRoom
);
router.delete('/:id', protect, authorizePermissions(PERMISSIONS.ROOMS_MANAGE), deleteRoom);

module.exports = router;
