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

    console.log('2. Verifying RBAC & approval boundary enforcement...');
    const guestDash = await request(baseUrl, '/dashboard/overview', { token: tokens.guest });
    assert.strictEqual(guestDash.status, 403, 'Guest should be forbidden from staff dashboard');

    const recepReports = await request(baseUrl, '/reports?type=daily_revenue', { token: tokens.receptionist });
    assert.strictEqual(recepReports.status, 403, 'Receptionist should be forbidden from executive reports');

    const recepPolicyEdit = await request(baseUrl, '/policies', {
      method: 'PUT',
      token: tokens.receptionist,
      body: { maxReceptionDiscountPercent: 90 },
    });
    assert.strictEqual(recepPolicyEdit.status, 403, 'Receptionist must not edit hotel policies');

    const mgrDash = await request(baseUrl, '/dashboard/overview', { token: tokens.hotel_manager });
    assert.strictEqual(mgrDash.status, 200, 'Manager should access dashboard overview');
    assert.strictEqual(mgrDash.data.data.metrics.totalRooms, 18, 'Expected 18 seeded rooms');
    assert.ok(mgrDash.data.data.metricDefinitions.occupancyRate, 'Dashboard should define occupancy calculation');

    console.log('3. Verifying rate/tax/fee preview, online reservation & double-booking block...');
    const roomsRes = await request(baseUrl, '/rooms?status=available&limit=20');
    assert.strictEqual(roomsRes.status, 200);
    const readyAvailable = roomsRes.data.data.filter((r) =>
      ['ready_for_guest', 'inspected'].includes(r.cleaningStatus)
    );
    assert.ok(readyAvailable.length >= 3, 'Expected at least 3 seeded available ready rooms');
    const room501 = readyAvailable.find((r) => r.roomNumber === '501') || readyAvailable[0];
    const extraRooms = readyAvailable.filter((r) => r._id !== room501._id);
    const room102 = extraRooms[0];
    const room103 = extraRooms[1];
    assert.ok(room501 && room102 && room103, 'Seeded ready rooms should exist');

    const checkIn = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const checkOut = new Date(Date.now() + 13 * 86400000).toISOString().slice(0, 10);

    const previewRes = await request(
      baseUrl,
      `/reservations/preview?roomId=${room501._id}&checkIn=${checkIn}&checkOut=${checkOut}`
    );
    assert.strictEqual(previewRes.status, 200);
    assert.strictEqual(previewRes.data.data.available, true);
    assert.ok(previewRes.data.data.pricing.feesAmount > 0 && previewRes.data.data.pricing.taxAmount > 0);

    const booking1 = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.guest,
      body: { roomId: room501._id, checkIn, checkOut, adults: 2 },
    });
    assert.strictEqual(booking1.status, 201, 'First reservation should succeed');
    const reservationId = booking1.data.data.reservation._id;
    const invoiceId = booking1.data.data.invoice._id;

    const bookingOverlap = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.guest,
      body: { roomId: room501._id, checkIn, checkOut, adults: 2 },
    });
    assert.strictEqual(bookingOverlap.status, 409, 'Overlapping reservation must be rejected with 409');

    console.log('4. Verifying check-in, restaurant folio charge, discount limit, payment & checkout...');
    const hkCheckInTry = await request(baseUrl, `/reservations/${reservationId}/status`, {
      method: 'PATCH',
      token: tokens.housekeeping,
      body: { status: 'checked_in' },
    });
    assert.strictEqual(hkCheckInTry.status, 403, 'Housekeeping cannot check guests in');

    const menuRes = await request(baseUrl, '/restaurant/menu?availableOnly=true');
    const menuItem = menuRes.data.data.items[0];
    const orderBeforeCheckIn = await request(baseUrl, '/restaurant/orders', {
      method: 'POST',
      token: tokens.guest,
      body: {
        orderType: 'room_service',
        reservationId,
        roomId: room501._id,
        chargeToRoom: true,
        items: [{ menuItemId: menuItem._id, quantity: 1 }],
      },
    });
    assert.strictEqual(orderBeforeCheckIn.status, 400, 'Cannot charge restaurant order to room before check-in');

    const checkInRes = await request(baseUrl, `/reservations/${reservationId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_in' },
    });
    assert.strictEqual(checkInRes.status, 200);
    assert.ok(checkInRes.data.data.reservation.checkedInAt);

    const orderRes = await request(baseUrl, '/restaurant/orders', {
      method: 'POST',
      token: tokens.guest,
      body: {
        orderType: 'room_service',
        reservationId,
        roomId: room501._id,
        chargeToRoom: true,
        items: [{ menuItemId: menuItem._id, quantity: 2 }],
      },
    });
    assert.strictEqual(orderRes.status, 201);

    // Verify receptionist cannot apply discount over policy limit (15%)
    const invBeforePay = await request(baseUrl, `/billing/invoices/${invoiceId}`, { token: tokens.receptionist });
    const overDiscount = await request(baseUrl, `/billing/invoices/${invoiceId}/discount`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { discountAmount: invBeforePay.data.data.invoice.subtotal * 0.5 },
    });
    assert.strictEqual(overDiscount.status, 403, 'Over-limit discount must require manager approval');

    // Verify unpaid balance blocks standard checkout
    const blockedCheckOut = await request(baseUrl, `/reservations/${reservationId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_out' },
    });
    assert.strictEqual(blockedCheckOut.status, 400, 'Checkout with unpaid balance must be blocked');

    const balanceDue = invBeforePay.data.data.invoice.balanceDue;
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

    console.log('5. Verifying dirty room blocks check-in until housekeeping marks ready...');
    const future2In = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
    const future2Out = new Date(Date.now() + 22 * 86400000).toISOString().slice(0, 10);
    const bookingDirtyRoom = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.guest,
      body: { roomId: room501._id, checkIn: future2In, checkOut: future2Out, adults: 1 },
    });
    assert.strictEqual(bookingDirtyRoom.status, 201);
    const dirtyResId = bookingDirtyRoom.data.data.reservation._id;

    const dirtyCheckInBlock = await request(baseUrl, `/reservations/${dirtyResId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_in' },
    });
    assert.strictEqual(dirtyCheckInBlock.status, 400, 'Dirty room check-in must be blocked');

    const hkRes = await request(baseUrl, '/housekeeping?cleaningStatus=dirty', { token: tokens.housekeeping });
    const hkTask = hkRes.data.data.find((t) => t.roomId?._id === room501._id);
    assert.ok(hkTask, 'Checkout should auto-create dirty housekeeping task');

    const hkStep = await request(baseUrl, `/housekeeping/${hkTask._id}`, {
      method: 'PATCH',
      token: tokens.housekeeping,
      body: { cleaningStatus: 'ready_for_guest', reason: 'Cleaned & supervisor inspected' },
    });
    assert.strictEqual(hkStep.status, 200);

    const readyCheckIn = await request(baseUrl, `/reservations/${dirtyResId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_in' },
    });
    assert.strictEqual(readyCheckIn.status, 200, 'Ready room check-in should now succeed');

    console.log('6. Verifying manager exception approval for unpaid checkout...');
    const excCreate = await request(baseUrl, '/policies/exceptions', {
      method: 'POST',
      token: tokens.receptionist,
      body: {
        type: 'unpaid_checkout',
        reservationId: dirtyResId,
        reason: 'VIP corporate guest guaranteed settled via direct invoice',
      },
    });
    assert.strictEqual(excCreate.status, 201);
    const excId = excCreate.data.data.exception._id;

    const recepSelfApprove = await request(baseUrl, `/policies/exceptions/${excId}`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'approved' },
    });
    assert.strictEqual(recepSelfApprove.status, 403, 'Receptionist cannot approve own exception');

    const mgrApprove = await request(baseUrl, `/policies/exceptions/${excId}`, {
      method: 'PATCH',
      token: tokens.hotel_manager,
      body: { status: 'approved', decisionNotes: 'Verified corporate billing account' },
    });
    assert.strictEqual(mgrApprove.status, 200);

    const excCheckOut = await request(baseUrl, `/reservations/${dirtyResId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_out' },
    });
    assert.strictEqual(excCheckOut.status, 200, 'Approved exception allows unpaid checkout');

    console.log('7. Verifying walk-in ID check, cancellation, and maintenance blocking...');
    const walkInToday = new Date().toISOString().slice(0, 10);
    const walkInOut = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const walkInRes = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.receptionist,
      body: {
        roomId: room102._id,
        checkIn: walkInToday,
        checkOut: walkInOut,
        adults: 1,
        source: 'walk_in',
        guestDetails: {
          firstName: 'Walkin',
          lastName: 'GuestNoId',
          email: 'walkin.noid@example.com',
          phone: '+1-555-0199',
        },
      },
    });
    assert.strictEqual(walkInRes.status, 201);
    const walkInId = walkInRes.data.data.reservation._id;

    const noIdCheckIn = await request(baseUrl, `/reservations/${walkInId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'checked_in' },
    });
    assert.strictEqual(noIdCheckIn.status, 400, 'Check-in without ID verification must fail');

    const cancelWalkIn = await request(baseUrl, `/reservations/${walkInId}/status`, {
      method: 'PATCH',
      token: tokens.receptionist,
      body: { status: 'cancelled', cancellationReason: 'Guest lacked valid ID' },
    });
    assert.strictEqual(cancelWalkIn.status, 200);

    const mntTicket = await request(baseUrl, '/maintenance', {
      method: 'POST',
      token: tokens.housekeeping,
      body: {
        roomId: room103._id,
        title: 'Water pipe leak in bathroom',
        description: 'Requires plumber before room can be sold',
        category: 'plumbing',
        severity: 'critical',
        putRoomUnderMaintenance: true,
      },
    });
    assert.strictEqual(mntTicket.status, 201);

    const blockedRoomBook = await request(baseUrl, '/reservations', {
      method: 'POST',
      token: tokens.guest,
      body: { roomId: room103._id, checkIn: future2In, checkOut: future2Out, adults: 1 },
    });
    assert.strictEqual(blockedRoomBook.status, 400, 'Room out of service must be blocked from reservation');

    const resolveMnt = await request(baseUrl, `/maintenance/${mntTicket.data.data.request._id}`, {
      method: 'PATCH',
      token: tokens.hotel_manager,
      body: { status: 'resolved', returnToService: true, resolutionNotes: 'Pipe valve replaced' },
    });
    assert.strictEqual(resolveMnt.status, 200);

    console.log('8. Verifying daily shift discrepancies, handover & reconciliation + Reports exports...');
    const shiftStart = await request(baseUrl, '/shifts', {
      method: 'POST',
      token: tokens.receptionist,
      body: {
        shiftName: 'morning',
        checklist: { arrivalsReviewed: true, departuresReviewed: true, roomReadinessReviewed: true, unresolvedRequestsReviewed: true, cashDrawerCounted: true },
        handoverNotes: 'All morning arrivals checked smoothly.',
      },
    });
    assert.strictEqual(shiftStart.status, 201);
    const shiftId = shiftStart.data.data.report._id;

    const discRes = await request(baseUrl, `/shifts/${shiftId}/discrepancies`, {
      method: 'POST',
      token: tokens.receptionist,
      body: { type: 'cash_short', expectedAmount: 500, actualAmount: 495, description: 'Pending petty cash receipt' },
    });
    assert.strictEqual(discRes.status, 200);

    const handoverRes = await request(baseUrl, `/shifts/${shiftId}/handover`, {
      method: 'POST',
      token: tokens.receptionist,
      body: { handoverNotes: 'Afternoon team to follow up petty cash receipt.' },
    });
    assert.strictEqual(handoverRes.status, 200);

    const reconcileRes = await request(baseUrl, `/shifts/${shiftId}/reconcile`, {
      method: 'PATCH',
      token: tokens.hotel_manager,
    });
    assert.strictEqual(reconcileRes.status, 200);
    assert.strictEqual(reconcileRes.data.data.report.status, 'reconciled');

    const csvRes = await request(baseUrl, '/reports/export?type=occupancy&format=csv', { token: tokens.super_admin });
    assert.strictEqual(csvRes.status, 200);
    assert.ok(csvRes.data.toString().includes('Room,Category'), 'CSV report header missing');

    const rptPdfRes = await request(baseUrl, '/reports/export?type=daily_revenue&format=pdf', { token: tokens.super_admin });
    assert.strictEqual(rptPdfRes.status, 200);
    assert.ok(rptPdfRes.data.slice(0, 4).toString() === '%PDF', 'Report PDF export must return valid PDF');

    console.log('9. Verifying Super Admin Governance Console APIs & Strict RBAC Separation...');
    // Hotel Manager & Receptionist must NOT access Super Admin Console endpoints
    const mgrAdminOverview = await request(baseUrl, '/admin/overview', { token: tokens.hotel_manager });
    assert.strictEqual(mgrAdminOverview.status, 403, 'Hotel Manager must be forbidden from Super Admin overview');

    const recepAdminOverview = await request(baseUrl, '/admin/overview', { token: tokens.receptionist });
    assert.strictEqual(recepAdminOverview.status, 403, 'Receptionist must be forbidden from Super Admin overview');

    const mgrAdminSettings = await request(baseUrl, '/admin/settings', {
      method: 'PUT',
      token: tokens.hotel_manager,
      body: { currency: 'USD' },
    });
    assert.strictEqual(mgrAdminSettings.status, 403, 'Hotel Manager must be forbidden from editing Super Admin system settings');

    // Super Admin Overview & Health
    const saOverview = await request(baseUrl, '/admin/overview', { token: tokens.super_admin });
    assert.strictEqual(saOverview.status, 200, 'Super Admin overview should succeed');
    assert.ok(saOverview.data.data.stats.totalStaffAccounts >= 1, 'Expected live staff count');
    assert.strictEqual(saOverview.data.data.stats.totalRooms, 18, 'Expected 18 hotel rooms');
    assert.ok(Array.isArray(saOverview.data.data.staffByRole), 'Expected staffByRole chart array');

    const saHealth = await request(baseUrl, '/admin/health', { token: tokens.super_admin });
    assert.strictEqual(saHealth.status, 200, 'Super Admin health check should succeed');
    assert.strictEqual(saHealth.data.data.health.apiStatus, 'Operational');
    assert.strictEqual(saHealth.data.data.health.databaseStatus, 'Operational');

    // Hotel Information & System Settings (ETB currency & policy sync)
    const publicCfgBefore = await request(baseUrl, '/admin/public-config');
    assert.strictEqual(publicCfgBefore.status, 200);
    assert.strictEqual(publicCfgBefore.data.data.config.currency, 'ETB');

    const hotelInfoUpd = await request(baseUrl, '/admin/hotel-info', {
      method: 'PUT',
      token: tokens.super_admin,
      body: {
        hotelName: 'Orbit International Hotel',
        city: 'Addis Ababa',
        currency: 'ETB',
        checkInTime: '14:00',
        checkOutTime: '12:00',
      },
    });
    assert.strictEqual(hotelInfoUpd.status, 200);
    assert.strictEqual(hotelInfoUpd.data.data.config.currency, 'ETB');

    const sysSettingsUpd = await request(baseUrl, '/admin/settings', {
      method: 'PUT',
      token: tokens.super_admin,
      body: {
        currency: 'ETB',
        invoicePrefix: 'ORB-INV',
        policyUpdates: { taxRate: 0.15 },
      },
    });
    assert.strictEqual(sysSettingsUpd.status, 200);
    assert.strictEqual(sysSettingsUpd.data.data.config.invoicePrefix, 'ORB-INV');

    // Departments & Service Catalog
    const deptList = await request(baseUrl, '/admin/departments', { token: tokens.super_admin });
    assert.strictEqual(deptList.status, 200);
    assert.ok(deptList.data.data.departments.length >= 6, 'Expected 6 seeded departments');

    const newDept = await request(baseUrl, '/admin/departments', {
      method: 'POST',
      token: tokens.super_admin,
      body: { name: 'Executive Concierge Desk', description: 'VIP airport & city transfers' },
    });
    assert.strictEqual(newDept.status, 201);

    const newService = await request(baseUrl, '/admin/services', {
      method: 'POST',
      token: tokens.super_admin,
      body: {
        code: 'SRV-VIP-TRANSFER',
        name: 'VIP Bole Airport Chauffeur',
        department: 'front_desk',
        feeType: 'flat',
        defaultPrice: 1800,
        description: 'Private sedan pickup with meet & greet',
      },
    });
    assert.strictEqual(newService.status, 201);

    // Staff Guards: Last Active Super Admin cannot be deactivated; Reset Password works; Role guard retains roles:manage
    const staffListRes = await request(baseUrl, '/staff?limit=50', { token: tokens.super_admin });
    assert.strictEqual(staffListRes.status, 200);
    const superAdminStaff = staffListRes.data.data.find((s) => s.userId?.role === 'super_admin');
    const receptionStaff = staffListRes.data.data.find((s) => s.userId?.role === 'receptionist');
    assert.ok(superAdminStaff && receptionStaff, 'Seeded super_admin and receptionist staff must exist');

    const deactivateLastSa = await request(baseUrl, `/staff/${superAdminStaff._id}/toggle-active`, {
      method: 'PATCH',
      token: tokens.super_admin,
      body: { reason: 'Attempt test' },
    });
    assert.strictEqual(deactivateLastSa.status, 400, 'Last active Super Admin cannot be deactivated');

    const resetPwdRes = await request(baseUrl, `/staff/${receptionStaff._id}/reset-password`, {
      method: 'POST',
      token: tokens.super_admin,
      body: { newPassword: 'Orbit@2026', reason: 'Verification reset' },
    });
    assert.strictEqual(resetPwdRes.status, 200);

    const stripRolesManage = await request(baseUrl, '/staff/roles/super_admin', {
      method: 'PUT',
      token: tokens.super_admin,
      body: { permissions: ['staff:view'], reason: 'Privilege strip test' },
    });
    assert.strictEqual(stripRolesManage.status, 400, 'Super Admin role must retain roles:manage');

    // Audit Logs, CSV Export & Super Admin Reports
    const auditLogsRes = await request(baseUrl, '/admin/audit-logs?limit=20', { token: tokens.super_admin });
    assert.strictEqual(auditLogsRes.status, 200);
    assert.ok(auditLogsRes.data.data.length >= 1, 'Expected recorded administrative audit logs');

    const auditCsv = await request(baseUrl, '/admin/audit-logs/export', { token: tokens.super_admin });
    assert.strictEqual(auditCsv.status, 200);
    assert.ok(auditCsv.data.toString().includes('Timestamp,Staff Member'), 'Audit CSV header missing');

    const saStaffReport = await request(baseUrl, '/reports?type=staff_accounts', { token: tokens.super_admin });
    assert.strictEqual(saStaffReport.status, 200);
    assert.ok(Array.isArray(saStaffReport.data.data.report.rows), 'Staff Accounts report must return rows');

    const saAuditReport = await request(baseUrl, '/reports?type=audit_report', { token: tokens.super_admin });
    assert.strictEqual(saAuditReport.status, 200);
    assert.ok(Array.isArray(saAuditReport.data.data.report.rows), 'Audit report must return rows');

    const saAuditPdf = await request(baseUrl, '/reports/export?type=audit_report&format=pdf', { token: tokens.super_admin });
    assert.strictEqual(saAuditPdf.status, 200);
    assert.ok(saAuditPdf.data.slice(0, 4).toString() === '%PDF', 'Audit PDF export must return valid PDF');

    console.log('ALL END-TO-END HOSPITALITY & SUPER ADMIN GOVERNANCE TESTS PASSED!');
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
