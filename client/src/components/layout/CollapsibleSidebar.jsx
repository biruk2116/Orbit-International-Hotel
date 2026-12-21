import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  BellRing,
  CalendarCheck,
  ConciergeBell,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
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

function SidebarInner({
  navItems,
  mode,
  user,
  collapsed,
  isMobile = false,
  onCloseMobile,
  onLogout,
}) {
  const [tooltip, setTooltip] = useState(null);
  const showLabels = isMobile || !collapsed;

  const handleEnter = (e, label) => {
    if (showLabels) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ label, top: rect.top + rect.height / 2 });
  };

  const handleLeave = () => {
    if (tooltip) setTooltip(null);
  };

  return (
    <div className="flex h-full flex-col border-r border-[#30343D] bg-[#181A20] text-[#A8AFBC]">
      {/* Brand Header */}
      <div
        className={`flex h-14 items-center border-b border-[#30343D] ${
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
            src={BRAND_CONFIG.logos.emblemLight}
            alt={BRAND_CONFIG.name}
            className="h-7 w-7 shrink-0 object-contain"
          />
          {showLabels && (
            <div className="min-w-0 leading-none">
              <p className="brand-serif truncate text-[22px] font-semibold leading-none tracking-wide text-[#D4AF72]">
                {BRAND_CONFIG.shortName}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[#A8AFBC]">
                {user?.role === ROLES.GUEST ? 'Guest Suite' : 'Operations'}
              </p>
            </div>
          )}
        </Link>

        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-[#A8AFBC] hover:bg-[#20232B] hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Items */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2.5">
        {showLabels && (
          <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#A8AFBC]/70">
            {mode === 'guest' ? 'Guest Menu' : 'Navigation'}
          </p>
        )}

        <nav className="space-y-0.5" aria-label="Dashboard Navigation">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon] || LayoutDashboard;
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
                  `flex h-[34px] items-center rounded-md transition-colors duration-200 ${
                    showLabels ? 'gap-2.5 px-2.5' : 'justify-center px-0'
                  } ${
                    isActive
                      ? 'bg-[#D4AF72] font-semibold text-[#101114]'
                      : 'text-[#A8AFBC] hover:bg-[#20232B] hover:text-[#F5F5F5]'
                  }`
                }
              >
                <Icon className="h-[17px] w-[17px] shrink-0" />
                {showLabels && (
                  <span className="truncate text-[12px] font-medium">
                    {item.label}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer: Public Link + User Profile + Sign Out */}
      <div className="border-t border-[#30343D] p-2.5">
        <Link
          to="/"
          onClick={isMobile ? onCloseMobile : undefined}
          onMouseEnter={(e) => handleEnter(e, 'Public Hotel Site')}
          onMouseLeave={handleLeave}
          aria-label="Public Hotel Site"
          className={`mb-2 flex h-8 items-center rounded-md border border-[#30343D] bg-[#20232B] text-[12px] font-medium text-[#F5F5F5] transition hover:border-[#D4AF72] ${
            showLabels ? 'justify-between px-2.5' : 'justify-center'
          }`}
        >
          {showLabels && <span className="truncate">Public Hotel Site</span>}
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#D4AF72]" />
        </Link>

        {showLabels ? (
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D4AF72]/20 text-[11px] font-bold text-[#D4AF72]">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium leading-tight text-[#F5F5F5]">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] leading-tight text-[#D4AF72]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-md p-1.5 text-[#A8AFBC] transition hover:bg-[#20232B] hover:text-rose-400"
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
            className="flex h-[34px] w-full items-center justify-center rounded-md text-[#A8AFBC] transition hover:bg-[#20232B] hover:text-rose-400"
          >
            <LogOut className="h-[17px] w-[17px]" />
          </button>
        )}
      </div>

      {/* Floating Tooltip for Collapsed Desktop Rail */}
      {!showLabels && tooltip && (
        <div
          role="tooltip"
          style={{ top: `${tooltip.top}px` }}
          className="pointer-events-none fixed left-[72px] z-[70] -translate-y-1/2 whitespace-nowrap rounded-md border border-[#30343D] bg-[#101114] px-2.5 py-1 text-[12px] font-medium text-[#F5F5F5] shadow-lg"
        >
          {tooltip.label}
        </div>
      )}
    </div>
  );
}

export default function CollapsibleSidebar({
  navItems,
  mode,
  user,
  collapsed,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) {
  return (
    <>
      {/* Desktop Collapsible Rail (230px <-> 64px, smooth 200ms) */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 ease-in-out lg:block ${
          collapsed ? 'w-[64px]' : 'w-[230px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarInner
            navItems={navItems}
            mode={mode}
            user={user}
            collapsed={collapsed}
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
              navItems={navItems}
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
