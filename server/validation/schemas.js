const Joi = require('joi');
const {
  ROOM_STATUSES,
  CLEANING_STATUSES,
  RESERVATION_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_ARRANGEMENTS,
  ORDER_STATUSES,
  SERVICE_REQUEST_TYPES,
  SERVICE_REQUEST_STATUSES,
  MAINTENANCE_SEVERITIES,
  MAINTENANCE_STATUSES,
  MENU_CATEGORIES,
} = require('../utils/constants');

const objectId = Joi.string().hex().length(24);

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  phone: Joi.string().min(6).max(30).required(),
  nationality: Joi.string().max(60).allow(''),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const roomCategorySchema = Joi.object({
  name: Joi.string().min(2).max(80).required(),
  tagline: Joi.string().max(150).allow(''),
  description: Joi.string().min(10).required(),
  basePricePerNight: Joi.number().min(0).required(),
  maxAdults: Joi.number().integer().min(1).max(12).required(),
  maxChildren: Joi.number().integer().min(0).max(10).default(0),
  sizeSqm: Joi.number().min(10).default(35),
  bedType: Joi.string().max(80).default('King Bed'),
  amenities: Joi.array().items(Joi.string()).default([]),
  images: Joi.array().items(Joi.string()).default([]),
  featured: Joi.boolean().default(false),
  isActive: Joi.boolean().default(true),
});

const roomSchema = Joi.object({
  roomNumber: Joi.string().min(1).max(20).required(),
  floor: Joi.number().integer().min(1).max(100).required(),
  categoryId: objectId.required(),
  priceOverride: Joi.number().min(0).allow(null, ''),
  status: Joi.string().valid(...ROOM_STATUSES).default('available'),
  cleaningStatus: Joi.string().valid(...CLEANING_STATUSES).default('ready_for_guest'),
  viewType: Joi.string().max(80).default('City Skyline View'),
  amenities: Joi.array().items(Joi.string()).default([]),
  images: Joi.array().items(Joi.string()).default([]),
  description: Joi.string().allow(''),
  smokingAllowed: Joi.boolean().default(false),
  maintenanceNotes: Joi.string().allow(''),
});

const reservationSchema = Joi.object({
  roomId: objectId.required(),
  guestId: objectId.optional(),
  checkIn: Joi.date().required(),
  checkOut: Joi.date().greater(Joi.ref('checkIn')).required(),
  adults: Joi.number().integer().min(1).max(12).default(1),
  children: Joi.number().integer().min(0).max(10).default(0),
  discountAmount: Joi.number().min(0).default(0),
  paymentArrangement: Joi.string().valid(...PAYMENT_ARRANGEMENTS).default('pay_at_checkin'),
  source: Joi.string().valid('online', 'walk_in', 'phone', 'corporate').default('online'),
  specialRequests: Joi.string().max(500).allow(''),
  guestDetails: Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    email: Joi.string().email().required(),
    phone: Joi.string().required(),
    nationality: Joi.string().allow(''),
    idType: Joi.string().valid('passport', 'national_id', 'driver_license', 'other').default('passport'),
    idNumber: Joi.string().allow(''),
  }).optional(),
});

const reservationUpdateSchema = Joi.object({
  roomId: objectId.optional(),
  checkIn: Joi.date().optional(),
  checkOut: Joi.date().optional(),
  adults: Joi.number().integer().min(1).max(12).optional(),
  children: Joi.number().integer().min(0).max(10).optional(),
  discountAmount: Joi.number().min(0).optional(),
  paymentArrangement: Joi.string().valid(...PAYMENT_ARRANGEMENTS).optional(),
  modificationReason: Joi.string().max(300).allow('').optional(),
  specialRequests: Joi.string().max(500).allow('').optional(),
  status: Joi.string().valid(...RESERVATION_STATUSES).optional(),
});

const paymentSchema = Joi.object({
  invoiceId: objectId.required(),
  amount: Joi.number().positive().required(),
  method: Joi.string().valid(...PAYMENT_METHODS).required(),
  referenceCode: Joi.string().max(100).allow(''),
  notes: Joi.string().max(300).allow(''),
});

const addInvoiceChargeSchema = Joi.object({
  type: Joi.string().valid('restaurant', 'service', 'other').required(),
  description: Joi.string().min(2).max(200).required(),
  quantity: Joi.number().integer().min(1).default(1),
  unitPrice: Joi.number().min(0).required(),
});

const housekeepingTaskSchema = Joi.object({
  roomId: objectId.required(),
  assignedTo: objectId.allow(null, ''),
  taskType: Joi.string().valid('checkout_clean', 'daily_refresh', 'deep_clean', 'turndown', 'inspection').default('daily_refresh'),
  priority: Joi.string().valid('low', 'normal', 'high', 'urgent').default('normal'),
  cleaningStatus: Joi.string().valid(...CLEANING_STATUSES).default('dirty'),
  scheduledFor: Joi.date().default(() => new Date()),
  notes: Joi.string().max(500).allow(''),
});

const maintenanceSchema = Joi.object({
  roomId: objectId.required(),
  title: Joi.string().min(3).max(150).required(),
  description: Joi.string().min(5).max(1000).required(),
  category: Joi.string().valid('plumbing', 'electrical', 'hvac', 'furniture', 'appliance', 'structural', 'other').default('other'),
  severity: Joi.string().valid(...MAINTENANCE_SEVERITIES).default('medium'),
  assignedTo: objectId.allow(null, ''),
  estimatedCost: Joi.number().min(0).default(0),
});

const menuItemSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  category: Joi.string().valid(...MENU_CATEGORIES).required(),
  description: Joi.string().max(500).allow(''),
  price: Joi.number().min(0).required(),
  prepTimeMinutes: Joi.number().integer().min(1).max(180).default(20),
  dietaryTags: Joi.array().items(Joi.string()).default([]),
  image: Joi.string().allow(''),
  isAvailable: Joi.boolean().default(true),
  isFeatured: Joi.boolean().default(false),
});

const restaurantOrderSchema = Joi.object({
  orderType: Joi.string().valid('room_service', 'dine_in', 'takeaway').default('room_service'),
  reservationId: objectId.allow(null, ''),
  roomId: objectId.allow(null, ''),
  tableNumber: Joi.string().max(20).allow(''),
  chargeToRoom: Joi.boolean().default(true),
  specialInstructions: Joi.string().max(500).allow(''),
  items: Joi.array()
    .items(
      Joi.object({
        menuItemId: objectId.required(),
        quantity: Joi.number().integer().min(1).max(50).required(),
        notes: Joi.string().max(200).allow(''),
      })
    )
    .min(1)
    .required(),
});

const serviceRequestSchema = Joi.object({
  reservationId: objectId.allow(null, ''),
  roomId: objectId.allow(null, ''),
  type: Joi.string().valid(...SERVICE_REQUEST_TYPES).default('concierge'),
  title: Joi.string().min(3).max(150).required(),
  description: Joi.string().min(5).max(1000).required(),
  priority: Joi.string().valid('low', 'normal', 'high', 'urgent').default('normal'),
  chargeAmount: Joi.number().min(0).default(0),
});

const reviewSchema = Joi.object({
  reservationId: objectId.allow(null, ''),
  categoryId: objectId.allow(null, ''),
  rating: Joi.number().integer().min(1).max(5).required(),
  title: Joi.string().min(3).max(120).required(),
  comment: Joi.string().min(10).max(1500).required(),
});

const staffCreateSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).max(100).required(),
  phone: Joi.string().min(6).max(30).required(),
  role: Joi.string().valid('super_admin', 'hotel_manager', 'receptionist', 'housekeeping', 'restaurant_staff').required(),
  department: Joi.string().valid('administration', 'executive', 'front_desk', 'housekeeping', 'food_beverage', 'maintenance', 'finance', 'security').required(),
  jobTitle: Joi.string().min(2).max(80).required(),
  shift: Joi.string().valid('morning', 'afternoon', 'night', 'rotational').default('morning'),
  salary: Joi.number().min(0).default(0),
});

module.exports = {
  registerSchema,
  loginSchema,
  roomCategorySchema,
  roomSchema,
  reservationSchema,
  reservationUpdateSchema,
  paymentSchema,
  addInvoiceChargeSchema,
  housekeepingTaskSchema,
  maintenanceSchema,
  menuItemSchema,
  restaurantOrderSchema,
  serviceRequestSchema,
  reviewSchema,
  staffCreateSchema,
};
