import { useCallback, useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import api, { downloadBlob } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const REPORT_TYPES = [
  { id: 'daily_revenue', label: 'Daily Revenue Report' },
  { id: 'monthly_revenue', label: 'Monthly Revenue Report' },
  { id: 'annual_revenue', label: 'Annual Revenue Report' },
  { id: 'occupancy', label: 'Occupancy Report' },
  { id: 'room_performance', label: 'Room Performance Report' },
  { id: 'guest_history', label: 'Guest Booking History' },
  { id: 'cancellations', label: 'Cancellation & No-Show Report' },
  { id: 'payments', label: 'Payment Collections Report' },
  { id: 'staff_activity', label: 'Staff Activity Report' },
];

export default function ReportsAnalyticsPage() {
  const { addToast } = useSocket();
  const [type, setType] = useState('daily_revenue');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const res = await api.get(`/reports?${params.toString()}`);
      setReport(res.data?.data?.report || null);
    } finally {
      setLoading(false);
    }
  }, [type, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const params = new URLSearchParams({ type, format });
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      await downloadBlob(`/reports/export?${params.toString()}`, `orbit-${type}.${format}`);
      addToast({ title: 'Report Exported', message: `Downloaded ${format.toUpperCase()} report.`, type: 'success' });
    } catch (err) {
      addToast({ title: 'Export Failed', message: err.message, type: 'error' });
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Executive Intelligence
          </p>
          <h2 className="type-dashboard-title text-[var(--text-primary)]">Reports &amp; Analytics</h2>
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="secondary" icon={FileSpreadsheet} loading={exporting === 'csv'} onClick={() => handleExport('csv')}>
            Export CSV
          </Button>
          <Button size="sm" variant="gold" icon={FileDown} loading={exporting === 'pdf'} onClick={() => handleExport('pdf')}>
            Export PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="luxury-card grid gap-3 p-3.5 sm:grid-cols-3">
        <div>
          <label className="luxury-label">Report Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="luxury-input">
            {REPORT_TYPES.map((rt) => (
              <option key={rt.id} value={rt.id}>{rt.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="luxury-label">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="luxury-input" />
        </div>
        <div>
          <label className="luxury-label">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="luxury-input" />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Generating analytics report..." />
      ) : report ? (
        <>
          {report.summary?.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              {report.summary.map((s) => (
                <StatCard key={s.label} title={s.label} value={s.value} accent="gold" />
              ))}
            </div>
          )}

          <div className="luxury-card overflow-hidden">
            <div className="border-b border-[var(--border-color)] px-5 py-3.5">
              <h3 className="text-sm font-bold tracking-wider text-[var(--text-primary)]">{report.title}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                  <tr>
                    {report.columns.map((c) => (
                      <th key={c.key} className="px-4 py-3">{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {report.rows.length === 0 ? (
                    <tr>
                      <td colSpan={report.columns.length} className="px-4 py-6 text-center text-[12px] text-[var(--text-secondary)]">
                        No records found for this date range.
                      </td>
                    </tr>
                  ) : (
                    report.rows.map((row, idx) => (
                      <tr key={idx}>
                        {report.columns.map((c) => (
                          <td key={c.key} className="px-4 py-3 tabular-nums">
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
