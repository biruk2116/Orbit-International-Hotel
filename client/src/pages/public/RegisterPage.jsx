import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, Globe } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { BRAND_CONFIG } from '../../config/media';
import BrandMark from '../../components/common/BrandMark';
import Button from '../../components/common/Button';

export default function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useSocket();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    nationality: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      addToast({ title: `Welcome to ${BRAND_CONFIG.name}`, message: 'Your guest account is ready.', type: 'success' });
      navigate('/guest');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-lg items-center px-4 py-12">
      <div className="luxury-card w-full p-8">
        <div className="mb-4">
          <BrandMark />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[var(--text-primary)]">
          Create Your Guest Account
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Reserve suites online, manage bookings, order room service, and track invoices at {BRAND_CONFIG.name}.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-400/50 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="luxury-label">Full Name</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Sophia Laurent"
                className="luxury-input h-10 pl-9"
              />
            </div>
          </div>

          <div>
            <label className="luxury-label">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="sophia@example.com"
                className="luxury-input h-10 pl-9"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Phone Number</label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  required
                  minLength={6}
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+1 415 555 0192"
                  className="luxury-input h-10 pl-9"
                />
              </div>
            </div>
            <div>
              <label className="luxury-label">Nationality</label>
              <div className="relative">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  value={form.nationality}
                  onChange={(e) => setForm((f) => ({ ...f, nationality: e.target.value }))}
                  placeholder="France"
                  className="luxury-input h-10 pl-9"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="luxury-label">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Minimum 6 characters"
                className="luxury-input h-10 pl-9"
              />
            </div>
          </div>

          <Button type="submit" variant="gold" size="lg" loading={loading} className="w-full">
            Register &amp; Continue
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
