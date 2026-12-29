import { AlertCircle, RefreshCw } from 'lucide-react';

function getPercentage(count, total) {
  if (!total || total <= 0) return 0;
  return Math.round((count / total) * 100);
}

function TaskStatusDistribution({ stats, isLoading, error, onRetry }) {
  const total = stats?.total ?? 0;
  const pending = stats?.pending ?? 0;
  const inProgress = stats?.inProgress ?? 0;
  const completed = stats?.completed ?? 0;

  const segments = [
    {
      key: 'pending',
      label: 'Pending',
      count: pending,
      pct: getPercentage(pending, total),
      barClass: 'bg-amber-500',
      dotClass: 'bg-amber-500',
      surfaceClass: 'bg-amber-50/70 border-amber-200/70',
      textClass: 'text-amber-700',
    },
    {
      key: 'inProgress',
      label: 'In Progress',
      count: inProgress,
      pct: getPercentage(inProgress, total),
      barClass: 'bg-blue-500',
      dotClass: 'bg-blue-500',
      surfaceClass: 'bg-blue-50/70 border-blue-200/70',
      textClass: 'text-blue-700',
    },
    {
      key: 'completed',
      label: 'Completed',
      count: completed,
      pct: getPercentage(completed, total),
      barClass: 'bg-emerald-500',
      dotClass: 'bg-emerald-500',
      surfaceClass: 'bg-emerald-50/70 border-emerald-200/70',
      textClass: 'text-emerald-700',
    },
  ];

  // Exact proportional widths avoid rounding overflow past 100%.
  const getWidthPct = (count) => (total > 0 ? (count / total) * 100 : 0);

  return (
    <section
      aria-label="Task status distribution"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Task Status Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Breakdown calculated from live MongoDB aggregation statistics
          </p>
        </div>
        {!isLoading && !error && (
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {total} {total === 1 ? 'task' : 'tasks'} total
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="mt-5 animate-pulse space-y-4">
          <div className="h-3 w-full rounded-full bg-slate-200" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Stacked progress bar */}
          <div
            className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={
              total === 0
                ? 'No tasks yet'
                : `Pending ${segments[0].pct}%, In Progress ${segments[1].pct}%, Completed ${segments[2].pct}%`
            }
          >
            {total > 0 &&
              segments.map((seg) =>
                seg.count > 0 ? (
                  <div
                    key={seg.key}
                    className={`h-full transition-all duration-300 ${seg.barClass}`}
                    style={{ width: `${getWidthPct(seg.count)}%` }}
                    title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
                  />
                ) : null
              )}
          </div>

          {total === 0 && (
            <p className="text-xs text-slate-500">
              No tasks yet. Distribution percentages will update automatically once you create a task.
            </p>
          )}

          {/* Legend */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {segments.map((seg) => (
              <div
                key={seg.key}
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 ${seg.surfaceClass}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${seg.dotClass}`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-medium text-slate-700">{seg.label}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {seg.count} {seg.count === 1 ? 'task' : 'tasks'}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-semibold tabular-nums ${seg.textClass}`}>
                  {seg.pct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default TaskStatusDistribution;
