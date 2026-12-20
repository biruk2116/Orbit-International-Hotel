export default function FormInput({
  label,
  error,
  as = 'input',
  className = '',
  children,
  ...props
}) {
  const Component = as;
  return (
    <div className={className}>
      {label && <label className="luxury-label">{label}</label>}
      <Component
        className={`luxury-input ${
          error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20' : ''
        }`}
        {...props}
      >
        {children}
      </Component>
      {error && <p className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
}
