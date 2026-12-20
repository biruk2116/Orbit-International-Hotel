import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-navy-900 text-white hover:bg-navy-800 dark:bg-gold-500 dark:text-navy-950 dark:hover:bg-gold-400 shadow-sm',
  gold:
    'bg-gold-500 text-navy-950 hover:bg-gold-400 shadow-sm font-semibold',
  secondary:
    'border border-ivory-300 bg-white text-navy-900 hover:bg-ivory-200 dark:border-navy-700 dark:bg-navy-800 dark:text-ivory-100 dark:hover:bg-navy-700',
  ghost:
    'text-slate-600 hover:bg-ivory-200 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-sm',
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
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}
