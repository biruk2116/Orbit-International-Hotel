import { CheckCircle2, AlertTriangle, Info, X, Bell } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useSocket();
  if (!toasts || toasts.length === 0) return null;

  const styles = {
    success: 'border-emerald-500/40 bg-white dark:bg-navy-900 text-emerald-700 dark:text-emerald-300',
    error: 'border-rose-500/40 bg-white dark:bg-navy-900 text-rose-700 dark:text-rose-300',
    gold: 'border-gold-500/50 bg-navy-900 text-ivory-100',
    info: 'border-ivory-300 bg-white dark:bg-navy-900 dark:border-navy-700 text-navy-900 dark:text-ivory-100',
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
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-luxury-lg transition-all ${styles[t.type] || styles.info}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-xs font-bold tracking-wide">{t.title}</p>}
              {t.message && <p className="mt-0.5 text-xs opacity-90">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded p-0.5 opacity-60 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
