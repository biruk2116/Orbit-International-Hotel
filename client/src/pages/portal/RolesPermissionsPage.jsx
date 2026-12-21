import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function RolesPermissionsPage() {
  const { addToast } = useSocket();
  const [roles, setRoles] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingRole, setSavingRole] = useState('');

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

  const saveRole = async (role) => {
    setSavingRole(role.name);
    try {
      await api.put(`/staff/roles/${role.name}`, { permissions: role.permissions });
      addToast({ title: 'Permissions Saved', message: `Updated ${role.displayName} access policy.`, type: 'success' });
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    } finally {
      setSavingRole('');
    }
  };

  if (loading) return <LoadingSpinner label="Loading RBAC access matrix..." />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400">
          Security Governance
        </p>
        <h2 className="type-dashboard-title mt-1 flex items-center gap-2 text-[var(--text-primary)]">
          <ShieldCheck className="h-6 w-6 text-[var(--accent-primary)]" /> Roles &amp; Permission Matrix
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Granular role-based access control enforced across backend API endpoints and navigation.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {roles.map((role) => (
          <div key={role.name} className="luxury-card p-5">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <div>
                <h3 className="text-base font-bold">{role.displayName}</h3>
                <p className="text-xs text-slate-500">{role.description}</p>
              </div>
              {role.name !== 'super_admin' && (
                <Button size="sm" variant="gold" loading={savingRole === role.name} onClick={() => saveRole(role)}>
                  Save Policy
                </Button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allPermissions.map((perm) => {
                const checked = role.permissions.includes(perm);
                return (
                  <label key={perm} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      disabled={role.name === 'super_admin'}
                      checked={checked}
                      onChange={() => togglePermission(role.name, perm)}
                    />
                    <span className={checked ? 'font-medium text-navy-900 dark:text-ivory-100' : 'text-slate-400'}>
                      {perm}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
