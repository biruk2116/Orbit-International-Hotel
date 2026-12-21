import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  BellRing,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Code2,
  ConciergeBell,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MoreVertical,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  UserCog,
  Users,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/media';
import { ROLE_LABELS, ROLES } from '../../config/roles';
import { useTheme } from '../../context/ThemeContext';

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
  Settings,
  User,
};

function SidebarInner({
  navGroups = [],
  user,
  collapsed,
  isMobile = false,
  onToggleCollapse,
  onCloseMobile,
  onLogout,
}) {
  const { isDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [tooltip, setTooltip] = useState(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  // Determine which accordion group owns the current route so it auto-opens cleanly
  const findActiveGroupId = () => {
    for (const group of navGroups) {
      for (const item of group.items) {
        if (
          item.children?.some(
            (child) =>
              location.pathname === child.to ||
              location.pathname.startsWith(`${child.to}/`)
          )
        ) {
          return item.id;
        }
      }
    }
    return null;
  };

  const [openGroups, setOpenGroups] = useState(() => {
    const activeId = findActiveGroupId();
    return activeId ? { [activeId]: true } : {};
  });

  useEffect(() => {
    const activeId = findActiveGroupId();
    if (activeId) {
      setOpenGroups((prev) => (prev[activeId] ? prev : { ...prev, [activeId]: true }));
    }
  }, [location.pathname]);

  const showLabels = isMobile || !collapsed;

  const toggleGroup = (item) => {
    if (!showLabels) {
      // In collapsed rail, clicking an accordion icon jumps directly to its primary child
      const target = item.children?.[0]?.to;
      if (target) {
        navigate(target);
        setOpenGroups((prev) => ({ ...prev, [item.id]: true }));
      }
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
  };

  const handleEnter = (e, label) => {
    if (showLabels) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ label, top: rect.top + rect.height / 2 });
  };

  const handleLeave = () => {
    if (tooltip) setTooltip(null);
  };

  const emblemSrc = isDark ? BRAND_CONFIG.logos.emblemLight : BRAND_CONFIG.logos.emblem;

  return (
    <div className="relative flex h-full flex-col border-r border-[#E5E7EB] bg-[#FFFFFF] text-[#64748B] transition-colors duration-300 dark:border-[#30343D] dark:bg-[#181A20] dark:text-[#A8AFBC]">
      {/* Floating Edge Collapse/Expand Pill (<>) — Desktop Only */}
      {!isMobile && onToggleCollapse && (
        <button
          type="button"
          onClick={() => {
            setTooltip(null);
            onToggleCollapse();
          }}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-[56px] z-30 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#FFFFFF] text-[#64748B] shadow-sm transition hover:border-[#B8965A] hover:text-[#1A1A1A] dark:border-[#30343D] dark:bg-[#20232B] dark:text-[#A8AFBC] dark:hover:border-[#D4AF72] dark:hover:text-[#F5F5F5]"
        >
          <Code2 className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Top Header Strip (Slightly Distinct Tone in Dark Mode, Clean White in Light Mode) */}
      <div
        className={`relative flex h-14 shrink-0 items-center border-b border-[#E5E7EB] bg-[#FFFFFF] dark:border-[#30343D] dark:bg-[#20232B] ${
          showLabels ? 'justify-between px-3.5' : 'justify-center px-2'
        }`}
      >
        <Link
          to="/"
          title={showLabels ? undefined : `${BRAND_CONFIG.name} — Home`}
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <img
            src={emblemSrc}
            alt={BRAND_CONFIG.name}
            className="h-7 w-7 shrink-0 object-contain"
          />
          {showLabels && (
            <div className="min-w-0 leading-none">
              <p className="brand-serif truncate text-[22px] font-semibold leading-none tracking-wide text-[#1A1A1A] dark:text-[#F5F5F5]">
                {BRAND_CONFIG.shortName}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[#64748B] dark:text-[#A8AFBC]">
                {user?.role === ROLES.GUEST ? 'Guest Suite' : 'Operations'}
              </p>
            </div>
          )}
        </Link>

        {showLabels && !isMobile && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setHeaderMenuOpen((open) => !open)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F3F1EC] hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A] dark:hover:text-[#F5F5F5]"
              aria-label="Sidebar quick actions"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {headerMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setHeaderMenuOpen(false)}
                />
                <div className="absolute right-0 top-8 z-30 w-44 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-1 shadow-lg dark:border-[#30343D] dark:bg-[#20232B]">
                  <Link
                    to="/"
                    onClick={() => setHeaderMenuOpen(false)}
                    className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] transition hover:bg-[#F3F1EC] dark:text-[#F5F5F5] dark:hover:bg-[#2B2F3A]"
                  >
                    <span>Public Hotel Site</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#B8965A] dark:text-[#D4AF72]" />
                  </Link>
                  {onToggleCollapse && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        onToggleCollapse();
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12px] font-medium text-[#64748B] transition hover:bg-[#F3F1EC] hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A] dark:hover:text-[#F5F5F5]"
                    >
                      <span>{collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}</span>
                      <Code2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12px] font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <span>Sign Out</span>
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-[#64748B] hover:bg-[#F3F1EC] hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A] dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3">
        <nav className="space-y-4" aria-label="Dashboard Navigation">
          {navGroups.map((group) => (
            <div key={group.section}>
              <p
                className={`mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]/80 dark:text-[#7D8596] ${
                  showLabels ? 'px-2.5 text-left' : 'px-0 text-center text-[9.5px]'
                }`}
              >
                {group.section}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] || LayoutDashboard;

                  // Accordion Group Item
                  if (item.children && item.children.length > 0) {
                    const hasActiveChild = item.children.some(
                      (child) =>
                        location.pathname === child.to ||
                        location.pathname.startsWith(`${child.to}/`)
                    );
                    const isOpen = !!openGroups[item.id];

                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(item)}
                          onMouseEnter={(e) => handleEnter(e, item.label)}
                          onMouseLeave={handleLeave}
                          aria-expanded={showLabels ? isOpen : undefined}
                          aria-label={item.label}
                          className={`flex h-[34px] w-full items-center rounded-lg transition-colors duration-200 ${
                            showLabels ? 'justify-between px-2.5' : 'justify-center px-0'
                          } ${
                            isOpen || hasActiveChild
                              ? 'bg-[#F3F1EC] font-semibold text-[#1A1A1A] dark:bg-[#2B2F3A] dark:text-[#F5F5F5]'
                              : 'text-[#64748B] hover:bg-[#F3F1EC]/70 hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A]/60 dark:hover:text-[#F5F5F5]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className="h-[17px] w-[17px] shrink-0" />
                            {showLabels && (
                              <span className="truncate text-[12px]">{item.label}</span>
                            )}
                          </span>
                          {showLabels &&
                            (isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
                            ))}
                        </button>

                        {/* Submenu Tree Connector */}
                        {showLabels && isOpen && (
                          <div className="ml-[18px] mt-1 space-y-0.5 border-l border-[#E5E7EB] pl-3 dark:border-[#30343D]">
                            {item.children.map((child) => (
                              <NavLink
                                key={child.to}
                                to={child.to}
                                onClick={isMobile ? onCloseMobile : undefined}
                                className={({ isActive }) =>
                                  `flex h-[31px] items-center rounded-lg px-2.5 text-[12px] transition-colors duration-200 ${
                                    isActive
                                      ? 'bg-[#F3F1EC] font-semibold text-[#1A1A1A] dark:bg-[#2B2F3A] dark:text-[#F5F5F5]'
                                      : 'font-medium text-[#64748B] hover:bg-[#F3F1EC]/60 hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A]/50 dark:hover:text-[#F5F5F5]'
                                  }`
                                }
                              >
                                <span className="truncate">{child.label}</span>
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Single Direct Route Item
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.exact}
                      onClick={isMobile ? onCloseMobile : undefined}
                      onMouseEnter={(e) => handleEnter(e, item.label)}
                      onMouseLeave={handleLeave}
                      aria-label={item.label}
                      className={({ isActive }) =>
                        `flex h-[34px] items-center rounded-lg transition-colors duration-200 ${
                          showLabels ? 'gap-2.5 px-2.5' : 'justify-center px-0'
                        } ${
                          isActive
                            ? 'bg-[#F3F1EC] font-semibold text-[#1A1A1A] dark:bg-[#2B2F3A] dark:text-[#F5F5F5]'
                            : 'font-medium text-[#64748B] hover:bg-[#F3F1EC]/70 hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A]/60 dark:hover:text-[#F5F5F5]'
                        }`
                      }
                    >
                      <Icon className="h-[17px] w-[17px] shrink-0" />
                      {showLabels && (
                        <span className="truncate text-[12px]">{item.label}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Compact Profile + Sign Out Footer */}
      <div className="border-t border-[#E5E7EB] p-2.5 dark:border-[#30343D]">
        {showLabels ? (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B8965A]/15 text-[11px] font-bold text-[#B8965A] dark:bg-[#D4AF72]/20 dark:text-[#D4AF72]">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] leading-tight text-[#B8965A] dark:text-[#D4AF72]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-md p-1.5 text-[#64748B] transition hover:bg-[#F3F1EC] hover:text-rose-600 dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A] dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onLogout}
            onMouseEnter={(e) => handleEnter(e, 'Sign Out')}
            onMouseLeave={handleLeave}
            aria-label="Sign Out"
            className="flex h-[34px] w-full items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#F3F1EC] hover:text-rose-600 dark:text-[#A8AFBC] dark:hover:bg-[#2B2F3A] dark:hover:text-rose-400"
          >
            <LogOut className="h-[17px] w-[17px]" />
          </button>
        )}
      </div>

      {/* Collapsed Rail Floating Tooltip with Left Pointer Caret */}
      {!showLabels && tooltip && (
        <div
          role="tooltip"
          style={{ top: `${tooltip.top}px` }}
          className="pointer-events-none fixed left-[74px] z-[70] flex -translate-y-1/2 items-center"
        >
          <span className="h-2 w-2 -mr-1 rotate-45 bg-[#101114] dark:border-b dark:border-l dark:border-[#3E4352] dark:bg-[#2B2F3A]" />
          <span className="whitespace-nowrap rounded-md bg-[#101114] px-2.5 py-1 text-[12px] font-medium text-[#FFFFFF] shadow-lg dark:border dark:border-[#3E4352] dark:bg-[#2B2F3A]">
            {tooltip.label}
          </span>
        </div>
      )}
    </div>
  );
}

export default function CollapsibleSidebar({
  navGroups,
  mode,
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) {
  return (
    <>
      {/* Desktop Collapsible Rail (230px <-> 64px, smooth 200ms) */}
      <aside
        className={`relative z-40 hidden shrink-0 transition-[width] duration-200 ease-in-out lg:block ${
          collapsed ? 'w-[64px]' : 'w-[230px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarInner
            navGroups={navGroups}
            mode={mode}
            user={user}
            collapsed={collapsed}
            onToggleCollapse={onToggleCollapse}
            onLogout={onLogout}
          />
        </div>
      </aside>

      {/* Mobile Slide-In Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#101114]/70 backdrop-blur-[1px] transition-opacity duration-200"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-[230px] max-w-[82vw] shadow-luxury-lg">
            <SidebarInner
              navGroups={navGroups}
              mode={mode}
              user={user}
              collapsed={false}
              isMobile
              onCloseMobile={onCloseMobile}
              onLogout={onLogout}
            />
          </div>
        </div>
      )}
    </>
  );
}
