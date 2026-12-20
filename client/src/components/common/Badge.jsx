const VARIANT_CLASSES = {
  navy: 'bg-navy-900 text-white dark:bg-navy-700',
  gold: 'bg-gold-500/15 text-gold-700 border border-gold-500/30 dark:text-gold-300',
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  warning: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  danger: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  info: 'bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  neutral: 'bg-ivory-200 text-slate-700 border border-ivory-300 dark:bg-navy-800 dark:text-slate-300 dark:border-navy-700',
};

const STATUS_MAP = {
  available: 'success',
  ready_for_guest: 'success',
  inspected: 'info',
  clean: 'success',
  paid: 'success',
  completed: 'success',
  resolved: 'success',
  closed: 'neutral',
  confirmed: 'info',
  checked_in: 'navy',
  occupied: 'navy',
  reserved: 'gold',
  partial: 'warning',
  pending: 'warning',
  dirty: 'warning',
  cleaning_in_progress: 'info',
  preparing: 'warning',
  ready: 'info',
  delivering: 'gold',
  delivered: 'success',
  in_progress: 'info',
  open: 'warning',
  unpaid: 'danger',
  maintenance: 'danger',
  cancelled: 'danger',
  no_show: 'danger',
  critical: 'danger',
  high: 'warning',
  urgent: 'danger',
  checked_out: 'neutral',
  active: 'success',
  inactive: 'danger',
  charged_to_room: 'gold',
};

export default function Badge({ children, variant, status, className = '' }) {
  const resolvedVariant = variant || STATUS_MAP[status] || 'neutral';
  const label = children ?? (status ? status.replace(/_/g, ' ') : '');

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize tracking-wide ${VARIANT_CLASSES[resolvedVariant]} ${className}`}
    >
      {label}
    </span>
  );
}
