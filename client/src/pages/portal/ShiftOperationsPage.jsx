import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, AlertTriangle, ArrowRightLeft, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLES } from '../../config/roles';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ShiftOperationsPage() {
  const { user } = useAuth();
  const { addToast } = useSocket();
  const canReconcile = [ROLES.SUPER_ADMIN, ROLES.HOTEL_MANAGER].includes(user?.role);

  const [reconciliation, setReconciliation] = useState(null);
  const [reports, setReports] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const [shiftName, setShiftName] = useState('morning');
  const [checklist, setChecklist] = useState({
    arrivalsReviewed: false,
    departuresReviewed: false,
    roomReadinessReviewed: false,
    unresolvedRequestsReviewed: false,
    cashDrawerCounted: false,
  });
  const [handoverNotes, setHandoverNotes] = useState('');
  const [issueForm, setIssueForm] = useState({ category: 'front_desk', reference: '', summary: '', assignedDepartment: 'front_desk', priority: 'normal' });
  const [unresolvedIssues, setUnresolvedIssues] = useState([]);
  const [discrepancyForm, setDiscrepancyForm] = useState({ type: 'cash_short', expectedAmount: 0, actualAmount: 0, description: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, repRes] = await Promise.all([
        api.get('/shifts/reconciliation'),
        api.get('/shifts'),
      ]);
      setReconciliation(recRes.data?.data || null);
      const list = repRes.data?.data?.reports || [];
      setReports(list);
      const latestOpen = list.find((r) => r.status !== 'reconciled') || list[0] || null;
      setActiveReport(latestOpen);
      if (latestOpen) {
        setChecklist(latestOpen.checklist || checklist);
        setUnresolvedIssues(latestOpen.unresolvedIssues || []);
        setHandoverNotes(latestOpen.handoverNotes || '');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateShift = async () => {
    try {
      const res = await api.post('/shifts', {
        shiftName,
        checklist,
        unresolvedIssues,
        handoverNotes,
      });
      setActiveReport(res.data?.data?.report);
      addToast({ title: 'Shift Started', message: 'Shift checklist & briefing snapshot created.', type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleAddDiscrepancy = async (e) => {
    e.preventDefault();
    if (!activeReport) return;
    try {
      await api.post(`/shifts/${activeReport._id}/discrepancies`, discrepancyForm);
      addToast({ title: 'Discrepancy Logged', message: 'Variance recorded on shift report.', type: 'info' });
      setDiscrepancyForm({ type: 'cash_short', expectedAmount: 0, actualAmount: 0, description: '' });
      loadData();
    } catch (err) {
      addToast({ title: 'Failed', message: err.message, type: 'error' });
    }
  };

  const addIssueToList = () => {
    if (!issueForm.summary.trim()) return;
    setUnresolvedIssues((prev) => [...prev, { ...issueForm }]);
    setIssueForm({ category: 'front_desk', reference: '', summary: '', assignedDepartment: 'front_desk', priority: 'normal' });
  };

  const handleHandover = async () => {
    if (!activeReport) return;
    try {
      await api.post(`/shifts/${activeReport._id}/handover`, {
        checklist,
        unresolvedIssues,
        handoverNotes,
      });
      addToast({ title: 'Shift Handed Over', message: 'Unresolved items & notes sent to incoming shift.', type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Handover Error', message: err.message, type: 'error' });
    }
  };

  const handleReconcile = async (reportId) => {
    try {
      await api.patch(`/shifts/${reportId}/reconcile`);
      addToast({ title: 'Daily Reconciliation Done', message: 'Shift revenues, payments, and occupancy finalized.', type: 'success' });
      loadData();
    } catch (err) {
      addToast({ title: 'Failed', message: err.message, type: 'error' });
    }
  };

  if (loading) return <LoadingSpinner label="Loading shift operations & reconciliation..." />;

  const briefing = reconciliation?.briefing || {};
  const snapshot = reconciliation?.snapshot || {};

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Daily Shift Procedure"
        title="Shift Handover & Daily Reconciliation"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select value={shiftName} onChange={(e) => setShiftName(e.target.value)} className="luxury-input h-8 w-36">
              <option value="morning">Morning Shift</option>
              <option value="afternoon">Afternoon Shift</option>
              <option value="night">Night Audit</option>
            </select>
            <Button size="sm" variant="gold" icon={ClipboardCheck} onClick={handleCreateShift}>
              Start New Shift Log
            </Button>
          </div>
        }
      />

      {/* Step 1 & 5: Live Shift Briefing & Reconciliation Snapshot */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard title="Arrivals / Departures" value={`${briefing.arrivalsExpected || 0} / ${briefing.departuresExpected || 0}`} subtitle="Expected today" accent="navy" />
        <StatCard title="Vacant Ready" value={briefing.vacantReadyRooms || 0} subtitle={`${briefing.vacantDirtyRooms || 0} dirty • ${briefing.outOfServiceRooms || 0} blocked`} accent="emerald" />
        <StatCard title="Unresolved Queue" value={(briefing.openHousekeeping || 0) + (briefing.openMaintenance || 0) + (briefing.unresolvedRequests || 0)} subtitle={`${briefing.openHousekeeping || 0} HK • ${briefing.openMaintenance || 0} MNT • ${briefing.unresolvedRequests || 0} Srv`} accent="amber" />
        <StatCard title="Today Collected" value={`$${(snapshot.paymentsCollected || 0).toLocaleString()}`} subtitle={`Refunds: $${(snapshot.refundsIssued || 0).toFixed(0)} • Due: $${(snapshot.unpaidBalances || 0).toLocaleString()}`} accent="gold" />
        <StatCard title="Occupancy" value={`${snapshot.occupancyRate || 0}%`} subtitle={`${snapshot.occupiedRooms || 0}/${snapshot.salableRooms || 0} salable`} accent="navy" />
      </div>

      {/* Active Shift Workflow Steps */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        {/* Steps 1 & 2: Shift Checklist & Handover */}
        <div className="luxury-card space-y-3 p-3.5">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              1–4. Shift Checklist &amp; Handover {activeReport ? `(${activeReport.shiftNumber})` : ''}
            </h3>
            {activeReport && <Badge status={activeReport.status === 'reconciled' ? 'completed' : 'in_progress'}>{activeReport.status.replace('_', ' ')}</Badge>}
          </div>

          <div className="grid gap-1.5 sm:grid-cols-2">
            {[
              ['arrivalsReviewed', 'Reviewed Expected Arrivals'],
              ['departuresReviewed', 'Reviewed Departures & Balances'],
              ['roomReadinessReviewed', 'Verified Room Readiness'],
              ['unresolvedRequestsReviewed', 'Assigned Unresolved Requests'],
              ['cashDrawerCounted', 'Counted Cash & Card Terminals'],
            ].map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-color)] px-2.5 py-2 text-[12px] text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={Boolean(checklist[key])}
                  onChange={(e) => setChecklist((c) => ({ ...c, [key]: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-[#B8965A]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2 border-t border-[var(--border-color)] pt-2.5">
            <p className="text-[11.5px] font-semibold text-[var(--text-primary)]">Unresolved Issues to Hand Over</p>
            <div className="flex flex-wrap gap-1.5">
              <input
                placeholder="Ref (Room / Booking)"
                value={issueForm.reference}
                onChange={(e) => setIssueForm((f) => ({ ...f, reference: e.target.value }))}
                className="luxury-input h-8 w-32"
              />
              <input
                placeholder="Issue summary for next shift..."
                value={issueForm.summary}
                onChange={(e) => setIssueForm((f) => ({ ...f, summary: e.target.value }))}
                className="luxury-input h-8 flex-1"
              />
              <select
                value={issueForm.assignedDepartment}
                onChange={(e) => setIssueForm((f) => ({ ...f, assignedDepartment: e.target.value }))}
                className="luxury-input h-8 w-32"
              >
                <option value="front_desk">Front Desk</option>
                <option value="housekeeping">Housekeeping</option>
                <option value="maintenance">Maintenance</option>
                <option value="food_beverage">Restaurant</option>
              </select>
              <Button size="sm" variant="secondary" icon={Plus} onClick={addIssueToList}>Add</Button>
            </div>
            {unresolvedIssues.length > 0 && (
              <div className="space-y-1">
                {unresolvedIssues.map((iss, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-[11.5px]">
                    <span><strong>{iss.reference || iss.assignedDepartment}:</strong> {iss.summary}</span>
                    <button
                      type="button"
                      onClick={() => setUnresolvedIssues((p) => p.filter((_, i) => i !== idx))}
                      className="text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="luxury-label">Shift Handover Notes</label>
            <textarea
              rows={2}
              placeholder="VIP arrivals, pending approvals, late checkouts..."
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
              className="luxury-input"
            />
          </div>

          {activeReport && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button size="sm" variant="secondary" icon={ArrowRightLeft} onClick={handleHandover}>
                Submit Handover
              </Button>
              {canReconcile && activeReport.status !== 'reconciled' && (
                <Button size="sm" variant="gold" icon={CheckCircle2} onClick={() => handleReconcile(activeReport._id)}>
                  Complete Reconciliation
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Step 3: Cash & Payment Discrepancies */}
        <div className="luxury-card space-y-3 p-3.5">
          <div className="border-b border-[var(--border-color)] pb-2">
            <h3 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--text-primary)]">
              <AlertTriangle className="h-4 w-4 text-[var(--accent-primary)]" /> 3. Cash &amp; Payment Discrepancies
            </h3>
          </div>

          {!activeReport ? (
            <p className="py-4 text-[12px] text-[var(--text-secondary)]">
              Click <strong>Start New Shift Log</strong> above before recording cash or terminal variances.
            </p>
          ) : (
            <form onSubmit={handleAddDiscrepancy} className="space-y-2.5">
              <div className="grid gap-2 sm:grid-cols-3">
                <div>
                  <label className="luxury-label">Type</label>
                  <select value={discrepancyForm.type} onChange={(e) => setDiscrepancyForm((d) => ({ ...d, type: e.target.value }))} className="luxury-input h-8">
                    <option value="cash_short">Cash Short</option>
                    <option value="cash_over">Cash Over</option>
                    <option value="card_mismatch">Card Mismatch</option>
                    <option value="folio_variance">Folio Variance</option>
                  </select>
                </div>
                <div>
                  <label className="luxury-label">Expected ($)</label>
                  <input type="number" step="0.01" value={discrepancyForm.expectedAmount} onChange={(e) => setDiscrepancyForm((d) => ({ ...d, expectedAmount: e.target.value }))} className="luxury-input h-8" />
                </div>
                <div>
                  <label className="luxury-label">Actual ($)</label>
                  <input type="number" step="0.01" value={discrepancyForm.actualAmount} onChange={(e) => setDiscrepancyForm((d) => ({ ...d, actualAmount: e.target.value }))} className="luxury-input h-8" />
                </div>
              </div>
              <input
                required
                placeholder="Explain discrepancy (e.g. missing terminal batch slip or drawer count difference)..."
                value={discrepancyForm.description}
                onChange={(e) => setDiscrepancyForm((d) => ({ ...d, description: e.target.value }))}
                className="luxury-input h-8"
              />
              <Button type="submit" size="sm" variant="primary">Record Discrepancy</Button>
            </form>
          )}

          <div className="space-y-1.5 border-t border-[var(--border-color)] pt-2.5">
            <p className="text-[11.5px] font-semibold text-[var(--text-primary)]">Logged Variances ({activeReport?.discrepancies?.length || 0})</p>
            {(!activeReport?.discrepancies || activeReport.discrepancies.length === 0) ? (
              <p className="text-[11.5px] text-[var(--text-secondary)]">No variances logged in current shift.</p>
            ) : (
              activeReport.discrepancies.map((d, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-[11.5px]">
                  <div>
                    <span className="font-semibold capitalize">{d.type.replace('_', ' ')}</span> — {d.description}
                  </div>
                  <span className={`font-semibold tabular-nums ${d.variance < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {d.variance >= 0 ? `+$${d.variance.toFixed(2)}` : `-$${Math.abs(d.variance).toFixed(2)}`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Historical Shift Logs & Reconciliation Table */}
      <div className="luxury-card overflow-hidden">
        <div className="border-b border-[var(--border-color)] px-4 py-2.5">
          <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Recent Shift Logs &amp; Daily Reconciliations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-2">Shift</th>
                <th className="px-4 py-2">Prepared By</th>
                <th className="px-4 py-2">Room / Dining / Service Rev</th>
                <th className="px-4 py-2">Collected / Variance</th>
                <th className="px-4 py-2">Occupancy</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)] text-[12px]">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-5 text-center text-[var(--text-secondary)]">No shift reports recorded yet.</td>
                </tr>
              ) : (
                reports.map((rep) => (
                  <tr key={rep._id} className="hover:bg-[var(--bg-secondary)]">
                    <td className="px-4 py-2">
                      <p className="font-semibold text-[var(--accent-primary)]">{rep.shiftNumber}</p>
                      <p className="text-[11px] capitalize text-[var(--text-secondary)]">{rep.shiftName} • {new Date(rep.shiftDate).toLocaleDateString()}</p>
                    </td>
                    <td className="px-4 py-2 text-[var(--text-primary)]">{rep.preparedBy?.name}</td>
                    <td className="px-4 py-2 tabular-nums">
                      ${rep.reconciliationSnapshot?.roomRevenue?.toFixed(0) || 0} / ${rep.reconciliationSnapshot?.restaurantRevenue?.toFixed(0) || 0} / ${rep.reconciliationSnapshot?.serviceRevenue?.toFixed(0) || 0}
                    </td>
                    <td className="px-4 py-2 tabular-nums">
                      ${rep.reconciliationSnapshot?.paymentsCollected?.toFixed(2) || '0.00'} (Var ${rep.reconciliationSnapshot?.totalDiscrepancy?.toFixed(2) || '0.00'})
                    </td>
                    <td className="px-4 py-2 tabular-nums">{rep.reconciliationSnapshot?.occupancyRate || 0}%</td>
                    <td className="px-4 py-2">
                      <Badge variant={rep.status === 'reconciled' ? 'success' : rep.status === 'handed_over' ? 'info' : 'warning'}>
                        {rep.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-2 text-right">
                      {canReconcile && rep.status !== 'reconciled' && (
                        <Button size="sm" variant="gold" onClick={() => handleReconcile(rep._id)}>Reconcile</Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
