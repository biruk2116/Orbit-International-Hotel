import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#1A1A1A] text-white hover:bg-[#2B2D35] dark:bg-[#D4AF72] dark:text-[#101114] dark:hover:bg-[#E3C38B] shadow-sm',
  gold:
    'bg-[var(--accent-primary)] text-[#101114] hover:bg-[var(--accent-hover)] shadow-sm',
  secondary:
    'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]',
  ghost:
    'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-4 py-2.5 text-[14px] sm:text-[15px]',
  lg: 'px-6 py-3 text-[14px] sm:text-[15px]',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function PrimaryButton(props) {
  return <Button variant="gold" {...props} />;
}

export function SecondaryButton(props) {
  return <Button variant="secondary" {...props} />;
}
