const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Reservation = require('../models/Reservation');

const DEFAULT_TAX_RATE = 0.12; // 12% hospitality VAT/tax

const generateUniqueNumber = (prefix) => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${datePart}-${rand}`;
};

/**
 * Ensures an invoice exists for a reservation and recalculates all charges, taxes, discounts, and balances.
 */
const syncInvoiceForReservation = async (reservationId) => {
  const reservation = await Reservation.findById(reservationId).populate('roomId categoryId');
  if (!reservation) return null;

  let invoice = await Invoice.findOne({ reservationId: reservation._id });

  const roomLabel = `Room ${reservation.roomId?.roomNumber || ''} (${reservation.categoryId?.name || 'Room'}) × ${reservation.nights} night(s)`;
  const roomLine = {
    type: 'room',
    description: roomLabel,
    quantity: reservation.nights,
    unitPrice: reservation.ratePerNight,
    amount: reservation.roomCharges,
    referenceId: reservation._id,
  };

  if (!invoice) {
    const subtotal = reservation.roomCharges;
    const discountAmount = reservation.discountAmount || 0;
    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number((taxableBase * DEFAULT_TAX_RATE).toFixed(2));
    const totalAmount = Number((taxableBase + taxAmount).toFixed(2));

    invoice = await Invoice.create({
      invoiceNumber: generateUniqueNumber('INV'),
      reservationId: reservation._id,
      guestId: reservation.guestId,
      roomCharges: reservation.roomCharges,
      restaurantCharges: 0,
      serviceCharges: 0,
      subtotal,
      discountAmount,
      taxRate: DEFAULT_TAX_RATE,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      status: 'unpaid',
      lineItems: [roomLine],
      dueDate: reservation.checkOut,
    });
  } else {
    // Update room line item in case dates/room/rate changed
    const nonRoomItems = invoice.lineItems.filter((item) => item.type !== 'room');
    invoice.lineItems = [roomLine, ...nonRoomItems];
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

  const subtotal = Number((roomCharges + restaurantCharges + serviceCharges).toFixed(2));
  const discountAmount = Math.min(subtotal, invoice.discountAmount || 0);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number((taxableBase * (invoice.taxRate ?? DEFAULT_TAX_RATE)).toFixed(2));
  const totalAmount = Number((taxableBase + taxAmount).toFixed(2));

  const payments = await Payment.find({ invoiceId: invoice._id, status: 'completed' });
  const paidAmount = Number(payments.reduce((sum, p) => sum + p.amount, 0).toFixed(2));
  const balanceDue = Number(Math.max(0, totalAmount - paidAmount).toFixed(2));

  let status = 'unpaid';
  if (paidAmount >= totalAmount && totalAmount > 0) status = 'paid';
  else if (paidAmount > 0) status = 'partial';

  invoice.roomCharges = roomCharges;
  invoice.restaurantCharges = restaurantCharges;
  invoice.serviceCharges = serviceCharges;
  invoice.subtotal = subtotal;
  invoice.taxAmount = taxAmount;
  invoice.totalAmount = totalAmount;
  invoice.paidAmount = paidAmount;
  invoice.balanceDue = balanceDue;
  invoice.status = status;

  await invoice.save();

  // Sync reservation paymentStatus and totalAmount
  await Reservation.findByIdAndUpdate(invoice.reservationId, {
    paymentStatus: status,
    totalAmount,
    taxAmount,
    discountAmount,
  });

  return invoice;
};

const addChargeToReservationInvoice = async (reservationId, { type, description, quantity = 1, unitPrice, referenceId = null }) => {
  const invoice = await syncInvoiceForReservation(reservationId);
  if (!invoice) return null;

  const amount = Number((quantity * unitPrice).toFixed(2));
  invoice.lineItems.push({
    type,
    description,
    quantity,
    unitPrice,
    amount,
    referenceId,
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
