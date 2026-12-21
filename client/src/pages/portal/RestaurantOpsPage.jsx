import { useCallback, useEffect, useState } from 'react';
import { UtensilsCrossed, Plus, Trash2, CheckCircle2, Receipt } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ORDER_FLOW = ['pending', 'preparing', 'ready', 'delivering', 'delivered'];

export default function RestaurantOpsPage() {
  const { addToast } = useSocket();
  const [tab, setTab] = useState('orders'); // 'orders' | 'menu'
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);

  const [menuModal, setMenuModal] = useState(false);
  const [menuForm, setMenuForm] = useState({
    name: '',
    category: 'mains',
    description: '',
    price: 25,
    prepTimeMinutes: 20,
    isAvailable: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, mRes] = await Promise.all([
        api.get('/restaurant/orders?limit=40'),
        api.get('/restaurant/menu'),
      ]);
      setOrders(oRes.data?.data || []);
      setMenu(mRes.data?.data?.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateOrder = async (id, payload) => {
    try {
      await api.patch(`/restaurant/orders/${id}`, payload);
      addToast({ title: 'Order Updated', message: 'Order status / folio charge synced.', type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, type: 'error' });
    }
  };

  const createMenuItem = async (e) => {
    e.preventDefault();
    try {
      await api.post('/restaurant/menu', menuForm);
      addToast({ title: 'Dish Added', message: `${menuForm.name} added to digital menu.`, type: 'success' });
      setMenuModal(false);
      setMenuForm({ name: '', category: 'mains', description: '', price: 25, prepTimeMinutes: 20, isAvailable: true });
      loadData();
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const toggleMenuAvailability = async (item) => {
    await api.put(`/restaurant/menu/${item._id}`, { isAvailable: !item.isAvailable });
    loadData();
  };

  const deleteMenuItem = async (id) => {
    await api.delete(`/restaurant/menu/${id}`);
    addToast({ title: 'Removed', message: 'Menu item deleted.', type: 'info' });
    loadData();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Culinary &amp; Room Service
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Restaurant Operations</h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-1">
            <button
              onClick={() => setTab('orders')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                tab === 'orders' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Order Queue ({orders.length})
            </button>
            <button
              onClick={() => setTab('menu')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                tab === 'menu' ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Menu Items ({menu.length})
            </button>
          </div>
          {tab === 'menu' && (
            <Button variant="gold" icon={Plus} onClick={() => setMenuModal(true)}>Add Dish</Button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading restaurant console..." />
      ) : tab === 'orders' ? (
        <div className="grid gap-3.5 md:grid-cols-2">
          {orders.map((order) => {
            const idx = ORDER_FLOW.indexOf(order.status);
            const next = idx >= 0 && idx < ORDER_FLOW.length - 1 ? ORDER_FLOW[idx + 1] : null;
            return (
              <div key={order._id} className="luxury-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-wider text-gold-600 dark:text-gold-400">
                      {order.orderNumber} • {order.orderType.replace('_', ' ').toUpperCase()}
                    </span>
                    <div className="flex gap-1.5">
                      <Badge status={order.status} />
                      <Badge status={order.paymentStatus} />
                    </div>
                  </div>
                  <p className="mt-1 text-sm font-bold">
                    {order.roomId ? `Room ${order.roomId.roomNumber}` : order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-In Dining'}
                    {order.guestId ? ` — ${order.guestId.firstName} ${order.guestId.lastName}` : ''}
                  </p>
                  <ul className="mt-3 space-y-1 border-y border-[var(--border-color)] py-2 text-xs">
                    {order.items.map((it, i) => (
                      <li key={i} className="flex justify-between">
                        <span>{it.quantity}× {it.name}</span>
                        <span className="font-semibold tabular-nums">${it.subtotal.toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                  {order.specialInstructions && (
                    <p className="mt-2 text-xs italic text-slate-500">Note: {order.specialInstructions}</p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base font-bold tabular-nums">${order.totalAmount.toFixed(2)}</span>
                  <div className="flex flex-wrap gap-2">
                    {order.reservationId && !order.billedToInvoice && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Receipt}
                        onClick={() => updateOrder(order._id, { postToRoomFolio: true })}
                      >
                        Post to Room Bill
                      </Button>
                    )}
                    {order.paymentStatus === 'unpaid' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={CheckCircle2}
                        onClick={() => updateOrder(order._id, { paymentStatus: 'paid' })}
                      >
                        Mark Paid
                      </Button>
                    )}
                    {next && (
                      <Button size="sm" variant="primary" onClick={() => updateOrder(order._id, { status: next })}>
                        Advance to {next}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {menu.map((item) => (
            <div key={item._id} className="luxury-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600">
                      {item.category.replace('_', ' ')}
                    </span>
                    <h3 className="text-base font-bold">{item.name}</h3>
                  </div>
                  <span className="text-base font-bold tabular-nums">${item.price}</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{item.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3">
                <button
                  onClick={() => toggleMenuAvailability(item)}
                  className={`text-xs font-semibold ${item.isAvailable ? 'text-emerald-600' : 'text-rose-600'}`}
                >
                  {item.isAvailable ? 'Available (Click to Pause)' : 'Unavailable (Click to Enable)'}
                </button>
                <button onClick={() => deleteMenuItem(item._id)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={menuModal} onClose={() => setMenuModal(false)} title="Add Menu Item">
        <form onSubmit={createMenuItem} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Dish Name</label>
              <input required value={menuForm.name} onChange={(e) => setMenuForm((f) => ({ ...f, name: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Category</label>
              <select value={menuForm.category} onChange={(e) => setMenuForm((f) => ({ ...f, category: e.target.value }))} className="luxury-input">
                <option value="breakfast">Breakfast</option>
                <option value="appetizers">Appetizers</option>
                <option value="mains">Mains</option>
                <option value="desserts">Desserts</option>
                <option value="beverages">Beverages</option>
                <option value="wines_spirits">Wines & Spirits</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Price ($)</label>
              <input type="number" step="0.01" required value={menuForm.price} onChange={(e) => setMenuForm((f) => ({ ...f, price: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Prep Time (mins)</label>
              <input type="number" value={menuForm.prepTimeMinutes} onChange={(e) => setMenuForm((f) => ({ ...f, prepTimeMinutes: Number(e.target.value) }))} className="luxury-input" />
            </div>
          </div>
          <div>
            <label className="luxury-label">Description</label>
            <textarea rows={2} value={menuForm.description} onChange={(e) => setMenuForm((f) => ({ ...f, description: e.target.value }))} className="luxury-input" />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setMenuModal(false)}>Cancel</Button>
            <Button type="submit" variant="gold" icon={UtensilsCrossed}>Save Menu Item</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
