import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, UtensilsCrossed, BellRing, Award, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PageHeader from '../../components/common/PageHeader';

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
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Guest Suite"
        title={`Welcome, ${user?.name}`}
        actions={
          <Link to="/rooms">
            <Button size="sm" variant="gold" icon={CalendarCheck}>Book Stay</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Active Stays" value={activeBookings.length} subtitle="Confirmed & in-house" icon={CalendarCheck} accent="navy" />
        <StatCard title="Loyalty Points" value={guest?.loyaltyPoints ?? 0} subtitle={`Tier ${(guest?.vipStatus || 'standard').toUpperCase()}`} icon={Award} accent="gold" />
        <StatCard title="Dining Orders" value={orders.length} subtitle="Room service" icon={UtensilsCrossed} accent="emerald" />
        <StatCard title="Concierge" value={requests.filter((r) => ['open', 'in_progress'].includes(r.status)).length} subtitle="Open requests" icon={BellRing} accent="amber" />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="luxury-card p-3.5">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Recent Stays</h3>
            <Link to="/guest/bookings" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {bookings.length === 0 ? (
              <p className="py-5 text-center text-[12px] text-[var(--text-secondary)]">No reservations yet.</p>
            ) : (
              bookings.slice(0, 4).map((b) => (
                <div key={b._id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/40 p-3">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                      Room {b.roomId?.roomNumber} • {b.categoryId?.name}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {b.bookingRef} • {new Date(b.checkIn).toLocaleDateString()} – {new Date(b.checkOut).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge status={b.status} />
                    <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-[var(--text-primary)]">${b.totalAmount?.toFixed(2)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="luxury-card p-3.5">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Dining &amp; Concierge</h3>
            <Link to="/guest/requests" className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {orders.slice(0, 2).map((o) => (
              <div key={o._id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/40 p-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--text-primary)]">Order {o.orderNumber}</p>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">{o.items?.length} item(s) • ${o.totalAmount?.toFixed(2)}</p>
                </div>
                <Badge status={o.status} />
              </div>
            ))}
            {requests.slice(0, 2).map((r) => (
              <div key={r._id} className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]/40 p-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--text-primary)]">{r.title}</p>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">{r.requestNumber} • {r.type.replace('_', ' ')}</p>
                </div>
                <Badge status={r.status} />
              </div>
            ))}
            {orders.length === 0 && requests.length === 0 && (
              <p className="py-5 text-center text-[12px] text-[var(--text-secondary)]">No recent dining or concierge requests.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
