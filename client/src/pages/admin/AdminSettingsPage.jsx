import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const TABS = [
  { id: 'general', label: 'General' },
  { id: 'reservations', label: 'Reservation' },
  { id: 'billing', label: 'Billing' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'account', label: 'Account Security' },
  { id: 'branding', label: 'Branding' },
];

export default function AdminSettingsPage() {
  const { addToast } = useSocket();
  const [tab, setTab] = useState('general');
  const [original, setOriginal] = useState(null);
  const [config, setConfig] = useState(null);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/config');
      const data = res.data?.data;
      setOriginal(data);
      setConfig(data?.config || null);
      setPolicy(data?.policy || null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleCancel = () => {
    setConfig(original?.config || null);
    setPolicy(original?.policy || null);
    addToast({ title: 'Cancelled', message: 'Unsaved setting changes reverted.', type: 'info' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/admin/settings', {
        ...config,
        policyUpdates: policy,
      });
      const updated = res.data?.data;
      setOriginal(updated);
      setConfig(updated.config);
      setPolicy(updated.policy);
      window.dispatchEvent(new CustomEvent('orbit-config-updated', { detail: updated.config }));
      addToast({ title: 'System Settings Saved', message: 'All validated changes saved & audited.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Save Error', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !config || !policy) return <LoadingSpinner label="Loading system settings..." />;

  const togglePaymentMethod = (method) => {
    const current = config.enabledPaymentMethods || [];
    const next = current.includes(method) ? current.filter((m) => m !== method) : [...current, method];
    if (next.length === 0) return;
    setConfig((c) => ({ ...c, enabledPaymentMethods: next }));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="System Administration"
        title="System Settings"
        subtitle="Centralized validated configuration. Environment credentials and secrets remain protected on the server."
      />

      <div className="modern-tabs flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={tab === t.id ? 'modern-tab-active' : 'modern-tab'}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="luxury-card space-y-4 p-4">
        {tab === 'general' && (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="luxury-label">Hotel Name</label>
              <input required value={config.hotelName} onChange={(e) => setConfig((c) => ({ ...c, hotelName: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Default Language</label>
              <select value={config.defaultLanguage} onChange={(e) => setConfig((c) => ({ ...c, defaultLanguage: e.target.value }))} className="luxury-input">
                <option value="en">English (EN)</option>
                <option value="am">Amharic (AM)</option>
                <option value="fr">French (FR)</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Currency</label>
              <select value={config.currency} onChange={(e) => setConfig((c) => ({ ...c, currency: e.target.value }))} className="luxury-input">
                <option value="ETB">Ethiopian Birr (ETB)</option>
                <option value="USD">US Dollar (USD)</option>
                <option value="EUR">Euro (EUR)</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Time Zone</label>
              <input value={config.timeZone} onChange={(e) => setConfig((c) => ({ ...c, timeZone: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Date Format</label>
              <select value={config.dateFormat} onChange={(e) => setConfig((c) => ({ ...c, dateFormat: e.target.value }))} className="luxury-input">
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </div>
            <div>
              <label className="luxury-label">Time Format</label>
              <select value={config.timeFormat} onChange={(e) => setConfig((c) => ({ ...c, timeFormat: e.target.value }))} className="luxury-input">
                <option value="24h">24-Hour (14:00)</option>
                <option value="12h">12-Hour (2:00 PM)</option>
              </select>
            </div>
          </div>
        )}

        {tab === 'reservations' && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Default Check-In Time</label>
              <input type="time" value={config.checkInTime} onChange={(e) => setConfig((c) => ({ ...c, checkInTime: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Default Check-Out Time</label>
              <input type="time" value={config.checkOutTime} onChange={(e) => setConfig((c) => ({ ...c, checkOutTime: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Free Cancellation Window (Hours)</label>
              <input type="number" min="0" value={policy.freeCancellationHours} onChange={(e) => setPolicy((p) => ({ ...p, freeCancellationHours: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Pending Reservation Expiration (Hours)</label>
              <input type="number" min="1" value={config.reservationExpirationHours} onChange={(e) => setConfig((c) => ({ ...c, reservationExpirationHours: Number(e.target.value) }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Cancellation Policy Note</label>
              <input value={config.cancellationPolicySummary} onChange={(e) => setConfig((c) => ({ ...c, cancellationPolicySummary: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">No-Show Policy Note</label>
              <input value={config.noShowPolicySummary} onChange={(e) => setConfig((c) => ({ ...c, noShowPolicySummary: e.target.value }))} className="luxury-input" />
            </div>
          </div>
        )}

        {tab === 'billing' && (
          <div className="space-y-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="luxury-label">Tax Rate (%)</label>
                <input type="number" step="0.5" min="0" max="50" value={Number((policy.taxRate * 100).toFixed(2))} onChange={(e) => setPolicy((p) => ({ ...p, taxRate: Number(e.target.value) / 100 }))} className="luxury-input" />
              </div>
              <div>
                <label className="luxury-label">Service Fee (%)</label>
                <input type="number" step="0.5" min="0" value={Number(((policy.serviceFeeValue || 0) * 100).toFixed(2))} onChange={(e) => setPolicy((p) => ({ ...p, serviceFeeValue: Number(e.target.value) / 100 }))} className="luxury-input" />
              </div>
              <div>
                <label className="luxury-label">Invoice Prefix</label>
                <input value={config.invoicePrefix} onChange={(e) => setConfig((c) => ({ ...c, invoicePrefix: e.target.value.toUpperCase() }))} className="luxury-input" />
              </div>
              <div>
                <label className="luxury-label">Max Reception Refund ($)</label>
                <input type="number" min="0" value={policy.maxReceptionRefundAmount} onChange={(e) => setPolicy((p) => ({ ...p, maxReceptionRefundAmount: Number(e.target.value) }))} className="luxury-input" />
              </div>
            </div>
            <div>
              <p className="luxury-label">Enabled Payment Methods</p>
              <div className="flex flex-wrap gap-3">
                {['cash', 'card', 'bank_transfer', 'mobile'].map((m) => (
                  <label key={m} className="flex cursor-pointer items-center gap-2 text-[12.5px] capitalize">
                    <input type="checkbox" checked={(config.enabledPaymentMethods || []).includes(m)} onChange={() => togglePaymentMethod(m)} className="h-4 w-4 accent-[#B8965A]" />
                    <span>{m.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              ['emailNotifications', 'Email Notifications (SMTP)'],
              ['reservationNotifications', 'New & Modified Reservation Alerts'],
              ['maintenanceNotifications', 'Critical Maintenance Alerts'],
              ['staffNotifications', 'Staff Account & RBAC Change Alerts'],
              ['guestServiceNotifications', 'Guest Concierge Service Notifications'],
            ].map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-color)] px-3 py-2.5 text-[12.5px]">
                <input
                  type="checkbox"
                  checked={Boolean(config.notifications?.[key])}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      notifications: { ...c.notifications, [key]: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[#B8965A]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        )}

        {tab === 'account' && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Minimum Password Length</label>
              <input
                type="number"
                min="6"
                max="32"
                value={config.accountSecurity?.minPasswordLength ?? 8}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    accountSecurity: { ...c.accountSecurity, minPasswordLength: Number(e.target.value) },
                  }))
                }
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Session Timeout (Minutes)</label>
              <input
                type="number"
                min="15"
                value={config.accountSecurity?.sessionTimeoutMinutes ?? 480}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    accountSecurity: { ...c.accountSecurity, sessionTimeoutMinutes: Number(e.target.value) },
                  }))
                }
                className="luxury-input"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
              <input
                type="checkbox"
                checked={Boolean(config.accountSecurity?.requireUppercase)}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    accountSecurity: { ...c.accountSecurity, requireUppercase: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#B8965A]"
              />
              <span>Require Uppercase Letter in New Passwords</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
              <input
                type="checkbox"
                checked={Boolean(config.accountSecurity?.autoActivateNewStaff)}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    accountSecurity: { ...c.accountSecurity, autoActivateNewStaff: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#B8965A]"
              />
              <span>Auto-Activate Newly Created Staff Accounts</span>
            </label>
          </div>
        )}

        {tab === 'branding' && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Logo Path / URL</label>
              <input value={config.logoUrl || ''} onChange={(e) => setConfig((c) => ({ ...c, logoUrl: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Favicon Path / URL</label>
              <input value={config.faviconUrl || ''} onChange={(e) => setConfig((c) => ({ ...c, faviconUrl: e.target.value }))} className="luxury-input" />
            </div>
            <div>
              <label className="luxury-label">Primary Brand Color (Navy)</label>
              <div className="flex gap-2">
                <input type="color" value={config.branding?.primaryColor || '#0F172A'} onChange={(e) => setConfig((c) => ({ ...c, branding: { ...c.branding, primaryColor: e.target.value } }))} className="h-9 w-12 rounded border border-[var(--border-color)]" />
                <input value={config.branding?.primaryColor || '#0F172A'} onChange={(e) => setConfig((c) => ({ ...c, branding: { ...c.branding, primaryColor: e.target.value } }))} className="luxury-input flex-1" />
              </div>
            </div>
            <div>
              <label className="luxury-label">Secondary Accent Color (Gold)</label>
              <div className="flex gap-2">
                <input type="color" value={config.branding?.secondaryColor || '#B8965A'} onChange={(e) => setConfig((c) => ({ ...c, branding: { ...c.branding, secondaryColor: e.target.value } }))} className="h-9 w-12 rounded border border-[var(--border-color)]" />
                <input value={config.branding?.secondaryColor || '#B8965A'} onChange={(e) => setConfig((c) => ({ ...c, branding: { ...c.branding, secondaryColor: e.target.value } }))} className="luxury-input flex-1" />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-[var(--border-color)] pt-3">
          <Button type="button" variant="secondary" icon={RotateCcw} onClick={handleCancel}>Cancel</Button>
          <Button type="submit" variant="gold" icon={Save} loading={saving}>Save Settings</Button>
        </div>
      </form>
    </div>
  );
}
