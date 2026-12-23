import { useCallback, useEffect, useState } from 'react';
import {
  LogIn,
  LogOut,
  UserPlus,
  CreditCard,
  FileDown,
  DoorOpen,
  ArrowRightLeft,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

export default function ReceptionDeskPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const isManager = [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role);

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Walk-In Modal
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInSaving, setWalkInSaving] = useState(false);
  const [walkInPreview, setWalkInPreview] = useState(null);
  const [walkIn, setWalkIn] = useState(() => {
    const today = new Date();
    const out = new Date(today);
    out.setDate(out.getDate() + 1);
    return {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      idType: 'passport',
      idNumber: '',
      roomId: '',
      checkIn: today.toISOString().slice(0, 10),
      checkOut: out.toISOString().slice(0, 10),
      adults: 1,
      paymentArrangement: 'pay_at_checkin',
      specialRequests: '',
    };
  });

  // Check-In Verification Modal
  const [checkInTarget, setCheckInTarget] = useState(null);
  const [checkInForm, setCheckInForm] = useState({
    idType: 'passport',
    idNumber: '',
    paymentArrangement: 'pay_at_checkin',
    notes: '',
    reassignRoomId: '',
  });
  const [checkingIn, setCheckingIn] = useState(false);

  // Check-Out Verification Modal
  const [checkOutTarget, setCheckOutTarget] = useState(null);
  const [checkOutInvoice, setCheckOutInvoice] = useState(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  // Folio / Payment Modal
  const [folioTarget, setFolioTarget] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'card', referenceCode: '' });
  const [paying, setPaying] = useState(false);

  // Room Reassign Modal
  const [reassignTarget, setReassignTarget] = useState(null);
  const [newRoomId, setNewRoomId] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/reception/overview');
      setOverview(res.data?.data || null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!walkInOpen || !walkIn.roomId || !walkIn.checkIn || !walkIn.checkOut) {
      setWalkInPreview(null);
      return;
    }
    api
      .get(`/reservations/preview?roomId=${walkIn.roomId}&checkIn=${walkIn.checkIn}&checkOut=${walkIn.checkOut}`)
      .then((res) => setWalkInPreview(res.data?.data || null))
      .catch(() => setWalkInPreview(null));
  }, [walkInOpen, walkIn.roomId, walkIn.checkIn, walkIn.checkOut]);

  const openCheckInModal = (res) => {
    setCheckInTarget(res);
    setCheckInForm({
      idType: res.guestId?.idType || 'passport',
      idNumber: res.guestId?.idNumber || '',
      paymentArrangement: res.paymentArrangement || 'pay_at_checkin',
      notes: '',
      reassignRoomId: '',
    });
  };

  const handleConfirmCheckIn = async (e) => {
    e.preventDefault();
    if (!checkInTarget) return;
    setCheckingIn(true);
    try {
      if (checkInForm.reassignRoomId && checkInForm.reassignRoomId !== checkInTarget.roomId?._id) {
        await api.post('/reception/assign-room', {
          reservationId: checkInTarget._id,
          roomId: checkInForm.reassignRoomId,
          reason: 'Reassigned at check-in to a ready room',
        });
      }
      await api.patch(`/reservations/${checkInTarget._id}/status`, {
        status: 'checked_in',
        paymentArrangement: checkInForm.paymentArrangement,
        idVerification: {
          verified: true,
          idType: checkInForm.idType,
          idNumber: checkInForm.idNumber,
          notes: checkInForm.notes,
        },
      });
      addToast({ title: 'Guest Checked In', message: `${checkInTarget.bookingRef} checked in cleanly.`, type: 'success' });
      setCheckInTarget(null);
      loadOverview();
    } catch (err) {
      addToast({ title: 'Check-In Blocked', message: err.message, type: 'error' });
    } finally {
      setCheckingIn(false);
    }
  };

  const openCheckOutModal = async (res) => {
    setCheckOutTarget(res);
    setOverrideReason('');
    const detail = await api.get(`/reservations/${res._id}`);
    setCheckOutInvoice(detail.data?.data?.invoice || null);
  };

  const handleConfirmCheckOut = async () => {
    if (!checkOutTarget) return;
    setCheckingOut(true);
    try {
      await api.patch(`/reservations/${checkOutTarget._id}/status`, {
        status: 'checked_out',
        managerOverrideReason: overrideReason || undefined,
      });
      addToast({
        title: 'Guest Checked Out',
        message: 'Checkout recorded. Room marked Vacant-Dirty & sent to housekeeping.',
        type: 'success',
      });
      setCheckOutTarget(null);
      loadOverview();
    } catch (err) {
      addToast({ title: 'Check-Out Blocked', message: err.message, type: 'error' });
    } finally {
      setCheckingOut(false);
    }
  };

  const requestUnpaidCheckoutApproval = async () => {
    if (!checkOutTarget || !checkOutInvoice) return;
    const reason = overrideReason.trim() || window.prompt('Enter reason for allowing checkout with unpaid balance:');
    if (!reason || reason.trim().length < 5) {
      addToast({ title: 'Reason Required', message: 'Please provide at least 5 characters.', type: 'info' });
      return;
    }
    try {
      await api.post('/policies/exceptions', {
        type: 'unpaid_checkout',
        reservationId: checkOutTarget._id,
        invoiceId: checkOutInvoice._id,
        guestId: checkOutTarget.guestId?._id,
        requestedAmount: checkOutInvoice.balanceDue,
        reason,
      });
      addToast({ title: 'Approval Requested', message: 'Unpaid checkout exception sent to Hotel Manager.', type: 'info' });
    } catch (err) {
      addToast({ title: 'Request Error', message: err.message, type: 'error' });
    }
  };

  const handleCreateWalkIn = async (e) => {
    e.preventDefault();
    setWalkInSaving(true);
    try {
      const res = await api.post('/reservations', {
        roomId: walkIn.roomId,
        checkIn: walkIn.checkIn,
        checkOut: walkIn.checkOut,
        adults: Number(walkIn.adults),
        paymentArrangement: walkIn.paymentArrangement,
        source: 'walk_in',
        specialRequests: walkIn.specialRequests,
        guestDetails: {
          firstName: walkIn.firstName,
          lastName: walkIn.lastName,
          email: walkIn.email,
          phone: walkIn.phone,
          idType: walkIn.idType,
          idNumber: walkIn.idNumber,
        },
      });
      const createdId = res.data?.data?.reservation?._id;
      if (createdId && walkIn.checkIn === new Date().toISOString().slice(0, 10)) {
        await api.patch(`/reservations/${createdId}/status`, {
          status: 'checked_in',
          paymentArrangement: walkIn.paymentArrangement,
          idVerification: { verified: true, idType: walkIn.idType, idNumber: walkIn.idNumber },
        });
      }
      addToast({ title: 'Walk-In Checked In', message: 'Guest registered, ID verified, and folio created.', type: 'success' });
      setWalkInOpen(false);
      loadOverview();
    } catch (err) {
      addToast({ title: 'Walk-In Blocked', message: err.message, type: 'error' });
    } finally {
      setWalkInSaving(false);
    }
  };

  const openFolio = async (reservation) => {
    setFolioTarget(reservation);
    const res = await api.get(`/reservations/${reservation._id}`);
    const inv = res.data?.data?.invoice;
    setInvoiceData(inv);
    setPayForm({ amount: inv?.balanceDue || '', method: 'card', referenceCode: '' });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!invoiceData) return;
    setPaying(true);
    try {
      await api.post('/billing/payments', {
        invoiceId: invoiceData._id,
        amount: Number(payForm.amount),
        method: payForm.method,
        referenceCode: payForm.referenceCode,
      });
      addToast({ title: 'Payment Collected', message: 'Receipt issued and balance updated.', type: 'success' });
      const res = await api.get(`/reservations/${folioTarget._id}`);
      setInvoiceData(res.data?.data?.invoice);
      setPayForm((p) => ({ ...p, amount: res.data?.data?.invoice?.balanceDue || 0 }));
      loadOverview();
    } catch (err) {
      addToast({ title: 'Payment Error', message: err.message, type: 'error' });
    } finally {
      setPaying(false);
    }
  };

  const handleReassignRoom = async () => {
    if (!reassignTarget || !newRoomId) return;
    try {
      await api.post('/reception/assign-room', {
        reservationId: reassignTarget._id,
        roomId: newRoomId,
        reason: reassignReason || 'Front desk room reassignment',
      });
      addToast({ title: 'Room Assigned', message: 'Reservation moved to selected room.', type: 'success' });
      setReassignTarget(null);
      setReassignReason('');
      loadOverview();
    } catch (err) {
      addToast({ title: 'Reassign Blocked', message: err.message, type: 'error' });
    }
  };

  if (loading && !overview) return <LoadingSpinner fullScreen label="Loading Front Desk Console..." />;
  if (!overview) return null;

  const { arrivalsToday, departuresToday, inHouse, rooms, roomCounts } = overview;
  const readyRooms = rooms.filter(
    (r) => !['maintenance', 'out_of_service', 'occupied'].includes(r.status) && ['ready_for_guest', 'inspected'].includes(r.cleaningStatus)
  );

  const filterList = (list) => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (r) =>
        r.bookingRef?.toLowerCase().includes(q) ||
        `${r.guestId?.firstName} ${r.guestId?.lastName}`.toLowerCase().includes(q) ||
        r.roomId?.roomNumber?.toLowerCase().includes(q)
    );
  };

  const checkInRoom = rooms.find((r) => r._id === (checkInForm.reassignRoomId || checkInTarget?.roomId?._id));
  const isCheckInRoomReady =
    checkInRoom &&
    !['maintenance', 'out_of_service', 'occupied'].includes(checkInRoom.status) &&
    ['ready_for_guest', 'inspected'].includes(checkInRoom.cleaningStatus);

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Front Office"
        title="Receptionist Console"
        actions={
          <>
            <input
              type="text"
              placeholder="Search guest, ref, room..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="luxury-input h-8 w-44 sm:w-52"
            />
            <Button
              size="sm"
              variant="gold"
              icon={UserPlus}
              onClick={() => {
                setWalkIn((w) => ({ ...w, roomId: readyRooms[0]?._id || '' }));
                setWalkInOpen(true);
              }}
            >
              Walk-In Check-In
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard title="Arrivals" value={arrivalsToday.length} subtitle="Today" icon={LogIn} accent="emerald" />
        <StatCard title="Departures" value={departuresToday.length} subtitle="Today" icon={LogOut} accent="amber" />
        <StatCard title="In-House" value={inHouse.length} subtitle="Occupied" icon={DoorOpen} accent="navy" />
        <StatCard title="Vacant Ready" value={roomCounts.vacantReady ?? roomCounts.available} subtitle="Clean & ready" icon={CreditCard} accent="emerald" />
        <StatCard title="Awaiting Clean" value={roomCounts.vacantDirty ?? 0} subtitle={`${roomCounts.outOfService || 0} out of service`} icon={AlertCircle} accent="rose" />
      </div>

      {/* Arrivals & Departures */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="luxury-card p-3.5">
          <h3 className="border-b border-[var(--border-color)] pb-2 text-[13.5px] font-semibold text-[var(--text-primary)]">
            Check-In Queue ({filterList(arrivalsToday).length})
          </h3>
          <div className="mt-3 space-y-2.5">
            {filterList(arrivalsToday).length === 0 ? (
              <p className="py-5 text-center text-[12px] text-[var(--text-secondary)]">No pending arrivals matching filter.</p>
            ) : (
              filterList(arrivalsToday).map((res) => (
                <div key={res._id} className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11.5px] font-semibold text-[var(--accent-primary)]">{res.bookingRef}</span>
                      <Badge status={res.status} />
                      <Badge status={res.roomId?.cleaningStatus} />
                    </div>
                    <p className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)]">
                      {res.guestId?.firstName} {res.guestId?.lastName}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      Room {res.roomId?.roomNumber} • {res.categoryId?.name} • {res.nights} nt
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={ArrowRightLeft}
                      onClick={() => { setReassignTarget(res); setNewRoomId(res.roomId?._id); }}
                    >
                      Room
                    </Button>
                    <Button size="sm" variant="primary" icon={LogIn} onClick={() => openCheckInModal(res)}>
                      Check In Guest
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="luxury-card p-3.5">
          <h3 className="border-b border-[var(--border-color)] pb-2 text-[13.5px] font-semibold text-[var(--text-primary)]">
            In-House &amp; Departures ({filterList(inHouse).length})
          </h3>
          <div className="mt-3 space-y-2.5">
            {filterList(inHouse).length === 0 ? (
              <p className="py-5 text-center text-[12px] text-[var(--text-secondary)]">No in-house guests matching filter.</p>
            ) : (
              filterList(inHouse).map((res) => (
                <div key={res._id} className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11.5px] font-semibold text-[var(--accent-primary)]">Room {res.roomId?.roomNumber}</span>
                      <Badge status={res.invoiceStatus || res.paymentStatus} />
                      {res.balanceDue > 0 && (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          Due: ${res.balanceDue.toFixed(2)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)]">
                      {res.guestId?.firstName} {res.guestId?.lastName}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {res.bookingRef} • Out {new Date(res.checkOut).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" icon={CreditCard} onClick={() => openFolio(res)}>
                      Folio
                    </Button>
                    <Button size="sm" variant="gold" icon={LogOut} onClick={() => openCheckOutModal(res)}>
                      Check Out Guest
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Live Room Availability & Housekeeping Rack */}
      <div className="luxury-card p-3.5">
        <h3 className="mb-2.5 text-[13.5px] font-semibold text-[var(--text-primary)]">
          Live Room Occupancy &amp; Housekeeping Rack
        </h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
          {rooms.map((r) => (
            <div
              key={r._id}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[14px] font-semibold text-[var(--text-primary)]">{r.roomNumber}</span>
                <Badge status={r.status} />
              </div>
              <p className="mt-1 truncate text-[11px] text-[var(--text-secondary)]">{r.categoryId?.name}</p>
              <div className="mt-1">
                <Badge status={r.cleaningStatus} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Check-In Verification Modal */}
      <Modal
        isOpen={Boolean(checkInTarget)}
        onClose={() => setCheckInTarget(null)}
        title={`Check In Guest — ${checkInTarget?.bookingRef || ''}`}
        subtitle={`${checkInTarget?.guestId?.firstName} ${checkInTarget?.guestId?.lastName}`}
      >
        {checkInTarget && (
          <form onSubmit={handleConfirmCheckIn} className="space-y-3.5">
            {!isCheckInRoomReady && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-[12px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                <p className="font-semibold">
                  Room {checkInRoom?.roomNumber} is {checkInRoom?.status === 'occupied' ? 'occupied' : checkInRoom?.cleaningStatus?.replace(/_/g, ' ')}.
                </p>
                <p className="mt-0.5">
                  Select another clean, ready room below or wait for housekeeping to mark it Ready before checking the guest in.
                </p>
              </div>
            )}

            <div className="grid gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-[12px] sm:grid-cols-3">
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Stay Dates</p>
                <p className="font-semibold">
                  {new Date(checkInTarget.checkIn).toLocaleDateString()} → {new Date(checkInTarget.checkOut).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Nightly Rate</p>
                <p className="font-semibold">${checkInTarget.ratePerNight}/nt ({checkInTarget.nights} nt)</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Estimated Total</p>
                <p className="font-semibold text-[var(--accent-primary)]">${checkInTarget.totalAmount?.toFixed(2)}</p>
              </div>
            </div>

            <div>
              <label className="luxury-label">Room Assignment (Ready Rooms)</label>
              <select
                value={checkInForm.reassignRoomId || checkInTarget.roomId?._id}
                onChange={(e) => setCheckInForm((f) => ({ ...f, reassignRoomId: e.target.value }))}
                className="luxury-input"
              >
                <option value={checkInTarget.roomId?._id}>
                  Assigned: Room {checkInTarget.roomId?.roomNumber} ({checkInTarget.roomId?.cleaningStatus?.replace(/_/g, ' ')})
                </option>
                {readyRooms
                  .filter((r) => r._id !== checkInTarget.roomId?._id)
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      Switch to Ready Room {r.roomNumber} — {r.categoryId?.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="luxury-label">Government ID Type</label>
                <select
                  value={checkInForm.idType}
                  onChange={(e) => setCheckInForm((f) => ({ ...f, idType: e.target.value }))}
                  className="luxury-input"
                >
                  <option value="passport">Passport</option>
                  <option value="national_id">National ID</option>
                  <option value="driver_license">Driver License</option>
                </select>
              </div>
              <div>
                <label className="luxury-label">ID / Passport Number *</label>
                <input
                  required
                  value={checkInForm.idNumber}
                  onChange={(e) => setCheckInForm((f) => ({ ...f, idNumber: e.target.value }))}
                  placeholder="Enter ID number checked at desk"
                  className="luxury-input"
                />
              </div>
            </div>

            <div>
              <label className="luxury-label">Payment Arrangement</label>
              <select
                value={checkInForm.paymentArrangement}
                onChange={(e) => setCheckInForm((f) => ({ ...f, paymentArrangement: e.target.value }))}
                className="luxury-input"
              >
                <option value="pay_at_checkin">Pay at Check-In</option>
                <option value="card_guarantee">Card Guarantee / Incidentals Hold</option>
                <option value="prepaid">Prepaid Full Stay</option>
                <option value="corporate_bill">Corporate Direct Bill</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setCheckInTarget(null)}>Cancel</Button>
              <Button type="submit" variant="gold" loading={checkingIn} disabled={!isCheckInRoomReady}>
                Check In Guest
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Check-Out Verification Modal */}
      <Modal
        isOpen={Boolean(checkOutTarget)}
        onClose={() => setCheckOutTarget(null)}
        title={`Check Out Guest — ${checkOutTarget?.bookingRef || ''}`}
        subtitle={`Room ${checkOutTarget?.roomId?.roomNumber} • ${checkOutTarget?.guestId?.firstName} ${checkOutTarget?.guestId?.lastName}`}
      >
        {checkOutInvoice && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-center">
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Total Charges</p>
                <p className="text-[15px] font-semibold tabular-nums">${checkOutInvoice.totalAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Paid</p>
                <p className="text-[15px] font-semibold text-emerald-600 tabular-nums">${checkOutInvoice.paidAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Balance Due</p>
                <p className="text-[15px] font-semibold text-rose-600 tabular-nums">${checkOutInvoice.balanceDue.toFixed(2)}</p>
              </div>
            </div>

            {checkOutInvoice.balanceDue > 0.01 && (
              <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-[12px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4" /> Unpaid Balance Prevents Standard Check-Out
                </p>
                <p>
                  Collect the remaining ${checkOutInvoice.balanceDue.toFixed(2)} via Folio Payment, or request Hotel Manager exception approval below.
                </p>
                <input
                  placeholder="Exception / Manager Override Reason..."
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="luxury-input"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const target = checkOutTarget;
                      setCheckOutTarget(null);
                      openFolio(target);
                    }}
                  >
                    Open Folio &amp; Collect Payment
                  </Button>
                  {!isManager && (
                    <Button size="sm" variant="primary" onClick={requestUnpaidCheckoutApproval}>
                      Request Manager Exception
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={() => setCheckOutTarget(null)}>Cancel</Button>
              <Button variant="gold" loading={checkingOut} onClick={handleConfirmCheckOut}>
                Check Out Guest
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Walk-In Modal */}
      <Modal isOpen={walkInOpen} onClose={() => setWalkInOpen(false)} title="Walk-In Registration & Check-In">
        <form onSubmit={handleCreateWalkIn} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">First Name</label>
              <input required value={walkIn.firstName} onChange={(e) => setWalkIn((w) => ({ ...w, firstName: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Last Name</label>
              <input required value={walkIn.lastName} onChange={(e) => setWalkIn((w) => ({ ...w, lastName: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Email</label>
              <input required type="email" value={walkIn.email} onChange={(e) => setWalkIn((w) => ({ ...w, email: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Phone</label>
              <input required value={walkIn.phone} onChange={(e) => setWalkIn((w) => ({ ...w, phone: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Passport / ID Number *</label>
              <input required value={walkIn.idNumber} onChange={(e) => setWalkIn((w) => ({ ...w, idNumber: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Assign Ready Room</label>
              <select required value={walkIn.roomId} onChange={(e) => setWalkIn((w) => ({ ...w, roomId: e.target.value }))} className="luxury-input">
                <option value="">Select Ready Room...</option>
                {readyRooms.map((r) => (
                  <option key={r._id} value={r._id}>
                    Room {r.roomNumber} — {r.categoryId?.name} (${r.priceOverride ?? r.categoryId?.basePricePerNight}/nt)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Check-In</label>
              <input type="date" required value={walkIn.checkIn} onChange={(e) => setWalkIn((w) => ({ ...w, checkIn: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Check-Out</label>
              <input type="date" required value={walkIn.checkOut} onChange={(e) => setWalkIn((w) => ({ ...w, checkOut: e.target.value }))} className="luxury-input" />
            </div>
          </div>

          {walkInPreview?.pricing && (
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-[12px]">
              {!walkInPreview.available && (
                <p className="mb-1.5 font-semibold text-rose-600">{walkInPreview.conflictReason}</p>
              )}
              <div className="flex justify-between">
                <span>${walkInPreview.pricing.ratePerNight}/nt × {walkInPreview.pricing.nights} nt</span>
                <span className="tabular-nums">${walkInPreview.pricing.roomCharges.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Service Fees</span>
                <span className="tabular-nums">${walkInPreview.pricing.feesAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Tax ({Math.round(walkInPreview.pricing.taxRate * 100)}%)</span>
                <span className="tabular-nums">${walkInPreview.pricing.taxAmount.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-[var(--border-color)] pt-1 font-semibold">
                <span>Total Before Confirmation</span>
                <span className="tabular-nums text-[var(--accent-primary)]">${walkInPreview.pricing.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setWalkInOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={walkInSaving} disabled={walkInPreview && !walkInPreview.available}>
              Complete Walk-In &amp; Check In
            </Button>
          </div>
        </form>
      </Modal>

      {/* Folio & Payment Modal */}
      <Modal
        isOpen={Boolean(folioTarget)}
        onClose={() => setFolioTarget(null)}
        title={`Guest Folio — ${folioTarget?.bookingRef || ''}`}
        subtitle={`Room ${folioTarget?.roomId?.roomNumber} • ${folioTarget?.guestId?.firstName} ${folioTarget?.guestId?.lastName}`}
      >
        {invoiceData && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5 text-center">
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Total Bill</p>
                <p className="text-[16px] font-semibold tabular-nums text-[var(--text-primary)]">${invoiceData.totalAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Paid</p>
                <p className="text-[16px] font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">${invoiceData.paidAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">Balance Due</p>
                <p className="text-[16px] font-semibold text-rose-600 tabular-nums dark:text-rose-400">${invoiceData.balanceDue.toFixed(2)}</p>
              </div>
            </div>

            {invoiceData.balanceDue > 0 && (
              <form onSubmit={handleRecordPayment} className="space-y-3 rounded-lg border border-[var(--border-color)] p-3.5">
                <h4 className="text-[11.5px] font-semibold uppercase tracking-wider">Collect Payment</h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={payForm.amount}
                    onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
                    placeholder="Amount"
                    className="luxury-input"
                  />
                  <select
                    value={payForm.method}
                    onChange={(e) => setPayForm((p) => ({ ...p, method: e.target.value }))}
                    className="luxury-input"
                  >
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="mobile">Mobile Payment</option>
                  </select>
                  <input
                    type="text"
                    value={payForm.referenceCode}
                    onChange={(e) => setPayForm((p) => ({ ...p, referenceCode: e.target.value }))}
                    placeholder="Auth / Ref #"
                    className="luxury-input"
                  />
                </div>
                <Button type="submit" variant="gold" loading={paying}>Record Payment</Button>
              </form>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                icon={FileDown}
                onClick={() => downloadBlob(`/billing/invoices/${invoiceData._id}/pdf`, `${invoiceData.invoiceNumber}.pdf`)}
              >
                Download PDF
              </Button>
              <Button variant="primary" onClick={() => setFolioTarget(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reassign Room Modal */}
      <Modal
        isOpen={Boolean(reassignTarget)}
        onClose={() => setReassignTarget(null)}
        title={`Assign Room — ${reassignTarget?.bookingRef || ''}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          <select value={newRoomId} onChange={(e) => setNewRoomId(e.target.value)} className="luxury-input">
            {rooms
              .filter((r) => !['maintenance', 'out_of_service'].includes(r.status))
              .map((r) => (
                <option key={r._id} value={r._id}>
                  Room {r.roomNumber} ({r.categoryId?.name}) — {r.status} / {r.cleaningStatus.replace(/_/g, ' ')}
                </option>
              ))}
          </select>
          <input
            placeholder="Reason for reassignment..."
            value={reassignReason}
            onChange={(e) => setReassignReason(e.target.value)}
            className="luxury-input"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReassignTarget(null)}>Cancel</Button>
            <Button variant="gold" onClick={handleReassignRoom}>Assign Room</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
