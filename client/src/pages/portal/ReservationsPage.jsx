import { useCallback, useEffect, useState } from 'react';
import { Calendar, List, Plus, Search, LogIn, LogOut, XCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ReservationsPage() {
  const { addToast } = useSocket();
  const [view, setView] = useState('list'); // 'list' | 'calendar'
  const [reservations, setReservations] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', search: '', page: 1 });

  // New reservation modal
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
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
      specialRequests: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
    };
  });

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

  const handleTransition = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      addToast({ title: 'Status Updated', message: `Reservation marked as ${status.replace('_', ' ')}.`, type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, type: 'error' });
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
        specialRequests: form.specialRequests,
        guestDetails: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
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

  // Calendar days (next 14 days from today)
  const calendarDays = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i - 2);
    return d;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Booking Engine &amp; Timeline
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Reservations Management</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-1">
            <button
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                view === 'list' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              onClick={() => setView('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                view === 'calendar' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
          <Button size="sm" variant="gold" icon={Plus} onClick={() => setCreateOpen(true)}>
            New Reservation
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="luxury-card flex flex-wrap items-center gap-3 p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search booking ref, guest name, or email..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="luxury-input pl-9"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className="luxury-input w-48"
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
        <div className="luxury-card overflow-x-auto p-4">
          <table className="w-full min-w-[900px] border-collapse text-xs">
            <thead>
              <tr>
                <th className="border-b border-ivory-300 p-2 text-left font-bold dark:border-navy-700">Room</th>
                {calendarDays.map((day) => (
                  <th key={day.toISOString()} className="border-b border-ivory-300 p-2 text-center font-semibold dark:border-navy-700">
                    <div>{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div className="text-[11px] text-slate-500">{day.getDate()}/{day.getMonth() + 1}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room._id} className="border-b border-ivory-200 dark:border-navy-800">
                  <td className="p-2 font-bold text-navy-900 dark:text-ivory-100">
                    {room.roomNumber} <span className="font-normal text-slate-400">({room.categoryId?.name?.split(' ')[0]})</span>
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
                            className={`rounded px-1 py-1 text-[10px] font-semibold truncate ${
                              match.status === 'checked_in'
                                ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950'
                                : 'bg-gold-500/25 text-navy-900 dark:text-gold-300'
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
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Booking Ref</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {reservations.map((r) => (
                  <tr key={r._id} className="hover:bg-[var(--bg-secondary)]/60">
                    <td className="px-4 py-3 font-bold text-gold-600 dark:text-gold-400">{r.bookingRef}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{r.guestId?.firstName} {r.guestId?.lastName}</p>
                      <p className="text-xs text-slate-500">{r.guestId?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">Room {r.roomId?.roomNumber}</p>
                      <p className="text-xs text-slate-500">{r.categoryId?.name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {new Date(r.checkIn).toLocaleDateString()} → {new Date(r.checkOut).toLocaleDateString()}
                      <span className="block text-slate-400">{r.nights} night(s)</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge status={r.status} />
                        <Badge status={r.paymentStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums">${r.totalAmount?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {r.status === 'pending' && (
                          <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => handleTransition(r._id, 'confirmed')}>
                            Confirm
                          </Button>
                        )}
                        {['pending', 'confirmed'].includes(r.status) && (
                          <>
                            <Button size="sm" variant="primary" icon={LogIn} onClick={() => handleTransition(r._id, 'checked_in')}>
                              Check In
                            </Button>
                            <Button size="sm" variant="danger" icon={XCircle} onClick={() => handleTransition(r._id, 'cancelled')}>
                              Cancel
                            </Button>
                          </>
                        )}
                        {r.status === 'checked_in' && (
                          <Button size="sm" variant="gold" icon={LogOut} onClick={() => handleTransition(r._id, 'checked_out')}>
                            Check Out
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination pagination={pagination} onPageChange={(page) => setFilters((f) => ({ ...f, page }))} />
          </div>
        </div>
      )}

      {/* New Reservation Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create New Reservation">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Guest First Name</label>
              <input required value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Guest Last Name</label>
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
              <label className="luxury-label">Select Room</label>
              <select required value={form.roomId} onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))} className="luxury-input">
                {rooms.filter((r) => r.status !== 'maintenance').map((r) => (
                  <option key={r._id} value={r._id}>
                    Room {r.roomNumber} — {r.categoryId?.name} (${r.effectivePrice}/nt)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Booking Source</label>
              <select value={form.source} onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))} className="luxury-input">
                <option value="phone">Phone</option>
                <option value="walk_in">Walk-In</option>
                <option value="corporate">Corporate</option>
                <option value="online">Online</option>
              </select>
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
          <div>
            <label className="luxury-label">Special Requests</label>
            <textarea rows={2} value={form.specialRequests} onChange={(e) => setForm((f) => ({ ...f, specialRequests: e.target.value }))} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Create Reservation</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
