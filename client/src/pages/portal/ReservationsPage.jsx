import { useCallback, useEffect, useState } from 'react';
import { Calendar, List, Plus, Search, LogIn, LogOut, XCircle, CheckCircle2 } from 'lucide-react';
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
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Bookings & Timeline"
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
              New Booking
            </Button>
          </>
        }
      />

      {/* Filters */}
      <div className="luxury-card flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search booking ref, guest, or email..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="luxury-input h-8 pl-8.5"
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
                <th className="border-b border-[var(--border-color)] p-2 text-left font-semibold text-[var(--text-primary)]">Room</th>
                {calendarDays.map((day) => (
                  <th key={day.toISOString()} className="border-b border-[var(--border-color)] p-2 text-center font-semibold text-[var(--text-primary)]">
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
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/70 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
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
                  <tr key={r._id} className="hover:bg-[var(--bg-secondary)]/50">
                    <td className="px-4 py-2.5 font-semibold text-[var(--accent-primary)]">{r.bookingRef}</td>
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
