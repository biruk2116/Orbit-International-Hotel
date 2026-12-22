import { useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, UserPlus, CreditCard, FileDown, DoorOpen, ArrowRightLeft } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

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
                setWalkIn((w) => ({ ...w, roomId: availableRooms[0]?._id || '' }));
                setWalkInOpen(true);
              }}
            >
              Walk-In Check-In
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Arrivals" value={arrivalsToday.length} subtitle="Today" icon={LogIn} accent="emerald" />
        <StatCard title="Departures" value={departuresToday.length} subtitle="Today" icon={LogOut} accent="amber" />
        <StatCard title="In-House" value={inHouse.length} subtitle="Active stays" icon={DoorOpen} accent="navy" />
        <StatCard title="Ready Rooms" value={roomCounts.available} subtitle={`${roomCounts.occupied} occ. • ${roomCounts.maintenance} maint.`} icon={CreditCard} accent="gold" />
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
                <div key={res._id} className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/35 p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11.5px] font-semibold text-[var(--accent-primary)]">{res.bookingRef}</span>
                      <Badge status={res.paymentStatus} />
                    </div>
                    <p className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)]">{res.guestId?.firstName} {res.guestId?.lastName}</p>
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
                    <Button size="sm" variant="primary" icon={LogIn} onClick={() => handleStatusChange(res._id, 'checked_in')}>
                      Check In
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
                <div key={res._id} className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/35 p-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11.5px] font-semibold text-[var(--accent-primary)]">Room {res.roomId?.roomNumber}</span>
                      <Badge status={res.paymentStatus} />
                    </div>
                    <p className="mt-0.5 text-[13px] font-semibold text-[var(--text-primary)]">{res.guestId?.firstName} {res.guestId?.lastName}</p>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {res.bookingRef} • Out {new Date(res.checkOut).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" icon={CreditCard} onClick={() => openFolio(res)}>
                      Folio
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
      <div className="luxury-card p-3.5">
        <h3 className="mb-2.5 text-[13.5px] font-semibold text-[var(--text-primary)]">Live Room Rack</h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
          {rooms.map((r) => (
            <div
              key={r._id}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/30 p-2.5 transition-colors hover:border-[var(--accent-primary)]/40"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[14px] font-semibold text-[var(--text-primary)]">{r.roomNumber}</span>
                <Badge status={r.status} />
              </div>
              <p className="mt-1 truncate text-[11.5px] text-[var(--text-secondary)]">{r.categoryId?.name}</p>
              <p className="mt-0.5 truncate text-[11px] capitalize text-[var(--text-secondary)]">
                {r.cleaningStatus?.replace(/_/g, ' ')}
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
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-3.5 text-center">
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
