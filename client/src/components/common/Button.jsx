import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#1A1A1A] text-white hover:bg-[#2B2D35] dark:bg-[#D4AF72] dark:text-[#101114] dark:hover:bg-[#E3C38B]',
  gold:
    'bg-[var(--accent-primary)] text-[#101114] hover:bg-[var(--accent-hover)]',
  secondary:
    'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]',
  ghost:
    'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700',
};

const SIZES = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-9 px-4 text-[13px] sm:text-[14px]',
  lg: 'h-11 px-5 text-[14px]',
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
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : Icon ? <Icon className="h-3.5 w-3.5" /> : null}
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
