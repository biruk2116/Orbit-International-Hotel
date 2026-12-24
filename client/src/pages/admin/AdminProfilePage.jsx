import { useEffect, useState } from 'react';
import { Camera, Lock, Save } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLE_LABELS } from '../../config/roles';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';

export default function AdminProfilePage() {
  const { user, staff, refreshSession } = useAuth();
  const { addToast } = useSocket();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPw, setSavingPw] = useState(false);

  const [myLogs, setMyLogs] = useState([]);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    if (user?._id) {
      api
        .get(`/admin/audit-logs?actorId=${user._id}&limit=10`)
        .then((res) => setMyLogs(res.data?.data || []))
        .catch(() => {});
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('phone', phone);
      if (avatarFile) fd.append('avatar', avatarFile);
      await api.put('/auth/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshSession();
      setAvatarFile(null);
      addToast({ title: 'Profile Updated', message: 'Administrator details saved.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      addToast({ title: 'Mismatch', message: 'New password and confirmation do not match.', type: 'error' });
      return;
    }
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      addToast({ title: 'Password Updated', message: 'Your administrator credentials were updated.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Password Error', message: err.message, type: 'error' });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Account Governance"
        title="Administrator Profile"
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Identity Summary Card */}
        <div className="luxury-card p-4">
          <div className="flex items-center gap-3.5 border-b border-[var(--border-color)] pb-3.5">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="h-14 w-14 rounded-full object-cover ring-2 ring-[#B8965A]/40" />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#B8965A]/15 text-[18px] font-bold text-[var(--accent-primary)]">
                {user?.name?.charAt(0)?.toUpperCase() || 'A'}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">{user?.name}</p>
              <p className="truncate text-[12px] text-[var(--accent-primary)]">{ROLE_LABELS[user?.role]}</p>
              <div className="mt-1">
                <Badge status={user?.isActive ? 'active' : 'inactive'} />
              </div>
            </div>
          </div>

          <dl className="mt-3 space-y-2 text-[12px]">
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Email</dt>
              <dd className="font-medium text-[var(--text-primary)]">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Department</dt>
              <dd className="font-medium capitalize text-[var(--text-primary)]">
                {staff?.department?.replace('_', ' ') || 'Administration'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Account Created</dt>
              <dd className="text-[var(--text-primary)]">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">Last Login</dt>
              <dd className="text-[var(--text-primary)]">
                {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : '—'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Edit Profile Form */}
        <form onSubmit={handleSaveProfile} className="luxury-card space-y-3 p-4">
          <h3 className="border-b border-[var(--border-color)] pb-2 text-[14px] font-semibold text-[var(--text-primary)]">
            Edit Administrator Details
          </h3>
          <div>
            <label className="luxury-label">Full Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label">Phone Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="luxury-input" />
          </div>
          <div>
            <label className="luxury-label flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5" /> Profile Picture
            </label>
            <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} className="luxury-input" />
          </div>
          <Button type="submit" variant="gold" icon={Save} loading={savingProfile}>
            Save Profile
          </Button>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handleChangePassword} className="luxury-card space-y-3 p-4">
          <h3 className="flex items-center gap-1.5 border-b border-[var(--border-color)] pb-2 text-[14px] font-semibold text-[var(--text-primary)]">
            <Lock className="h-4 w-4 text-[var(--accent-primary)]" /> Change Password
          </h3>
          <div>
            <label className="luxury-label">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Confirm Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              className="luxury-input"
            />
          </div>
          <Button type="submit" variant="primary" loading={savingPw}>
            Update Password
          </Button>
        </form>
      </div>

      {/* Personal Activity */}
      <div className="luxury-card overflow-hidden">
        <div className="border-b border-[var(--border-color)] px-4 py-2.5">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">My Personal Activity</h3>
        </div>
        {myLogs.length === 0 ? (
          <p className="p-5 text-center text-[12px] text-[var(--text-secondary)]">No recent activity for your account.</p>
        ) : (
          <div className="divide-y divide-[var(--border-color)]">
            {myLogs.map((log) => (
              <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                <div>
                  <p className="font-medium text-[var(--text-primary)]">{log.description}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">{log.action} • {log.module}</p>
                </div>
                <span className="text-[11px] text-[var(--text-secondary)]">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
