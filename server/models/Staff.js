const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    department: {
      type: String,
      enum: [
        'administration',
        'executive',
        'front_desk',
        'housekeeping',
        'food_beverage',
        'maintenance',
        'finance',
        'security',
      ],
      required: true,
    },
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },
    shift: {
      type: String,
      enum: ['morning', 'afternoon', 'night', 'rotational'],
      default: 'morning',
    },
    hireDate: {
      type: Date,
      default: Date.now,
    },
    salary: {
      type: Number,
      default: 0,
    },
    emergencyContact: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'on_leave', 'inactive'],
      default: 'active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Staff', staffSchema);
