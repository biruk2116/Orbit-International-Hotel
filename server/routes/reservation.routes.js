const express = require('express');
const {
  previewReservationCost,
  createReservation,
  getReservations,
  getReservationById,
  updateReservation,
  transitionReservationStatus,
} = require('../controllers/reservation.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { validate } = require('../middleware/validate.middleware');
const { reservationSchema, reservationUpdateSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/preview', previewReservationCost);
router.get('/', protect, getReservations);
router.post('/', protect, validate(reservationSchema), createReservation);
router.get('/:id', protect, getReservationById);
router.put(
  '/:id',
  protect,
  authorizePermissions(PERMISSIONS.RESERVATIONS_MANAGE),
  validate(reservationUpdateSchema),
  updateReservation
);
router.patch('/:id/status', protect, transitionReservationStatus);

module.exports = router;
