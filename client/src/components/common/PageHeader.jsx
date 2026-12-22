export default function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-primary)]">
            {eyebrow}
          </p>
        )}
        <h2 className="type-dashboard-title truncate text-[var(--text-primary)]">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
