export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const iconColors = {
    navy: 'bg-[var(--bg-secondary)] text-[var(--text-primary)]',
    gold: 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] p-4 transition-colors duration-300 hover:border-[var(--accent-primary)]/60">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {title}
          </p>
          <p className="mt-1 truncate text-[26px] font-semibold leading-tight tracking-tight text-[var(--text-primary)] tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconColors[accent]}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      {subtitle && (
        <p className="mt-1.5 truncate text-[12px] text-[var(--text-secondary)]">{subtitle}</p>
      )}
    </div>
  );
}
