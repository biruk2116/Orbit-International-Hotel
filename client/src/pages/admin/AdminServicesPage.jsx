import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminServicesPage() {
  const { addToast } = useSocket();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    department: 'front_desk',
    feeType: 'flat',
    defaultPrice: 0,
    description: '',
    isActive: true,
  });

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/services');
      setServices(res.data?.data?.services || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const openModal = (item = null) => {
    setEditing(item);
    setForm(
      item
        ? {
            code: item.code,
            name: item.name,
            department: item.department,
            feeType: item.feeType,
            defaultPrice: item.defaultPrice,
            description: item.description || '',
            isActive: item.isActive,
          }
        : { code: '', name: '', department: 'front_desk', feeType: 'flat', defaultPrice: 0, description: '', isActive: true }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/services/${editing._id}`, form);
        addToast({ title: 'Service Updated', message: `${form.name} updated.`, type: 'success' });
      } else {
        await api.post('/admin/services', form);
        addToast({ title: 'Service Added', message: `${form.name} added to service catalog.`, type: 'success' });
      }
      setModalOpen(false);
      loadServices();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.message, type: 'error' });
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Remove service "${item.name}"?`)) return;
    await api.delete(`/admin/services/${item._id}`);
    addToast({ title: 'Service Removed', message: `${item.name} removed.`, type: 'info' });
    loadServices();
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Hotel Management"
        title="Service Configuration"
        subtitle="Configure billable guest services, concierge fees, and responsible departments."
        actions={
          <Button size="sm" variant="gold" icon={Plus} onClick={() => openModal(null)}>
            Add Service
          </Button>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading service catalog..." />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((srv) => (
            <div key={srv._id} className="luxury-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                      {srv.code} • {srv.department.replace('_', ' ')}
                    </span>
                    <h3 className="mt-0.5 text-[14.5px] font-semibold text-[var(--text-primary)]">{srv.name}</h3>
                  </div>
                  <Badge variant={srv.isActive ? 'success' : 'neutral'}>{srv.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
                <p className="mt-1.5 text-[12px] text-[var(--text-secondary)]">{srv.description}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-2.5">
                <span className="text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {srv.feeType === 'complimentary' ? 'Complimentary' : `$${srv.defaultPrice} (${srv.feeType.replace('_', ' ')})`}
                </span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openModal(srv)}>Edit</Button>
                  <Button size="sm" variant="danger" icon={Trash2} onClick={() => handleDelete(srv)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.name}` : 'Add Guest Service'} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Service Code *</label>
              <input required disabled={Boolean(editing)} value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="SRV-SPA" className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Department</label>
              <select value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="luxury-input">
                <option value="front_desk">Front Office</option>
                <option value="housekeeping">Housekeeping</option>
                <option value="maintenance">Maintenance</option>
                <option value="food_beverage">Restaurant &amp; Dining</option>
              </select>
            </div>
          </div>
          <div>
            <label className="luxury-label">Service Name *</label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Fee Type</label>
              <select value={form.feeType} onChange={(e) => setForm((f) => ({ ...f, feeType: e.target.value }))} className="luxury-input">
                <option value="flat">Flat Fee</option>
                <option value="per_hour">Per Hour</option>
                <option value="complimentary">Complimentary</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Default Price ($)</label>
              <input type="number" step="0.01" min="0" value={form.defaultPrice} onChange={(e) => setForm((f) => ({ ...f, defaultPrice: Number(e.target.value) }))} className="luxury-input" />
            </div>
          </div>
          <div>
            <label className="luxury-label">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="luxury-input" />
          </div>
          <label className="flex items-center gap-2 text-[12px]">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
            Service Active for Booking / Concierge
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold">Save Service</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
