import { useCallback, useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ADMIN_REPORT_TYPES = [
  { id: 'staff_accounts', label: 'Staff Account Report' },
  { id: 'roles_permissions', label: 'Role & Permission Report' },
  { id: 'room_inventory', label: 'Hotel Room Inventory Report' },
  { id: 'reservation_summary', label: 'Reservation Summary' },
  { id: 'occupancy', label: 'Occupancy Report' },
  { id: 'daily_revenue', label: 'Revenue Summary' },
  { id: 'department_activity', label: 'Department Activity Report' },
  { id: 'audit_report', label: 'Administrative Audit Report' },
];

export default function AdminReportsPage() {
  const { addToast } = useSocket();
  const [type, setType] = useState('staff_accounts');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (department) params.set('department', department);
      if (status) params.set('status', status);
      const res = await api.get(`/reports?${params.toString()}`);
      setReport(res.data?.data?.report || null);
    } finally {
      setLoading(false);
    }
  }, [type, startDate, endDate, department, status]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const params = new URLSearchParams({ type, format });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (department) params.set('department', department);
      if (status) params.set('status', status);
      await downloadBlob(`/reports/export?${params.toString()}`, `orbit-${type}.${format}`);
      addToast({ title: 'Report Exported', message: `Downloaded ${format.toUpperCase()} report.`, type: 'success' });
    } catch (err) {
      addToast({ title: 'Export Failed', message: err.message, type: 'error' });
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="System Administration"
        title="Administrative Reports & Export"
        actions={
          <>
            <Button size="sm" variant="secondary" icon={FileSpreadsheet} loading={exporting === 'csv'} onClick={() => handleExport('csv')}>
              Export CSV
            </Button>
            <Button size="sm" variant="gold" icon={FileDown} loading={exporting === 'pdf'} onClick={() => handleExport('pdf')}>
              Export PDF
            </Button>
          </>
        }
      />

      <div className="luxury-card grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="luxury-label">Report Category</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="luxury-input h-8">
            {ADMIN_REPORT_TYPES.map((rt) => (
              <option key={rt.id} value={rt.id}>{rt.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="luxury-label">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="luxury-input h-8" />
        </div>
        <div>
          <label className="luxury-label">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="luxury-input h-8" />
        </div>
        <div>
          <label className="luxury-label">Department</label>
          <select value={department} onChange={(e) => setDepartment(e.target.value)} className="luxury-input h-8">
            <option value="">All Departments</option>
            <option value="executive">Administration</option>
            <option value="front_desk">Front Office</option>
            <option value="housekeeping">Housekeeping</option>
            <option value="food_beverage">Restaurant &amp; Dining</option>
            <option value="maintenance">Maintenance</option>
            <option value="finance">Finance</option>
          </select>
        </div>
        <div>
          <label className="luxury-label">Status Filter</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="luxury-input h-8">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Generating live administrative report..." />
      ) : report ? (
        <>
          {report.summary?.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {report.summary.map((s) => (
                <StatCard key={s.label} title={s.label} value={s.value} accent="gold" />
              ))}
            </div>
          )}

          <div className="luxury-card overflow-hidden">
            <div className="border-b border-[var(--border-color)] px-4 py-2.5">
              <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">{report.title}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase text-[var(--text-secondary)]">
                  <tr>
                    {report.columns.map((c) => (
                      <th key={c.key} className="px-4 py-2.5">{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)] text-[12.5px]">
                  {report.rows.length === 0 ? (
                    <tr>
                      <td colSpan={report.columns.length} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                        No records found for these filters.
                      </td>
                    </tr>
                  ) : (
                    report.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-[var(--bg-secondary)]">
                        {report.columns.map((c) => (
                          <td key={c.key} className="px-4 py-2.5 tabular-nums text-[var(--text-primary)]">
                            {row[c.key] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
