import { useCallback, useEffect, useState } from 'react';
import { Building2, RotateCcw, Save, Upload } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminHotelInfoPage() {
  const { addToast } = useSocket();
  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/config');
      const cfg = res.data?.data?.config || null;
      setOriginal(cfg);
      setForm(cfg);
      setLogoPreview(cfg?.logoUrl || '');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleCancel = () => {
    setForm(original);
    setLogoFile(null);
    setLogoPreview(original?.logoUrl || '');
    addToast({ title: 'Changes Discarded', message: 'Reverted to last saved hotel profile.', type: 'info' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.hotelName?.trim() || !form.contactEmail?.trim()) {
      addToast({ title: 'Validation Error', message: 'Hotel name and contact email are required.', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      [
        'hotelName',
        'description',
        'address',
        'city',
        'country',
        'contactEmail',
        'phone',
        'website',
        'classification',
        'checkInTime',
        'checkOutTime',
        'currency',
        'timeZone',
      ].forEach((k) => {
        if (form[k] !== undefined) fd.append(k, form[k]);
      });
      if (logoFile) fd.append('logo', logoFile);
      else if (form.logoUrl) fd.append('logoUrl', form.logoUrl);

      const res = await api.put('/admin/hotel-info', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updated = res.data?.data?.config;
      setOriginal(updated);
      setForm(updated);
      setLogoFile(null);
      setLogoPreview(updated?.logoUrl || '');
      window.dispatchEvent(new CustomEvent('orbit-config-updated', { detail: updated }));
      addToast({ title: 'Hotel Profile Saved', message: 'Approved changes now reflect across the hotel website.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <LoadingSpinner label="Loading hotel profile..." />;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Hotel Management"
        title="Hotel Information"
        subtitle="Changes saved here update hotel branding, currency, and contact details across the public site."
      />

      <form onSubmit={handleSave} className="luxury-card space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-4 border-b border-[var(--border-color)] pb-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2">
            {logoPreview ? (
              <img src={logoPreview} alt={form.hotelName} className="h-full w-full object-contain" />
            ) : (
              <Building2 className="h-6 w-6 text-[var(--accent-primary)]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <label className="luxury-label flex items-center gap-1.5">
              <Upload className="h-3.5 w-3.5" /> Hotel Logo (PNG / JPG / WEBP)
            </label>
            <input type="file" accept="image/*" onChange={handleFileChange} className="luxury-input max-w-sm" />
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="luxury-label">Hotel Name *</label>
            <input required value={form.hotelName || ''} onChange={(e) => setForm((f) => ({ ...f, hotelName: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Classification</label>
            <select value={form.classification || ''} onChange={(e) => setForm((f) => ({ ...f, classification: e.target.value }))} className="luxury-input">
              <option value="5-Star International Luxury">5-Star International Luxury</option>
              <option value="5-Star Boutique Hotel">5-Star Boutique Hotel</option>
              <option value="4-Star Executive Hotel">4-Star Executive Hotel</option>
              <option value="Resort & Spa">Resort &amp; Spa</option>
            </select>
          </div>
          <div>
            <label className="luxury-label">Default Currency *</label>
            <select value={form.currency || 'ETB'} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))} className="luxury-input">
              <option value="ETB">Ethiopian Birr (ETB)</option>
              <option value="USD">US Dollar (USD)</option>
              <option value="EUR">Euro (EUR)</option>
              <option value="GBP">British Pound (GBP)</option>
            </select>
          </div>
          <div>
            <label className="luxury-label">Contact Email *</label>
            <input type="email" required value={form.contactEmail || ''} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Phone Number *</label>
            <input required value={form.phone || ''} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Website</label>
            <input type="url" value={form.website || ''} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Street Address</label>
            <input value={form.address || ''} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">City</label>
            <input value={form.city || ''} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Country</label>
            <input value={form.country || ''} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Check-In Time</label>
            <input type="time" value={form.checkInTime || '14:00'} onChange={(e) => setForm((f) => ({ ...f, checkInTime: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Check-Out Time</label>
            <input type="time" value={form.checkOutTime || '11:00'} onChange={(e) => setForm((f) => ({ ...f, checkOutTime: e.target.value }))} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Time Zone</label>
            <select value={form.timeZone || 'Africa/Addis_Ababa'} onChange={(e) => setForm((f) => ({ ...f, timeZone: e.target.value }))} className="luxury-input">
              <option value="Africa/Addis_Ababa">Africa/Addis_Ababa (EAT, UTC+3)</option>
              <option value="UTC">UTC</option>
              <option value="Europe/London">Europe/London</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Asia/Dubai">Asia/Dubai</option>
            </select>
          </div>
        </div>

        <div>
          <label className="luxury-label">Hotel Description</label>
          <textarea
            rows={3}
            value={form.description || ''}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="luxury-input"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border-color)] pt-3">
          <Button type="button" variant="secondary" icon={RotateCcw} onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="gold" icon={Save} loading={saving}>
            Save Hotel Information
          </Button>
        </div>
      </form>
    </div>
  );
}
