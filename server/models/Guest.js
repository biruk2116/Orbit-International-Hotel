const mongoose = require('mongoose');

const guestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    nationality: { type: String, default: 'International' },
    idType: {
      type: String,
      enum: ['passport', 'national_id', 'driver_license', 'other'],
      default: 'passport',
    },
    idNumber: { type: String, default: '' },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      country: { type: String, default: '' },
    },
    preferences: {
      bedPreference: { type: String, default: '' },
      pillowType: { type: String, default: '' },
      dietaryNotes: { type: String, default: '' },
      specialNotes: { type: String, default: '' },
    },
    vipStatus: {
      type: String,
      enum: ['standard', 'silver', 'gold', 'platinum'],
      default: 'standard',
    },
    loyaltyPoints: { type: Number, default: 0 },
    totalStays: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

guestSchema.index({ email: 1 });
guestSchema.index({ firstName: 'text', lastName: 'text', email: 'text', phone: 'text' });

guestSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

guestSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Guest', guestSchema);
