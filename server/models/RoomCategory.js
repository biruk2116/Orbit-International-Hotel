const mongoose = require('mongoose');

const roomCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    tagline: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      required: true,
    },
    basePricePerNight: {
      type: Number,
      required: true,
      min: 0,
    },
    maxAdults: {
      type: Number,
      required: true,
      default: 2,
    },
    maxChildren: {
      type: Number,
      default: 1,
    },
    sizeSqm: {
      type: Number,
      default: 35,
    },
    bedType: {
      type: String,
      default: 'King Bed',
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RoomCategory', roomCategorySchema);
