import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function GuestProfilePage() {
  const { refreshSession } = useAuth();
  const { addToast } = useSocket();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    nationality: '',
    idType: 'passport',
    idNumber: '',
    preferences: { bedPreference: '', pillowType: '', dietaryNotes: '' },
  });

  useEffect(() => {
    api.get('/guests/me/profile')
      .then((res) => {
        const g = res.data?.data?.guest;
        if (g) {
          setForm({
            firstName: g.firstName || '',
            lastName: g.lastName || '',
            phone: g.phone || '',
            nationality: g.nationality || '',
            idType: g.idType || 'passport',
            idNumber: g.idNumber || '',
            preferences: {
              bedPreference: g.preferences?.bedPreference || '',
              pillowType: g.preferences?.pillowType || '',
              dietaryNotes: g.preferences?.dietaryNotes || '',
            },
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/guests/me/profile', form);
      await refreshSession();
      addToast({ title: 'Profile Saved', message: 'Your guest preferences have been updated.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Save failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading guest profile..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-navy-900 dark:text-ivory-100">Guest Profile & Preferences</h2>
        <p className="text-sm text-slate-500">Keep your identity and suite preferences updated for express check-in.</p>
      </div>

      <form onSubmit={handleSave} className="luxury-card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="luxury-label">First Name</label>
            <input
              required
              value={form.firstName}
              onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Last Name</label>
            <input
              required
              value={form.lastName}
              onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Phone</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Nationality</label>
            <input
              value={form.nationality}
              onChange={(e) => setForm((f) => ({ ...f, nationality: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">ID Document Type</label>
            <select
              value={form.idType}
              onChange={(e) => setForm((f) => ({ ...f, idType: e.target.value }))}
              className="luxury-input"
            >
              <option value="passport">Passport</option>
              <option value="national_id">National ID</option>
              <option value="driver_license">Driver License</option>
            </select>
          </div>
          <div>
            <label className="luxury-label">ID / Passport Number</label>
            <input
              value={form.idNumber}
              onChange={(e) => setForm((f) => ({ ...f, idNumber: e.target.value }))}
              className="luxury-input"
            />
          </div>
        </div>

        <div className="border-t border-ivory-200 pt-4 dark:border-navy-800">
          <h3 className="text-sm font-bold text-navy-900 dark:text-ivory-100">In-Suite Comfort Preferences</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="luxury-label">Bed Preference</label>
              <input
                placeholder="King / Twin"
                value={form.preferences.bedPreference}
                onChange={(e) =>
                  setForm((f) => ({ ...f, preferences: { ...f.preferences, bedPreference: e.target.value } }))
                }
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Pillow Type</label>
              <input
                placeholder="Hypoallergenic / Firm"
                value={form.preferences.pillowType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, preferences: { ...f.preferences, pillowType: e.target.value } }))
                }
                className="luxury-input"
              />
            </div>
            <div>
              <label className="luxury-label">Dietary Notes</label>
              <input
                placeholder="Vegetarian / Nut-free"
                value={form.preferences.dietaryNotes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, preferences: { ...f.preferences, dietaryNotes: e.target.value } }))
                }
                className="luxury-input"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="gold" loading={saving}>Save Profile</Button>
        </div>
      </form>
    </div>
  );
}
