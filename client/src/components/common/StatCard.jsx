export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const iconColors = {
    navy: 'bg-navy-900/10 text-navy-900 dark:bg-navy-700 dark:text-gold-400',
    gold: 'bg-gold-500/15 text-gold-600 dark:text-gold-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  };

  return (
    <div className="rounded-xl border border-ivory-300 bg-white p-4 shadow-luxury transition hover:border-gold-500/50 dark:border-navy-700/70 dark:bg-navy-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-navy-900 tabular-nums dark:text-ivory-100">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconColors[accent]}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
