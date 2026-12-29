import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

function SummaryCard({
  label,
  count = 0,
  description,
  icon: Icon,
  accentClass = 'bg-indigo-50 text-indigo-600',
  to,
  isLoading = false,
  hasError = false,
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {label}
          </p>
          {isLoading ? (
            <div
              className="mt-2.5 h-7 w-14 animate-pulse rounded bg-slate-200"
              aria-label="Loading count"
            />
          ) : (
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {hasError ? '—' : count}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accentClass}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        {description && (
          <p className="truncate text-xs text-slate-500">{description}</p>
        )}
        {to && (
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-indigo-600"
            aria-hidden="true"
          />
        )}
      </div>
    </>
  );

  const cardClasses =
    'group flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition';

  if (to) {
    return (
      <Link
        to={to}
        className={`${cardClasses} hover:border-indigo-300 hover:shadow-sm focus:ring-2 focus:ring-indigo-500/30 focus:outline-none`}
      >
        {content}
      </Link>
    );
  }

  return <div className={cardClasses}>{content}</div>;
}

export default SummaryCard;
