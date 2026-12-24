import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const PERM_DESCRIPTIONS = {
  'dashboard:view': 'View role dashboard console',
  'rooms:view': 'View room inventory and status',
  'rooms:manage': 'Create/edit rooms and rates',
  'categories:manage': 'Manage room categories & tiers',
  'reservations:view': 'View reservation listings',
  'reservations:manage': 'Create, modify & cancel stays',
  'reservations:checkin_out': 'Front desk check-in & check-out',
  'guests:view': 'View guest CRM directory',
  'guests:manage': 'Edit guest profiles & preferences',
  'housekeeping:view': 'View housekeeping task board',
  'housekeeping:update': 'Update cleaning progress & readiness',
  'housekeeping:assign': 'Assign housekeeping staff tasks',
  'maintenance:view': 'View facility maintenance tickets',
  'maintenance:report': 'Report room damage & issues',
  'maintenance:manage': 'Resolve tickets & restore service',
  'restaurant:menu_manage': 'Edit culinary dishes & availability',
  'restaurant:orders_view': 'View dining & room service queue',
  'restaurant:orders_manage': 'Process orders & post room charges',
  'service_requests:view': 'View concierge service requests',
  'service_requests:manage': 'Assign, fulfill & bill requests',
  'billing:view': 'View folios & payment history',
  'billing:manage': 'Post charges, discounts & disputes',
  'payments:record': 'Record payments & refunds',
  'staff:view': 'View staff directory & roles',
  'staff:manage': 'Provision, edit & reset staff accounts',
  'reports:view': 'Generate analytics reports',
  'reports:export': 'Export CSV & PDF reports',
  'reviews:moderate': 'Publish/hide & reply to reviews',
  'roles:manage': 'Configure RBAC, settings & system admin',
  'activity_logs:view': 'Inspect system audit trail',
  'policy:manage': 'Manage hotel policies',
  'exceptions:approve': 'Approve manager exceptions & disputes',
  'shifts:manage': 'Manage shift handovers & reconciliation',
};

const MODULE_MATRIX = [
  ['Staff Management', 'Full', 'Limited', 'No', 'No', 'No'],
  ['System Settings', 'Full', 'No', 'No', 'No', 'No'],
  ['Reservations', 'Full', 'Full', 'Manage', 'No', 'No'],
  ['Check-in / Check-out', 'Full', 'Full', 'Manage', 'No', 'No'],
  ['Housekeeping', 'Full', 'Full', 'View', 'Manage', 'No'],
  ['Restaurant', 'Full', 'Full', 'Limited', 'No', 'Manage'],
  ['Billing', 'Full', 'Full', 'Limited', 'No', 'Limited'],
  ['Reports', 'Full', 'Full', 'Limited', 'No', 'No'],
  ['Audit Logs', 'Full', 'Limited', 'No', 'No', 'No'],
];

export default function AdminRolesPage() {
  const { addToast } = useSocket();
  const [roles, setRoles] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/staff/roles');
      setRoles(res.data?.data?.roles || []);
      setAllPermissions(res.data?.data?.allPermissions || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatrix();
  }, [loadMatrix]);

  const togglePermission = (roleName, perm) => {
    if (roleName === 'super_admin') return;
    setRoles((prev) =>
      prev.map((r) => {
        if (r.name !== roleName) return r;
        const has = r.permissions.includes(perm);
        return {
          ...r,
          permissions: has ? r.permissions.filter((p) => p !== perm) : [...r.permissions, perm],
        };
      })
    );
  };

  const handleConfirmSave = async () => {
    if (!confirmTarget) return;
    const role = confirmTarget;
    setConfirmTarget(null);
    try {
      await api.put(`/staff/roles/${role.name}`, {
        permissions: role.permissions,
        reason: 'Super Admin RBAC policy update',
      });
      addToast({ title: 'Permissions Saved', message: `Updated ${role.displayName} policy & logged in Audit Logs.`, type: 'success' });
      loadMatrix();
    } catch (err) {
      addToast({ title: 'Save Blocked', message: err.message, type: 'error' });
    }
  };

  const matrixVariant = (val) => {
    if (val === 'Full') return 'gold';
    if (val === 'Manage') return 'success';
    if (val === 'Limited' || val === 'View') return 'info';
    return 'neutral';
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Access Governance"
        title="Roles & Permissions Matrix"
        subtitle="Enforced across backend API authorization middleware; Super Admin changes are logged."
      />

      {/* Module Responsibility Matrix */}
      <div className="luxury-card overflow-hidden">
        <div className="border-b border-[var(--border-color)] px-4 py-2.5">
          <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            Module Authority Comparison
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-2">Module</th>
                <th className="px-4 py-2">Super Admin</th>
                <th className="px-4 py-2">Manager</th>
                <th className="px-4 py-2">Receptionist</th>
                <th className="px-4 py-2">Housekeeping</th>
                <th className="px-4 py-2">Restaurant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)] text-[12px]">
              {MODULE_MATRIX.map(([mod, ...cols]) => (
                <tr key={mod} className="hover:bg-[var(--bg-secondary)]">
                  <td className="px-4 py-2 font-semibold text-[var(--text-primary)]">{mod}</td>
                  {cols.map((val, idx) => (
                    <td key={idx} className="px-4 py-2">
                      <Badge variant={matrixVariant(val)}>{val}</Badge>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Granular Role Permissions */}
      {loading ? (
        <LoadingSpinner label="Loading RBAC access matrix..." />
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-2">
          {roles.map((role) => (
            <div key={role.name} className="luxury-card p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" />
                    <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">{role.displayName}</h3>
                    <Badge variant="neutral">{role.assignedUsersCount ?? 0} users</Badge>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">{role.description}</p>
                </div>
                {role.name !== 'super_admin' && (
                  <Button size="sm" variant="gold" onClick={() => setConfirmTarget(role)}>
                    Save Policy
                  </Button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {allPermissions.map((perm) => {
                  const checked = role.permissions.includes(perm);
                  return (
                    <label
                      key={perm}
                      title={PERM_DESCRIPTIONS[perm] || perm}
                      className="flex cursor-pointer items-start gap-2 rounded-md border border-transparent px-1.5 py-1 text-[11.5px] hover:border-[var(--border-color)]"
                    >
                      <input
                        type="checkbox"
                        disabled={role.name === 'super_admin'}
                        checked={checked}
                        onChange={() => togglePermission(role.name, perm)}
                        className="mt-0.5 h-3.5 w-3.5 accent-[#B8965A]"
                      />
                      <span className="min-w-0">
                        <span className={`block font-medium ${checked ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                          {perm}
                        </span>
                        <span className="block truncate text-[10.5px] text-[var(--text-secondary)]">
                          {PERM_DESCRIPTIONS[perm] || ''}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmSave}
        title={`Update ${confirmTarget?.displayName} Permissions?`}
        message="This updates backend RBAC enforcement immediately for all assigned accounts and records the change in the audit trail."
        confirmLabel="Confirm Policy Update"
      />
    </div>
  );
}
