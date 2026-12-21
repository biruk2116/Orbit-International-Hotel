import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, FileDown, XCircle } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';

export default function MyBookingsPage() {
  const { addToast } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 8 });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/reservations?${params.toString()}`);
      setBookings(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/reservations/${cancelTarget._id}/status`, {
        status: 'cancelled',
        cancellationReason: cancelReason || 'Cancelled by guest',
      });
      addToast({ title: 'Booking Cancelled', message: `${cancelTarget.bookingRef} has been cancelled.`, type: 'info' });
      setCancelTarget(null);
      setCancelReason('');
      loadBookings();
    } catch (err) {
      addToast({ title: 'Cancellation failed', message: err.message, type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  const handleDownloadInvoice = async (reservationId, bookingRef) => {
    try {
      const res = await api.get(`/reservations/${reservationId}`);
      const inv = res.data?.data?.invoice;
      if (!inv) {
        addToast({ title: 'No Invoice', message: 'Invoice is not yet generated for this booking.', type: 'info' });
        return;
      }
      await downloadBlob(`/billing/invoices/${inv._id}/pdf`, `${inv.invoiceNumber || bookingRef}.pdf`);
    } catch (err) {
      addToast({ title: 'Download failed', message: err.message, type: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">My Bookings &amp; Folios</h2>
          <p className="text-[12px] text-[var(--text-secondary)]">Review upcoming stays, download PDF invoices, or cancel eligible bookings.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="luxury-input h-8 w-40"
          >
            <option value="">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="checked_in">Checked In</option>
            <option value="checked_out">Checked Out</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Link to="/rooms">
            <Button size="sm" variant="gold">Reserve New Room</Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your reservations..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings found"
          description="You do not have any reservations matching this filter yet."
          action={<Link to="/rooms"><Button variant="primary">Explore Available Suites</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="luxury-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <img
                  src={b.categoryId?.images?.[0] || '/images/room-deluxe.jpg'}
                  alt=""
                  className="hidden h-20 w-28 rounded-xl object-cover sm:block"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold tracking-wider text-gold-600 dark:text-gold-400">
                      {b.bookingRef}
                    </span>
                    <Badge status={b.status} />
                    <Badge status={b.paymentStatus} />
                  </div>
                  <h3 className="mt-1 text-base font-bold text-navy-900 dark:text-ivory-100">
                    Room {b.roomId?.roomNumber} — {b.categoryId?.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Check-in: {new Date(b.checkIn).toLocaleDateString()} • Check-out: {new Date(b.checkOut).toLocaleDateString()} ({b.nights} nights)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                <p className="text-lg font-bold text-navy-900 tabular-nums dark:text-ivory-100">
                  ${b.totalAmount?.toFixed(2)}
                </p>
                <div className="flex gap-2">
                  {b.status !== 'cancelled' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={FileDown}
                      onClick={() => handleDownloadInvoice(b._id, b.bookingRef)}
                    >
                      Invoice PDF
                    </Button>
                  )}
                  {['pending', 'confirmed'].includes(b.status) && (
                    <Button
                      size="sm"
                      variant="danger"
                      icon={XCircle}
                      onClick={() => setCancelTarget(b)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Reservation ${cancelTarget?.bookingRef || ''}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to cancel your reservation for Room {cancelTarget?.roomId?.roomNumber}?
          </p>
          <div>
            <label className="luxury-label">Reason (Optional)</label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Change of travel plans..."
              className="luxury-input"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep Booking</Button>
            <Button variant="danger" loading={cancelling} onClick={handleCancel}>Confirm Cancellation</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
