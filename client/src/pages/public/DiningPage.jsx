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
        const inHouse = (res.data?.data || []).filter((r) => r.status === 'checked_in');
        setReservations(inHouse);
        if (inHouse[0]) setSelectedReservationId(inHouse[0]._id);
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl bg-[#101114] p-7 text-white sm:p-10">
        <img
          src={HOTEL_GALLERY_IMAGES.diningHall}
          alt={`${BRAND_CONFIG.name} Dining Room`}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF72]">
            {BRAND_CONFIG.name} Dining &amp; 24h Room Service
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">Culinary &amp; In-Suite Dining</h1>
          <p className="mt-2 text-sm text-[#E5E7EB]">
            Order directly to your in-house room folio or reserve dishes for dining at {BRAND_CONFIG.name}.
          </p>
        </div>
      </div>

      {/* Categories */}
      <div className="mt-6 flex flex-wrap gap-2">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setCategory(key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === key
                ? 'bg-[var(--accent-primary)] text-[#101114]'
                : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? (
            <LoadingSpinner label="Loading culinary menu..." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredMenu.map((item) => {
                const qty = cart[item._id]?.quantity || 0;
                return (
                  <div key={item._id} className="luxury-card flex flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{item.name}</h3>
                        <span className="shrink-0 font-serif text-[18px] font-semibold text-[var(--accent-primary)] tabular-nums">
                          ${item.price}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {item.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                          <Clock className="h-3 w-3" /> {item.prepTimeMinutes}m
                        </span>
                        {(item.dietaryTags || []).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end border-t border-[var(--border-color)] pt-2.5">
                      {qty === 0 ? (
                        <Button size="sm" variant="secondary" icon={Plus} onClick={() => updateQty(item, 1)}>
                          Add to Order
                        </Button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQty(item, -1)}
                            className="rounded-lg border border-[var(--border-color)] p-1.5 hover:bg-[var(--bg-secondary)]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                          <button
                            onClick={() => updateQty(item, 1)}
                            className="rounded-lg border border-[var(--border-color)] p-1.5 hover:bg-[var(--bg-secondary)]"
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
          <div className="luxury-card sticky top-24 p-5">
            <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
              <ShoppingBag className="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Your Dining Order</h3>
            </div>

            {cartItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                <UtensilsCrossed className="mx-auto mb-2 h-6 w-6 opacity-40" />
                Select dishes from the menu to start a room-service or restaurant order.
              </div>
            ) : (
              <div className="mt-3 space-y-3.5">
                <div className="divide-y divide-[var(--border-color)]">
                  {cartItems.map(({ item, quantity }) => (
                    <div key={item._id} className="flex items-center justify-between py-2 text-sm">
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-medium text-[var(--text-primary)]">{item.name}</p>
                        <p className="text-xs text-[var(--text-secondary)]">{quantity} × ${item.price}</p>
                      </div>
                      <span className="font-semibold tabular-nums">${(item.price * quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                {reservations.length > 0 && (
                  <div>
                    <label className="luxury-label">Charge to Checked-In Room</label>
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

                <div className="space-y-1.5 rounded-xl bg-[var(--bg-secondary)] p-3 text-sm">
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Service Tax (10%)</span>
                    <span className="tabular-nums">${(subtotal * 0.1).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border-color)] pt-1.5 font-semibold text-[var(--text-primary)]">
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
