import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Activity, Power } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { ROLE_LABELS } from '../../config/roles';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function StaffManagementPage() {
  const { addToast } = useSocket();
  const [tab, setTab] = useState('staff'); // 'staff' | 'activity'
  const [staffList, setStaffList] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'receptionist',
    department: 'front_desk',
    jobTitle: '',
    shift: 'morning',
    salary: 4000,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, lRes] = await Promise.all([
        api.get(`/staff?limit=50${search ? `&search=${encodeURIComponent(search)}` : ''}`),
        api.get('/staff/activity-logs?limit=40'),
      ]);
      setStaffList(sRes.data?.data || []);
      setLogs(lRes.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/staff', form);
      addToast({ title: 'Employee Registered', message: `${form.name} added to hotel staff.`, type: 'success' });
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', phone: '', role: 'receptionist', department: 'front_desk', jobTitle: '', shift: 'morning', salary: 4000 });
      loadData();
    } catch (err) {
      addToast({ title: 'Registration Error', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id) => {
    try {
      await api.patch(`/staff/${id}/toggle-active`);
      addToast({ title: 'Account Updated', message: 'Staff account status updated.', type: 'info' });
      loadData();
    } catch (err) {
      addToast({ title: 'Failed', message: err.message, type: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Workforce &amp; Audit Trail
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Staff Management</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-1">
            <button
              onClick={() => setTab('staff')}
              className={`rounded-md px-3 py-1 text-[12px] font-semibold ${
                tab === 'staff' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-[var(--text-secondary)]'
              }`}
            >
              Employees ({staffList.length})
            </button>
            <button
              onClick={() => setTab('activity')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-[12px] font-semibold ${
                tab === 'activity' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Activity className="h-3.5 w-3.5" /> Activity Logs
            </button>
          </div>
          <Button size="sm" variant="gold" icon={UserPlus} onClick={() => setModalOpen(true)}>
            Register Employee
          </Button>
        </div>
      </div>

      {tab === 'staff' && (
        <div className="luxury-card p-4">
          <input
            type="text"
            placeholder="Search employee name, code, title, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="luxury-input max-w-sm"
          />
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading staff directory..." />
      ) : tab === 'staff' ? (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Emp Code</th>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Role & Dept</th>
                  <th className="px-4 py-3">Shift</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {staffList.map((s) => (
                  <tr key={s._id}>
                    <td className="px-4 py-2.5 font-semibold text-[var(--accent-primary)]">{s.employeeCode}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[var(--text-primary)]">{s.userId?.name}</p>
                      <p className="text-[11.5px] text-[var(--text-secondary)]">{s.userId?.email}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[var(--text-primary)]">{ROLE_LABELS[s.userId?.role] || s.userId?.role}</p>
                      <p className="text-[11.5px] capitalize text-[var(--text-secondary)]">{s.jobTitle} • {s.department.replace('_', ' ')}</p>
                    </td>
                    <td className="px-4 py-2.5 capitalize text-[var(--text-primary)]">{s.shift}</td>
                    <td className="px-4 py-2.5">
                      <Badge status={s.userId?.isActive ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant={s.userId?.isActive ? 'secondary' : 'primary'}
                        icon={Power}
                        onClick={() => toggleActive(s._id)}
                      >
                        {s.userId?.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="luxury-card divide-y divide-[var(--border-color)]">
          {logs.map((log) => (
            <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12.5px]">
              <div>
                <p className="font-medium text-[var(--text-primary)]">{log.description}</p>
                <p className="text-[11.5px] text-[var(--text-secondary)]">
                  {log.actorName} ({ROLE_LABELS[log.actorRole] || log.actorRole}) • {log.module}
                </p>
              </div>
              <span className="text-[11.5px] text-[var(--text-secondary)]">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Register New Hotel Employee">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Full Name</label>
              <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Work Email</label>
              <input required type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Phone</label>
              <input required value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Initial Password</label>
              <input required minLength={6} type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">System Role</label>
              <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className="luxury-input">
                <option value="receptionist">Receptionist</option>
                <option value="housekeeping">Housekeeping Staff</option>
                <option value="restaurant_staff">Restaurant Staff</option>
                <option value="hotel_manager">Hotel Manager</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Department</label>
              <select value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="luxury-input">
                <option value="front_desk">Front Desk</option>
                <option value="housekeeping">Housekeeping</option>
                <option value="food_beverage">Food & Beverage</option>
                <option value="executive">Executive</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Job Title</label>
              <input required value={form.jobTitle} onChange={(e) => setForm((f) => ({ ...f, jobTitle: e.target.value }))} placeholder="Front Desk Associate" className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Shift</label>
              <select value={form.shift} onChange={(e) => setForm((f) => ({ ...f, shift: e.target.value }))} className="luxury-input">
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="night">Night</option>
                <option value="rotational">Rotational</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Create Staff Account</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
