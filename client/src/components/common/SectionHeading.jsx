export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  action = null,
}) {
  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-color)] pb-5 ${
        align === 'center' ? 'flex-col items-center text-center' : ''
      }`}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="type-section-label text-[var(--accent-primary)]">
            {eyebrow}
          </p>
        )}
        <h2 className="type-section-heading mt-2 text-[var(--text-primary)]">
          {title}
        </h2>
        {subtitle && (
          <p className="type-section-subtitle mt-2.5 text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
