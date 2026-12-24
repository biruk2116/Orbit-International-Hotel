import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Edit3, Plus, UserCheck, Users } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminDepartmentsPage() {
  const { addToast } = useSocket();
  const [departments, setDepartments] = useState([]);
  const [allStaff, setAllStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', headStaffId: '', status: 'active' });

  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');

  const [activityTarget, setActivityTarget] = useState(null);
  const [deptLogs, setDeptLogs] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, sRes] = await Promise.all([
        api.get('/admin/departments'),
        api.get('/staff?limit=100'),
      ]);
      setDepartments(dRes.data?.data?.departments || []);
      const st = sRes.data?.data || [];
      setAllStaff(st);
      if (st[0] && !selectedStaffId) setSelectedStaffId(st[0]._id);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', headStaffId: '', status: 'active' });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      headStaffId: dept.headStaffId?._id || '',
      status: dept.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/departments/${editing._id}`, form);
        addToast({ title: 'Department Updated', message: `${form.name} updated.`, type: 'success' });
      } else {
        await api.post('/admin/departments', form);
        addToast({ title: 'Department Created', message: `${form.name} added.`, type: 'success' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleAssignMember = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedStaffId) return;
    try {
      await api.patch(`/admin/departments/${assignTarget._id}/assign-staff`, { staffId: selectedStaffId });
      addToast({ title: 'Staff Assigned', message: `Member moved to ${assignTarget.name}.`, type: 'success' });
      setAssignTarget(null);
      loadData();
    } catch (err) {
      addToast({ title: 'Failed', message: err.message, type: 'error' });
    }
  };

  const openDeptActivity = async (dept) => {
    setActivityTarget(dept);
    const mod =
      dept.code === 'front_desk' ? 'reception' : dept.code === 'food_beverage' ? 'restaurant' : dept.code;
    const res = await api.get(`/admin/audit-logs?module=${mod}&limit=15`);
    setDeptLogs(res.data?.data || []);
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Hotel Structure"
        title="Departments"
        actions={
          <Button size="sm" variant="gold" icon={Plus} onClick={openCreate}>
            Create Department
          </Button>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading departments..." />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <div key={d._id} className="luxury-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B8965A]/15 text-[var(--accent-primary)]">
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">{d.name}</h3>
                      <p className="text-[11px] uppercase text-[var(--text-secondary)]">{d.code.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <Badge status={d.status} />
                </div>

                <p className="mt-2.5 text-[12px] text-[var(--text-secondary)]">{d.description || '—'}</p>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-[11.5px]">
                  <div>
                    <p className="text-[var(--text-secondary)]">Department Head</p>
                    <p className="truncate font-semibold text-[var(--text-primary)]">
                      {d.headStaffId?.userId?.name || 'Unassigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-secondary)]">Staff / Active Tasks</p>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {d.staffCount} staff • {d.activeTasks} tasks
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-[var(--border-color)] pt-2.5">
                <Button size="sm" variant="secondary" onClick={() => openDeptActivity(d)}>
                  Activity
                </Button>
                <Button size="sm" variant="secondary" icon={UserCheck} onClick={() => setAssignTarget(d)}>
                  Assign Staff
                </Button>
                <Button size="sm" variant="primary" icon={Edit3} onClick={() => openEdit(d)}>
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Department'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="luxury-label">Department Name *</label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
          </div>
          {!editing && (
            <div>
              <label className="luxury-label">Department Code (optional)</label>
              <input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} placeholder="e.g. concierge" className="luxury-input" />
            </div>
          )}
          <div>
            <label className="luxury-label">Department Head</label>
            <select value={form.headStaffId} onChange={(e) => setForm((f) => ({ ...f, headStaffId: e.target.value }))} className="luxury-input">
              <option value="">Unassigned</option>
              {allStaff.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.userId?.name} ({s.employeeCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="luxury-label">Status</label>
            <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className="luxury-input">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div>
            <label className="luxury-label">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold">Save Department</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Staff Modal */}
      <Modal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Staff — ${assignTarget?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAssignMember} className="space-y-3">
          <div>
            <label className="luxury-label flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Select Staff Member</label>
            <select value={selectedStaffId} onChange={(e) => setSelectedStaffId(e.target.value)} className="luxury-input">
              {allStaff.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.userId?.name} ({s.employeeCode} • currently {s.department.replace('_', ' ')})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAssignTarget(null)}>Cancel</Button>
            <Button type="submit" variant="gold">Assign to Department</Button>
          </div>
        </form>
      </Modal>

      {/* Department Activity Modal */}
      <Modal isOpen={Boolean(activityTarget)} onClose={() => setActivityTarget(null)} title={`${activityTarget?.name || ''} Activity`}>
        {deptLogs.length === 0 ? (
          <p className="py-4 text-center text-[12px] text-[var(--text-secondary)]">No recent audited logs for this department.</p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto text-[12px]">
            {deptLogs.map((l) => (
              <div key={l._id} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
                <p className="font-medium text-[var(--text-primary)]">{l.description}</p>
                <p className="text-[11px] text-[var(--text-secondary)]">{l.actorName} • {new Date(l.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
