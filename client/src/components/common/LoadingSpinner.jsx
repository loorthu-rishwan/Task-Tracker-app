function LoadingSpinner({ size = 'md', label = 'Loading...' }) {
  const sizeClass =
    size === 'sm'
      ? 'h-4 w-4 border-2'
      : size === 'lg'
        ? 'h-8 w-8 border-[3px]'
        : 'h-6 w-6 border-2';

  return (
    <div className="inline-flex items-center gap-2.5 text-sm text-slate-500" role="status">
      <span
        className={`animate-spin rounded-full border-slate-200 border-t-indigo-600 ${sizeClass}`}
        aria-hidden="true"
      />
      {label && <span>{label}</span>}
    </div>
  );
}

export default LoadingSpinner;
