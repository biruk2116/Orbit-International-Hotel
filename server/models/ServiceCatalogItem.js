const mongoose = require('mongoose');

const serviceCatalogItemSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      default: 'front_desk',
    },
    description: {
      type: String,
      default: '',
    },
    feeType: {
      type: String,
      enum: ['flat', 'per_hour', 'complimentary'],
      default: 'flat',
    },
    defaultPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceCatalogItem', serviceCatalogItemSchema);
