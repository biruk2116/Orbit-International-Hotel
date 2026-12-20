import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ConciergeBell,
  CalendarCheck,
  BedDouble,
  Sparkles,
  Wrench,
  UtensilsCrossed,
  CreditCard,
  BellRing,
  Users,
  UserCog,
  BarChart3,
  Star,
  ShieldCheck,
  User,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ExternalLink,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import { GUEST_NAV_ITEMS, PORTAL_NAV_ITEMS, ROLE_LABELS, ROLES } from '../config/roles';
import { BRAND_CONFIG } from '../config/media';
import ThemeToggle from '../components/common/ThemeToggle';

const ICON_MAP = {
  LayoutDashboard,
  ConciergeBell,
  CalendarCheck,
  BedDouble,
  Sparkles,
  Wrench,
  UtensilsCrossed,
  CreditCard,
  BellRing,
  Users,
  UserCog,
  BarChart3,
  Star,
  ShieldCheck,
  User,
};

export default function DashboardLayout({ mode = 'portal' }) {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const navItems =
    mode === 'guest'
      ? GUEST_NAV_ITEMS
      : PORTAL_NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col border-r border-[var(--border-color)] bg-[#181A20] text-[#A8AFBC] dark:bg-[#181A20]">
      <div className="flex h-16 items-center justify-between border-b border-[#30343D] px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <img src={BRAND_CONFIG.logos.emblemLight} alt={BRAND_CONFIG.name} className="h-8 w-8 object-contain" />
          <div>
            <p className="font-serif text-base font-semibold tracking-wide text-[#D4AF72]">{BRAND_CONFIG.shortName}</p>
            <p className="-mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#F5F5F5]/80">
              {user?.role === ROLES.GUEST ? 'Guest Suite' : 'Operations'}
            </p>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-[#A8AFBC] hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#D4AF72] text-[#101114] shadow-sm font-semibold'
                    : 'text-[#A8AFBC] hover:bg-[#20232B] hover:text-[#F5F5F5]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-[#30343D] p-4">
        <Link
          to="/"
          className="mb-3 flex items-center justify-between rounded-lg border border-[#30343D] bg-[#20232B] px-3 py-2 text-xs font-medium text-[#F5F5F5] transition hover:border-[#D4AF72]"
        >
          <span>Public Hotel Site</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#D4AF72]" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D4AF72]/20 text-xs font-bold text-[#D4AF72]">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F5F5F5]">{user?.name}</p>
            <p className="truncate text-[11px] text-[#D4AF72]">{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] transition-colors duration-300">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#101114]/70" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-card)]/95 px-4 backdrop-blur-md transition-colors duration-300 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
                {ROLE_LABELS[user?.role] || 'Portal'}
              </span>
              <h1 className="font-serif text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                {BRAND_CONFIG.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-[#101114]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-luxury-lg sm:w-96">
                  <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-[var(--border-color)] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <div
                          key={n._id}
                          onClick={() => {
                            if (!n.isRead) markAsRead(n._id);
                            if (n.link) {
                              setNotifOpen(false);
                              navigate(n.link);
                            }
                          }}
                          className={`cursor-pointer px-4 py-3 transition hover:bg-[var(--bg-secondary)] ${
                            !n.isRead ? 'bg-[var(--accent-primary)]/10' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[var(--text-primary)]">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
