import { useCallback, useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Upload, BedDouble } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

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
  });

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

  const saveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCat) {
        await api.put(`/room-categories/${editingCat._id}`, catForm);
        addToast({ title: 'Category Updated', message: `${catForm.name} updated.`, type: 'success' });
      } else {
        await api.post('/room-categories', catForm);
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Inventory &amp; Pricing
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Rooms &amp; Categories</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-1">
            <button
              onClick={() => setTab('rooms')}
              className={`rounded-md px-3 py-1 text-[12px] font-semibold ${
                tab === 'rooms' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-[var(--text-secondary)]'
              }`}
            >
              Rooms ({rooms.length})
            </button>
            <button
              onClick={() => setTab('categories')}
              className={`rounded-md px-3 py-1 text-[12px] font-semibold ${
                tab === 'categories' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-[var(--text-secondary)]'
              }`}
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
                setCatForm({ name: '', tagline: '', description: '', basePricePerNight: 250, maxAdults: 2, maxChildren: 1, sizeSqm: 40, bedType: 'King Bed' });
                setCatModalOpen(true);
              }}
            >
              Add Category
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading rooms..." />
      ) : tab === 'rooms' ? (
        <>
          <div className="flex gap-2">
            {['', 'available', 'occupied', 'reserved', 'maintenance'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  statusFilter === s
                    ? 'bg-[var(--accent-primary)] text-[#101114]'
                    : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                {s || 'All Statuses'}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <div key={room._id} className="luxury-card overflow-hidden">
                <div className="relative h-40">
                  <img
                    src={room.effectiveImages?.[0] || '/images/room-deluxe.jpg'}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <Badge status={room.status} />
                    <Badge status={room.cleaningStatus} />
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gold-600 dark:text-gold-400">{room.categoryId?.name}</p>
                      <h3 className="text-lg font-bold">Room {room.roomNumber}</h3>
                    </div>
                    <p className="text-base font-bold tabular-nums">${room.effectivePrice}/nt</p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Floor {room.floor} • {room.viewType}</p>
                  {canManage && (
                    <div className="mt-4 flex justify-end gap-2 border-t border-[var(--border-color)] pt-3">
                      <Button size="sm" variant="secondary" icon={Edit3} onClick={() => openEditRoom(room)}>Edit</Button>
                      <Button size="sm" variant="danger" icon={Trash2} onClick={() => setDeleteTarget(room)}>Delete</Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat._id} className="luxury-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold">{cat.name}</h3>
                  <p className="text-xs text-slate-500">{cat.bedType} • {cat.sizeSqm} m² • Max {cat.maxAdults}A/{cat.maxChildren}C</p>
                </div>
                <span className="text-lg font-bold text-gold-600 tabular-nums">${cat.basePricePerNight}</span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{cat.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3 text-xs">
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
                      });
                      setCatModalOpen(true);
                    }}
                  >
                    Edit Rate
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
          </div>
          <div>
            <label className="luxury-label">Description</label>
            <textarea required rows={3} value={catForm.description} onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="gold" loading={saving}>Save Category</Button>
          </div>
        </form>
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
