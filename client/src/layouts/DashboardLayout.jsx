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
  const { isDark, toggleTheme } = useTheme();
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
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      <div className="flex h-16 items-center justify-between border-b border-navy-800 px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <img src={BRAND_CONFIG.logos.emblemLight} alt={BRAND_CONFIG.name} className="h-8 w-8 object-contain" />
          <div>
            <p className="font-serif text-base font-semibold tracking-wide text-gold-300">{BRAND_CONFIG.shortName}</p>
            <p className="-mt-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-slate-300">
              {user?.role === ROLES.GUEST ? 'Guest Suite' : 'Operations'}
            </p>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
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
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gold-500 text-navy-950 shadow-sm font-semibold'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-navy-800 p-4">
        <Link
          to="/"
          className="mb-3 flex items-center justify-between rounded-lg border border-navy-700 bg-navy-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-gold-500/50 hover:text-white"
        >
          <span>Public Hotel Site</span>
          <ExternalLink className="h-3.5 w-3.5 text-gold-400" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-500/20 text-xs font-bold text-gold-300">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-gold-400">{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivory-100 text-navy-900 dark:bg-navy-950 dark:text-ivory-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-navy-950/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ivory-300 bg-white/90 px-4 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-ivory-200 dark:text-slate-300 dark:hover:bg-navy-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-400">
                {ROLE_LABELS[user?.role] || 'Portal'}
              </span>
              <h1 className="text-sm font-bold text-navy-900 dark:text-ivory-100 sm:text-base">
                Orbit International Hotel
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-600 transition hover:bg-ivory-200 dark:text-slate-300 dark:hover:bg-navy-800"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg p-2 text-slate-600 transition hover:bg-ivory-200 dark:text-slate-300 dark:hover:bg-navy-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-navy-950">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-ivory-300 bg-white shadow-luxury-lg dark:border-navy-700 dark:bg-navy-900 sm:w-96">
                  <div className="flex items-center justify-between border-b border-ivory-200 px-4 py-3 dark:border-navy-800">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy-900 dark:text-ivory-100">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-gold-600 hover:underline dark:text-gold-400"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-ivory-200 overflow-y-auto dark:divide-navy-800">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-500">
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
                          className={`cursor-pointer px-4 py-3 transition hover:bg-ivory-100 dark:hover:bg-navy-800 ${
                            !n.isRead ? 'bg-gold-500/5' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-navy-900 dark:text-ivory-100">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-500" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-ivory-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-ivory-200 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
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
