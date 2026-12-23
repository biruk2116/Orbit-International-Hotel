const HotelPolicy = require('../models/HotelPolicy');

const getHotelPolicy = async () => {
  let policy = await HotelPolicy.findOne({ key: 'default' });
  if (!policy) {
    policy = await HotelPolicy.create({ key: 'default' });
  }
  return policy;
};

const calculateNights = (checkIn, checkOut) => {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
};

const calculateServiceFee = (roomCharges, nights, policy) => {
  const val = Number(policy?.serviceFeeValue ?? 0);
  if (!val || val <= 0) return 0;
  if (policy.serviceFeeType === 'flat_per_night') {
    return Number((val * nights).toFixed(2));
  }
  if (policy.serviceFeeType === 'flat_per_stay') {
    return Number(val.toFixed(2));
  }
  return Number((roomCharges * val).toFixed(2));
};

const calculateStayPricing = ({ ratePerNight, nights, discountAmount = 0, policy }) => {
  const safeNights = Math.max(1, Number(nights) || 1);
  const safeRate = Math.max(0, Number(ratePerNight) || 0);
  const roomCharges = Number((safeRate * safeNights).toFixed(2));
  const feesAmount = calculateServiceFee(roomCharges, safeNights, policy);
  const grossBeforeDiscount = roomCharges + feesAmount;
  const safeDiscount = Math.min(grossBeforeDiscount, Math.max(0, Number(discountAmount) || 0));
  const taxableBase = Math.max(0, roomCharges - Math.min(roomCharges, safeDiscount));
  const taxRate = Number(policy?.taxRate ?? 0.12);
  const taxAmount = Number((taxableBase * taxRate).toFixed(2));
  const totalAmount = Number((grossBeforeDiscount - safeDiscount + taxAmount).toFixed(2));

  return {
    ratePerNight: safeRate,
    nights: safeNights,
    roomCharges,
    feesAmount,
    taxRate,
    taxAmount,
    discountAmount: safeDiscount,
    totalAmount,
    serviceFeeType: policy?.serviceFeeType || 'percentage',
    serviceFeeValue: Number(policy?.serviceFeeValue ?? 0.05),
  };
};

module.exports = {
  getHotelPolicy,
  calculateNights,
  calculateServiceFee,
  calculateStayPricing,
};
