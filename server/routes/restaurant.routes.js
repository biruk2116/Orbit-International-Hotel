const express = require('express');
const {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getOrders,
  createOrder,
  updateOrderStatus,
} = require('../controllers/restaurant.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorizePermissions } = require('../middleware/rbac.middleware');
const { uploadMenuImage } = require('../middleware/upload.middleware');
const { validate } = require('../middleware/validate.middleware');
const { menuItemSchema, restaurantOrderSchema } = require('../validation/schemas');
const { PERMISSIONS } = require('../config/roles');

const router = express.Router();

router.get('/menu', getMenuItems);
router.post(
  '/menu',
  protect,
  authorizePermissions(PERMISSIONS.RESTAURANT_MENU_MANAGE),
  uploadMenuImage.single('image'),
  validate(menuItemSchema),
  createMenuItem
);
router.put(
  '/menu/:id',
  protect,
  authorizePermissions(PERMISSIONS.RESTAURANT_MENU_MANAGE),
  uploadMenuImage.single('image'),
  updateMenuItem
);
router.delete('/menu/:id', protect, authorizePermissions(PERMISSIONS.RESTAURANT_MENU_MANAGE), deleteMenuItem);

router.get('/orders', protect, getOrders);
router.post('/orders', protect, validate(restaurantOrderSchema), createOrder);
router.patch('/orders/:id', protect, authorizePermissions(PERMISSIONS.RESTAURANT_ORDERS_MANAGE), updateOrderStatus);

module.exports = router;
