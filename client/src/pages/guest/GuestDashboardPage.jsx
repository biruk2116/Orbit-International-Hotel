import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, UtensilsCrossed, BellRing, Award, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function GuestDashboardPage() {
  const { user, guest } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/reservations?limit=5'),
      api.get('/restaurant/orders?limit=5'),
      api.get('/service-requests?limit=5'),
    ])
      .then(([bRes, oRes, sRes]) => {
        setBookings(bRes.data?.data || []);
        setOrders(oRes.data?.data || []);
        setRequests(sRes.data?.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your guest suite..." />;

  const activeBookings = bookings.filter((b) => ['pending', 'confirmed', 'checked_in'].includes(b.status));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Personal Guest Suite
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">
            Welcome back, {user?.name}
          </h2>
        </div>
        <Link to="/rooms">
          <Button size="sm" variant="gold" icon={CalendarCheck}>Book New Stay</Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          title="Active Reservations"
          value={activeBookings.length}
          subtitle="Confirmed & in-house stays"
          icon={CalendarCheck}
          accent="navy"
        />
        <StatCard
          title="Loyalty Points"
          value={guest?.loyaltyPoints ?? 0}
          subtitle={`Tier: ${(guest?.vipStatus || 'standard').toUpperCase()}`}
          icon={Award}
          accent="gold"
        />
        <StatCard
          title="Dining Orders"
          value={orders.length}
          subtitle="Room service & restaurant"
          icon={UtensilsCrossed}
          accent="emerald"
        />
        <StatCard
          title="Concierge Requests"
          value={requests.filter((r) => ['open', 'in_progress'].includes(r.status)).length}
          subtitle="Active open requests"
          icon={BellRing}
          accent="amber"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="luxury-card p-4">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2.5">
            <h3 className="text-[15px] font-semibold">Recent Stays &amp; Reservations</h3>
            <Link to="/guest/bookings" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {bookings.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-secondary)]">No reservations found yet.</p>
            ) : (
              bookings.slice(0, 4).map((b) => (
                <div key={b._id} className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-3.5">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      Room {b.roomId?.roomNumber} • {b.categoryId?.name}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {b.bookingRef} • {new Date(b.checkIn).toLocaleDateString()} – {new Date(b.checkOut).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge status={b.status} />
                    <p className="mt-1 text-xs font-semibold tabular-nums">${b.totalAmount?.toFixed(2)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="luxury-card p-4">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2.5">
            <h3 className="text-[15px] font-semibold">Recent Room Service &amp; Concierge</h3>
            <Link to="/guest/requests" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {orders.slice(0, 2).map((o) => (
              <div key={o._id} className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-3.5">
                <div>
                  <p className="text-sm font-semibold">Dining Order {o.orderNumber}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{o.items?.length} item(s) • ${o.totalAmount?.toFixed(2)}</p>
                </div>
                <Badge status={o.status} />
              </div>
            ))}
            {requests.slice(0, 2).map((r) => (
              <div key={r._id} className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-3.5">
                <div>
                  <p className="text-sm font-semibold">{r.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{r.requestNumber} • {r.type.replace('_', ' ')}</p>
                </div>
                <Badge status={r.status} />
              </div>
            ))}
            {orders.length === 0 && requests.length === 0 && (
              <p className="py-6 text-center text-sm text-slate-500">No recent dining or concierge requests.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
