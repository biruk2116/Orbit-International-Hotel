import { useCallback, useEffect, useState } from 'react';
import { Activity, Edit3, Eye, FileSpreadsheet, KeyRound, Power, UserPlus } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { ROLE_LABELS } from '../../config/roles';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DEPARTMENTS = [
  ['executive', 'Administration'],
  ['front_desk', 'Front Office'],
  ['housekeeping', 'Housekeeping'],
  ['food_beverage', 'Restaurant & Dining'],
  ['maintenance', 'Maintenance'],
  ['finance', 'Finance'],
];

export default function AdminStaffPage() {
  const { addToast } = useSocket();
  const [staffList, setStaffList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    department: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: 'front_desk',
    role: 'receptionist',
    jobTitle: 'Front Desk Associate',
    shift: 'morning',
    status: 'active',
    password: '',
  });

  const [detailTarget, setDetailTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '', role: '', department: '', jobTitle: '', shift: '', reason: '' });

  const [pwTarget, setPwTarget] = useState(null);
  const [pwForm, setPwForm] = useState({ newPassword: '', reason: '' });

  const [activityTarget, setActivityTarget] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: filters.page,
        limit: 12,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });
      if (filters.search) params.set('search', filters.search);
      if (filters.role) params.set('role', filters.role);
      if (filters.department) params.set('department', filters.department);
      if (filters.status) params.set('status', filters.status);

      const res = await api.get(`/staff?${params.toString()}`);
      setStaffList(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/staff', createForm);
      addToast({ title: 'Staff Created', message: `${createForm.name} provisioned cleanly.`, type: 'success' });
      setCreateOpen(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        department: 'front_desk',
        role: 'receptionist',
        jobTitle: 'Front Desk Associate',
        shift: 'morning',
        status: 'active',
        password: '',
      });
      loadStaff();
    } catch (err) {
      addToast({ title: 'Creation Failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (s) => {
    setEditTarget(s);
    setEditForm({
      name: s.userId?.name || '',
      phone: s.userId?.phone || '',
      role: s.userId?.role || 'receptionist',
      department: s.department || 'front_desk',
      jobTitle: s.jobTitle || '',
      shift: s.shift || 'morning',
      reason: '',
    });
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await api.put(`/staff/${editTarget._id}`, editForm);
      addToast({ title: 'Staff Updated', message: `${editForm.name} updated & audited.`, type: 'success' });
      setEditTarget(null);
      loadStaff();
    } catch (err) {
      addToast({ title: 'Update Blocked', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleConfirm = async () => {
    if (!toggleTarget) return;
    try {
      await api.patch(`/staff/${toggleTarget._id}/toggle-active`);
      addToast({ title: 'Status Updated', message: `${toggleTarget.userId?.name} updated.`, type: 'info' });
      setToggleTarget(null);
      loadStaff();
    } catch (err) {
      addToast({ title: 'Action Blocked', message: err.message, type: 'error' });
      setToggleTarget(null);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!pwTarget) return;
    setSaving(true);
    try {
      await api.post(`/staff/${pwTarget._id}/reset-password`, pwForm);
      addToast({ title: 'Password Reset', message: `Temporary password configured for ${pwTarget.userId?.name}.`, type: 'success' });
      setPwTarget(null);
      setPwForm({ newPassword: '', reason: '' });
    } catch (err) {
      addToast({ title: 'Reset Failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openActivity = async (s) => {
    setActivityTarget(s);
    const res = await api.get(`/staff/${s._id}/activity`);
    setActivityLogs(res.data?.data?.logs || []);
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="User Management"
        title="Staff Accounts"
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={FileSpreadsheet}
              onClick={() => downloadBlob('/staff/export', 'orbit-staff-accounts.csv')}
            >
              Export CSV
            </Button>
            <Button size="sm" variant="gold" icon={UserPlus} onClick={() => setCreateOpen(true)}>
              Add Staff Account
            </Button>
          </>
        }
      />

      {/* Search, Filters & Sort */}
      <div className="luxury-card grid gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="text"
          placeholder="Search name, ID, email..."
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
          className="luxury-input h-8 lg:col-span-2"
        />
        <select
          value={filters.role}
          onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        >
          <option value="">All Roles</option>
          <option value="super_admin">Super Admin</option>
          <option value="hotel_manager">Hotel Manager</option>
          <option value="receptionist">Receptionist</option>
          <option value="housekeeping">Housekeeping Staff</option>
          <option value="restaurant_staff">Restaurant Staff</option>
        </select>
        <select
          value={filters.department}
          onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':');
            setFilters((f) => ({ ...f, sortBy, sortOrder, page: 1 }));
          }}
          className="luxury-input h-8"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="name:asc">Name (A–Z)</option>
          <option value="role:asc">Role (A–Z)</option>
          <option value="lastLogin:desc">Recent Login</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading staff directory..." />
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3.5 py-2.5">Staff ID</th>
                  <th className="px-3.5 py-2.5">Full Name</th>
                  <th className="px-3.5 py-2.5">Email</th>
                  <th className="px-3.5 py-2.5">Role</th>
                  <th className="px-3.5 py-2.5">Department</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5">Created Date</th>
                  <th className="px-3.5 py-2.5">Last Login</th>
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[12.5px]">
                {staffList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                      No staff accounts match your filters.
                    </td>
                  </tr>
                ) : (
                  staffList.map((s) => (
                    <tr key={s._id} className="hover:bg-[var(--bg-secondary)]">
                      <td className="px-3.5 py-2.5 font-semibold text-[var(--accent-primary)]">{s.employeeCode}</td>
                      <td className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">{s.userId?.name}</td>
                      <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">{s.userId?.email}</td>
                      <td className="px-3.5 py-2.5">{ROLE_LABELS[s.userId?.role] || s.userId?.role}</td>
                      <td className="px-3.5 py-2.5 capitalize text-[var(--text-secondary)]">{s.department?.replace('_', ' ')}</td>
                      <td className="px-3.5 py-2.5"><Badge status={s.userId?.isActive ? 'active' : 'inactive'} /></td>
                      <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                        {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">
                        {s.userId?.lastLogin ? new Date(s.userId.lastLogin).toLocaleDateString() : 'Never'}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setDetailTarget(s)} title="View Details" className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]">
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => openEdit(s)} title="Edit / Assign Role" className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-primary)]">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setPwTarget(s)} title="Reset Password" className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]">
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => openActivity(s)} title="Account Activity" className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]">
                            <Activity className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setToggleTarget(s)} title={s.userId?.isActive ? 'Deactivate' : 'Activate'} className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-rose-600">
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3.5">
            <Pagination pagination={pagination} onPageChange={(page) => setFilters((f) => ({ ...f, page }))} />
          </div>
        </div>
      )}

      {/* Add Staff Account Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create Staff Account">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Full Name *</label>
              <input required value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Work Email *</label>
              <input required type="email" value={createForm.email} onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Phone Number *</label>
              <input required value={createForm.phone} onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Temporary Setup Password *</label>
              <input required minLength={6} type="password" value={createForm.password} onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Department *</label>
              <select value={createForm.department} onChange={(e) => setCreateForm((f) => ({ ...f, department: e.target.value }))} className="luxury-input">
                {DEPARTMENTS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Staff Role *</label>
              <select value={createForm.role} onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value }))} className="luxury-input">
                <option value="receptionist">Receptionist</option>
                <option value="housekeeping">Housekeeping Staff</option>
                <option value="restaurant_staff">Restaurant Staff</option>
                <option value="hotel_manager">Hotel Manager</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Job Title *</label>
              <input required value={createForm.jobTitle} onChange={(e) => setCreateForm((f) => ({ ...f, jobTitle: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Account Status</label>
              <select value={createForm.status} onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value }))} className="luxury-input">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Provision Staff Account</Button>
          </div>
        </form>
      </Modal>

      {/* View Staff Details */}
      <Modal isOpen={Boolean(detailTarget)} onClose={() => setDetailTarget(null)} title={`Staff Profile — ${detailTarget?.employeeCode || ''}`} maxWidth="max-w-md">
        {detailTarget && (
          <div className="space-y-2.5 text-[12.5px]">
            <p><strong>Name:</strong> {detailTarget.userId?.name}</p>
            <p><strong>Email:</strong> {detailTarget.userId?.email}</p>
            <p><strong>Phone:</strong> {detailTarget.userId?.phone || '—'}</p>
            <p><strong>Role:</strong> {ROLE_LABELS[detailTarget.userId?.role]}</p>
            <p><strong>Department:</strong> <span className="capitalize">{detailTarget.department?.replace('_', ' ')}</span></p>
            <p><strong>Job Title:</strong> {detailTarget.jobTitle}</p>
            <p><strong>Shift:</strong> <span className="capitalize">{detailTarget.shift}</span></p>
            <p><strong>Account Status:</strong> <Badge status={detailTarget.userId?.isActive ? 'active' : 'inactive'} /></p>
          </div>
        )}
      </Modal>

      {/* Edit / Assign Role Modal */}
      <Modal isOpen={Boolean(editTarget)} onClose={() => setEditTarget(null)} title={`Edit & Assign Role — ${editTarget?.employeeCode || ''}`}>
        <form onSubmit={handleEditSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Full Name</label>
              <input required value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Phone</label>
              <input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Assigned Role</label>
              <select value={editForm.role} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))} className="luxury-input">
                <option value="receptionist">Receptionist</option>
                <option value="housekeeping">Housekeeping Staff</option>
                <option value="restaurant_staff">Restaurant Staff</option>
                <option value="hotel_manager">Hotel Manager</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Department</label>
              <select value={editForm.department} onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))} className="luxury-input">
                {DEPARTMENTS.map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Job Title</label>
              <input required value={editForm.jobTitle} onChange={(e) => setEditForm((f) => ({ ...f, jobTitle: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Reason for Change</label>
              <input value={editForm.reason} onChange={(e) => setEditForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Promotion / shift transfer..." className="luxury-input" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={Boolean(pwTarget)} onClose={() => setPwTarget(null)} title={`Reset Password — ${pwTarget?.userId?.name || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleResetPassword} className="space-y-3">
          <p className="text-[12px] text-[var(--text-secondary)]">
            Existing passwords are never displayed. Enter a new temporary setup password and reason for the audit log.
          </p>
          <div>
            <label className="luxury-label">New Temporary Password *</label>
            <input type="password" required minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Reason</label>
            <input required value={pwForm.reason} onChange={(e) => setPwForm((p) => ({ ...p, reason: e.target.value }))} placeholder="e.g. Employee requested lock recovery" className="luxury-input" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPwTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={saving}>Confirm Password Reset</Button>
          </div>
        </form>
      </Modal>

      {/* Staff Activity Modal */}
      <Modal isOpen={Boolean(activityTarget)} onClose={() => setActivityTarget(null)} title={`Account Activity — ${activityTarget?.userId?.name || ''}`}>
        {activityLogs.length === 0 ? (
          <p className="py-4 text-center text-[12px] text-[var(--text-secondary)]">No recorded activity for this staff member.</p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto text-[12px]">
            {activityLogs.map((l) => (
              <div key={l._id} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--accent-primary)]">{l.action}</span>
                  <span className="text-[11px] text-[var(--text-secondary)]">{new Date(l.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-0.5 text-[var(--text-primary)]">{l.description}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleConfirm}
        title={`${toggleTarget?.userId?.isActive ? 'Deactivate' : 'Activate'} ${toggleTarget?.userId?.name}?`}
        message={
          toggleTarget?.userId?.isActive
            ? 'Deactivated accounts immediately lose portal access while historical records remain preserved.'
            : 'Restore portal access for this staff member?'
        }
        confirmLabel={toggleTarget?.userId?.isActive ? 'Deactivate Account' : 'Activate Account'}
      />
    </div>
  );
}
