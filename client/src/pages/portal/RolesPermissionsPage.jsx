import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { RoleDirectoryStrip } from '../../components/common/RoleBriefBanner';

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
    <div className="space-y-4">
      <div className="border-b border-[var(--border-color)] pb-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
          Access Control
        </p>
        <h2 className="type-dashboard-title mt-0.5 flex items-center gap-2 text-[var(--text-primary)]">
          <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" /> Roles &amp; Permissions
        </h2>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        {roles.map((role) => (
          <div key={role.name} className="luxury-card p-3.5">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2.5">
              <div>
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">{role.displayName}</h3>
                <p className="text-[11.5px] text-[var(--text-secondary)]">{role.description}</p>
              </div>
              {role.name !== 'super_admin' && (
                <Button size="sm" variant="gold" loading={savingRole === role.name} onClick={() => saveRole(role)}>
                  Save
                </Button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {allPermissions.map((perm) => {
                const checked = role.permissions.includes(perm);
                return (
                  <label key={perm} className="flex cursor-pointer items-center gap-2 text-[12px]">
                    <input
                      type="checkbox"
                      disabled={role.name === 'super_admin'}
                      checked={checked}
                      onChange={() => togglePermission(role.name, perm)}
                      className="h-3.5 w-3.5 accent-[#B8965A]"
                    />
                    <span className={checked ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}>
                      {perm}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <RoleDirectoryStrip />
    </div>
  );
}
