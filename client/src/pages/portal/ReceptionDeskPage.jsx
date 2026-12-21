import { useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, UserPlus, CreditCard, FileDown, DoorOpen, ArrowRightLeft } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ReceptionDeskPage() {
  const { addToast } = useSocket();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Walk-In Modal
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInSaving, setWalkInSaving] = useState(false);
  const [walkIn, setWalkIn] = useState(() => {
    const today = new Date();
    const out = new Date(today);
    out.setDate(out.getDate() + 1);
    return {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      idNumber: '',
      roomId: '',
      checkIn: today.toISOString().slice(0, 10),
      checkOut: out.toISOString().slice(0, 10),
      adults: 1,
      specialRequests: '',
    };
  });

  // Payment / Folio Modal
  const [folioTarget, setFolioTarget] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'card', referenceCode: '' });
  const [paying, setPaying] = useState(false);

  // Room Reassign Modal
  const [reassignTarget, setReassignTarget] = useState(null);
  const [newRoomId, setNewRoomId] = useState('');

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

  const handleStatusChange = async (reservationId, status) => {
    try {
      await api.patch(`/reservations/${reservationId}/status`, { status });
      addToast({ title: 'Front Desk Updated', message: `Guest marked as ${status.replace('_', ' ')}.`, type: 'success' });
      loadOverview();
    } catch (err) {
      addToast({ title: 'Action Failed', message: err.message, type: 'error' });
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
        source: 'walk_in',
        specialRequests: walkIn.specialRequests,
        guestDetails: {
          firstName: walkIn.firstName,
          lastName: walkIn.lastName,
          email: walkIn.email,
          phone: walkIn.phone,
          idNumber: walkIn.idNumber,
        },
      });
      const createdId = res.data?.data?.reservation?._id;
      if (createdId && walkIn.checkIn === new Date().toISOString().slice(0, 10)) {
        await api.patch(`/reservations/${createdId}/status`, { status: 'checked_in' });
      }
      addToast({ title: 'Walk-In Registered', message: 'Guest checked in and folio initialized.', type: 'success' });
      setWalkInOpen(false);
      loadOverview();
    } catch (err) {
      addToast({ title: 'Walk-In Error', message: err.message, type: 'error' });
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
      await api.post('/reception/assign-room', { reservationId: reassignTarget._id, roomId: newRoomId });
      addToast({ title: 'Room Assigned', message: 'Reservation moved to selected room.', type: 'success' });
      setReassignTarget(null);
      loadOverview();
    } catch (err) {
      addToast({ title: 'Reassign Failed', message: err.message, type: 'error' });
    }
  };

  if (loading && !overview) return <LoadingSpinner fullScreen label="Loading Front Desk Console..." />;
  if (!overview) return null;

  const { arrivalsToday, departuresToday, inHouse, rooms, roomCounts } = overview;
  const availableRooms = rooms.filter((r) => r.status === 'available');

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Front Office Operations
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Receptionist Console</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Search guest, ref, room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="luxury-input h-8 w-48 sm:w-56"
          />
          <Button
            size="sm"
            variant="gold"
            icon={UserPlus}
            onClick={() => {
              setWalkIn((w) => ({ ...w, roomId: availableRooms[0]?._id || '' }));
              setWalkInOpen(true);
            }}
          >
            Walk-In Registration
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard title="Arrivals Today" value={arrivalsToday.length} icon={LogIn} accent="emerald" />
        <StatCard title="Departures Today" value={departuresToday.length} icon={LogOut} accent="amber" />
        <StatCard title="In-House Guests" value={inHouse.length} icon={DoorOpen} accent="navy" />
        <StatCard title="Rooms Ready" value={roomCounts.available} subtitle={`${roomCounts.occupied} occupied • ${roomCounts.maintenance} maint.`} icon={CreditCard} accent="gold" />
      </div>

      {/* Arrivals & Departures */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="luxury-card p-4">
          <h3 className="border-b border-[var(--border-color)] pb-2.5 text-[14px] font-semibold">
            Today's Check-In Queue ({filterList(arrivalsToday).length})
          </h3>
          <div className="mt-4 space-y-3">
            {filterList(arrivalsToday).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No pending arrivals matching filter.</p>
            ) : (
              filterList(arrivalsToday).map((res) => (
                <div key={res._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 p-3.5 dark:border-navy-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gold-600">{res.bookingRef}</span>
                      <Badge status={res.paymentStatus} />
                    </div>
                    <p className="mt-0.5 text-sm font-bold">{res.guestId?.firstName} {res.guestId?.lastName}</p>
                    <p className="text-xs text-slate-500">
                      Room {res.roomId?.roomNumber} ({res.categoryId?.name}) • {res.nights} nights
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={ArrowRightLeft}
                      onClick={() => { setReassignTarget(res); setNewRoomId(res.roomId?._id); }}
                    >
                      Room
                    </Button>
                    <Button size="sm" variant="primary" icon={LogIn} onClick={() => handleStatusChange(res._id, 'checked_in')}>
                      Check In
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="luxury-card p-4">
          <h3 className="border-b border-[var(--border-color)] pb-2.5 text-[14px] font-semibold">
            In-House &amp; Today's Check-Outs ({filterList(inHouse).length})
          </h3>
          <div className="mt-4 space-y-3">
            {filterList(inHouse).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No in-house guests matching filter.</p>
            ) : (
              filterList(inHouse).map((res) => (
                <div key={res._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 p-3.5 dark:border-navy-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-navy-900 dark:text-gold-400">Room {res.roomId?.roomNumber}</span>
                      <Badge status={res.paymentStatus} />
                    </div>
                    <p className="mt-0.5 text-sm font-bold">{res.guestId?.firstName} {res.guestId?.lastName}</p>
                    <p className="text-xs text-slate-500">
                      {res.bookingRef} • Checkout {new Date(res.checkOut).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" icon={CreditCard} onClick={() => openFolio(res)}>
                      Folio & Pay
                    </Button>
                    <Button size="sm" variant="gold" icon={LogOut} onClick={() => handleStatusChange(res._id, 'checked_out')}>
                      Check Out
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Live Room Status Rack */}
      <div className="luxury-card p-4">
        <h3 className="mb-3 text-[14px] font-semibold">Live Room Availability Rack</h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
          {rooms.map((r) => (
            <div
              key={r._id}
              className="rounded-xl border border-ivory-200 p-3 dark:border-navy-800"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-navy-900 dark:text-ivory-100">{r.roomNumber}</span>
                <Badge status={r.status} />
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">{r.categoryId?.name}</p>
              <p className="mt-1 text-[11px] capitalize text-slate-400">
                Clean: {r.cleaningStatus?.replace(/_/g, ' ')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Walk-In Modal */}
      <Modal isOpen={walkInOpen} onClose={() => setWalkInOpen(false)} title="Walk-In Guest Registration & Check-In">
        <form onSubmit={handleCreateWalkIn} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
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
              <label className="luxury-label">Passport / ID Number</label>
              <input value={walkIn.idNumber} onChange={(e) => setWalkIn((w) => ({ ...w, idNumber: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Assign Available Room</label>
              <select required value={walkIn.roomId} onChange={(e) => setWalkIn((w) => ({ ...w, roomId: e.target.value }))} className="luxury-input">
                <option value="">Select Room...</option>
                {availableRooms.map((r) => (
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
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setWalkInOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={walkInSaving}>Complete Walk-In & Check In</Button>
          </div>
        </form>
      </Modal>

      {/* Folio & Quick Payment Modal */}
      <Modal
        isOpen={Boolean(folioTarget)}
        onClose={() => setFolioTarget(null)}
        title={`Guest Folio — ${folioTarget?.bookingRef || ''}`}
        subtitle={`Room ${folioTarget?.roomId?.roomNumber} • ${folioTarget?.guestId?.firstName} ${folioTarget?.guestId?.lastName}`}
      >
        {invoiceData && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-[var(--bg-secondary)] p-4 text-center">
              <div>
                <p className="text-xs text-slate-500">Total Bill</p>
                <p className="text-lg font-bold tabular-nums">${invoiceData.totalAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Paid</p>
                <p className="text-lg font-bold text-emerald-600 tabular-nums">${invoiceData.paidAmount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Balance Due</p>
                <p className="text-lg font-bold text-rose-600 tabular-nums">${invoiceData.balanceDue.toFixed(2)}</p>
              </div>
            </div>

            {invoiceData.balanceDue > 0 && (
              <form onSubmit={handleRecordPayment} className="space-y-3 rounded-xl border border-ivory-200 p-4 dark:border-navy-800">
                <h4 className="text-xs font-bold uppercase tracking-wider">Collect Payment</h4>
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

            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                icon={FileDown}
                onClick={() => downloadBlob(`/billing/invoices/${invoiceData._id}/pdf`, `${invoiceData.invoiceNumber}.pdf`)}
              >
                Download PDF Invoice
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
        title={`Assign Room for ${reassignTarget?.bookingRef || ''}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <select value={newRoomId} onChange={(e) => setNewRoomId(e.target.value)} className="luxury-input">
            {rooms.filter((r) => r.status !== 'maintenance').map((r) => (
              <option key={r._id} value={r._id}>
                Room {r.roomNumber} ({r.categoryId?.name}) — {r.status}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReassignTarget(null)}>Cancel</Button>
            <Button variant="gold" onClick={handleReassignRoom}>Confirm Room Assignment</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
