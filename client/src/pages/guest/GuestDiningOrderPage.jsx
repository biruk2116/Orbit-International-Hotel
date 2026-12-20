import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

export default function GuestDiningOrderPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/restaurant/orders?limit=20')
      .then((res) => setOrders(res.data?.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-navy-900 dark:text-ivory-100">In-Suite Dining Orders</h2>
          <p className="text-sm text-slate-500">Track kitchen preparation and delivery status in real time.</p>
        </div>
        <Link to="/dining">
          <Button variant="gold" icon={UtensilsCrossed}>Order from Menu</Button>
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading dining orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dining orders yet"
          description="Browse our Meridian Brasserie & 24h Room Service menu to place an order."
          action={<Link to="/dining"><Button variant="primary">Open Digital Menu</Button></Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((o) => (
            <div key={o._id} className="luxury-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider text-gold-600 dark:text-gold-400">
                  {o.orderNumber}
                </span>
                <div className="flex gap-2">
                  <Badge status={o.status} />
                  <Badge status={o.paymentStatus} />
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {o.orderType.replace('_', ' ').toUpperCase()} {o.roomId ? `• Room ${o.roomId.roomNumber}` : ''} • {new Date(o.createdAt).toLocaleString()}
              </p>
              <ul className="mt-3 space-y-1 border-y border-ivory-200 py-2.5 text-sm dark:border-navy-800">
                {o.items.map((it, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{it.quantity}× {it.name}</span>
                    <span className="tabular-nums font-medium">${it.subtotal.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between text-sm font-bold">
                <span>Total (incl. tax)</span>
                <span className="tabular-nums">${o.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
