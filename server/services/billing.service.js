const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Reservation = require('../models/Reservation');
const { getHotelPolicy, calculateServiceFee } = require('./policy.service');

const DEFAULT_TAX_RATE = 0.12;

const generateUniqueNumber = (prefix) => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${datePart}-${rand}`;
};

const syncInvoiceForReservation = async (reservationId) => {
  const reservation = await Reservation.findById(reservationId).populate('roomId categoryId');
  if (!reservation) return null;

  const policy = await getHotelPolicy();
  let invoice = await Invoice.findOne({ reservationId: reservation._id });

  const roomLabel = `Room ${reservation.roomId?.roomNumber || ''} (${reservation.categoryId?.name || 'Room'}) × ${reservation.nights} night(s)`;
  const roomLine = {
    type: 'room',
    sourceModule: 'reservation',
    description: roomLabel,
    quantity: reservation.nights,
    unitPrice: reservation.ratePerNight,
    amount: reservation.roomCharges,
    referenceId: reservation._id,
  };

  const feesAmount =
    reservation.feesAmount !== undefined && reservation.feesAmount !== null
      ? reservation.feesAmount
      : calculateServiceFee(reservation.roomCharges, reservation.nights, policy);

  const feeLine =
    feesAmount > 0
      ? {
          type: 'fee',
          sourceModule: 'reservation',
          description:
            policy.serviceFeeType === 'percentage'
              ? `Hospitality Service Fee (${Math.round((policy.serviceFeeValue || 0) * 100)}%)`
              : policy.serviceFeeType === 'flat_per_night'
              ? `Resort & Service Fee (${reservation.nights} night(s))`
              : 'Hospitality Service Fee',
          quantity: 1,
          unitPrice: feesAmount,
          amount: feesAmount,
          referenceId: reservation._id,
        }
      : null;

  if (!invoice) {
    const subtotal = Number((reservation.roomCharges + feesAmount).toFixed(2));
    const discountAmount = reservation.discountAmount || 0;
    const taxRate = policy.taxRate ?? DEFAULT_TAX_RATE;
    const taxableRoomBase = Math.max(0, reservation.roomCharges - Math.min(reservation.roomCharges, discountAmount));
    const taxAmount = Number((taxableRoomBase * taxRate).toFixed(2));
    const totalAmount = Number((subtotal - discountAmount + taxAmount).toFixed(2));

    invoice = await Invoice.create({
      invoiceNumber: generateUniqueNumber('INV'),
      reservationId: reservation._id,
      guestId: reservation.guestId,
      roomCharges: reservation.roomCharges,
      restaurantCharges: 0,
      serviceCharges: 0,
      feesAmount,
      subtotal,
      discountAmount,
      taxRate,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      status: 'unpaid',
      lineItems: feeLine ? [roomLine, feeLine] : [roomLine],
      dueDate: reservation.checkOut,
    });
  } else {
    const otherItems = invoice.lineItems.filter((item) => !['room', 'fee'].includes(item.type));
    invoice.lineItems = feeLine ? [roomLine, feeLine, ...otherItems] : [roomLine, ...otherItems];
    if (invoice.taxRate === undefined || invoice.taxRate === null) {
      invoice.taxRate = policy.taxRate ?? DEFAULT_TAX_RATE;
    }
    await recalculateInvoiceTotals(invoice);
  }

  return invoice;
};

const recalculateInvoiceTotals = async (invoice) => {
  const roomCharges = invoice.lineItems
    .filter((i) => i.type === 'room')
    .reduce((sum, i) => sum + i.amount, 0);
  const restaurantCharges = invoice.lineItems
    .filter((i) => i.type === 'restaurant')
    .reduce((sum, i) => sum + i.amount, 0);
  const serviceCharges = invoice.lineItems
    .filter((i) => ['service', 'other'].includes(i.type))
    .reduce((sum, i) => sum + i.amount, 0);
  const feesAmount = invoice.lineItems
    .filter((i) => i.type === 'fee')
    .reduce((sum, i) => sum + i.amount, 0);

  const subtotal = Number((roomCharges + restaurantCharges + serviceCharges + feesAmount).toFixed(2));
  const discountAmount = Math.min(subtotal, invoice.discountAmount || 0);
  const taxableBase = Math.max(0, roomCharges + restaurantCharges + serviceCharges - discountAmount);
  const taxAmount = Number((taxableBase * (invoice.taxRate ?? DEFAULT_TAX_RATE)).toFixed(2));
  const totalAmount = Number((subtotal - discountAmount + taxAmount).toFixed(2));

  const payments = await Payment.find({ invoiceId: invoice._id, status: 'completed' });
  const collected = payments
    .filter((p) => p.transactionType !== 'refund')
    .reduce((sum, p) => sum + p.amount, 0);
  const refunded = payments
    .filter((p) => p.transactionType === 'refund')
    .reduce((sum, p) => sum + p.amount, 0);
  const netPaid = Number(Math.max(0, collected - refunded).toFixed(2));
  const balanceDue = Number(Math.max(0, totalAmount - netPaid).toFixed(2));

  let status = 'unpaid';
  if (refunded > 0 && refunded >= collected && collected > 0) status = 'refunded';
  else if (netPaid >= totalAmount && totalAmount > 0) status = 'paid';
  else if (netPaid > 0) status = 'partial';

  invoice.roomCharges = Number(roomCharges.toFixed(2));
  invoice.restaurantCharges = Number(restaurantCharges.toFixed(2));
  invoice.serviceCharges = Number(serviceCharges.toFixed(2));
  invoice.feesAmount = Number(feesAmount.toFixed(2));
  invoice.subtotal = subtotal;
  invoice.discountAmount = Number(discountAmount.toFixed(2));
  invoice.taxAmount = taxAmount;
  invoice.totalAmount = totalAmount;
  invoice.paidAmount = netPaid;
  invoice.balanceDue = balanceDue;
  invoice.status = status;

  await invoice.save();

  await Reservation.findByIdAndUpdate(invoice.reservationId, {
    paymentStatus: status,
    feesAmount: invoice.feesAmount,
    totalAmount,
    taxAmount,
    discountAmount: invoice.discountAmount,
  });

  return invoice;
};

const addChargeToReservationInvoice = async (
  reservationId,
  { type, sourceModule = 'manual_folio', description, quantity = 1, unitPrice, referenceId = null, addedBy = null }
) => {
  const invoice = await syncInvoiceForReservation(reservationId);
  if (!invoice) return null;

  const amount = Number((quantity * unitPrice).toFixed(2));
  invoice.lineItems.push({
    type,
    sourceModule,
    description,
    quantity,
    unitPrice,
    amount,
    referenceId,
    addedBy,
  });

  return recalculateInvoiceTotals(invoice);
};

module.exports = {
  DEFAULT_TAX_RATE,
  generateUniqueNumber,
  syncInvoiceForReservation,
  recalculateInvoiceTotals,
  addChargeToReservationInvoice,
};
