import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, SlidersHorizontal, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function HotelPolicySettingsPage() {
  const { addToast } = useSocket();
  const [tab, setTab] = useState('approvals');
  const [policy, setPolicy] = useState(null);
  const [exceptions, setExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [polRes, excRes] = await Promise.all([
        api.get('/policies'),
        api.get('/policies/exceptions'),
      ]);
      setPolicy(polRes.data?.data?.policy || null);
      setExceptions(excRes.data?.data?.exceptions || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/policies', policy);
      setPolicy(res.data?.data?.policy);
      addToast({ title: 'Policy Saved', message: 'Operating policies updated across billing & front desk.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (id, status) => {
    const decisionNotes = window.prompt(`Optional note for marking this exception as ${status}:`) || '';
    try {
      await api.patch(`/policies/exceptions/${id}`, { status, decisionNotes });
      addToast({ title: `Exception ${status}`, message: 'Decision recorded and requester notified.', type: 'success' });
      loadAll();
    } catch (err) {
      addToast({ title: 'Action Failed', message: err.message, type: 'error' });
    }
  };

  const pendingCount = exceptions.filter((e) => e.status === 'pending').length;

  return (
    <div className="space-y-3.5">
      <PageHeader
        eyebrow="Governance & Policies"
        title="Policies & Exception Approvals"
        actions={
          <div className="modern-tabs">
            <button
              onClick={() => setTab('approvals')}
              className={tab === 'approvals' ? 'modern-tab-active inline-flex items-center gap-1.5' : 'modern-tab inline-flex items-center gap-1.5'}
            >
              <ShieldAlert className="h-3.5 w-3.5" /> Approvals ({pendingCount} pending)
            </button>
            <button
              onClick={() => setTab('policies')}
              className={tab === 'policies' ? 'modern-tab-active inline-flex items-center gap-1.5' : 'modern-tab inline-flex items-center gap-1.5'}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Operating Policies
            </button>
          </div>
        }
      />

      {loading ? (
        <LoadingSpinner label="Loading hotel policies..." />
      ) : tab === 'approvals' ? (
        <div className="space-y-3">
          {exceptions.length === 0 ? (
            <div className="luxury-card p-6 text-center text-[12.5px] text-[var(--text-secondary)]">
              No manager exception requests recorded yet.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {exceptions.map((ex) => (
                <div key={ex._id} className="luxury-card flex flex-col justify-between p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                        {ex.requestNumber} • {ex.type.replace(/_/g, ' ')}
                      </span>
                      <Badge
                        variant={
                          ex.status === 'approved' ? 'success' : ex.status === 'rejected' ? 'danger' : 'warning'
                        }
                      >
                        {ex.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">{ex.reason}</p>
                    <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                      Requested by {ex.requestedBy?.name} •{' '}
                      {ex.reservationId ? `Booking ${ex.reservationId.bookingRef}` : ex.invoiceId ? `Folio ${ex.invoiceId.invoiceNumber}` : 'Operational'}
                      {ex.requestedAmount > 0 ? ` • Amount: $${ex.requestedAmount.toFixed(2)}` : ''}
                      {ex.requestedPercent > 0 ? ` • ${ex.requestedPercent}%` : ''}
                    </p>
                    {ex.decisionNotes && (
                      <p className="mt-2 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-[11.5px] text-[var(--text-primary)]">
                        <strong>Manager Note:</strong> {ex.decisionNotes}
                      </p>
                    )}
                  </div>

                  {ex.status === 'pending' && (
                    <div className="mt-3 flex justify-end gap-2 border-t border-[var(--border-color)] pt-2.5">
                      <Button size="sm" variant="danger" icon={XCircle} onClick={() => handleDecision(ex._id, 'rejected')}>
                        Reject
                      </Button>
                      <Button size="sm" variant="gold" icon={CheckCircle2} onClick={() => handleDecision(ex._id, 'approved')}>
                        Approve Exception
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : policy ? (
        <form onSubmit={handleSavePolicy} className="luxury-card space-y-4 p-4">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="luxury-label">Tax Rate (%)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="50"
                value={Number((policy.taxRate * 100).toFixed(2))}
                onChange={(e) => setPolicy((p) => ({ ...p, taxRate: Number(e.target.value) / 100 }))}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Service Fee Model</label>
              <select
                value={policy.serviceFeeType}
                onChange={(e) => setPolicy((p) => ({ ...p, serviceFeeType: e.target.value }))}
                className="luxury-input"
              >
                <option value="percentage">Percentage of Room Rate (%)</option>
                <option value="flat_per_night">Flat Fee Per Night ($)</option>
                <option value="flat_per_stay">Flat Fee Per Stay ($)</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">
                {policy.serviceFeeType === 'percentage' ? 'Service Fee (%)' : 'Service Fee ($)'}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={
                  policy.serviceFeeType === 'percentage'
                    ? Number(((policy.serviceFeeValue || 0) * 100).toFixed(2))
                    : policy.serviceFeeValue || 0
                }
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setPolicy((p) => ({
                    ...p,
                    serviceFeeValue: p.serviceFeeType === 'percentage' ? val / 100 : val,
                  }));
                }}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Max Receptionist Discount (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={policy.maxReceptionDiscountPercent}
                onChange={(e) => setPolicy((p) => ({ ...p, maxReceptionDiscountPercent: Number(e.target.value) }))}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Max Receptionist Refund ($)</label>
              <input
                type="number"
                min="0"
                value={policy.maxReceptionRefundAmount}
                onChange={(e) => setPolicy((p) => ({ ...p, maxReceptionRefundAmount: Number(e.target.value) }))}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Cancellation Fee (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={policy.cancellationFeePercent}
                onChange={(e) => setPolicy((p) => ({ ...p, cancellationFeePercent: Number(e.target.value) }))}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Free Cancellation Window (hrs)</label>
              <input
                type="number"
                min="0"
                value={policy.freeCancellationHours}
                onChange={(e) => setPolicy((p) => ({ ...p, freeCancellationHours: Number(e.target.value) }))}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Standard Check-In Time</label>
              <input
                type="time"
                value={policy.checkInTime}
                onChange={(e) => setPolicy((p) => ({ ...p, checkInTime: e.target.value }))}
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Standard Check-Out Time</label>
              <input
                type="time"
                value={policy.checkOutTime}
                onChange={(e) => setPolicy((p) => ({ ...p, checkOutTime: e.target.value }))}
                className="luxury-input"
              />
            </div>
          </div>

          <div className="grid gap-2.5 border-t border-[var(--border-color)] pt-3 sm:grid-cols-2">
            {[
              ['requireIdVerificationAtCheckIn', 'Require Passport/ID Verification before Check-In'],
              ['requireReadyRoomForCheckIn', 'Require Vacant-Clean & Ready Room before Check-In'],
              ['blockUnpaidCheckout', 'Block Check-Out when Folio Balance > $0'],
              ['allowUnpaidCheckoutWithManagerApproval', 'Allow Unpaid Check-Out with Manager Approval'],
            ].map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2 text-[12.5px] text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={Boolean(policy[key])}
                  onChange={(e) => setPolicy((p) => ({ ...p, [key]: e.target.checked }))}
                  className="h-4 w-4 accent-[#B8965A]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="gold" loading={saving}>
              Save Hotel Policies
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
