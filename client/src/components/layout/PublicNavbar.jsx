import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sun, Moon, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getDefaultRouteForRole, ROLE_LABELS } from '../../config/roles';
import BrandMark from '../common/BrandMark';

const NAV_LINKS = [
  { label: 'Home', to: '/', sectionId: 'section-home' },
  { label: 'Rooms & Suites', to: '/rooms', sectionId: 'section-rooms' },
  { label: 'Dining', to: '/dining', sectionId: 'section-dining' },
  { label: 'Amenities', to: '/amenities', sectionId: null },
  { label: 'Reviews', to: '/reviews', sectionId: 'section-reviews' },
];

export default function PublicNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('section-home');
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isTransparent = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0);
      setScrolled(y > 24);

      if (location.pathname === '/') {
        const probeY = y + 180;
        const sections = ['section-reviews', 'section-dining', 'section-rooms', 'section-home'];
        for (const id of sections) {
          const el = document.getElementById(id);
          if (el && probeY >= el.offsetTop) {
            setActiveSection(id);
            return;
          }
        }
        setActiveSection('section-home');
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleNavClick = (e, item) => {
    setMobileOpen(false);
    if (isHome && item.to === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`${
        isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'
      } z-40 transition-all duration-500 ease-in-out ${
        isTransparent
          ? 'border-b border-white/10 bg-gradient-to-b from-navy-950/65 to-transparent text-white'
          : 'border-b border-ivory-300/80 bg-ivory-100/95 text-navy-900 shadow-luxury backdrop-blur-md dark:border-navy-800 dark:bg-navy-950/95 dark:text-ivory-100'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" onClick={(e) => handleNavClick(e, { to: '/' })} className="shrink-0" aria-label="Orbit International Hotel Home">
          <BrandMark tone={isTransparent ? 'light' : 'auto'} />
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={(e) => handleNavClick(e, item)}
              className={({ isActive }) => {
                const highlighted = isHome
                  ? item.sectionId === activeSection
                  : isActive;

                return `relative py-1 text-sm font-medium tracking-wide transition-colors duration-300 ${
                  highlighted
                    ? isTransparent
                      ? 'text-gold-300'
                      : 'text-gold-600 dark:text-gold-400'
                    : isTransparent
                    ? 'text-white/90 hover:text-gold-300'
                    : 'text-slate-700 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
                }`;
              }}
            >
              {({ isActive }) => {
                const highlighted = isHome
                  ? item.sectionId === activeSection
                  : isActive;
                return (
                  <>
                    <span>{item.label}</span>
                    <span
                      className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-gold-400 transition-all duration-300 ${
                        highlighted ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                      }`}
                    />
                  </>
                );
              }}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <button
            onClick={toggleTheme}
            className={`rounded-lg p-2 transition ${
              isTransparent
                ? 'text-white/85 hover:bg-white/10 hover:text-gold-300'
                : 'text-slate-600 hover:bg-ivory-200 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white'
            }`}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <>
              <Link
                to={getDefaultRouteForRole(user.role)}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-navy-800 dark:bg-gold-500 dark:text-navy-950 dark:hover:bg-gold-400"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>{user.role === 'guest' ? 'My Stay' : `${ROLE_LABELS[user.role]} Portal`}</span>
              </Link>
              <button
                onClick={handleLogout}
                className={`rounded-lg p-2 transition ${
                  isTransparent
                    ? 'text-white/80 hover:bg-white/10 hover:text-rose-300'
                    : 'text-slate-500 hover:bg-ivory-200 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-navy-800'
                }`}
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isTransparent
                    ? 'text-white/90 hover:bg-white/10 hover:text-white'
                    : 'text-navy-900 hover:bg-ivory-200 dark:text-ivory-100 dark:hover:bg-navy-800'
                }`}
              >
                Sign In
              </Link>
              <Link
                to="/rooms"
                className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 shadow-sm transition hover:bg-gold-400"
              >
                Book Now
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((o) => !o)}
          className={`rounded-lg p-2 md:hidden ${
            isTransparent ? 'text-white' : 'text-navy-900 dark:text-ivory-100'
          }`}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-ivory-200 bg-white px-4 py-4 text-navy-900 dark:border-navy-800 dark:bg-navy-900 dark:text-ivory-100 md:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={(e) => handleNavClick(e, item)}
                className={({ isActive }) => {
                  const highlighted = isHome ? item.sectionId === activeSection : isActive;
                  return `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    highlighted
                      ? 'bg-ivory-200 text-gold-700 dark:bg-navy-800 dark:text-gold-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`;
                }}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-2 flex items-center justify-between border-t border-ivory-200 pt-3 dark:border-navy-800">
              <button
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </button>
              {isAuthenticated ? (
                <Link
                  to={getDefaultRouteForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
                >
                  Open Dashboard
                </Link>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-ivory-300 px-3 py-2 text-xs font-semibold dark:border-navy-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/rooms"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-gold-500 px-4 py-2 text-xs font-semibold text-navy-950"
                  >
                    Book Now
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
