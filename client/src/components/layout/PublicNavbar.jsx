import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRouteForRole, ROLE_LABELS } from '../../config/roles';
import BrandMark from '../common/BrandMark';
import ThemeToggle from '../common/ThemeToggle';

export const HOME_NAV_LINKS = [
  { label: 'Our Story', id: 'story', href: '/#story' },
  { label: 'Rooms', id: 'rooms', href: '/#rooms' },
  { label: 'Dining', id: 'menu', href: '/#menu' },
  { label: 'Gallery', id: 'gallery', href: '/#gallery' },
  { label: 'Contact', id: 'contact', href: '/#contact' },
];

export const scrollToSectionById = (sectionId) => {
  if (typeof document === 'undefined') return false;
  const el = document.getElementById(sectionId);
  if (!el) return false;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
  return true;
};

export default function PublicNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isTransparent = isHome && !scrolled && !mobileOpen;

  // Detect scroll for navbar background transition
  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0);
      setScrolled(y > 24);
      if (y < 140 && location.pathname === '/') {
        setActiveSection('');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  // IntersectionObserver to detect active visible section on HomePage
  useEffect(() => {
    if (!isHome || typeof IntersectionObserver === 'undefined') {
      setActiveSection('');
      return undefined;
    }

    const sectionIds = HOME_NAV_LINKS.map((l) => l.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (elements.length === 0) return undefined;

    const visibleRatios = {};
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibleRatios[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
        });

        let bestId = '';
        let bestScore = 0;
        for (const id of sectionIds) {
          if ((visibleRatios[id] || 0) > bestScore) {
            bestScore = visibleRatios[id];
            bestId = id;
          }
        }
        if (bestId) {
          setActiveSection(bestId);
        }
      },
      {
        rootMargin: '-90px 0px -45% 0px',
        threshold: [0.05, 0.2, 0.45, 0.7],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHome]);

  const handleSectionLinkClick = (e, item) => {
    e.preventDefault();
    setMobileOpen(false);

    if (isHome) {
      setActiveSection(item.id);
      scrollToSectionById(item.id);
      window.history.replaceState(null, '', `/#${item.id}`);
    } else {
      navigate(`/#${item.id}`);
    }
  };

  const handleBrandClick = (e) => {
    setMobileOpen(false);
    if (isHome) {
      e.preventDefault();
      const prefersReducedMotion =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      window.history.replaceState(null, '', '/');
      setActiveSection('');
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header
      className={`${
        isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'
      } z-40 transition-all duration-300 ${
        isTransparent
          ? 'border-b border-white/10 bg-gradient-to-b from-[#101114]/65 to-transparent text-white'
          : 'border-b border-[var(--border-color)] bg-[var(--bg-main)]/95 text-[var(--text-primary)] shadow-luxury backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={handleBrandClick}
          className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-lg"
          aria-label="Orbit International Hotel Home"
        >
          <BrandMark tone={isTransparent ? 'light' : 'auto'} />
        </Link>

        {/* Desktop Right Navigation + Theme Toggle + Book Now */}
        <div className="hidden items-center gap-6 lg:flex">
          <nav className="flex items-center gap-6" aria-label="Primary Navigation">
            {HOME_NAV_LINKS.map((item) => {
              const isActive = isHome
                ? activeSection === item.id
                : (location.pathname === '/rooms' && item.id === 'rooms') ||
                  (location.pathname === '/dining' && item.id === 'menu');

              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSectionLinkClick(e, item)}
                  className={`group relative py-1.5 text-[14px] xl:text-[15px] font-medium tracking-wide transition-colors duration-300 ${
                    isActive
                      ? isTransparent
                        ? 'text-[#D4AF72]'
                        : 'text-[var(--accent-primary)]'
                      : isTransparent
                      ? 'text-white/90 hover:text-[#D4AF72]'
                      : 'text-[var(--text-primary)] hover:text-[var(--accent-primary)]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left rounded-full bg-[var(--accent-primary)] transition-transform duration-300 ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 border-l border-white/15 pl-4 dark:border-[var(--border-color)]">
            <ThemeToggle transparent={isTransparent} />

            {isAuthenticated ? (
              <>
                <Link
                  to={getDefaultRouteForRole(user.role)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-[14px] font-semibold text-[#101114] transition-colors duration-300 hover:bg-[var(--accent-hover)]"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>{user.role === 'guest' ? 'My Stay' : ROLE_LABELS[user.role]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className={`rounded-lg p-2 transition ${
                    isTransparent
                      ? 'text-white/80 hover:bg-white/10 hover:text-rose-300'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-rose-500'
                  }`}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`rounded-lg px-3 py-2 text-[14px] font-medium transition ${
                    isTransparent
                      ? 'text-white/90 hover:bg-white/10'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
                  }`}
                >
                  Sign In
                </Link>
                <Link
                  to="/rooms"
                  className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-[14px] xl:text-[15px] font-semibold text-[#101114] shadow-sm transition-all duration-300 hover:bg-[var(--accent-hover)]"
                >
                  Book Now
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Tablet/Mobile Right Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle transparent={isTransparent} />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className={`rounded-lg p-2 transition ${
              isTransparent ? 'text-white' : 'text-[var(--text-primary)]'
            }`}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-4 text-[var(--text-primary)] transition-colors duration-300 lg:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile Navigation">
            {HOME_NAV_LINKS.map((item) => {
              const isActive = isHome && activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSectionLinkClick(e, item)}
                  className={`rounded-lg px-3.5 py-2.5 text-[16px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-secondary)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-4">
            {isAuthenticated ? (
              <>
                <Link
                  to={getDefaultRouteForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-[14px] font-semibold text-[#101114]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Open Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-[var(--border-color)] px-4 py-2.5 text-[14px] font-medium text-[var(--text-primary)]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-[var(--border-color)] px-4 py-2.5 text-center text-[14px] font-medium text-[var(--text-primary)]"
                >
                  Sign In
                </Link>
                <Link
                  to="/rooms"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-center text-[14px] font-semibold text-[#101114]"
                >
                  Book Now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
