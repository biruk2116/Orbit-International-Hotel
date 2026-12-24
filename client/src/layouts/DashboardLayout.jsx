import { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ChevronDown, Clock, LogOut, Menu, Plus, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getNavGroupsForRole, ROLE_LABELS, ROLES } from '../config/roles';
import { BRAND_CONFIG } from '../config/media';
import ThemeToggle from '../components/common/ThemeToggle';
import RoleBriefBanner from '../components/common/RoleBriefBanner';
import CollapsibleSidebar from '../components/layout/CollapsibleSidebar';

const SIDEBAR_STORAGE_KEY = 'orbit_sidebar_collapsed';

export default function DashboardLayout({ mode = 'portal' }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();

  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const navigate = useNavigate();

  const isAdminMode = mode === 'admin' || (user?.role === ROLES.SUPER_ADMIN && mode === 'admin');
  const navGroups = getNavGroupsForRole(mode, user?.role);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const handleToggleDesktopSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      return next;
    });
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell flex min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] transition-colors duration-300">
      <CollapsibleSidebar
        navGroups={navGroups}
        mode={mode}
        user={user}
        collapsed={collapsed}
        onToggleCollapse={handleToggleDesktopSidebar}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-card)]/95 px-4 backdrop-blur-md transition-colors duration-300 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Admin Header Hamburger Toggle */}
            {isAdminMode && (
              <button
                type="button"
                onClick={handleToggleDesktopSidebar}
                className="hidden h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] lg:inline-flex"
                aria-label="Toggle sidebar"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}

            {isAdminMode ? (
              <div className="min-w-0">
                <h1 className="truncate text-[14.5px] font-semibold leading-tight text-[var(--text-primary)]">
                  Super Admin Console
                </h1>
                <p className="hidden truncate text-[11px] leading-tight text-[var(--text-secondary)] sm:block">
                  System administration and hotel management overview.
                </p>
              </div>
            ) : (
              <div className="flex min-w-0 items-center gap-2">
                <span className="hidden rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)] sm:inline-block">
                  {ROLE_LABELS[user?.role] || 'Portal'}
                </span>
                <h1 className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                  {BRAND_CONFIG.name}
                </h1>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Live Date & Time */}
            {isAdminMode && (
              <div className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 text-[11.5px] text-[var(--text-secondary)] xl:flex">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>
                  {clock.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} •{' '}
                  {clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}

            {/* Quick Actions Menu for Super Admin */}
            {isAdminMode && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setQuickOpen((o) => !o)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 text-[12px] font-semibold text-[#101114] transition hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Quick Actions</span>
                  <ChevronDown className="h-3 w-3" />
                </button>
                {quickOpen && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setQuickOpen(false)} />
                    <div className="absolute right-0 z-40 mt-1.5 w-48 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-1 shadow-luxury-lg">
                      {[
                        { label: 'Add Staff Account', to: '/admin/staff' },
                        { label: 'Roles & Permissions', to: '/admin/roles' },
                        { label: 'Hotel Information', to: '/admin/hotel-info' },
                        { label: 'System Settings', to: '/admin/settings' },
                        { label: 'Audit Logs', to: '/admin/audit-logs' },
                        { label: 'System Health', to: '/admin/health' },
                      ].map((item) => (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            setQuickOpen(false);
                            navigate(item.to);
                          }}
                          className="block w-full rounded-md px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <ThemeToggle className="h-8 w-8" />

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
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
                <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-luxury-lg">
                  <div className="flex items-center justify-between border-b border-[var(--border-color)] px-3.5 py-2.5">
                    <span className="text-[12px] font-semibold text-[var(--text-primary)]">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" /> Read all
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 divide-y divide-[var(--border-color)] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[12px] text-[var(--text-secondary)]">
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
                          className={`cursor-pointer px-3.5 py-2.5 transition hover:bg-[var(--bg-secondary)] ${
                            !n.isRead ? 'bg-[#B8965A]/10 dark:bg-[#D4AF72]/15' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {isAdminMode && (
              <Link
                to="/admin/profile"
                className="hidden h-8 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2 text-[12px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] sm:inline-flex"
                title="Administrator Profile"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#B8965A]/15 text-[10px] font-bold text-[var(--accent-primary)]">
                  {user?.name?.charAt(0)?.toUpperCase() || <User className="h-3 w-3" />}
                </span>
                <span className="hidden max-w-[110px] truncate md:inline">{user?.name}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5">
          {!isAdminMode && <RoleBriefBanner role={mode === 'guest' ? ROLES.GUEST : user?.role} />}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
