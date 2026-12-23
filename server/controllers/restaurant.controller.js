const MenuItem = require('../models/MenuItem');
const RestaurantOrder = require('../models/RestaurantOrder');
const Reservation = require('../models/Reservation');
const Guest = require('../models/Guest');
const ApiResponse = require('../utils/ApiResponse');
const { ROLES } = require('../config/roles');
const { resolveUploadedImage } = require('../services/storage.service');
const { addChargeToReservationInvoice, generateUniqueNumber } = require('../services/billing.service');
const { createNotification } = require('../services/notification.service');
const { logActivity } = require('../services/activity.service');

const getMenuItems = async (req, res, next) => {
  try {
    const { category, availableOnly, search } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (availableOnly === 'true') filter.isAvailable = true;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await MenuItem.find(filter).sort({ category: 1, name: 1 });
    ApiResponse.success(res, { items });
  } catch (error) {
    next(error);
  }
};

const createMenuItem = async (req, res, next) => {
  try {
    const imageUrl = req.file ? await resolveUploadedImage(req.file, 'menu') : req.body.image || '';
    const item = await MenuItem.create({ ...req.body, image: imageUrl });

    await logActivity({
      actor: req.user,
      action: 'CREATE_MENU_ITEM',
      module: 'restaurant',
      entityType: 'MenuItem',
      entityId: item._id,
      description: `Added menu item: ${item.name} ($${item.price})`,
    });

    ApiResponse.created(res, { item }, `Menu item '${item.name}' added.`);
  } catch (error) {
    next(error);
  }
};

const updateMenuItem = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.file) {
      updates.image = await resolveUploadedImage(req.file, 'menu');
    }
    const item = await MenuItem.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!item) return ApiResponse.notFound(res, 'Menu item not found.');
    ApiResponse.success(res, { item }, `Updated '${item.name}'.`);
  } catch (error) {
    next(error);
  }
};

const deleteMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) return ApiResponse.notFound(res, 'Menu item not found.');
    ApiResponse.success(res, {}, 'Menu item removed.');
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const { status, orderType, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (orderType) filter.orderType = orderType;

    if (req.user.role === ROLES.GUEST) {
      const guest = await Guest.findOne({ userId: req.user._id });
      filter.$or = [{ userId: req.user._id }, ...(guest ? [{ guestId: guest._id }] : [])];
    }

    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 20;
    const total = await RestaurantOrder.countDocuments(filter);

    const orders = await RestaurantOrder.find(filter)
      .populate('guestId', 'firstName lastName email')
      .populate('roomId', 'roomNumber')
      .populate('reservationId', 'bookingRef')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);

    ApiResponse.paginated(res, orders, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const createOrder = async (req, res, next) => {
  try {
    const { orderType, reservationId, roomId, tableNumber, chargeToRoom, specialInstructions, items } = req.body;

    // Resolve menu items from DB to prevent price spoofing
    const resolvedItems = [];
    let subtotal = 0;

    for (const entry of items) {
      const menuItem = await MenuItem.findById(entry.menuItemId);
      if (!menuItem || !menuItem.isAvailable) {
        return ApiResponse.error(res, `Menu item unavailable: ${menuItem?.name || entry.menuItemId}`);
      }
      const lineSubtotal = Number((menuItem.price * entry.quantity).toFixed(2));
      subtotal += lineSubtotal;
      resolvedItems.push({
        menuItemId: menuItem._id,
        name: menuItem.name,
        quantity: entry.quantity,
        unitPrice: menuItem.price,
        subtotal: lineSubtotal,
        notes: entry.notes || '',
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const taxAmount = Number((subtotal * 0.1).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount).toFixed(2));

    let resolvedReservation = reservationId ? await Reservation.findById(reservationId) : null;
    if (chargeToRoom && resolvedReservation && resolvedReservation.status !== 'checked_in') {
      return ApiResponse.error(
        res,
        `Room-folio billing is restricted to checked-in guests (reservation ${resolvedReservation.bookingRef} is ${resolvedReservation.status.replace(/_/g, ' ')}).`
      );
    }

    let guest = await Guest.findOne({ userId: req.user._id });
    if (!guest && resolvedReservation) {
      guest = await Guest.findById(resolvedReservation.guestId);
    }

    const order = await RestaurantOrder.create({
      orderNumber: generateUniqueNumber('ORD'),
      guestId: guest?._id || null,
      userId: req.user._id,
      reservationId: resolvedReservation?._id || null,
      roomId: roomId || resolvedReservation?.roomId || null,
      orderType,
      tableNumber: tableNumber || '',
      items: resolvedItems,
      subtotal,
      taxAmount,
      totalAmount,
      chargeToRoom: Boolean(chargeToRoom && resolvedReservation),
      billedToInvoice: false,
      paymentStatus: chargeToRoom && resolvedReservation ? 'charged_to_room' : 'unpaid',
      specialInstructions,
    });

    if (chargeToRoom && resolvedReservation) {
      await addChargeToReservationInvoice(resolvedReservation._id, {
        type: 'restaurant',
        sourceModule: 'restaurant',
        description: `Restaurant Order ${order.orderNumber} (${resolvedItems.map((i) => `${i.quantity}x ${i.name}`).join(', ')})`,
        quantity: 1,
        unitPrice: subtotal,
        referenceId: order._id,
        addedBy: req.user._id,
      });
      order.billedToInvoice = true;
      await order.save();
    }

    await order.populate('roomId guestId reservationId');

    await createNotification({
      recipientRoles: [ROLES.RESTAURANT_STAFF, ROLES.HOTEL_MANAGER],
      type: 'restaurant_order',
      title: `New Restaurant Order ${order.orderNumber}`,
      message: `${order.items.length} item(s) • $${order.totalAmount.toFixed(2)} (${order.orderType.replace('_', ' ')}).`,
      link: '/portal/restaurant',
    });

    await logActivity({
      actor: req.user,
      action: 'CREATE_ORDER',
      module: 'restaurant',
      entityType: 'RestaurantOrder',
      entityId: order._id,
      description: `Placed restaurant order ${order.orderNumber} ($${order.totalAmount.toFixed(2)})`,
    });

    ApiResponse.created(res, { order }, `Order ${order.orderNumber} sent to the kitchen.`);
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, paymentStatus, postToRoomFolio } = req.body;
    const order = await RestaurantOrder.findById(req.params.id);
    if (!order) return ApiResponse.notFound(res, 'Order not found.');

    if (status) {
      order.status = status;
      if (status === 'delivered') order.deliveredAt = new Date();
    }
    if (paymentStatus) order.paymentStatus = paymentStatus;
    order.handledBy = req.user._id;

    if (postToRoomFolio && order.reservationId && !order.billedToInvoice) {
      const resDoc = await Reservation.findById(order.reservationId);
      if (!resDoc || resDoc.status !== 'checked_in') {
        return ApiResponse.error(
          res,
          'Charges can only be posted to the guest room bill while the reservation is checked in.'
        );
      }
      await addChargeToReservationInvoice(order.reservationId, {
        type: 'restaurant',
        sourceModule: 'restaurant',
        description: `Restaurant Order ${order.orderNumber}`,
        quantity: 1,
        unitPrice: order.subtotal,
        referenceId: order._id,
        addedBy: req.user._id,
      });
      order.billedToInvoice = true;
      order.chargeToRoom = true;
      order.paymentStatus = 'charged_to_room';
    }

    await order.save();
    await order.populate('roomId guestId reservationId');

    if (order.userId) {
      await createNotification({
        recipientUserId: order.userId,
        type: 'restaurant_order',
        title: `Order ${order.orderNumber} Update`,
        message: `Your dining order is now ${order.status}.`,
        link: '/guest/dining',
      });
    }

    ApiResponse.success(res, { order }, `Order ${order.orderNumber} updated.`);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getOrders,
  createOrder,
  updateOrderStatus,
};
