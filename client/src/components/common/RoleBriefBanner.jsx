import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Shield, Briefcase, ConciergeBell, Sparkles, UtensilsCrossed, User } from 'lucide-react';
import { ROLES, ROLE_WORKFLOWS } from '../../config/roles';

const ROLE_ICONS = {
  [ROLES.SUPER_ADMIN]: Shield,
  [ROLES.HOTEL_MANAGER]: Briefcase,
  [ROLES.RECEPTIONIST]: ConciergeBell,
  [ROLES.HOUSEKEEPING]: Sparkles,
  [ROLES.RESTAURANT_STAFF]: UtensilsCrossed,
  [ROLES.GUEST]: User,
};

export default function RoleBriefBanner({ role }) {
  const location = useLocation();
  const guide = ROLE_WORKFLOWS[role];
  if (!guide) return null;

  const Icon = ROLE_ICONS[role] || Briefcase;

  return (
    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-2.5 shadow-sm transition-colors duration-300">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#B8965A]/15 text-[var(--accent-primary)] dark:bg-[#D4AF72]/15">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[11.5px] font-semibold text-[var(--text-primary)]">
              {guide.title}
            </span>
            <span className="hidden text-[11px] text-[var(--text-secondary)] sm:inline">•</span>
            <span className="truncate text-[11.5px] text-[var(--text-secondary)]">
              {guide.summary}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {guide.workflows.map((wf) => {
          const isCurrent = location.pathname === wf.to;
          return (
            <Link
              key={wf.to}
              to={wf.to}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                isCurrent
                  ? 'bg-[#B8965A]/15 text-[var(--accent-primary)] ring-1 ring-[#B8965A]/35 dark:bg-[#D4AF72]/15 dark:ring-[#D4AF72]/35'
                  : 'border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{wf.label}</span>
              <ArrowUpRight className="h-3 w-3 opacity-70" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function RoleDirectoryStrip() {
  const ordered = [
    ROLES.SUPER_ADMIN,
    ROLES.HOTEL_MANAGER,
    ROLES.RECEPTIONIST,
    ROLES.HOUSEKEEPING,
    ROLES.RESTAURANT_STAFF,
    ROLES.GUEST,
  ];

  return (
    <div className="luxury-card p-3.5">
      <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
        <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
          Role Workflow Guide
        </h3>
        <span className="text-[11px] text-[var(--text-secondary)]">6 Portal Roles</span>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {ordered.map((rKey) => {
          const info = ROLE_WORKFLOWS[rKey];
          const Icon = ROLE_ICONS[rKey] || Briefcase;
          return (
            <div
              key={rKey}
              className="flex items-start gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 transition-colors hover:border-[#B8965A]/50 dark:hover:border-[#D4AF72]/50"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#B8965A]/15 text-[var(--accent-primary)] dark:bg-[#D4AF72]/15">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--text-primary)]">{info.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--text-secondary)]">
                  {info.summary}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
