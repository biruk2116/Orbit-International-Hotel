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
import { RoleDirectoryStrip } from '../../components/common/RoleBriefBanner';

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

  const { metrics, metricDefinitions, revenueTrends, categoryPerformance, recentBookings, recentTransactions, staffActivity } = data;

  return (
    <div className="space-y-3.5">
      {/* Compact Header + Date Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            {ROLE_LABELS[user?.role]}
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">
            Operations Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-from" className="text-[11.5px] font-medium text-[var(--text-secondary)]">
              From
            </label>
            <input
              id="dash-from"
              type="date"
              value={dates.startDate}
              onChange={(e) => setDates((d) => ({ ...d, startDate: e.target.value }))}
              className="luxury-input h-8 w-auto px-2.5 py-1 text-[12.5px]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-to" className="text-[11.5px] font-medium text-[var(--text-secondary)]">
              To
            </label>
            <input
              id="dash-to"
              type="date"
              value={dates.endDate}
              onChange={(e) => setDates((d) => ({ ...d, endDate: e.target.value }))}
              className="luxury-input h-8 w-auto px-2.5 py-1 text-[12.5px]"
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
          <Link to="/portal/reception"><Button size="sm" variant="primary">Front Desk</Button></Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.RECEPTIONIST].includes(user?.role) && (
          <Link to="/portal/shifts"><Button size="sm" variant="secondary">Shift Reconciliation</Button></Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER, ROLES.HOUSEKEEPING].includes(user?.role) && (
          <Link to="/portal/housekeeping">
            <Button size="sm" variant="secondary">Housekeeping ({metrics.openHousekeeping})</Button>
          </Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role) && (
          <Link to="/portal/policies">
            <Button size="sm" variant="secondary">Approvals ({metrics.pendingExceptions || 0})</Button>
          </Link>
        )}
        {[ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role) && (
          <Link to="/portal/reports"><Button size="sm" variant="gold">Reports</Button></Link>
        )}
      </div>

      {/* Primary KPI Grid — Live Hospitality Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          title="In-House Guests"
          value={metrics.inHouseGuests ?? metrics.occupiedRooms}
          subtitle={`${metrics.activeReservations} active stays`}
          icon={DoorOpen}
          accent="navy"
        />
        <StatCard
          title="Occupancy Rate"
          value={`${metrics.occupancyRate}%`}
          subtitle={`${metrics.occupiedRooms}/${metrics.salableRooms ?? metrics.totalRooms} salable`}
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Vacant Ready"
          value={metrics.vacantReadyRooms ?? metrics.availableRooms}
          subtitle="Clean & inspected"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Awaiting Clean"
          value={metrics.vacantDirtyRooms ?? 0}
          subtitle={`${metrics.openHousekeeping} HK tasks`}
          icon={BedDouble}
          accent="amber"
        />
        <StatCard
          title="Out of Service"
          value={metrics.outOfServiceRooms ?? metrics.maintenanceRooms}
          subtitle={`${metrics.openMaintenance} open tickets`}
          icon={Wrench}
          accent="rose"
        />
      </div>

      {/* Secondary Operations & Financial Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard title="Arrivals Today" value={metrics.todaysCheckIns} subtitle="Expected arrivals" icon={LogIn} accent="emerald" />
        <StatCard title="Departures Today" value={metrics.todaysCheckOuts} subtitle="Expected check-outs" icon={LogOut} accent="amber" />
        <StatCard title="Open Tasks" value={(metrics.openHousekeeping || 0) + (metrics.openMaintenance || 0) + (metrics.openServiceRequests || 0)} subtitle={`${metrics.pendingOrders || 0} kitchen • ${metrics.openServiceRequests || 0} req`} icon={CalendarCheck} accent="navy" />
        <StatCard title="Unpaid Balances" value={`$${(metrics.unpaidBalances || 0).toLocaleString()}`} subtitle={`${metrics.unpaidInvoiceCount || 0} open folios`} icon={DollarSign} accent="rose" />
        <StatCard title="Period Revenue" value={`$${metrics.periodRevenue.toLocaleString()}`} subtitle={`Total $${metrics.totalRevenue.toLocaleString()}`} icon={DollarSign} accent="gold" />
      </div>

      {/* Compact Responsive Charts */}
      <div className="grid gap-3.5 lg:grid-cols-3">
        <div className="luxury-card p-3.5 lg:col-span-2">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Revenue Trends
            </h3>
          </div>
          <div className="h-52">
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

        <div className="luxury-card p-3.5">
          <div className="mb-2.5">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Category Revenue
            </h3>
          </div>
          <div className="h-52">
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
      <div className="grid gap-3.5 lg:grid-cols-3">
        <div className="luxury-card p-3.5">
          <div className="mb-2 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Recent Bookings</h3>
            <Link to="/portal/reservations" className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2">
            {recentBookings.map((b) => (
              <div key={b._id} className="flex items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {b.guestId?.firstName} {b.guestId?.lastName}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                    Room {b.roomId?.roomNumber} • {b.bookingRef}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <Badge status={b.status} />
                  <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--text-primary)] tabular-nums">
                    ${b.totalAmount?.toFixed(0)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="luxury-card p-3.5">
          <div className="mb-2 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Transactions</h3>
            <Link to="/portal/billing" className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2">
            {recentTransactions.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {p.guestId?.firstName} {p.guestId?.lastName}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                    {p.receiptNumber} • {p.method.replace('_', ' ')}
                  </p>
                </div>
                <span className="shrink-0 text-[12px] font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                  +${p.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="luxury-card p-3.5">
          <div className="mb-2 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--text-primary)]">
              <Activity className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Staff Activity
            </h3>
          </div>
          <div className="space-y-2">
            {staffActivity.map((log) => (
              <div key={log._id} className="text-[12px]">
                <p className="line-clamp-1 font-medium text-[var(--text-primary)]">{log.description}</p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {log.actorName} • {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Metric Definitions Note */}
      {metricDefinitions && (
        <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2 text-[11px] text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Metric Definitions:</strong> {metricDefinitions.occupancyRate} • {metricDefinitions.vacantReadyRooms}
        </div>
      )}

      {/* All 6 Hotel Roles & Workflow Directory */}
      <RoleDirectoryStrip />
    </div>
  );
}
