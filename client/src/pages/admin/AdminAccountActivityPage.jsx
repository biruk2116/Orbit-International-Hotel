import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminAccountActivityPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', module: '', page: 1 });

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: filters.page, limit: 20 });
      if (filters.module) params.set('module', filters.module);
      if (filters.search) params.set('search', filters.search);
      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      setLogs(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="User Management"
        title="Account Activity"
        actions={
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Search user or event..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              className="luxury-input h-8 w-48"
            />
            <select
              value={filters.module}
              onChange={(e) => setFilters((f) => ({ ...f, module: e.target.value, page: 1 }))}
              className="luxury-input h-8 w-36"
            >
              <option value="">All Events</option>
              <option value="auth">Logins &amp; Auth</option>
              <option value="staff">Staff &amp; RBAC</option>
              <option value="profile">Profile Changes</option>
            </select>
          </div>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading account activity..." />
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[12.5px]">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                      No account activity found.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} className="hover:bg-[var(--bg-secondary)]">
                      <td className="px-4 py-2.5 text-[11.5px] text-[var(--text-secondary)]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">{log.actorName}</td>
                      <td className="px-4 py-2.5 capitalize text-[var(--text-secondary)]">{log.actorRole?.replace('_', ' ')}</td>
                      <td className="px-4 py-2.5"><Badge variant="info">{log.action}</Badge></td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">{log.description}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-3.5">
            <Pagination pagination={pagination} onPageChange={(page) => setFilters((f) => ({ ...f, page }))} />
          </div>
        </div>
      )}
    </div>
  );
}
