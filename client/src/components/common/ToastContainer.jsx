import { CheckCircle2, AlertTriangle, Info, X, Bell } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useSocket();
  if (!toasts || toasts.length === 0) return null;

  const styles = {
    success: 'border-emerald-500/40 bg-[var(--bg-card)] text-emerald-700 dark:text-emerald-300',
    error: 'border-rose-500/40 bg-[var(--bg-card)] text-rose-700 dark:text-rose-300',
    gold: 'border-[var(--accent-primary)]/60 bg-[var(--bg-card)] text-[var(--text-primary)]',
    info: 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]',
  };

  const icons = {
    success: CheckCircle2,
    error: AlertTriangle,
    gold: Bell,
    info: Info,
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2.5">
      {toasts.map((t) => {
        const Icon = icons[t.type] || Info;
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-luxury-lg transition-all duration-300 ${styles[t.type] || styles.info}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-xs font-bold tracking-wide">{t.title}</p>}
              {t.message && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
