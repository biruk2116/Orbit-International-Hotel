import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ConciergeBell,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { getDefaultRouteForRole } from '../../config/roles';
import { BRAND_CONFIG, HOTEL_GALLERY_IMAGES } from '../../config/media';
import BrandMark from '../../components/common/BrandMark';
import Button from '../../components/common/Button';

const DEMO_ACCOUNTS = [
  {
    label: 'Super Admin',
    email: 'superadmin@orbithotel.com',
    description: 'System governance, RBAC & audit logs',
    icon: ShieldCheck,
  },
  {
    label: 'Hotel Manager',
    email: 'manager@orbithotel.com',
    description: 'Operations, staff, rooms & analytics',
    icon: Building2,
  },
  {
    label: 'Receptionist',
    email: 'reception@orbithotel.com',
    description: 'Check-in/out, walk-ins & guest billing',
    icon: ConciergeBell,
  },
  {
    label: 'Housekeeping',
    email: 'housekeeping@orbithotel.com',
    description: 'Cleaning workflow & maintenance reports',
    icon: Sparkles,
  },
  {
    label: 'Restaurant Staff',
    email: 'restaurant@orbithotel.com',
    description: 'Culinary menu & room-service queue',
    icon: UtensilsCrossed,
  },
  {
    label: 'Guest Account',
    email: 'guest@orbithotel.com',
    description: 'Bookings, dining orders & concierge',
    icon: User,
  },
];

const isDemoEnabled = import.meta.env.VITE_ENABLE_DEMO_LOGIN !== 'false';

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeDemoEmail, setActiveDemoEmail] = useState('');

  const performLogin = async (loginEmail, loginPass) => {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const data = await login(loginEmail, loginPass);
      addToast({ title: 'Welcome back', message: `Signed in as ${data.user.name}`, type: 'success' });
      const redirectTo = location.state?.from || getDefaultRouteForRole(data.user.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
      setActiveDemoEmail('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setActiveDemoEmail('');
    performLogin(email, password);
  };

  const handleDemoCardClick = (account) => {
    if (loading) return;
    setEmail(account.email);
    setPassword('Orbit@2026');
    setActiveDemoEmail(account.email);
    performLogin(account.email, 'Orbit@2026');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="luxury-card grid w-full overflow-hidden lg:grid-cols-12">
        {/* Left Visual */}
        <div className="relative hidden flex-col justify-between bg-[#101114] p-10 text-white lg:col-span-5 lg:flex">
          <img
            src={HOTEL_GALLERY_IMAGES.exterior}
            alt={BRAND_CONFIG.name}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/65 to-[#101114]/80" />
          <div className="relative">
            <BrandMark tone="light" variant="stacked" size="md" />
            <h2 className="mt-6 font-serif text-3xl font-semibold leading-tight text-[#FAF9F6]">
              {BRAND_CONFIG.name}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A8AFBC]">
              Sign in with your guest credentials to manage bookings and dining orders, or access your staff operational console.
            </p>
          </div>
          <div className="relative border-t border-white/15 pt-4 text-xs text-[#A8AFBC]">
            Role-based access protected with JWT &amp; real-time Socket.IO alerts.
          </div>
        </div>

        {/* Right Form & Quick Demo Sign-In */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <h1 className="font-serif text-3xl font-semibold text-[var(--text-primary)]">Sign In</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Access your {BRAND_CONFIG.name} account
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-400/50 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="luxury-label">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@orbithotel.com"
                  className="luxury-input h-10 pl-9"
                />
              </div>
            </div>
            <div>
              <label htmlFor="login-password" className="luxury-label">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="luxury-input h-10 pl-9"
                />
              </div>
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading && !activeDemoEmail}
              disabled={loading}
              className="w-full"
            >
              Sign In
            </Button>
          </form>

          {/* Quick Demo Sign-In */}
          {isDemoEnabled && (
            <div className="mt-8 border-t border-[var(--border-color)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-sans text-sm font-semibold tracking-wide text-[var(--text-primary)]">
                  Quick Demo Sign-In
                </h2>
                <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  Password: <code className="font-semibold text-[var(--accent-primary)]">Orbit@2026</code>
                </span>
              </div>

              <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  const isSigningInThis = loading && activeDemoEmail === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoCardClick(acc)}
                      className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                        isSigningInThis
                          ? 'border-[var(--accent-primary)] bg-[#B8965A]/10 ring-1 ring-[var(--accent-primary)] dark:bg-[#D4AF72]/15'
                          : 'border-[var(--border-color)] bg-[var(--bg-secondary)] hover:-translate-y-0.5 hover:border-[var(--accent-primary)] hover:bg-[var(--bg-card)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--accent-primary)] transition-colors group-hover:border-[var(--accent-primary)]">
                          {isSigningInThis ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Icon className="h-4 w-4" />
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-[var(--accent-primary)] opacity-0 transition-opacity group-hover:opacity-100">
                          {isSigningInThis ? 'Signing in...' : 'Sign in →'}
                        </span>
                      </div>
                      <div className="mt-2.5">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {acc.label}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {acc.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
            New guest?{' '}
            <Link to="/register" className="font-semibold text-[var(--accent-primary)] hover:underline">
              Create a Guest Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
