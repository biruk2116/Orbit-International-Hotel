import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BedDouble,
  Bell,
  BellRing,
  Briefcase,
  Building2,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ConciergeBell,
  CreditCard,
  ExternalLink,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MoreVertical,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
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
  Activity,
  LayoutDashboard,
  ConciergeBell,
  CalendarCheck,
  BedDouble,
  Bell,
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  HeartPulse,
  LogOut,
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
  SlidersHorizontal,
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
    <div className="relative flex h-full flex-col border-r border-[#E5E7EB] bg-[#FFFFFF] text-[#64748B] transition-colors duration-300 dark:border-[#282D3B] dark:bg-[#141720] dark:text-[#9CA5B8]">
      {/* Refined Circular Edge Collapse/Expand Handle — Desktop Only */}
      {!isMobile && onToggleCollapse && (
        <button
          type="button"
          onClick={() => {
            setTooltip(null);
            onToggleCollapse();
          }}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-[56px] z-30 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#FFFFFF] text-[#64748B] shadow-sm transition-all duration-200 hover:scale-105 hover:border-[#B8965A] hover:text-[#B8965A] dark:border-[#32384A] dark:bg-[#1E222E] dark:text-[#A8AFBC] dark:hover:border-[#D4AF72] dark:hover:text-[#D4AF72]"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      )}

      {/* Luxury Header Lockup */}
      <div
        className={`relative flex h-14 shrink-0 items-center border-b border-[#E5E7EB] bg-[#FAF9F6]/70 dark:border-[#282D3B] dark:bg-[#191D28] ${
          showLabels ? 'justify-between px-3.5' : 'justify-center px-2'
        }`}
      >
        <Link
          to="/"
          title={showLabels ? undefined : `${BRAND_CONFIG.name} — Home`}
          onClick={isMobile ? onCloseMobile : undefined}
          className="group flex items-center gap-2.5 overflow-hidden"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm transition-colors group-hover:border-[#B8965A]/60 dark:border-[#32384A] dark:bg-[#222736] dark:group-hover:border-[#D4AF72]/60">
            <img
              src={emblemSrc}
              alt={BRAND_CONFIG.name}
              className="h-5 w-5 object-contain"
            />
          </span>
          {showLabels && (
            <div className="min-w-0 leading-none">
              <p className="brand-serif truncate text-[21px] font-semibold leading-none tracking-wide text-[#0F172A] dark:text-[#F5F5F5]">
                {BRAND_CONFIG.shortName}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-[0.15em] text-[#B8965A] dark:text-[#D4AF72]">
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
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F3F1EC] hover:text-[#1A1A1A] dark:text-[#9CA5B8] dark:hover:bg-[#252A38] dark:hover:text-[#F5F5F5]"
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
                <div className="absolute right-0 top-8 z-30 w-44 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] p-1 shadow-lg dark:border-[#32384A] dark:bg-[#1E222E]">
                  <Link
                    to="/"
                    onClick={() => setHeaderMenuOpen(false)}
                    className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] transition hover:bg-[#B8965A]/10 dark:text-[#F5F5F5] dark:hover:bg-[#D4AF72]/15"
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
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12px] font-medium text-[#64748B] transition hover:bg-[#F3F1EC] hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#252A38] dark:hover:text-[#F5F5F5]"
                    >
                      <span>{collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}</span>
                      {collapsed ? (
                        <ChevronRight className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronLeft className="h-3.5 w-3.5" />
                      )}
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
            className="rounded-md p-1 text-[#64748B] hover:bg-[#F3F1EC] hover:text-[#1A1A1A] dark:text-[#A8AFBC] dark:hover:bg-[#252A38] dark:hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Grouped Luxury Navigation */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3">
        <nav className="space-y-4" aria-label="Dashboard Navigation">
          {navGroups.map((group, groupIdx) => (
            <div key={group.section}>
              {showLabels ? (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B]/75 dark:text-[#7D8596]">
                  {group.section}
                </p>
              ) : (
                groupIdx > 0 && (
                  <div className="mx-auto my-2 h-px w-6 bg-[#E5E7EB] dark:bg-[#282D3B]" />
                )
              )}

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] || LayoutDashboard;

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
                          className={`relative flex h-[35px] w-full items-center rounded-lg transition-all duration-200 ${
                            showLabels ? 'justify-between px-2.5' : 'justify-center px-0'
                          } ${
                            hasActiveChild
                              ? 'bg-[#B8965A]/12 font-semibold text-[#1A1A1A] dark:bg-[#D4AF72]/14 dark:text-[#F5F5F5]'
                              : isOpen
                              ? 'bg-[#FAF9F6] font-medium text-[#1A1A1A] dark:bg-[#1C202C] dark:text-[#F5F5F5]'
                              : 'font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#1A1A1A] dark:text-[#9CA5B8] dark:hover:bg-[#1C202C] dark:hover:text-[#F5F5F5]'
                          }`}
                        >
                          {hasActiveChild && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#B8965A] dark:bg-[#D4AF72]" />
                          )}
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className={`h-[17px] w-[17px] shrink-0 ${
                                hasActiveChild
                                  ? 'text-[#B8965A] dark:text-[#D4AF72]'
                                  : ''
                              }`}
                            />
                            {showLabels && (
                              <span className="truncate text-[12px]">{item.label}</span>
                            )}
                          </span>
                          {showLabels &&
                            (isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-70" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                            ))}
                        </button>

                        {showLabels && isOpen && (
                          <div className="ml-[18px] mt-1 space-y-0.5 border-l border-[#E5E7EB] pl-2.5 dark:border-[#2C3242]">
                            {item.children.map((child) => (
                              <NavLink
                                key={child.to}
                                to={child.to}
                                onClick={isMobile ? onCloseMobile : undefined}
                                className={({ isActive }) =>
                                  `group flex h-[30px] items-center justify-between rounded-md px-2.5 text-[12px] transition-colors duration-200 ${
                                    isActive
                                      ? 'bg-[#B8965A]/12 font-semibold text-[#1A1A1A] dark:bg-[#D4AF72]/14 dark:text-[#F5F5F5]'
                                      : 'font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#1A1A1A] dark:text-[#9CA5B8] dark:hover:bg-[#1C202C] dark:hover:text-[#F5F5F5]'
                                  }`
                                }
                              >
                                {({ isActive }) => (
                                  <>
                                    <span className="truncate">{child.label}</span>
                                    {isActive && (
                                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8965A] dark:bg-[#D4AF72]" />
                                    )}
                                  </>
                                )}
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Action Item (e.g. Sign Out inside Account section)
                  if (item.action === 'logout') {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (isMobile) onCloseMobile?.();
                          onLogout?.();
                        }}
                        onMouseEnter={(e) => handleEnter(e, item.label)}
                        onMouseLeave={handleLeave}
                        aria-label={item.label}
                        className={`flex h-[35px] w-full items-center rounded-lg font-medium text-[#64748B] transition-all duration-200 hover:bg-rose-50 hover:text-rose-600 dark:text-[#9CA5B8] dark:hover:bg-rose-950/30 dark:hover:text-rose-400 ${
                          showLabels ? 'gap-2.5 px-2.5' : 'justify-center px-0'
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px] shrink-0" />
                        {showLabels && <span className="truncate text-[12px]">{item.label}</span>}
                      </button>
                    );
                  }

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
                        `relative flex h-[35px] items-center rounded-lg transition-all duration-200 ${
                          showLabels ? 'gap-2.5 px-2.5' : 'justify-center px-0'
                        } ${
                          isActive
                            ? 'bg-[#B8965A]/12 font-semibold text-[#1A1A1A] dark:bg-[#D4AF72]/14 dark:text-[#F5F5F5]'
                            : 'font-medium text-[#64748B] hover:bg-[#FAF9F6] hover:text-[#1A1A1A] dark:text-[#9CA5B8] dark:hover:bg-[#1C202C] dark:hover:text-[#F5F5F5]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#B8965A] dark:bg-[#D4AF72]" />
                          )}
                          <Icon
                            className={`h-[17px] w-[17px] shrink-0 ${
                              isActive ? 'text-[#B8965A] dark:text-[#D4AF72]' : ''
                            }`}
                          />
                          {showLabels && (
                            <span className="truncate text-[12px]">{item.label}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Compact User Card & Quick Links Footer */}
      <div className="border-t border-[#E5E7EB] bg-[#FAF9F6]/60 p-2.5 dark:border-[#282D3B] dark:bg-[#191D28]/80">
        {showLabels && (
          <Link
            to="/"
            onClick={isMobile ? onCloseMobile : undefined}
            className="mb-2 flex h-7 items-center justify-between rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 text-[11px] font-medium text-[#64748B] transition hover:border-[#B8965A] hover:text-[#1A1A1A] dark:border-[#2C3242] dark:bg-[#1E222E] dark:text-[#A8AFBC] dark:hover:border-[#D4AF72] dark:hover:text-[#F5F5F5]"
          >
            <span>View Hotel Website</span>
            <ExternalLink className="h-3 w-3 text-[#B8965A] dark:text-[#D4AF72]" />
          </Link>
        )}

        {showLabels ? (
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B8965A]/15 text-[11px] font-bold text-[#B8965A] ring-1 ring-[#B8965A]/30 dark:bg-[#D4AF72]/20 dark:text-[#D4AF72] dark:ring-[#D4AF72]/30">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
                  {user?.name}
                </p>
                <p className="truncate text-[10.5px] font-medium leading-tight text-[#B8965A] dark:text-[#D4AF72]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-md p-1.5 text-[#64748B] transition hover:bg-rose-50 hover:text-rose-600 dark:text-[#9CA5B8] dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            <Link
              to="/"
              onMouseEnter={(e) => handleEnter(e, 'View Hotel Website')}
              onMouseLeave={handleLeave}
              aria-label="View Hotel Website"
              className="flex h-[32px] w-full items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#FAF9F6] hover:text-[#B8965A] dark:text-[#9CA5B8] dark:hover:bg-[#1C202C] dark:hover:text-[#D4AF72]"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={onLogout}
              onMouseEnter={(e) => handleEnter(e, 'Sign Out')}
              onMouseLeave={handleLeave}
              aria-label="Sign Out"
              className="flex h-[32px] w-full items-center justify-center rounded-lg text-[#64748B] transition hover:bg-rose-50 hover:text-rose-600 dark:text-[#9CA5B8] dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Collapsed Rail Floating Tooltip with Left Pointer Caret */}
      {!showLabels && tooltip && (
        <div
          role="tooltip"
          style={{ top: `${tooltip.top}px` }}
          className="pointer-events-none fixed left-[74px] z-[70] flex -translate-y-1/2 items-center"
        >
          <span className="h-2 w-2 -mr-1 rotate-45 bg-[#0F172A] dark:border-b dark:border-l dark:border-[#32384A] dark:bg-[#1E222E]" />
          <span className="whitespace-nowrap rounded-md bg-[#0F172A] px-2.5 py-1 text-[12px] font-medium text-[#FFFFFF] shadow-lg dark:border dark:border-[#32384A] dark:bg-[#1E222E]">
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
