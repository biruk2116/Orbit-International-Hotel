import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { getDefaultRouteForRole } from '../../config/roles';
import { BRAND_CONFIG, HOTEL_GALLERY_IMAGES } from '../../config/media';
import BrandMark from '../../components/common/BrandMark';
import Button from '../../components/common/Button';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@orbithotel.com' },
  { label: 'Hotel Manager', email: 'manager@orbithotel.com' },
  { label: 'Receptionist', email: 'reception@orbithotel.com' },
  { label: 'Housekeeping', email: 'housekeeping@orbithotel.com' },
  { label: 'Restaurant Staff', email: 'restaurant@orbithotel.com' },
  { label: 'Guest Account', email: 'guest@orbithotel.com' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail, loginPass) => {
    setError('');
    setLoading(true);
    try {
      const data = await login(loginEmail, loginPass);
      addToast({ title: 'Welcome back', message: `Signed in as ${data.user.name}`, type: 'success' });
      const redirectTo = location.state?.from || getDefaultRouteForRole(data.user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full overflow-hidden rounded-2xl border border-ivory-300 bg-white shadow-luxury-lg dark:border-navy-800 dark:bg-navy-900 lg:grid-cols-2">
        {/* Left Visual */}
        <div className="relative hidden flex-col justify-between bg-navy-950 p-10 text-white lg:flex">
          <img
            src={HOTEL_GALLERY_IMAGES.exterior}
            alt={BRAND_CONFIG.name}
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/60 to-navy-950/75" />
          <div className="relative">
            <BrandMark tone="light" variant="stacked" size="md" />
            <h2 className="mt-6 font-serif text-3xl font-semibold leading-tight text-ivory-100">
              {BRAND_CONFIG.name}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in with your guest credentials to manage bookings and dining orders, or access your staff operational console.
            </p>
          </div>
          <div className="relative text-xs text-slate-300">
            Role-based access protected with JWT & real-time Socket.IO alerts.
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8 sm:p-10">
          <h1 className="font-serif text-3xl font-semibold text-navy-900 dark:text-ivory-100">Sign In</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Access your {BRAND_CONFIG.name} account
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="luxury-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@orbithotel.com"
                  className="luxury-input pl-9"
                />
              </div>
            </div>
            <div>
              <label className="luxury-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="luxury-input pl-9"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>

          {/* Quick Role Access */}
          <div className="mt-7 border-t border-ivory-200 pt-5 dark:border-navy-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quick Demo Sign-In (Password: Orbit@2026)
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Orbit@2026');
                    performLogin(acc.email, 'Orbit@2026');
                  }}
                  className="rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 py-2 text-left text-xs font-semibold text-navy-900 transition hover:border-gold-500 hover:bg-gold-500/10 dark:border-navy-700 dark:bg-navy-800 dark:text-ivory-100"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New guest?{' '}
            <Link to="/register" className="font-semibold text-gold-600 hover:underline dark:text-gold-400">
              Create a Guest Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
