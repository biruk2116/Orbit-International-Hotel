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
  if (!data) return <div className="p-8 text-center text-sm text-slate-500">Unable to load dashboard metrics.</div>;

  const { metrics, revenueTrends, categoryPerformance, recentBookings, recentTransactions, staffActivity } = data;

  return (
    <div className="space-y-6">
      {/* Header + Date Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
            {ROLE_LABELS[user?.role]} Executive Console
          </p>
          <h2 className="type-dashboard-title mt-1 text-[var(--text-primary)]">
            Hotel Operations Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div>
            <label className="luxury-label">From</label>
            <input
              type="date"
              value={dates.startDate}
              onChange={(e) => setDates((d) => ({ ...d, startDate: e.target.value }))}
              className="luxury-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="luxury-label">To</label>
            <input
              type="date"
              value={dates.endDate}
              onChange={(e) => setDates((d) => ({ ...d, endDate: e.target.value }))}
              className="luxury-input py-1.5 text-xs"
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
      <div className="flex flex-wrap gap-2">
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST].includes(user?.role) && (
          <Link to="/portal/reception"><Button size="sm" variant="primary">Open Front Desk</Button></Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.HOUSEKEEPING].includes(user?.role) && (
          <Link to="/portal/housekeeping"><Button size="sm" variant="secondary">Housekeeping Queue ({metrics.openHousekeeping})</Button></Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RESTAURANT_STAFF].includes(user?.role) && (
          <Link to="/portal/restaurant"><Button size="sm" variant="secondary">Kitchen Orders ({metrics.pendingOrders})</Button></Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role) && (
          <Link to="/portal/reports"><Button size="sm" variant="gold">Export Reports</Button></Link>
        )}
      </div>

      {/* Core KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Rooms" value={metrics.totalRooms} subtitle={`${metrics.availableRooms} available now`} icon={BedDouble} accent="navy" />
        <StatCard title="Occupied" value={metrics.occupiedRooms} subtitle={`${metrics.reservedRooms} reserved`} icon={DoorOpen} accent="gold" />
        <StatCard title="Occupancy Rate" value={`${metrics.occupancyRate}%`} subtitle={`${metrics.maintenanceRooms} maintenance`} icon={TrendingUp} accent="emerald" />
        <StatCard title="Total Revenue" value={`$${metrics.totalRevenue.toLocaleString()}`} subtitle={`Period: $${metrics.periodRevenue.toLocaleString()}`} icon={DollarSign} accent="gold" />
        <StatCard title="Active Reservations" value={metrics.activeReservations} subtitle={`${metrics.todaysCheckIns} in / ${metrics.todaysCheckOuts} out today`} icon={CalendarCheck} accent="navy" />
      </div>

      {/* Secondary Operations Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Today's Check-Ins" value={metrics.todaysCheckIns} icon={LogIn} accent="emerald" />
        <StatCard title="Today's Check-Outs" value={metrics.todaysCheckOuts} icon={LogOut} accent="amber" />
        <StatCard title="Available Rooms" value={metrics.availableRooms} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Under Maintenance" value={metrics.maintenanceRooms} subtitle={`${metrics.openMaintenance} open tickets`} icon={Wrench} accent="rose" />
      </div>

      {/* Interactive Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="luxury-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-navy-900 dark:text-ivory-100">Revenue & Booking Trends</h3>
              <p className="text-xs text-slate-500">Monthly booking volume and gross revenue</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrends}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? '#D4AF72' : '#B8965A'} stopOpacity={0.35} />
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
                    borderRadius: '0.5rem',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue ($)"
                  stroke={isDark ? '#D4AF72' : '#B8965A'}
                  strokeWidth={2.5}
                  fill="url(#goldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="luxury-card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[var(--text-primary)]">Revenue by Suite Category</h3>
            <p className="text-xs text-[var(--text-secondary)]">Live breakdown across room tiers</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPerformance} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#30343D' : '#E5E7EB'} />
                <XAxis type="number" tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <YAxis type="category" dataKey="_id" width={105} tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#20232B' : '#FFFFFF',
                    borderColor: isDark ? '#30343D' : '#E5E7EB',
                    color: isDark ? '#F5F5F5' : '#1A1A1A',
                    borderRadius: '0.5rem',
                  }}
                />
                <Bar dataKey="revenue" name="Revenue ($)" fill={isDark ? '#D4AF72' : '#B8965A'} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Feeds */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Bookings */}
        <div className="luxury-card p-5">
          <div className="mb-3 flex items-center justify-between border-b border-ivory-200 pb-2.5 dark:border-navy-800">
            <h3 className="text-sm font-bold uppercase tracking-wider">Recent Bookings</h3>
            <Link to="/portal/reservations" className="text-xs font-semibold text-gold-600 hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {recentBookings.map((b) => (
              <div key={b._id} className="flex items-center justify-between text-xs">
                <div className="min-w-0 pr-2">
                  <p className="truncate font-semibold text-navy-900 dark:text-ivory-100">
                    {b.guestId?.firstName} {b.guestId?.lastName}
                  </p>
                  <p className="text-slate-500">Room {b.roomId?.roomNumber} • {b.bookingRef}</p>
                </div>
                <div className="text-right">
                  <Badge status={b.status} />
                  <p className="mt-1 font-semibold tabular-nums">${b.totalAmount?.toFixed(0)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="luxury-card p-5">
          <div className="mb-3 flex items-center justify-between border-b border-ivory-200 pb-2.5 dark:border-navy-800">
            <h3 className="text-sm font-bold uppercase tracking-wider">Recent Transactions</h3>
            <Link to="/portal/billing" className="text-xs font-semibold text-gold-600 hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {recentTransactions.map((p) => (
              <div key={p._id} className="flex items-center justify-between text-xs">
                <div className="min-w-0 pr-2">
                  <p className="truncate font-semibold text-navy-900 dark:text-ivory-100">
                    {p.guestId?.firstName} {p.guestId?.lastName}
                  </p>
                  <p className="text-slate-500">{p.receiptNumber} • {p.method.replace('_', ' ')}</p>
                </div>
                <span className="font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  +${p.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Staff Activity */}
        <div className="luxury-card p-5">
          <div className="mb-3 flex items-center justify-between border-b border-ivory-200 pb-2.5 dark:border-navy-800">
            <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider">
              <Activity className="h-4 w-4 text-gold-500" /> Staff Activity
            </h3>
          </div>
          <div className="space-y-3">
            {staffActivity.map((log) => (
              <div key={log._id} className="text-xs">
                <p className="font-medium text-navy-900 dark:text-ivory-100">{log.description}</p>
                <p className="text-slate-500">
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
