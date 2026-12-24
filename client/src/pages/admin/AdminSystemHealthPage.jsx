import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Server, Database, Mail, ShieldAlert, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminSystemHealthPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/health');
      setHealth(res.data?.data?.health || null);
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const statusVariant = (status) => {
    if (status === 'Operational') return 'success';
    if (status === 'Degraded') return 'warning';
    if (status === 'Unavailable') return 'danger';
    return 'neutral';
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Infrastructure Telemetry"
        title="System Health Monitoring"
        actions={
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadHealth}>
            Run Health Check
          </Button>
        }
      />

      {loading ? (
        <LoadingSpinner label="Inspecting live system health..." />
      ) : !health ? (
        <div className="luxury-card p-6 text-center text-[12.5px] text-rose-600">
          Backend health endpoint is currently unavailable.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              title="Backend API"
              value={health.apiStatus}
              subtitle={`Uptime: ${Math.floor(health.uptimeSeconds / 60)}m ${health.uptimeSeconds % 60}s`}
              icon={Server}
              accent="emerald"
            />
            <StatCard
              title="MongoDB Database"
              value={health.databaseStatus}
              subtitle={`DB: ${health.databaseName}`}
              icon={Database}
              accent={health.databaseStatus === 'Operational' ? 'emerald' : 'rose'}
            />
            <StatCard
              title="Email Service (SMTP)"
              value={health.emailServiceStatus}
              subtitle={health.emailServiceStatus === 'Operational' ? 'Configured' : 'SMTP not configured'}
              icon={Mail}
              accent={health.emailServiceStatus === 'Operational' ? 'emerald' : 'amber'}
            />
            <StatCard
              title="Application Version"
              value={`v${health.appVersion}`}
              subtitle={`${health.nodeVersion} • ${health.environment}`}
              icon={CheckCircle2}
              accent="navy"
            />
          </div>

          <div className="luxury-card p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Service Status Details</h3>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Last check: {new Date(health.lastCheckedAt).toLocaleString()}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3 text-[12px]">
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Express REST API</span>
                  <Badge variant={statusVariant(health.apiStatus)}>{health.apiStatus}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">Responding cleanly to authenticated checks.</p>
              </div>
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Database Pool</span>
                  <Badge variant={statusVariant(health.databaseStatus)}>{health.databaseStatus}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">Schema store `{health.databaseName}` active.</p>
              </div>
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Outbound Mailer</span>
                  <Badge variant={statusVariant(health.emailServiceStatus)}>{health.emailServiceStatus}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{health.emailNotice}</p>
              </div>
            </div>
          </div>

          <div className="luxury-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-2.5">
              <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--text-primary)]">
                <ShieldAlert className="h-4 w-4 text-[var(--accent-primary)]" /> Recent Application Errors
              </h3>
              <span className="text-[11px] text-[var(--text-secondary)]">{health.recentErrors?.length || 0} recorded</span>
            </div>
            {(!health.recentErrors || health.recentErrors.length === 0) ? (
              <p className="p-6 text-center text-[12px] text-[var(--text-secondary)]">
                No server errors logged. All handled requests completed without unhandled exceptions.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-2">Timestamp</th>
                      <th className="px-4 py-2">Route</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-[12px]">
                    {health.recentErrors.map((err) => (
                      <tr key={err._id}>
                        <td className="px-4 py-2 text-[var(--text-secondary)]">{new Date(err.createdAt).toLocaleString()}</td>
                        <td className="px-4 py-2 font-medium">{err.method} {err.path}</td>
                        <td className="px-4 py-2"><Badge variant="danger">{err.statusCode}</Badge></td>
                        <td className="px-4 py-2 text-[var(--text-primary)]">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
