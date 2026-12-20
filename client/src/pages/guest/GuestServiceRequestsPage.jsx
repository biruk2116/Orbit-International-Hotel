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
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="luxury-card p-6 lg:col-span-1">
        <div className="flex items-center gap-2">
          <Plus className="h-5 w-5 text-gold-500" />
          <h2 className="text-lg font-bold">New Concierge Request</h2>
        </div>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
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

      <div className="space-y-4 lg:col-span-2">
        <h2 className="text-xl font-bold text-navy-900 dark:text-ivory-100">My Service Requests</h2>
        {loading ? (
          <LoadingSpinner label="Loading requests..." />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={BellRing}
            title="No service requests yet"
            description="Need extra pillows, laundry pickup, or an airport chauffeur? Submit a request on the left."
          />
        ) : (
          requests.map((req) => (
            <div key={req._id} className="luxury-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-gold-600 dark:text-gold-400">
                  {req.requestNumber} • {req.type.replace('_', ' ').toUpperCase()}
                </span>
                <div className="flex gap-2">
                  <Badge status={req.priority} />
                  <Badge status={req.status} />
                </div>
              </div>
              <h3 className="mt-1.5 text-base font-bold">{req.title}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{req.description}</p>
              {req.staffNotes && (
                <p className="mt-3 rounded-lg bg-ivory-100 px-3 py-2 text-xs text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                  <strong>Staff Update:</strong> {req.staffNotes}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
