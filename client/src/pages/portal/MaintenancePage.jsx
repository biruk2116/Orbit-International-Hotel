import { useCallback, useEffect, useState } from 'react';
import { Wrench, Plus, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

export default function MaintenancePage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const canResolve = [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role);

  const [tickets, setTickets] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    roomId: '',
    title: '',
    description: '',
    category: 'electrical',
    severity: 'medium',
    estimatedCost: 0,
    putRoomUnderMaintenance: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, rRes] = await Promise.all([
        api.get(`/maintenance?limit=40${statusFilter ? `&status=${statusFilter}` : ''}`),
        api.get('/rooms?limit=50'),
      ]);
      setTickets(mRes.data?.data || []);
      const rList = rRes.data?.data || [];
      setRooms(rList);
      if (rList[0] && !form.roomId) setForm((f) => ({ ...f, roomId: rList[0]._id }));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      await api.post('/maintenance', form);
      addToast({ title: 'Maintenance Reported', message: 'Engineering ticket created.', type: 'success' });
      setModalOpen(false);
      setForm((f) => ({ ...f, title: '', description: '', estimatedCost: 0 }));
      loadData();
    } catch (err) {
      addToast({ title: 'Failed', message: err.message, type: 'error' });
    }
  };

  const updateTicketStatus = async (id, status) => {
    try {
      await api.patch(`/maintenance/${id}`, { status });
      addToast({ title: 'Ticket Updated', message: `Maintenance status set to ${status}.`, type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, type: 'error' });
    }
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Facilities"
        title="Maintenance"
        actions={
          <Button size="sm" variant="gold" icon={Plus} onClick={() => setModalOpen(true)}>
            Report Issue
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {['', 'open', 'assigned', 'in_progress', 'resolved', 'closed'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-3 py-1 text-[11.5px] font-semibold capitalize transition-colors ${
              statusFilter === s
                ? 'bg-[var(--accent-primary)] text-[#101114]'
                : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {s ? s.replace(/_/g, ' ') : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading maintenance tickets..." />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {tickets.map((t) => (
            <div key={t._id} className="luxury-card p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    {t.ticketNumber} • Room {t.roomId?.roomNumber} • {t.category}
                  </span>
                  <h3 className="mt-0.5 text-[14.5px] font-semibold text-[var(--text-primary)]">{t.title}</h3>
                </div>
                <div className="flex gap-1.5">
                  <Badge status={t.severity} />
                  <Badge status={t.status} />
                </div>
              </div>
              <p className="mt-1.5 text-[12.5px] text-[var(--text-secondary)]">{t.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2.5 text-[11.5px] text-[var(--text-secondary)]">
                <span>By {t.reportedBy?.name} • Est. ${t.estimatedCost || 0}</span>
                {canResolve && ['open', 'assigned', 'in_progress'].includes(t.status) && (
                  <div className="flex gap-1.5">
                    {t.status === 'open' && (
                      <Button size="sm" variant="secondary" onClick={() => updateTicketStatus(t._id, 'assigned')}>
                        Assign
                      </Button>
                    )}
                    {['open', 'assigned'].includes(t.status) && (
                      <Button size="sm" variant="secondary" icon={Wrench} onClick={() => updateTicketStatus(t._id, 'in_progress')}>
                        Start Work
                      </Button>
                    )}
                    <Button size="sm" variant="gold" icon={CheckCircle2} onClick={() => updateTicketStatus(t._id, 'resolved')}>
                      Resolve &amp; Return to Service
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Report Maintenance Issue">
        <form onSubmit={createTicket} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Room</label>
              <select required value={form.roomId} onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))} className="luxury-input">
                {rooms.map((r) => (
                  <option key={r._id} value={r._id}>Room {r.roomNumber}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Category</label>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="luxury-input">
                <option value="electrical">Electrical</option>
                <option value="plumbing">Plumbing</option>
                <option value="hvac">HVAC / Climate</option>
                <option value="furniture">Furniture</option>
                <option value="appliance">Appliance</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Severity</label>
              <select value={form.severity} onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))} className="luxury-input">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical (Locks Room)</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Estimated Cost ($)</label>
              <input type="number" value={form.estimatedCost} onChange={(e) => setForm((f) => ({ ...f, estimatedCost: Number(e.target.value) }))} className="luxury-input" />
            </div>
          </div>
          <div>
            <label className="luxury-label">Issue Summary</label>
            <input required minLength={3} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. AC compressor noise" className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Detailed Description</label>
            <textarea required minLength={5} rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="luxury-input" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={form.putRoomUnderMaintenance}
              onChange={(e) => setForm((f) => ({ ...f, putRoomUnderMaintenance: e.target.checked }))}
            />
            Place room out-of-order under Maintenance status immediately
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold">Submit Ticket</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
