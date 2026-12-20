import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-[60vh]' : 'py-12'
      }`}
    >
      <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-primary)]" />
      <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
    </div>
  );
}
