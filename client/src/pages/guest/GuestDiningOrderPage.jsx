import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import api from '../../services/api';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import PageHeader from '../../components/common/PageHeader';

export default function GuestDiningOrderPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/restaurant/orders?limit=20')
      .then((res) => setOrders(res.data?.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Room Service"
        title="Dining Orders"
        actions={
          <Link to="/dining">
            <Button size="sm" variant="gold" icon={UtensilsCrossed}>Order Food</Button>
          </Link>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading dining orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No dining orders yet"
          description="Browse our digital menu to place a room service or restaurant order."
          action={<Link to="/dining"><Button variant="primary">Open Menu</Button></Link>}
        />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {orders.map((o) => (
            <div key={o._id} className="luxury-card p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  {o.orderNumber}
                </span>
                <div className="flex gap-1.5">
                  <Badge status={o.status} />
                  <Badge status={o.paymentStatus} />
                </div>
              </div>
              <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                {o.orderType.replace('_', ' ')} {o.roomId ? `• Room ${o.roomId.roomNumber}` : ''} • {new Date(o.createdAt).toLocaleString()}
              </p>
              <ul className="mt-2.5 space-y-1 border-y border-[var(--border-color)] py-2 text-[12.5px] text-[var(--text-primary)]">
                {o.items.map((it, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{it.quantity}× {it.name}</span>
                    <span className="tabular-nums font-medium">${it.subtotal.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2.5 flex justify-between text-[13px] font-semibold text-[var(--text-primary)]">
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
