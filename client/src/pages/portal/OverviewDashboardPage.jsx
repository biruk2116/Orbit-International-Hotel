import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  CheckCircle2,
  DoorOpen,
  CalendarCheck,
  Wrench,
  DollarSign,
  TrendingUp,
  LogIn,
  LogOut,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLES, ROLE_LABELS } from '../../config/roles';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function OverviewDashboardPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dates, setDates] = useState({ startDate: '', endDate: '' });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dates.startDate) params.set('startDate', dates.startDate);
      if (dates.endDate) params.set('endDate', dates.endDate);
      const res = await api.get(`/dashboard/overview?${params.toString()}`);
      setData(res.data?.data || null);
    } finally {
      setLoading(false);
    }
  }, [dates]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) return <LoadingSpinner fullScreen label="Loading hotel telemetry..." />;
  if (!data) {
    return (
      <div className="p-6 text-center text-[13px] text-[var(--text-secondary)]">
        Unable to load dashboard metrics.
      </div>
    );
  }

  const { metrics, revenueTrends, categoryPerformance, recentBookings, recentTransactions, staffActivity } = data;

  return (
    <div className="space-y-4">
      {/* Compact Header + Date Filters + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            {ROLE_LABELS[user?.role]} Executive Console
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">
            Hotel Operations Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-from" className="text-[12px] font-medium text-[var(--text-secondary)]">
              From
            </label>
            <input
              id="dash-from"
              type="date"
              value={dates.startDate}
              onChange={(e) => setDates((d) => ({ ...d, startDate: e.target.value }))}
              className="luxury-input h-8 w-auto px-2.5 py-1 text-[13px]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-to" className="text-[12px] font-medium text-[var(--text-secondary)]">
              To
            </label>
            <input
              id="dash-to"
              type="date"
              value={dates.endDate}
              onChange={(e) => setDates((d) => ({ ...d, endDate: e.target.value }))}
              className="luxury-input h-8 w-auto px-2.5 py-1 text-[13px]"
            />
          </div>
          {(dates.startDate || dates.endDate) && (
            <Button size="sm" variant="secondary" onClick={() => setDates({ startDate: '', endDate: '' })}>
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Role Shortcut Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST].includes(user?.role) && (
          <Link to="/portal/reception"><Button size="sm" variant="primary">Open Front Desk</Button></Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.HOUSEKEEPING].includes(user?.role) && (
          <Link to="/portal/housekeeping">
            <Button size="sm" variant="secondary">Housekeeping Queue ({metrics.openHousekeeping})</Button>
          </Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RESTAURANT_STAFF].includes(user?.role) && (
          <Link to="/portal/restaurant">
            <Button size="sm" variant="secondary">Kitchen Orders ({metrics.pendingOrders})</Button>
          </Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role) && (
          <Link to="/portal/reports"><Button size="sm" variant="gold">Export Reports</Button></Link>
        )}
      </div>

      {/* Primary KPI Grid (redistributes smoothly when sidebar collapses) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        <StatCard
          title="Total Rooms"
          value={metrics.totalRooms}
          subtitle={`${metrics.availableRooms} available now`}
          icon={BedDouble}
          accent="navy"
        />
        <StatCard
          title="Occupied Rooms"
          value={metrics.occupiedRooms}
          subtitle={`${metrics.reservedRooms} reserved`}
          icon={DoorOpen}
          accent="gold"
        />
        <StatCard
          title="Occupancy Rate"
          value={`${metrics.occupancyRate}%`}
          subtitle={`${metrics.maintenanceRooms} maintenance`}
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Total Revenue"
          value={`$${metrics.totalRevenue.toLocaleString()}`}
          subtitle={`Period: $${metrics.periodRevenue.toLocaleString()}`}
          icon={DollarSign}
          accent="gold"
        />
        <StatCard
          title="Active Reservations"
          value={metrics.activeReservations}
          subtitle={`${metrics.todaysCheckIns} in / ${metrics.todaysCheckOuts} out today`}
          icon={CalendarCheck}
          accent="navy"
        />
      </div>

      {/* Secondary Operations Strip (4 per row) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard title="Today's Check-Ins" value={metrics.todaysCheckIns} subtitle="Scheduled arrivals" icon={LogIn} accent="emerald" />
        <StatCard title="Today's Check-Outs" value={metrics.todaysCheckOuts} subtitle="Scheduled departures" icon={LogOut} accent="amber" />
        <StatCard title="Available Rooms" value={metrics.availableRooms} subtitle="Ready to assign" icon={CheckCircle2} accent="emerald" />
        <StatCard title="Under Maintenance" value={metrics.maintenanceRooms} subtitle={`${metrics.openMaintenance} open tickets`} icon={Wrench} accent="rose" />
      </div>

      {/* Compact Responsive Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="luxury-card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Revenue &amp; Booking Trends
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Monthly booking volume and gross revenue
              </p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrends} margin={{ top: 6, right: 12, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? '#D4AF72' : '#B8965A'} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={isDark ? '#D4AF72' : '#B8965A'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#30343D' : '#E5E7EB'} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#20232B' : '#FFFFFF',
                    borderColor: isDark ? '#30343D' : '#E5E7EB',
                    color: isDark ? '#F5F5F5' : '#1A1A1A',
                    fontSize: '12px',
                    borderRadius: '0.5rem',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue ($)"
                  stroke={isDark ? '#D4AF72' : '#B8965A'}
                  strokeWidth={2}
                  fill="url(#goldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="luxury-card p-4">
          <div className="mb-3">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Revenue by Suite Category
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Live breakdown across room tiers
            </p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPerformance} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#30343D' : '#E5E7EB'} />
                <XAxis type="number" tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <YAxis type="category" dataKey="_id" width={98} tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#20232B' : '#FFFFFF',
                    borderColor: isDark ? '#30343D' : '#E5E7EB',
                    color: isDark ? '#F5F5F5' : '#1A1A1A',
                    fontSize: '12px',
                    borderRadius: '0.5rem',
                  }}
                />
                <Bar dataKey="revenue" name="Revenue ($)" fill={isDark ? '#D4AF72' : '#B8965A'} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Compact Bottom Operational Feeds */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="luxury-card p-4">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-2">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Recent Bookings</h3>
            <Link to="/portal/reservations" className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentBookings.map((b) => (
              <div key={b._id} className="flex items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {b.guestId?.firstName} {b.guestId?.lastName}
                  </p>
                  <p className="truncate text-[var(--text-secondary)]">
                    Room {b.roomId?.roomNumber} • {b.bookingRef}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <Badge status={b.status} />
                  <p className="mt-0.5 font-semibold text-[var(--text-primary)] tabular-nums">
                    ${b.totalAmount?.toFixed(0)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="luxury-card p-4">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-2">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">Recent Transactions</h3>
            <Link to="/portal/billing" className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentTransactions.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {p.guestId?.firstName} {p.guestId?.lastName}
                  </p>
                  <p className="truncate text-[var(--text-secondary)]">
                    {p.receiptNumber} • {p.method.replace('_', ' ')}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                  +${p.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="luxury-card p-4">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-2">
            <h3 className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--text-primary)]">
              <Activity className="h-4 w-4 text-[var(--accent-primary)]" /> Staff Activity
            </h3>
          </div>
          <div className="space-y-2.5">
            {staffActivity.map((log) => (
              <div key={log._id} className="text-[12px]">
                <p className="line-clamp-1 font-medium text-[var(--text-primary)]">{log.description}</p>
                <p className="text-[var(--text-secondary)]">
                  {log.actorName} • {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
