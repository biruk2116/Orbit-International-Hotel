import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Upload, BedDouble, History } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

export default function RoomsManagementPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const canManage = [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role);

  const [tab, setTab] = useState('rooms'); // 'rooms' | 'categories'
  const [rooms, setRooms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Room Modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    floor: 2,
    categoryId: '',
    priceOverride: '',
    status: 'available',
    cleaningStatus: 'ready_for_guest',
    viewType: 'City Skyline View',
    maintenanceNotes: '',
    statusReason: '',
  });
  const [roomImages, setRoomImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    tagline: '',
    description: '',
    basePricePerNight: 250,
    maxAdults: 2,
    maxChildren: 1,
    sizeSqm: 40,
    bedType: 'King Bed',
    amenitiesText: '',
    isActive: true,
  });

  // Room History Modal
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRoom, setHistoryRoom] = useState(null);
  const [historyLogs, setHistoryLogs] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, cRes] = await Promise.all([
        api.get(`/rooms?limit=50${statusFilter ? `&status=${statusFilter}` : ''}`),
        api.get('/room-categories'),
      ]);
      setRooms(rRes.data?.data || []);
      const cats = cRes.data?.data?.categories || [];
      setCategories(cats);
      if (cats[0] && !roomForm.categoryId) {
        setRoomForm((f) => ({ ...f, categoryId: cats[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateRoom = () => {
    setEditingRoom(null);
    setRoomForm({
      roomNumber: '',
      floor: 2,
      categoryId: categories[0]?._id || '',
      priceOverride: '',
      status: 'available',
      cleaningStatus: 'ready_for_guest',
      viewType: 'City Skyline View',
      maintenanceNotes: '',
      statusReason: '',
    });
    setRoomImages([]);
    setRoomModalOpen(true);
  };

  const openEditRoom = (room) => {
    setEditingRoom(room);
    setRoomForm({
      roomNumber: room.roomNumber,
      floor: room.floor,
      categoryId: room.categoryId?._id || '',
      priceOverride: room.priceOverride ?? '',
      status: room.status,
      cleaningStatus: room.cleaningStatus,
      viewType: room.viewType || '',
      maintenanceNotes: room.maintenanceNotes || '',
      statusReason: '',
    });
    setRoomImages([]);
    setRoomModalOpen(true);
  };

  const saveRoom = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(roomForm).forEach(([k, v]) => {
        if (v !== '' && v !== null) fd.append(k, v);
      });
      Array.from(roomImages).forEach((file) => fd.append('images', file));

      if (editingRoom) {
        await api.put(`/rooms/${editingRoom._id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        addToast({ title: 'Room Updated', message: `Room ${roomForm.roomNumber} saved.`, type: 'success' });
      } else {
        await api.post('/rooms', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        addToast({ title: 'Room Added', message: `Room ${roomForm.roomNumber} added to inventory.`, type: 'success' });
      }
      setRoomModalOpen(false);
      loadData();
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/rooms/${deleteTarget._id}`);
      addToast({ title: 'Room Deleted', message: `Room ${deleteTarget.roomNumber} removed.`, type: 'info' });
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      addToast({ title: 'Delete Failed', message: err.message, type: 'error' });
    }
  };

  const openRoomHistory = async (room) => {
    setHistoryRoom(room);
    setHistoryLogs([]);
    setHistoryLoading(true);
    setHistoryModalOpen(true);
    try {
      const { data } = await api.get(`/rooms/${room._id}`);
      const detail = data.data?.room || room;
      setHistoryLogs([...(detail.statusHistory || [])].reverse());
    } catch (err) {
      addToast({ title: 'History Unavailable', message: err.message, type: 'error' });
    } finally {
      setHistoryLoading(false);
    }
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catForm.name,
        tagline: catForm.tagline,
        description: catForm.description,
        basePricePerNight: Number(catForm.basePricePerNight),
        maxAdults: Number(catForm.maxAdults),
        maxChildren: Number(catForm.maxChildren),
        sizeSqm: Number(catForm.sizeSqm),
        bedType: catForm.bedType,
        amenities: (catForm.amenitiesText || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        isActive: Boolean(catForm.isActive),
      };
      if (editingCat) {
        await api.put(`/room-categories/${editingCat._id}`, payload);
        addToast({ title: 'Category Updated', message: `${catForm.name} updated.`, type: 'success' });
      } else {
        await api.post('/room-categories', payload);
        addToast({ title: 'Category Created', message: `${catForm.name} created.`, type: 'success' });
      }
      setCatModalOpen(false);
      loadData();
    } catch (err) {
      addToast({ title: 'Category Error', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Inventory & Rates"
        title="Rooms & Categories"
        actions={
          <>
            <div className="modern-tabs">
              <button
                onClick={() => setTab('rooms')}
                className={tab === 'rooms' ? 'modern-tab-active' : 'modern-tab'}
              >
                Rooms ({rooms.length})
              </button>
              <button
                onClick={() => setTab('categories')}
                className={tab === 'categories' ? 'modern-tab-active' : 'modern-tab'}
              >
                Categories ({categories.length})
              </button>
            </div>
            {canManage && tab === 'rooms' && (
              <Button size="sm" variant="gold" icon={Plus} onClick={openCreateRoom}>Add Room</Button>
            )}
            {canManage && tab === 'categories' && (
              <Button
                size="sm"
                variant="gold"
                icon={Plus}
                onClick={() => {
                  setEditingCat(null);
                  setCatForm({
                    name: '',
                    tagline: '',
                    description: '',
                    basePricePerNight: 250,
                    maxAdults: 2,
                    maxChildren: 1,
                    sizeSqm: 40,
                    bedType: 'King Bed',
                    amenitiesText: '',
                    isActive: true,
                  });
                  setCatModalOpen(true);
                }}
              >
                Add Category
              </Button>
            )}
          </>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading rooms..." />
      ) : tab === 'rooms' ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            {['', 'available', 'occupied', 'reserved', 'maintenance', 'out_of_service'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-semibold capitalize transition-colors ${
                  statusFilter === s
                    ? 'bg-[var(--accent-primary)] text-[#101114]'
                    : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s || 'All'}
              </button>
            ))}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <div key={room._id} className="luxury-card overflow-hidden transition-colors hover:border-[var(--accent-primary)]/40">
                <div className="relative h-36">
                  <img
                    src={room.effectiveImages?.[0] || '/images/room-deluxe.jpg'}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                    <Badge status={room.status} />
                    <Badge status={room.cleaningStatus} />
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-[var(--accent-primary)]">{room.categoryId?.name}</p>
                      <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Room {room.roomNumber}</h3>
                    </div>
                    <p className="text-[14px] font-semibold tabular-nums text-[var(--text-primary)]">${room.effectivePrice}/nt</p>
                  </div>
                  <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">Floor {room.floor} • {room.viewType}</p>
                  <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-[var(--border-color)] pt-2.5">
                    <Button size="sm" variant="secondary" icon={History} onClick={() => openRoomHistory(room)}>History</Button>
                    {canManage && (
                      <>
                        <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openEditRoom(room)}>Edit</Button>
                        <Button size="sm" variant="danger" icon={Trash2} onClick={() => setDeleteTarget(room)}>Delete</Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat._id} className="luxury-card p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{cat.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        cat.isActive !== false
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-500/10 text-slate-500'
                      }`}
                    >
                      {cat.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">{cat.bedType} • {cat.sizeSqm} m² • {cat.maxAdults}A/{cat.maxChildren}C</p>
                </div>
                <span className="text-[15px] font-semibold text-[var(--accent-primary)] tabular-nums">${cat.basePricePerNight}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-[12px] text-[var(--text-secondary)]">{cat.description}</p>
              {cat.amenities?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {cat.amenities.slice(0, 4).map((am) => (
                    <span key={am} className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-secondary)]">
                      {am}
                    </span>
                  ))}
                  {cat.amenities.length > 4 && (
                    <span className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-secondary)]">
                      +{cat.amenities.length - 4}
                    </span>
                  )}
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-2.5 text-[11.5px] text-[var(--text-secondary)]">
                <span><BedDouble className="mr-1 inline h-3.5 w-3.5" />{cat.totalRooms} rooms ({cat.availableRooms} free)</span>
                {canManage && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingCat(cat);
                      setCatForm({
                        name: cat.name,
                        tagline: cat.tagline || '',
                        description: cat.description,
                        basePricePerNight: cat.basePricePerNight,
                        maxAdults: cat.maxAdults,
                        maxChildren: cat.maxChildren,
                        sizeSqm: cat.sizeSqm,
                        bedType: cat.bedType,
                        amenitiesText: (cat.amenities || []).join(', '),
                        isActive: cat.isActive !== false,
                      });
                      setCatModalOpen(true);
                    }}
                  >
                    Configure
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Room Modal */}
      <Modal
        isOpen={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
      >
        <form onSubmit={saveRoom} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Room Number</label>
              <input required value={roomForm.roomNumber} onChange={(e) => setRoomForm((f) => ({ ...f, roomNumber: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Floor</label>
              <input type="number" required value={roomForm.floor} onChange={(e) => setRoomForm((f) => ({ ...f, floor: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Category</label>
              <select required value={roomForm.categoryId} onChange={(e) => setRoomForm((f) => ({ ...f, categoryId: e.target.value }))} className="luxury-input">
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name} (${c.basePricePerNight}/nt)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Price Override (Optional)</label>
              <input type="number" placeholder="Uses category base rate" value={roomForm.priceOverride} onChange={(e) => setRoomForm((f) => ({ ...f, priceOverride: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Occupancy Status</label>
              <select value={roomForm.status} onChange={(e) => setRoomForm((f) => ({ ...f, status: e.target.value }))} className="luxury-input">
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
                <option value="maintenance">Maintenance</option>
                <option value="out_of_service">Out of Service</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Cleaning Status</label>
              <select value={roomForm.cleaningStatus} onChange={(e) => setRoomForm((f) => ({ ...f, cleaningStatus: e.target.value }))} className="luxury-input">
                <option value="ready_for_guest">Ready for Guest</option>
                <option value="inspected">Inspected</option>
                <option value="clean">Clean</option>
                <option value="cleaning_in_progress">Cleaning in Progress</option>
                <option value="dirty">Dirty</option>
              </select>
            </div>
          </div>
          {editingRoom && (
            <div>
              <label className="luxury-label">Reason for Status Change (required when changing status)</label>
              <input
                value={roomForm.statusReason}
                onChange={(e) => setRoomForm((f) => ({ ...f, statusReason: e.target.value }))}
                placeholder="e.g. Verified ready by supervisor or Out of service for plumbing repair"
                className="luxury-input"
              />
            </div>
          )}
          <div>
            <label className="luxury-label">View Type</label>
            <input value={roomForm.viewType} onChange={(e) => setRoomForm((f) => ({ ...f, viewType: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label flex items-center gap-1.5"><Upload className="h-3.5 w-3.5" /> Upload Room Photos</label>
            <input type="file" multiple accept="image/*" onChange={(e) => setRoomImages(e.target.files)} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRoomModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Save Room</Button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? `Edit ${editingCat.name}` : 'Create Room Category'}
      >
        <form onSubmit={saveCategory} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Category Name</label>
              <input required value={catForm.name} onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Base Price / Night ($)</label>
              <input type="number" required value={catForm.basePricePerNight} onChange={(e) => setCatForm((f) => ({ ...f, basePricePerNight: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Bed Type</label>
              <input value={catForm.bedType} onChange={(e) => setCatForm((f) => ({ ...f, bedType: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Size (m²)</label>
              <input type="number" value={catForm.sizeSqm} onChange={(e) => setCatForm((f) => ({ ...f, sizeSqm: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Max Adults</label>
              <input type="number" min={1} max={10} value={catForm.maxAdults} onChange={(e) => setCatForm((f) => ({ ...f, maxAdults: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Max Children</label>
              <input type="number" min={0} max={8} value={catForm.maxChildren} onChange={(e) => setCatForm((f) => ({ ...f, maxChildren: Number(e.target.value) }))} className="luxury-input" />
            </div>
          </div>
          <div>
            <label className="luxury-label">Amenities (comma-separated)</label>
            <input
              value={catForm.amenitiesText}
              onChange={(e) => setCatForm((f) => ({ ...f, amenitiesText: e.target.value }))}
              placeholder="High-Speed WiFi, Rain Shower, Minibar, Smart TV, Private Balcony"
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Description</label>
            <textarea required rows={3} value={catForm.description} onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))} className="luxury-input" />
          </div>
          <label className="flex items-center gap-2 text-[13px] text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={catForm.isActive}
              onChange={(e) => setCatForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-[var(--border-color)] accent-[var(--accent-primary)]"
            />
            <span>Category active and visible for reservations</span>
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Save Category</Button>
          </div>
        </form>
      </Modal>

      {/* Room Status History Modal */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={historyRoom ? `Room ${historyRoom.roomNumber} History` : 'Room History'}
      >
        {historyLoading ? (
          <LoadingSpinner label="Loading room history..." />
        ) : historyLogs.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[var(--text-secondary)]">
            No status or housekeeping change records found for this room yet.
          </p>
        ) : (
          <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
            {historyLogs.map((entry, idx) => (
              <div key={idx} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-[12px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    {entry.newStatus && (
                      <span>
                        Occupancy: {entry.previousStatus || '—'} → {entry.newStatus}
                      </span>
                    )}
                    {entry.newCleaningStatus && (
                      <span>
                        Cleanliness: {entry.previousCleaningStatus || '—'} → {entry.newCleaningStatus}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {entry.changedAt ? new Date(entry.changedAt).toLocaleString() : ''}
                  </span>
                </div>
                {entry.reason && (
                  <p className="mt-1 text-[var(--text-secondary)]">Reason: {entry.reason}</p>
                )}
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Updated by: {entry.changedBy?.name || 'System'}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRoom}
        title={`Delete Room ${deleteTarget?.roomNumber}?`}
        message="This removes the room from inventory. Rooms with active reservations cannot be deleted."
        confirmLabel="Delete Room"
      />
    </div>
  );
}
