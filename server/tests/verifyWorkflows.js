const http = require('http');
const assert = require('assert');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../seed/seedData');

const request = async (baseUrl, path, { method = 'GET', token = null, body = null } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : Buffer.from(await res.arrayBuffer());
  return { status: res.status, data, contentType };
};

const runVerification = async () => {
  await connectDB();
  await seedDatabase();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    console.log('1. Testing authentication for all 6 roles...');
    const roleEmails = {
      super_admin: 'superadmin@orbithotel.com',
      hotel_manager: 'manager@orbithotel.com',
      receptionist: 'reception@orbithotel.com',
      housekeeping: 'housekeeping@orbithotel.com',
      restaurant_staff: 'restaurant@orbithotel.com',
      guest: 'guest@orbithotel.com',
    };
    const tokens = {};
    for (const [role, email] of Object.entries(roleEmails)) {
      const login = await request(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email, password: 'Orbit@2026' },
      });
      assert.strictEqual(login.status, 200, `Login failed for ${role}`);
      assert.strictEqual(login.data.data.user.role, role);
      tokens[role] = login.data.data.accessToken;
    }

    console.log('2. Verifying RBAC enforcement...');
    const guestDash = await request(baseUrl, '/dashboard/overview', { token: tokens.guest });
    assert.strictEqual(guestDash.status, 403, 'Guest should be forbidden from staff dashboard');

    const recepReports = await request(baseUrl, '/reports?type=daily_revenue', { token: tokens.receptionist });
    assert.strictEqual(recepReports.status, 403, 'Receptionist should be forbidden from executive reports');

    const mgrDash = await request(baseUrl, '/dashboard/overview', { token: tokens.hotel_manager });
    assert.strictEqual(mgrDash.status, 200, 'Manager should access dashboard overview');
    assert.ok(mgrDash.data.data.metrics.totalRooms === 18, 'Expected 18 seeded rooms');

    console.log('3. Verifying online reservation + double-booking prevention...');
    const roomsRes = await request(baseUrl, '/rooms?status=available&limit=5');
    assert.strictEqual(roomsRes.status, 200);
    const targetRoom = roomsRes.data.data.find((r) => r.roomNumber === '501');
    assert.ok(targetRoom, 'Room 501 should exist');

    const checkIn = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const checkOut = new Date(Date.now() + 13 * 86400000).toISOString().slice(0, 10);

    const booking1 = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.guest,
      body: { roomId: targetRoom._id, checkIn, checkOut, adults: 2 },
    });
    assert.strictEqual(booking1.status, 201, 'First reservation should succeed');
    const reservationId = booking1.data.data.reservation._id;
    const invoiceId = booking1.data.data.invoice._id;

    const bookingOverlap = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.guest,
      body: { roomId: targetRoom._id, checkIn, checkOut, adults: 2 },
    });
    assert.strictEqual(bookingOverlap.status, 409, 'Overlapping reservation must be rejected with 409');

    console.log('4. Verifying check-in, restaurant charge-to-room, payment, PDF invoice, and checkout...');
    const checkInRes = await request(baseUrl, `/reservations/${reservationId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_in' },
    });
    assert.strictEqual(checkInRes.status, 200);

    const menuRes = await request(baseUrl, '/restaurant/menu?availableOnly=true');
    const menuItem = menuRes.data.data.items[0];
    const orderRes = await request(baseUrl, '/restaurant/orders', {
      method: 'POST',
      token: tokens.guest,
      body: {
        orderType: 'room_service',
        reservationId,
        roomId: targetRoom._id,
        chargeToRoom: true,
        items: [{ menuItemId: menuItem._id, quantity: 2 }],
      },
    });
    assert.strictEqual(orderRes.status, 201);

    const invAfterOrder = await request(baseUrl, `/billing/invoices/${invoiceId}`, { token: tokens.receptionist });
    assert.ok(invAfterOrder.data.data.invoice.restaurantCharges > 0, 'Restaurant charges should post to folio');

    const balanceDue = invAfterOrder.data.data.invoice.balanceDue;
    const payRes = await request(baseUrl, '/billing/payments', {
      method: 'POST',
      token: tokens.receptionist,
      body: { invoiceId, amount: balanceDue, method: 'card', referenceCode: 'AUTH-TEST-99' },
    });
    assert.strictEqual(payRes.status, 201);
    assert.strictEqual(payRes.data.data.invoice.status, 'paid');

    const pdfRes = await request(baseUrl, `/billing/invoices/${invoiceId}/pdf`, { token: tokens.guest });
    assert.strictEqual(pdfRes.status, 200);
    assert.ok(pdfRes.data.slice(0, 4).toString() === '%PDF', 'Invoice export must return valid PDF');

    const checkOutRes = await request(baseUrl, `/reservations/${reservationId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_out' },
    });
    assert.strictEqual(checkOutRes.status, 200);

    const hkRes = await request(baseUrl, '/housekeeping?cleaningStatus=dirty', { token: tokens.housekeeping });
    assert.strictEqual(hkRes.status, 200);
    assert.ok(hkRes.data.data.some((t) => t.roomId?._id === targetRoom._id), 'Checkout should auto-create dirty housekeeping task');

    console.log('5. Verifying Reports CSV & PDF exports...');
    const csvRes = await request(baseUrl, '/reports/export?type=occupancy&format=csv', { token: tokens.super_admin });
    assert.strictEqual(csvRes.status, 200);
    assert.ok(csvRes.data.toString().includes('Room,Category'), 'CSV report header missing');

    const rptPdfRes = await request(baseUrl, '/reports/export?type=daily_revenue&format=pdf', { token: tokens.super_admin });
    assert.strictEqual(rptPdfRes.status, 200);
    assert.ok(rptPdfRes.data.slice(0, 4).toString() === '%PDF', 'Report PDF export must return valid PDF');

    console.log('ALL END-TO-END WORKFLOW TESTS PASSED!');
  } finally {
    server.close();
    await disconnectDB();
  }
};

runVerification()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('VERIFICATION FAILED:', err);
    process.exit(1);
  });
