import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BedDouble,
  Bell,
  CalendarCheck,
  HeartPulse,
  ShieldAlert,
  UserCheck,
  UserMinus,
  Users,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminDashboardPage() {
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dates, setDates] = useState({ startDate: '', endDate: '' });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dates.startDate) params.set('startDate', dates.startDate);
      if (dates.endDate) params.set('endDate', dates.endDate);
      const res = await api.get(`/admin/overview?${params.toString()}`);
      setData(res.data?.data || null);
    } finally {
      setLoading(false);
    }
  }, [dates]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading && !data) return <LoadingSpinner fullScreen label="Loading Super Admin Console..." />;
  if (!data) {
    return (
      <div className="p-6 text-center text-[13px] text-[var(--text-secondary)]">
        Unable to load system overview.
      </div>
    );
  }

  const {
    stats,
    staffByRole,
    systemActivityTrend,
    recentAdminActivities,
    pendingApprovals,
    recentNotifications,
    systemHealthSummary,
  } = data;

  const healthVariant = (st) => {
    if (st === 'Operational') return 'success';
    if (st === 'Degraded') return 'warning';
    if (st === 'Unavailable') return 'danger';
    return 'neutral';
  };

  return (
    <div className="space-y-4">
      {/* Top Section: Title + Date Filter + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Super Admin Console
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">
            System Administration &amp; Governance
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="adm-from" className="text-[11.5px] font-medium text-[var(--text-secondary)]">
              From
            </label>
            <input
              id="adm-from"
              type="date"
              value={dates.startDate}
              onChange={(e) => setDates((d) => ({ ...d, startDate: e.target.value }))}
              className="luxury-input h-8 w-auto px-2.5 py-1 text-[12.5px]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="adm-to" className="text-[11.5px] font-medium text-[var(--text-secondary)]">
              To
            </label>
            <input
              id="adm-to"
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
          <Link to="/admin/staff">
            <Button size="sm" variant="gold" icon={UserPlus}>Add Staff</Button>
          </Link>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Link to="/admin/staff"><Button size="sm" variant="secondary">Staff Directory</Button></Link>
        <Link to="/admin/roles"><Button size="sm" variant="secondary">RBAC Matrix</Button></Link>
        <Link to="/admin/hotel-info"><Button size="sm" variant="secondary">Hotel Profile</Button></Link>
        <Link to="/admin/settings"><Button size="sm" variant="secondary">System Settings</Button></Link>
        <Link to="/admin/audit-logs"><Button size="sm" variant="secondary">Audit Logs</Button></Link>
        <Link to="/admin/reports"><Button size="sm" variant="primary">Admin Reports</Button></Link>
      </div>

      {/* First Section: Administrative Statistics Cards (4 per row) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Total Staff Accounts"
          value={stats.totalStaffAccounts}
          subtitle="Provisioned employees"
          icon={Users}
          accent="navy"
        />
        <StatCard
          title="Active Staff Accounts"
          value={stats.activeStaffAccounts}
          subtitle="Enabled system access"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Inactive Staff Accounts"
          value={stats.inactiveStaffAccounts}
          subtitle="Suspended / archived"
          icon={UserMinus}
          accent="rose"
        />
        <StatCard
          title="Total Hotel Rooms"
          value={stats.totalRooms}
          subtitle="Configured inventory"
          icon={BedDouble}
          accent="gold"
        />
        <StatCard
          title="Active Reservations"
          value={stats.activeReservations}
          subtitle="Confirmed & in-house"
          icon={CalendarCheck}
          accent="navy"
        />
        <StatCard
          title="Registered Guests"
          value={stats.registeredGuests}
          subtitle="Guest CRM profiles"
          icon={Users}
          accent="gold"
        />
        <StatCard
          title="Open Maintenance"
          value={stats.openMaintenanceIssues}
          subtitle="Unresolved facility tickets"
          icon={Wrench}
          accent="amber"
        />
        <StatCard
          title="System Activity"
          value={stats.systemActivityCount}
          subtitle="Audited events in range"
          icon={Activity}
          accent="emerald"
        />
      </div>

      {/* Second Section: Charts */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="luxury-card p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Staff Accounts by Role
            </h3>
            <span className="text-[11px] text-[var(--text-secondary)]">Active vs Total</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={staffByRole} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#30343D' : '#E5E7EB'} />
                <XAxis dataKey="role" tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#20232B' : '#FFFFFF',
                    borderColor: isDark ? '#30343D' : '#E5E7EB',
                    color: isDark ? '#F5F5F5' : '#1A1A1A',
                    fontSize: '12px',
                    borderRadius: '0.5rem',
                  }}
                />
                <Bar dataKey="total" name="Total" fill={isDark ? '#475569' : '#0F172A'} radius={[4, 4, 0, 0]} />
                <Bar dataKey="active" name="Active" fill={isDark ? '#D4AF72' : '#B8965A'} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="luxury-card p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              System Activity
            </h3>
            <span className="text-[11px] text-[var(--text-secondary)]">Audited events/day</span>
          </div>
          <div className="h-52">
            {systemActivityTrend.length === 0 ? (
              <div className="flex h-full items-center justify-center text-[12px] text-[var(--text-secondary)]">
                No audited system events recorded in the selected date window.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={systemActivityTrend} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminActGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isDark ? '#D4AF72' : '#B8965A'} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={isDark ? '#D4AF72' : '#B8965A'} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#30343D' : '#E5E7EB'} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: isDark ? '#A8AFBC' : '#64748B' }} />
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
                    dataKey="events"
                    name="Events"
                    stroke={isDark ? '#D4AF72' : '#B8965A'}
                    strokeWidth={2}
                    fill="url(#adminActGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Third Section: Recent Admin Activities & System Health Summary */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="luxury-card p-3.5">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Recent Administrative Activities
            </h3>
            <Link to="/admin/audit-logs" className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              Full Audit Log
            </Link>
          </div>
          {recentAdminActivities.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-[var(--text-secondary)]">
              No administrative activities recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentAdminActivities.map((log) => (
                <div key={log._id} className="flex items-start justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text-primary)]">{log.description}</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {log.actorName} • {log.module} • {log.action}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--text-secondary)]">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="luxury-card p-3.5">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--text-primary)]">
              <HeartPulse className="h-4 w-4 text-[var(--accent-primary)]" /> System Health Summary
            </h3>
            <Link to="/admin/health" className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              Inspect Health
            </Link>
          </div>
          <div className="space-y-2 text-[12.5px]">
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
              <span className="font-medium text-[var(--text-primary)]">Backend API</span>
              <Badge variant={healthVariant(systemHealthSummary.apiStatus)}>{systemHealthSummary.apiStatus}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
              <span className="font-medium text-[var(--text-primary)]">Database Connection</span>
              <Badge variant={healthVariant(systemHealthSummary.databaseStatus)}>{systemHealthSummary.databaseStatus}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2">
              <span className="font-medium text-[var(--text-primary)]">Email Delivery (SMTP)</span>
              <Badge variant={healthVariant(systemHealthSummary.emailServiceStatus)}>{systemHealthSummary.emailServiceStatus}</Badge>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--text-secondary)]">
              <span>Version v{systemHealthSummary.version} • Errors (24h): {systemHealthSummary.recentErrors24h}</span>
              <span>Checked {new Date(systemHealthSummary.lastCheckedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fourth Section: Pending Admin Actions & Recent System Notifications */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        <div className="luxury-card p-3.5">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--text-primary)]">
              <ShieldAlert className="h-4 w-4 text-[var(--accent-primary)]" /> Pending Administrative Actions
            </h3>
            <Link to="/portal/policies" className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              Review Queue
            </Link>
          </div>
          {pendingApprovals.length === 0 ? (
            <p className="py-5 text-center text-[12px] text-[var(--text-secondary)]">
              No pending approval exceptions at this time.
            </p>
          ) : (
            <div className="space-y-2">
              {pendingApprovals.map((ex) => (
                <div key={ex._id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-[12px]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--text-primary)]">
                      {ex.requestNumber} • {ex.type.replace(/_/g, ' ')}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      {ex.requestedBy?.name} — {ex.reason}
                    </p>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="luxury-card p-3.5">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
            <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--text-primary)]">
              <Bell className="h-4 w-4 text-[var(--accent-primary)]" /> Recent System Notifications
            </h3>
            <Link to="/admin/notifications" className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline">
              View All
            </Link>
          </div>
          {recentNotifications.length === 0 ? (
            <p className="py-5 text-center text-[12px] text-[var(--text-secondary)]">
              No recent system notifications.
            </p>
          ) : (
            <div className="space-y-2">
              {recentNotifications.map((n) => (
                <div key={n._id} className="flex items-start justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text-primary)]">{n.title}</p>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">{n.message}</p>
                  </div>
                  <Badge variant={n.isRead ? 'neutral' : 'gold'}>{n.isRead ? 'Read' : 'New'}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
