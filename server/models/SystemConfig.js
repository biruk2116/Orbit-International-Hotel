const mongoose = require('mongoose');

const systemConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    // Hotel Information Profile
    hotelName: { type: String, default: 'Orbit International Hotel' },
    logoUrl: { type: String, default: '/images/hotel/orbit-emblem.png' },
    faviconUrl: { type: String, default: '/favicon.svg' },
    description: {
      type: String,
      default:
        'A sanctuary crafted around thoughtful hospitality, serene private balconies, and attentive 24-hour concierge care.',
    },
    address: { type: String, default: 'Bole Medhanialem Avenue' },
    city: { type: String, default: 'Addis Ababa' },
    country: { type: String, default: 'Ethiopia' },
    contactEmail: { type: String, default: 'concierge@orbithotel.com' },
    phone: { type: String, default: '+251 11 667 0000' },
    website: { type: String, default: 'https://orbithotel.com' },
    classification: { type: String, default: '5-Star International Luxury' },

    // General Settings
    defaultLanguage: { type: String, default: 'en' },
    currency: { type: String, default: 'ETB' },
    timeZone: { type: String, default: 'Africa/Addis_Ababa' },
    dateFormat: { type: String, default: 'YYYY-MM-DD' },
    timeFormat: { type: String, enum: ['12h', '24h'], default: '24h' },

    // Reservation Settings
    checkInTime: { type: String, default: '14:00' },
    checkOutTime: { type: String, default: '11:00' },
    cancellationPolicySummary: {
      type: String,
      default: 'Free cancellation up to 24 hours prior to arrival.',
    },
    reservationExpirationHours: { type: Number, default: 24, min: 1 },
    noShowPolicySummary: {
      type: String,
      default: 'One-night room rate fee applies for unnotified no-shows.',
    },

    // Billing Settings
    enabledPaymentMethods: {
      type: [String],
      default: ['cash', 'card', 'bank_transfer', 'mobile'],
    },
    invoicePrefix: { type: String, default: 'INV' },

    // Notification Settings
    notifications: {
      emailNotifications: { type: Boolean, default: true },
      reservationNotifications: { type: Boolean, default: true },
      maintenanceNotifications: { type: Boolean, default: true },
      staffNotifications: { type: Boolean, default: true },
      guestServiceNotifications: { type: Boolean, default: true },
    },

    // Account Security Settings
    accountSecurity: {
      minPasswordLength: { type: Number, default: 8, min: 6, max: 32 },
      requireUppercase: { type: Boolean, default: true },
      requireNumber: { type: Boolean, default: true },
      sessionTimeoutMinutes: { type: Number, default: 480, min: 15 },
      autoActivateNewStaff: { type: Boolean, default: true },
    },

    // Branding Settings
    branding: {
      primaryColor: { type: String, default: '#0F172A' },
      secondaryColor: { type: String, default: '#B8965A' },
    },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SystemConfig', systemConfigSchema);
