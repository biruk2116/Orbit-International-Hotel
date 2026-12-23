import { useCallback, useEffect, useState } from 'react';
import { Sparkles, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

const CLEANING_FLOW = ['dirty', 'cleaning_in_progress', 'clean', 'inspected', 'ready_for_guest'];

export default function HousekeepingPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const canAssign = [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role);

  const [tasks, setTasks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [staff, setStaff] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const [assignOpen, setAssignOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    roomId: '',
    assignedTo: '',
    taskType: 'daily_refresh',
    priority: 'normal',
    cleaningStatus: 'dirty',
    notes: '',
  });

  const [damageTarget, setDamageTarget] = useState(null);
  const [damageForm, setDamageForm] = useState({ item: '', description: '', estimatedCost: 0 });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, rRes] = await Promise.all([
        api.get(`/housekeeping?limit=50${filterStatus ? `&cleaningStatus=${filterStatus}` : ''}`),
        api.get('/rooms?limit=50'),
      ]);
      setTasks(tRes.data?.data || []);
      const rList = rRes.data?.data || [];
      setRooms(rList);
      if (rList[0] && !taskForm.roomId) setTaskForm((f) => ({ ...f, roomId: rList[0]._id }));

      if (canAssign) {
        const sRes = await api.get('/staff?role=housekeeping');
        setStaff(sRes.data?.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [filterStatus, canAssign]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (taskId, cleaningStatus) => {
    try {
      await api.patch(`/housekeeping/${taskId}`, { cleaningStatus });
      addToast({ title: 'Cleaning Status Updated', message: `Room marked as ${cleaningStatus.replace(/_/g, ' ')}.`, type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, type: 'error' });
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/housekeeping', taskForm);
      addToast({ title: 'Task Assigned', message: 'Housekeeping task queued.', type: 'success' });
      setAssignOpen(false);
      loadData();
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleReportDamage = async (e) => {
    e.preventDefault();
    if (!damageTarget) return;
    try {
      await api.patch(`/housekeeping/${damageTarget._id}`, { damagedItem: damageForm });
      addToast({ title: 'Damage Reported', message: 'A maintenance ticket was automatically created.', type: 'info' });
      setDamageTarget(null);
      setDamageForm({ item: '', description: '', estimatedCost: 0 });
      loadData();
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const counts = tasks.reduce(
    (acc, t) => {
      acc[t.cleaningStatus] = (acc[t.cleaningStatus] || 0) + 1;
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Room Readiness"
        title="Housekeeping"
        actions={
          canAssign && (
            <Button size="sm" variant="gold" icon={Plus} onClick={() => setAssignOpen(true)}>
              Assign Task
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard title="Dirty" value={counts.dirty || 0} icon={AlertTriangle} accent="amber" />
        <StatCard title="Cleaning" value={counts.cleaning_in_progress || 0} icon={Sparkles} accent="navy" />
        <StatCard title="Clean" value={counts.clean || 0} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Inspected" value={counts.inspected || 0} icon={CheckCircle2} accent="gold" />
        <StatCard title="Ready" value={counts.ready_for_guest || 0} icon={CheckCircle2} accent="emerald" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['', ...CLEANING_FLOW].map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`rounded-full px-3 py-1 text-[11.5px] font-semibold capitalize transition-colors ${
              filterStatus === st
                ? 'bg-[var(--accent-primary)] text-[#101114]'
                : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {st ? st.replace(/_/g, ' ') : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading housekeeping tasks..." />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {tasks.map((task) => {
            const idx = CLEANING_FLOW.indexOf(task.cleaningStatus);
            const nextStatus = idx >= 0 && idx < CLEANING_FLOW.length - 1 ? CLEANING_FLOW[idx + 1] : null;
            return (
              <div key={task._id} className="luxury-card flex flex-col justify-between p-3.5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                        {task.taskType.replace(/_/g, ' ')} • {task.priority}
                      </p>
                      <h3 className="mt-0.5 text-[14.5px] font-semibold text-[var(--text-primary)]">
                        Room {task.roomId?.roomNumber} • {task.roomId?.categoryId?.name}
                      </h3>
                    </div>
                      {task.roomId?.status && ['maintenance', 'out_of_service'].includes(task.roomId.status) && (
                        <Badge variant="danger">Out of Service</Badge>
                      )}
                      <Badge status={task.cleaningStatus} />
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-[var(--text-secondary)]">
                    Assigned: <span className="font-medium text-[var(--text-primary)]">{task.assignedTo?.name || 'Unassigned'}</span>
                  </p>
                  {task.notes && <p className="mt-1.5 text-[12px] text-[var(--text-secondary)]">{task.notes}</p>}
                  {task.damagedItemsReported?.length > 0 && (
                    <div className="mt-2 rounded-lg border border-rose-200/70 bg-rose-50 px-3 py-1.5 text-[11.5px] text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
                      Damaged: {task.damagedItemsReported.map((d) => d.item).join(', ')}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2.5">
                  <select
                    value={task.cleaningStatus}
                    onChange={(e) => updateStatus(task._id, e.target.value)}
                    className="luxury-input h-8 w-44 py-1 text-[12px]"
                  >
                    {CLEANING_FLOW.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>

                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" icon={AlertTriangle} onClick={() => setDamageTarget(task)}>
                      Damage
                    </Button>
                    {nextStatus && (
                      <Button size="sm" variant={nextStatus === 'ready_for_guest' ? 'gold' : 'primary'} onClick={() => updateStatus(task._id, nextStatus)}>
                        {nextStatus === 'ready_for_guest' ? 'Mark Room Ready' : `Mark ${nextStatus.replace(/_/g, ' ')}`}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Assign Task Modal */}
      <Modal isOpen={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Housekeeping Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Room</label>
              <select required value={taskForm.roomId} onChange={(e) => setTaskForm((f) => ({ ...f, roomId: e.target.value }))} className="luxury-input">
                {rooms.map((r) => (
                  <option key={r._id} value={r._id}>Room {r.roomNumber} ({r.cleaningStatus.replace(/_/g, ' ')})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Assign Housekeeper</label>
              <select value={taskForm.assignedTo} onChange={(e) => setTaskForm((f) => ({ ...f, assignedTo: e.target.value }))} className="luxury-input">
                <option value="">Open Queue</option>
                {staff.map((s) => (
                  <option key={s._id} value={s.userId?._id}>{s.userId?.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Task Type</label>
              <select value={taskForm.taskType} onChange={(e) => setTaskForm((f) => ({ ...f, taskType: e.target.value }))} className="luxury-input">
                <option value="checkout_clean">Checkout Clean</option>
                <option value="daily_refresh">Daily Refresh</option>
                <option value="deep_clean">Deep Clean</option>
                <option value="turndown">Turndown Service</option>
                <option value="inspection">Inspection</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Priority</label>
              <select value={taskForm.priority} onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))} className="luxury-input">
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="luxury-label">Instructions</label>
            <textarea rows={2} value={taskForm.notes} onChange={(e) => setTaskForm((f) => ({ ...f, notes: e.target.value }))} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold">Create Task</Button>
          </div>
        </form>
      </Modal>

      {/* Report Damage Modal */}
      <Modal
        isOpen={Boolean(damageTarget)}
        onClose={() => setDamageTarget(null)}
        title={`Report Damaged Item — Room ${damageTarget?.roomId?.roomNumber || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReportDamage} className="space-y-4">
          <div>
            <label className="luxury-label">Damaged Item</label>
            <input required value={damageForm.item} onChange={(e) => setDamageForm((d) => ({ ...d, item: e.target.value }))} placeholder="e.g. Crystal bedside lamp" className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Description</label>
            <textarea required rows={3} value={damageForm.description} onChange={(e) => setDamageForm((d) => ({ ...d, description: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Estimated Replacement Cost ($)</label>
            <input type="number" value={damageForm.estimatedCost} onChange={(e) => setDamageForm((d) => ({ ...d, estimatedCost: Number(e.target.value) }))} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDamageTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger">Submit Damage Report</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
