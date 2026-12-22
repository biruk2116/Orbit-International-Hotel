import { useCallback, useEffect, useState } from 'react';
import { BellRing, Plus } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

export default function GuestServiceRequestsPage() {
  const { addToast } = useSocket();
  const [requests, setRequests] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    reservationId: '',
    type: 'concierge',
    title: '',
    description: '',
    priority: 'normal',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, resRes] = await Promise.all([
        api.get('/service-requests?limit=25'),
        api.get('/reservations?limit=20'),
      ]);
      setRequests(reqRes.data?.data || []);
      const active = (resRes.data?.data || []).filter((r) => ['confirmed', 'checked_in'].includes(r.status));
      setReservations(active);
      if (active[0] && !form.reservationId) {
        setForm((f) => ({ ...f, reservationId: active[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selectedRes = reservations.find((r) => r._id === form.reservationId);
      await api.post('/service-requests', {
        ...form,
        reservationId: selectedRes?._id || null,
        roomId: selectedRes?.roomId?._id || null,
      });
      setForm((f) => ({ ...f, title: '', description: '' }));
      addToast({ title: 'Request Submitted', message: 'Our concierge desk has received your request.', type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Submission failed', message: err.message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="luxury-card p-4 lg:col-span-1">
        <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-2.5">
          <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">New Concierge Request</h2>
        </div>
        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          {reservations.length > 0 && (
            <div>
              <label className="luxury-label">Linked Stay</label>
              <select
                value={form.reservationId}
                onChange={(e) => setForm((f) => ({ ...f, reservationId: e.target.value }))}
                className="luxury-input"
              >
                {reservations.map((r) => (
                  <option key={r._id} value={r._id}>Room {r.roomId?.roomNumber} ({r.bookingRef})</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="luxury-label">Service Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="luxury-input"
            >
              <option value="concierge">Personal Concierge</option>
              <option value="housekeeping">Extra Housekeeping</option>
              <option value="extra_amenities">Extra Amenities / Pillows</option>
              <option value="laundry">Express Laundry & Pressing</option>
              <option value="airport_transfer">Airport Chauffeur</option>
              <option value="wake_up_call">Wake-Up Call</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="luxury-label">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              className="luxury-input"
            >
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="luxury-label">Request Title</label>
            <input
              required
              minLength={3}
              placeholder="e.g. Late checkout or Airport Pickup"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Details</label>
            <textarea
              required
              minLength={5}
              rows={3}
              placeholder="Provide timing or specific preferences..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <Button type="submit" variant="gold" loading={submitting} className="w-full">
            Send Request
          </Button>
        </form>
      </div>

      <div className="space-y-3 lg:col-span-2">
        <h2 className="type-dashboard-title text-[var(--text-primary)]">Concierge Requests</h2>
        {loading ? (
          <LoadingSpinner label="Loading requests..." />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={BellRing}
            title="No requests yet"
            description="Need extra pillows, laundry pickup, or an airport transfer? Submit a request on the left."
          />
        ) : (
          requests.map((req) => (
            <div key={req._id} className="luxury-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  {req.requestNumber} • {req.type.replace('_', ' ')}
                </span>
                <div className="flex gap-1.5">
                  <Badge status={req.priority} />
                  <Badge status={req.status} />
                </div>
              </div>
              <h3 className="mt-1 text-[14.5px] font-semibold text-[var(--text-primary)]">{req.title}</h3>
              <p className="mt-1 text-[12.5px] text-[var(--text-secondary)]">{req.description}</p>
              {req.staffNotes && (
                <p className="mt-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/60 px-3 py-2 text-[12px] text-[var(--text-primary)]">
                  <strong>Update:</strong> {req.staffNotes}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
