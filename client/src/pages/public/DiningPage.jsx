import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Plus, Minus, ShoppingBag, Clock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { BRAND_CONFIG, HOTEL_GALLERY_IMAGES } from '../../config/media';

const CATEGORY_LABELS = {
  all: 'All Dishes',
  breakfast: 'Breakfast',
  appetizers: 'Appetizers',
  mains: 'Signature Mains',
  desserts: 'Desserts',
  beverages: 'Elixirs & Coffee',
  wines_spirits: 'Wines & Spirits',
};

export default function DiningPage() {
  const { isAuthenticated } = useAuth();
  const { addToast } = useSocket();
  const navigate = useNavigate();

  const [menu, setMenu] = useState([]);
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState({});
  const [reservations, setReservations] = useState([]);
  const [selectedReservationId, setSelectedReservationId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    api.get('/restaurant/menu?availableOnly=true')
      .then((res) => setMenu(res.data?.data?.items || []))
      .finally(() => setLoading(false));

    if (isAuthenticated) {
      api.get('/reservations?limit=20').then((res) => {
        const active = (res.data?.data || []).filter((r) => ['confirmed', 'checked_in'].includes(r.status));
        setReservations(active);
        if (active[0]) setSelectedReservationId(active[0]._id);
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const updateQty = (item, delta) => {
    setCart((prev) => {
      const current = prev[item._id]?.quantity || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[item._id];
        return copy;
      }
      return { ...prev, [item._id]: { item, quantity: next } };
    });
  };

  const cartItems = Object.values(cart);
  const subtotal = cartItems.reduce((sum, c) => sum + c.item.price * c.quantity, 0);

  const placeOrder = async () => {
    if (!isAuthenticated) {
      addToast({ title: 'Sign in required', message: 'Please sign in to place a room service or dining order.', type: 'info' });
      navigate('/login');
      return;
    }
    if (cartItems.length === 0) return;

    setPlacing(true);
    try {
      const activeRes = reservations.find((r) => r._id === selectedReservationId);
      await api.post('/restaurant/orders', {
        orderType: activeRes ? 'room_service' : 'dine_in',
        reservationId: activeRes?._id || null,
        roomId: activeRes?.roomId?._id || null,
        chargeToRoom: Boolean(activeRes),
        specialInstructions: instructions,
        items: cartItems.map((c) => ({ menuItemId: c.item._id, quantity: c.quantity })),
      });
      setCart({});
      setInstructions('');
      addToast({
        title: 'Order Placed',
        message: 'Your culinary order has been received by the kitchen.',
        type: 'success',
      });
    } catch (err) {
      addToast({ title: 'Order failed', message: err.message, type: 'error' });
    } finally {
      setPlacing(false);
    }
  };

  const filteredMenu = category === 'all' ? menu : menu.filter((m) => m.category === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl bg-navy-950 p-8 text-white sm:p-12">
        <img
          src={HOTEL_GALLERY_IMAGES.diningHall}
          alt={`${BRAND_CONFIG.name} Dining Room`}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
            {BRAND_CONFIG.name} Dining & 24h Room Service
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Culinary & In-Suite Dining</h1>
          <p className="mt-2 text-sm text-slate-200">
            Order directly to your room folio or reserve dishes for dining at {BRAND_CONFIG.name}.
          </p>
        </div>
      </div>

      {/* Categories */}
      <div className="mt-8 flex flex-wrap gap-2">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setCategory(key)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              category === key
                ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950'
                : 'border border-ivory-300 bg-white text-slate-700 hover:bg-ivory-200 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? (
            <LoadingSpinner label="Loading culinary menu..." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredMenu.map((item) => {
                const qty = cart[item._id]?.quantity || 0;
                return (
                  <div key={item._id} className="luxury-card flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-navy-900 dark:text-ivory-100">{item.name}</h3>
                        <span className="shrink-0 text-base font-bold text-gold-600 tabular-nums dark:text-gold-400">
                          ${item.price}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="h-3 w-3" /> {item.prepTimeMinutes}m
                        </span>
                        {(item.dietaryTags || []).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-ivory-200 px-2 py-0.5 text-[10px] font-semibold text-navy-800 dark:bg-navy-800 dark:text-gold-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-end border-t border-ivory-200 pt-3 dark:border-navy-800">
                      {qty === 0 ? (
                        <Button size="sm" variant="secondary" icon={Plus} onClick={() => updateQty(item, 1)}>
                          Add to Order
                        </Button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQty(item, -1)}
                            className="rounded-lg border border-ivory-300 p-1.5 hover:bg-ivory-200 dark:border-navy-700"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{qty}</span>
                          <button
                            onClick={() => updateQty(item, 1)}
                            className="rounded-lg border border-ivory-300 p-1.5 hover:bg-ivory-200 dark:border-navy-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Tray */}
        <div>
          <div className="luxury-card sticky top-24 p-6">
            <div className="flex items-center gap-2 border-b border-ivory-200 pb-3 dark:border-navy-800">
              <ShoppingBag className="h-5 w-5 text-gold-500" />
              <h3 className="text-base font-bold text-navy-900 dark:text-ivory-100">Your Dining Order</h3>
            </div>

            {cartItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                <UtensilsCrossed className="mx-auto mb-2 h-6 w-6 opacity-40" />
                Select dishes from the menu to start a room-service or restaurant order.
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="divide-y divide-ivory-200 dark:divide-navy-800">
                  {cartItems.map(({ item, quantity }) => (
                    <div key={item._id} className="flex items-center justify-between py-2.5 text-sm">
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-medium text-navy-900 dark:text-ivory-100">{item.name}</p>
                        <p className="text-xs text-slate-500">{quantity} × ${item.price}</p>
                      </div>
                      <span className="font-semibold tabular-nums">${(item.price * quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {reservations.length > 0 && (
                  <div>
                    <label className="luxury-label">Charge to Active Stay</label>
                    <select
                      value={selectedReservationId}
                      onChange={(e) => setSelectedReservationId(e.target.value)}
                      className="luxury-input"
                    >
                      {reservations.map((r) => (
                        <option key={r._id} value={r._id}>
                          Room {r.roomId?.roomNumber} ({r.bookingRef})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="luxury-label">Dietary / Delivery Notes</label>
                  <input
                    type="text"
                    placeholder="Allergies, preferred delivery time..."
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="luxury-input"
                  />
                </div>

                <div className="space-y-1.5 rounded-xl bg-ivory-100 p-3.5 text-sm dark:bg-navy-800">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Subtotal</span>
                    <span className="tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Service Tax (10%)</span>
                    <span className="tabular-nums">${(subtotal * 0.1).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-ivory-300 pt-1.5 font-bold dark:border-navy-700">
                    <span>Total</span>
                    <span className="tabular-nums">${(subtotal * 1.1).toFixed(2)}</span>
                  </div>
                </div>

                <Button variant="gold" size="lg" className="w-full" loading={placing} onClick={placeOrder}>
                  {isAuthenticated ? 'Place Culinary Order' : 'Sign In to Place Order'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
