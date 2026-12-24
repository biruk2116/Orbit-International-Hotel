import { useCallback, useEffect, useState } from 'react';
import { Eye, FileSpreadsheet } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    startDate: '',
    endDate: '',
    actorId: '',
    module: '',
    action: '',
    page: 1,
  });

  useEffect(() => {
    api.get('/staff?limit=100').then((res) => setStaffList(res.data?.data || [])).catch(() => {});
  }, []);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: filters.page, limit: 20 });
      ['search', 'startDate', 'endDate', 'actorId', 'module', 'action'].forEach((k) => {
        if (filters[k]) params.set(k, filters[k]);
      });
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

  const handleExport = () => {
    const params = new URLSearchParams();
    ['search', 'startDate', 'endDate', 'actorId', 'module', 'action'].forEach((k) => {
      if (filters[k]) params.set(k, filters[k]);
    });
    downloadBlob(`/admin/audit-logs/export?${params.toString()}`, 'orbit-audit-logs.csv');
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="System Administration"
        title="Audit Logs"
        subtitle="Immutable administrative and security ledger. Audit records cannot be modified or deleted."
        actions={
          <Button size="sm" variant="gold" icon={FileSpreadsheet} onClick={handleExport}>
            Export CSV
          </Button>
        }
      />

      <div className="luxury-card grid gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="text"
          placeholder="Search description, actor..."
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        />
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        />
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        />
        <select value={filters.actorId} onChange={(e) => setFilters((f) => ({ ...f, actorId: e.target.value, page: 1 }))} className="luxury-input h-8">
          <option value="">All Staff Users</option>
          {staffList.map((s) => (
            <option key={s._id} value={s.userId?._id}>{s.userId?.name}</option>
          ))}
        </select>
        <select value={filters.module} onChange={(e) => setFilters((f) => ({ ...f, module: e.target.value, page: 1 }))} className="luxury-input h-8">
          <option value="">All Modules</option>
          {['staff', 'settings', 'hotel_info', 'departments', 'rooms', 'reservations', 'billing', 'policies', 'shifts', 'auth'].map((m) => (
            <option key={m} value={m}>{m.replace('_', ' ')}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Action filter..."
          value={filters.action}
          onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value, page: 1 }))}
          className="luxury-input h-8"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading immutable audit trail..." />
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3.5 py-2.5">Timestamp</th>
                  <th className="px-3.5 py-2.5">Staff Member</th>
                  <th className="px-3.5 py-2.5">Role</th>
                  <th className="px-3.5 py-2.5">Action</th>
                  <th className="px-3.5 py-2.5">Module</th>
                  <th className="px-3.5 py-2.5">Description</th>
                  <th className="px-3.5 py-2.5">Result</th>
                  <th className="px-3.5 py-2.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[12px]">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                      No audit records match your filters.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} className="hover:bg-[var(--bg-secondary)]">
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-[11.5px] text-[var(--text-secondary)]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">{log.actorName}</td>
                      <td className="px-3.5 py-2.5 capitalize text-[var(--text-secondary)]">{log.actorRole?.replace('_', ' ')}</td>
                      <td className="px-3.5 py-2.5 font-medium text-[var(--accent-primary)]">{log.action}</td>
                      <td className="px-3.5 py-2.5 capitalize">{log.module?.replace('_', ' ')}</td>
                      <td className="px-3.5 py-2.5 max-w-xs truncate text-[var(--text-primary)]">{log.description}</td>
                      <td className="px-3.5 py-2.5">
                        <Badge variant={log.result === 'failure' || log.result === 'blocked' ? 'danger' : 'success'}>
                          {log.result || 'success'}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button type="button" onClick={() => setDetail(log)} className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </td>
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

      <Modal isOpen={Boolean(detail)} onClose={() => setDetail(null)} title="Audit Event Detail" maxWidth="max-w-lg">
        {detail && (
          <div className="space-y-2.5 text-[12.5px]">
            <p><strong>Timestamp:</strong> {new Date(detail.createdAt).toLocaleString()}</p>
            <p><strong>Actor:</strong> {detail.actorName} ({detail.actorRole})</p>
            <p><strong>Action:</strong> {detail.action}</p>
            <p><strong>Module / Entity:</strong> {detail.module} {detail.entityType ? `• ${detail.entityType}` : ''}</p>
            <p><strong>Result:</strong> <Badge variant={detail.result === 'failure' ? 'danger' : 'success'}>{detail.result || 'success'}</Badge></p>
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <strong>Description:</strong>
              <p className="mt-1">{detail.description}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
