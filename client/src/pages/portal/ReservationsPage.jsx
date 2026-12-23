import { useCallback, useEffect, useState } from 'react';
import { Calendar, List, Plus, Search, LogIn, LogOut, XCircle, CheckCircle2, Edit3, History } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

export default function ReservationsPage() {
  const { addToast } = useSocket();
  const [view, setView] = useState('list');
  const [reservations, setReservations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', search: '', page: 1 });

  // Create reservation
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(null);
  const [form, setForm] = useState(() => {
    const today = new Date();
    const out = new Date(today);
    out.setDate(out.getDate() + 2);
    return {
      roomId: '',
      checkIn: today.toISOString().slice(0, 10),
      checkOut: out.toISOString().slice(0, 10),
      adults: 2,
      children: 0,
      source: 'phone',
      paymentArrangement: 'pay_at_checkin',
      initialStatus: 'confirmed',
      specialRequests: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      idNumber: '',
    };
  });

  // Modify reservation
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ roomId: '', checkIn: '', checkOut: '', modificationReason: '', specialRequests: '' });
  const [editPreview, setEditPreview] = useState(null);

  // History modal
  const [historyTarget, setHistoryTarget] = useState(null);
  const [historyData, setHistoryData] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: filters.page,
        limit: view === 'calendar' ? 50 : 12,
      });
      if (filters.status) params.set('status', filters.status);
      if (filters.search) params.set('search', filters.search);

      const [resRes, roomsRes] = await Promise.all([
        api.get(`/reservations?${params.toString()}`),
        api.get('/rooms?limit=50'),
      ]);
      setReservations(resRes.data?.data || []);
      setPagination(resRes.data?.pagination || null);
      const roomList = roomsRes.data?.data || [];
      setRooms(roomList);
      if (roomList[0] && !form.roomId) {
        setForm((f) => ({ ...f, roomId: roomList[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, [filters, view]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!createOpen || !form.roomId || !form.checkIn || !form.checkOut) {
      setPreview(null);
      return;
    }
    api
      .get(`/reservations/preview?roomId=${form.roomId}&checkIn=${form.checkIn}&checkOut=${form.checkOut}`)
      .then((res) => setPreview(res.data?.data || null))
      .catch(() => setPreview(null));
  }, [createOpen, form.roomId, form.checkIn, form.checkOut]);

  useEffect(() => {
    if (!editTarget || !editForm.roomId || !editForm.checkIn || !editForm.checkOut) {
      setEditPreview(null);
      return;
    }
    api
      .get(`/reservations/preview?roomId=${editForm.roomId}&checkIn=${editForm.checkIn}&checkOut=${editForm.checkOut}`)
      .then((res) => setEditPreview(res.data?.data || null))
      .catch(() => setEditPreview(null));
  }, [editTarget, editForm.roomId, editForm.checkIn, editForm.checkOut]);

  const handleTransition = async (resObj, status) => {
    let reason = '';
    if (['cancelled', 'no_show'].includes(status)) {
      reason = window.prompt(`Reason for marking ${resObj.bookingRef} as ${status.replace('_', ' ')}:`) || '';
      if (!reason.trim()) return;
    }
    try {
      await api.patch(`/reservations/${resObj._id}/status`, {
        status,
        cancellationReason: reason || undefined,
      });
      addToast({ title: 'Status Updated', message: `${resObj.bookingRef} marked ${status.replace('_', ' ')}.`, type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Action Blocked', message: err.message, type: 'error' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/reservations', {
        roomId: form.roomId,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        adults: Number(form.adults),
        children: Number(form.children),
        source: form.source,
        paymentArrangement: form.paymentArrangement,
        initialStatus: form.initialStatus,
        specialRequests: form.specialRequests,
        guestDetails: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          idNumber: form.idNumber,
        },
      });
      addToast({ title: 'Reservation Created', message: 'Booking reference generated & folio created.', type: 'success' });
      setCreateOpen(false);
      loadData();
    } catch (err) {
      addToast({ title: 'Booking Error', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openModify = (r) => {
    setEditTarget(r);
    setEditForm({
      roomId: r.roomId?._id || '',
      checkIn: new Date(r.checkIn).toISOString().slice(0, 10),
      checkOut: new Date(r.checkOut).toISOString().slice(0, 10),
      modificationReason: '',
      specialRequests: r.specialRequests || '',
    });
  };

  const handleModifySubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.modificationReason.trim()) {
      addToast({ title: 'Reason Required', message: 'Please enter a reason for modifying this reservation.', type: 'info' });
      return;
    }
    setSaving(true);
    try {
      await api.put(`/reservations/${editTarget._id}`, editForm);
      addToast({ title: 'Reservation Modified', message: 'Rate, taxes, and history updated.', type: 'success' });
      setEditTarget(null);
      loadData();
    } catch (err) {
      addToast({ title: 'Modify Error', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (r) => {
    setHistoryTarget(r);
    const detail = await api.get(`/reservations/${r._id}`);
    setHistoryData(detail.data?.data?.reservation || null);
  };

  const calendarDays = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i - 2);
    return d;
  });

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Bookings & Availability"
        title="Reservations"
        actions={
          <>
            <div className="modern-tabs">
              <button
                onClick={() => setView('list')}
                className={view === 'list' ? 'modern-tab-active inline-flex items-center gap-1.5' : 'modern-tab inline-flex items-center gap-1.5'}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
              <button
                onClick={() => setView('calendar')}
                className={view === 'calendar' ? 'modern-tab-active inline-flex items-center gap-1.5' : 'modern-tab inline-flex items-center gap-1.5'}
              >
                <Calendar className="h-3.5 w-3.5" /> Calendar
              </button>
            </div>
            <Button size="sm" variant="gold" icon={Plus} onClick={() => setCreateOpen(true)}>
              New Reservation
            </Button>
          </>
        }
      />

      <div className="luxury-card flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search booking ref, guest, or email..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="luxury-input h-8 pl-9"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className="luxury-input h-8 w-44"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked_in">Checked In</option>
          <option value="checked_out">Checked Out</option>
          <option value="cancelled">Cancelled</option>
          <option value="no_show">No Show</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading reservations..." />
      ) : view === 'calendar' ? (
        <div className="luxury-card overflow-x-auto p-3.5">
          <table className="w-full min-w-[900px] border-collapse text-[12px]">
            <thead>
              <tr>
                <th className="border-b border-[var(--border-color)] p-2 text-left font-semibold">Room</th>
                {calendarDays.map((day) => (
                  <th key={day.toISOString()} className="border-b border-[var(--border-color)] p-2 text-center font-semibold">
                    <div>{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div className="text-[11px] font-normal text-[var(--text-secondary)]">{day.getDate()}/{day.getMonth() + 1}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room._id} className="border-b border-[var(--border-color)]">
                  <td className="p-2 font-semibold text-[var(--text-primary)]">
                    {room.roomNumber} <span className="font-normal text-[var(--text-secondary)]">({room.categoryId?.name?.split(' ')[0]})</span>
                  </td>
                  {calendarDays.map((day) => {
                    const dayStart = new Date(day); dayStart.setHours(0, 0, 0, 0);
                    const dayEnd = new Date(day); dayEnd.setHours(23, 59, 59, 999);
                    const match = reservations.find(
                      (r) =>
                        r.roomId?._id === room._id &&
                        !['cancelled', 'no_show'].includes(r.status) &&
                        new Date(r.checkIn) <= dayEnd &&
                        new Date(r.checkOut) > dayStart
                    );
                    return (
                      <td key={day.toISOString()} className="p-1 text-center">
                        {match ? (
                          <div
                            title={`${match.bookingRef}: ${match.guestId?.firstName} ${match.guestId?.lastName} (${match.status})`}
                            className={`truncate rounded px-1 py-1 text-[10px] font-semibold ${
                              match.status === 'checked_in'
                                ? 'bg-[#0F172A] text-white dark:bg-[#D4AF72] dark:text-[#101114]'
                                : 'bg-[#B8965A]/20 text-[var(--text-primary)] dark:bg-[#D4AF72]/25 dark:text-[#E5C98E]'
                            }`}
                          >
                            {match.guestId?.lastName || match.bookingRef.slice(-4)}
                          </div>
                        ) : (
                          <div className="h-5 rounded bg-[var(--bg-secondary)]" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-2.5">Ref</th>
                  <th className="px-4 py-2.5">Guest</th>
                  <th className="px-4 py-2.5">Room</th>
                  <th className="px-4 py-2.5">Dates</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Total</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {reservations.map((r) => (
                  <tr key={r._id} className="hover:bg-[var(--bg-secondary)]">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[var(--accent-primary)]">{r.bookingRef}</p>
                      <button
                        type="button"
                        onClick={() => openHistory(r)}
                        className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <History className="h-3 w-3" /> Audit Log
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[var(--text-primary)]">{r.guestId?.firstName} {r.guestId?.lastName}</p>
                      <p className="text-[11.5px] text-[var(--text-secondary)]">{r.guestId?.email}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[var(--text-primary)]">Room {r.roomId?.roomNumber}</p>
                      <p className="text-[11.5px] text-[var(--text-secondary)]">{r.categoryId?.name}</p>
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-[var(--text-primary)]">
                      {new Date(r.checkIn).toLocaleDateString()} → {new Date(r.checkOut).toLocaleDateString()}
                      <span className="block text-[11px] text-[var(--text-secondary)]">{r.nights} nt</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col gap-1">
                        <Badge status={r.status} />
                        <Badge status={r.paymentStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums text-[var(--text-primary)]">${r.totalAmount?.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {!['checked_out', 'cancelled', 'no_show'].includes(r.status) && (
                          <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openModify(r)}>
                            Modify
                          </Button>
                        )}
                        {r.status === 'pending' && (
                          <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => handleTransition(r, 'confirmed')}>
                            Confirm
                          </Button>
                        )}
                        {['pending', 'confirmed'].includes(r.status) && (
                          <>
                            <Button size="sm" variant="primary" icon={LogIn} onClick={() => handleTransition(r, 'checked_in')}>
                              Check In Guest
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => handleTransition(r, 'no_show')}>
                              No-Show
                            </Button>
                            <Button size="sm" variant="danger" icon={XCircle} onClick={() => handleTransition(r, 'cancelled')}>
                              Cancel
                            </Button>
                          </>
                        )}
                        {r.status === 'checked_in' && (
                          <Button size="sm" variant="gold" icon={LogOut} onClick={() => handleTransition(r, 'checked_out')}>
                            Check Out Guest
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3.5">
            <Pagination pagination={pagination} onPageChange={(page) => setFilters((f) => ({ ...f, page }))} />
          </div>
        </div>
      )}

      {/* New Reservation Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Reservation">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">First Name</label>
              <input required value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Last Name</label>
              <input required value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Email</label>
              <input required type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Phone</label>
              <input required value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Room</label>
              <select required value={form.roomId} onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))} className="luxury-input">
                {rooms
                  .filter((r) => !['maintenance', 'out_of_service'].includes(r.status))
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      Room {r.roomNumber} — {r.categoryId?.name} (${r.effectivePrice}/nt)
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Status &amp; Payment</label>
              <div className="grid grid-cols-2 gap-1.5">
                <select value={form.initialStatus} onChange={(e) => setForm((f) => ({ ...f, initialStatus: e.target.value }))} className="luxury-input">
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending Hold</option>
                </select>
                <select value={form.paymentArrangement} onChange={(e) => setForm((f) => ({ ...f, paymentArrangement: e.target.value }))} className="luxury-input">
                  <option value="pay_at_checkin">Pay at Desk</option>
                  <option value="card_guarantee">Card Guarantee</option>
                  <option value="prepaid">Prepaid</option>
                </select>
              </div>
            </div>
            <div>
              <label className="luxury-label">Check-In</label>
              <input type="date" required value={form.checkIn} onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Check-Out</label>
              <input type="date" required value={form.checkOut} onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))} className="luxury-input" />
            </div>
          </div>

          {preview?.pricing && (
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-[12px]">
              {!preview.available && <p className="mb-1 font-semibold text-rose-600">{preview.conflictReason}</p>}
              <div className="flex justify-between">
                <span>${preview.pricing.ratePerNight}/nt × {preview.pricing.nights} night(s)</span>
                <span className="tabular-nums">${preview.pricing.roomCharges.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Service Fees</span>
                <span className="tabular-nums">${preview.pricing.feesAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Taxes ({Math.round(preview.pricing.taxRate * 100)}%)</span>
                <span className="tabular-nums">${preview.pricing.taxAmount.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-[var(--border-color)] pt-1 font-semibold">
                <span>Total Before Confirmation</span>
                <span className="tabular-nums text-[var(--accent-primary)]">${preview.pricing.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving} disabled={preview && !preview.available}>
              Confirm Reservation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modify Reservation Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Modify Reservation — ${editTarget?.bookingRef || ''}`}
      >
        <form onSubmit={handleModifySubmit} className="space-y-3.5">
          <div>
            <label className="luxury-label">Assigned Room</label>
            <select value={editForm.roomId} onChange={(e) => setEditForm((f) => ({ ...f, roomId: e.target.value }))} className="luxury-input">
              {rooms
                .filter((r) => !['maintenance', 'out_of_service'].includes(r.status))
                .map((r) => (
                  <option key={r._id} value={r._id}>
                    Room {r.roomNumber} — {r.categoryId?.name} (${r.effectivePrice}/nt)
                  </option>
                ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Check-In</label>
              <input type="date" required value={editForm.checkIn} onChange={(e) => setEditForm((f) => ({ ...f, checkIn: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Check-Out</label>
              <input type="date" required value={editForm.checkOut} onChange={(e) => setEditForm((f) => ({ ...f, checkOut: e.target.value }))} className="luxury-input" />
            </div>
          </div>
          <div>
            <label className="luxury-label">Reason for Change *</label>
            <input
              required
              placeholder="e.g. Guest extended stay or requested balcony upgrade"
              value={editForm.modificationReason}
              onChange={(e) => setEditForm((f) => ({ ...f, modificationReason: e.target.value }))}
              className="luxury-input"
            />
          </div>
          {editPreview?.pricing && (
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-[12px]">
              <div className="flex justify-between font-semibold">
                <span>Updated Total ({editPreview.pricing.nights} nights incl. fees &amp; tax)</span>
                <span className="tabular-nums text-[var(--accent-primary)]">${editPreview.pricing.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Save Modification</Button>
          </div>
        </form>
      </Modal>

      {/* Audit History Modal */}
      <Modal
        isOpen={Boolean(historyTarget)}
        onClose={() => { setHistoryTarget(null); setHistoryData(null); }}
        title={`Audit Trail — ${historyTarget?.bookingRef || ''}`}
        maxWidth="max-w-lg"
      >
        {historyData && (
          <div className="space-y-2.5 text-[12px]">
            {(historyData.history || []).map((h, i) => (
              <div key={i} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
                <div className="flex items-center justify-between">
                  <Badge status={h.status} />
                  <span className="text-[11px] text-[var(--text-secondary)]">{new Date(h.changedAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 font-medium text-[var(--text-primary)]">{h.note}</p>
                {h.changedBy && (
                  <p className="text-[11px] text-[var(--text-secondary)]">By {h.changedBy.name} ({h.changedBy.role})</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
