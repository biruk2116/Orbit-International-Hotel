import { useCallback, useEffect, useState } from 'react';
import { BellRing, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

export default function ServiceRequestsPage() {
  const { addToast } = useSocket();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/service-requests?limit=40${statusFilter ? `&status=${statusFilter}` : ''}`);
      setRequests(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (id, status, postToFolio = false) => {
    try {
      await api.patch(`/service-requests/${id}`, { status, postToFolio });
      addToast({ title: 'Service Request Updated', message: `Marked as ${status.replace('_', ' ')}.`, type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Concierge Desk"
        title="Service Requests"
        actions={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="luxury-input h-8 w-40">
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading concierge queue..." />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {requests.map((r) => (
            <div key={r._id} className="luxury-card flex flex-col justify-between p-3.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    {r.requestNumber} • {r.type.replace('_', ' ')}
                  </span>
                  <div className="flex gap-1.5">
                    <Badge status={r.priority} />
                    <Badge status={r.status} />
                  </div>
                </div>
                <h3 className="mt-1 text-[14.5px] font-semibold text-[var(--text-primary)]">{r.title}</h3>
                <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                  {r.guestId?.firstName} {r.guestId?.lastName} {r.roomId ? `• Room ${r.roomId.roomNumber}` : ''}
                </p>
                <p className="mt-1.5 text-[12.5px] text-[var(--text-secondary)]">{r.description}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2.5">
                <span className="text-[11.5px] font-medium text-[var(--text-primary)]">
                  {r.chargeAmount > 0 ? `Fee: $${r.chargeAmount} (${r.billedToInvoice ? 'Billed' : 'Unbilled'})` : 'Complimentary'}
                </span>
                <div className="flex gap-1.5">
                  {r.status === 'open' && (
                    <Button size="sm" variant="secondary" icon={BellRing} onClick={() => updateStatus(r._id, 'in_progress')}>
                      Start
                    </Button>
                  )}
                  {['open', 'in_progress'].includes(r.status) && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={CheckCircle2}
                      onClick={() => updateStatus(r._id, 'completed', r.chargeAmount > 0 && !r.billedToInvoice)}
                    >
                      Complete {r.chargeAmount > 0 && !r.billedToInvoice ? '& Bill' : ''}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
