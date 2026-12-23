const VARIANT_CLASSES = {
  navy: 'bg-[#0F172A] text-white dark:bg-[#2B3346] dark:text-[#F5F5F5]',
  gold: 'bg-[#B8965A]/12 text-[#8F6F37] border border-[#B8965A]/25 dark:bg-[#D4AF72]/15 dark:text-[#E5C98E] dark:border-[#D4AF72]/30',
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/80',
  warning: 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/80',
  danger: 'bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/80',
  info: 'bg-sky-50 text-sky-700 border border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/80',
  neutral: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-color)]',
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
  new: 'info',
  assigned: 'gold',
  unpaid: 'danger',
  maintenance: 'danger',
  out_of_service: 'danger',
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
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize tracking-wide ${VARIANT_CLASSES[resolvedVariant]} ${className}`}
    >
      {label}
    </span>
  );
}
