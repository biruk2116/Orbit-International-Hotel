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
import PageHeader from '../../components/common/PageHeader';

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
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Reservations & Folios"
        title="My Bookings"
        actions={
          <>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="luxury-input h-8 w-36"
            >
              <option value="">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="checked_in">Checked In</option>
              <option value="checked_out">Checked Out</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <Link to="/rooms">
              <Button size="sm" variant="gold">Reserve Room</Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading your reservations..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings found"
          description="You do not have any reservations matching this filter yet."
          action={<Link to="/rooms"><Button variant="primary">Explore Suites</Button></Link>}
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div key={b._id} className="luxury-card flex flex-col justify-between gap-3.5 p-3.5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <img
                  src={b.categoryId?.images?.[0] || '/images/room-deluxe.jpg'}
                  alt=""
                  className="hidden h-16 w-24 rounded-lg object-cover sm:block"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                      {b.bookingRef}
                    </span>
                    <Badge status={b.status} />
                    <Badge status={b.paymentStatus} />
                  </div>
                  <h3 className="mt-0.5 text-[14.5px] font-semibold text-[var(--text-primary)]">
                    Room {b.roomId?.roomNumber} • {b.categoryId?.name}
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                    {new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()} ({b.nights} nt)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:flex-col sm:items-end">
                <p className="text-[16px] font-semibold tabular-nums text-[var(--text-primary)]">
                  ${b.totalAmount?.toFixed(2)}
                </p>
                <div className="flex gap-1.5">
                  {b.status !== 'cancelled' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={FileDown}
                      onClick={() => handleDownloadInvoice(b._id, b.bookingRef)}
                    >
                      PDF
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
        title={`Cancel ${cancelTarget?.bookingRef || ''}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-3.5">
          <p className="text-[13px] text-[var(--text-secondary)]">
            Cancel your reservation for Room {cancelTarget?.roomId?.roomNumber}?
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
