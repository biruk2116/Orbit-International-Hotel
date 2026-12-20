export default function Card({ children, className = '', padding = 'p-6', ...props }) {
  return (
    <div
      className={`rounded-xl border border-ivory-300 bg-white shadow-luxury dark:border-navy-700/70 dark:bg-navy-900 ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
