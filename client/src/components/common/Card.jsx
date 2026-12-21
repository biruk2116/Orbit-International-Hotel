export default function Card({ children, className = '', padding = 'p-4 sm:p-5', ...props }) {
  return (
    <div
      className={`rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-luxury transition-colors duration-300 ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
