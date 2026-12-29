import { ChevronLeft, ChevronRight } from 'lucide-react';

function Pagination({
  currentPage = 1,
  totalPages = 0,
  totalTasks = 0,
  limit = 10,
  onPageChange,
  disabled = false,
}) {
  const safeTotalPages = Math.max(totalPages, 1);
  const startItem = totalTasks === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endItem = totalTasks === 0 ? 0 : Math.min(currentPage * limit, totalTasks);
  const canPrev = !disabled && currentPage > 1 && totalPages > 0;
  const canNext = !disabled && currentPage < totalPages;

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-slate-500">
        {totalTasks === 0 ? (
          'No tasks to display'
        ) : (
          <>
            Showing <span className="font-medium text-slate-700">{startItem}</span>–
            <span className="font-medium text-slate-700">{endItem}</span> of{' '}
            <span className="font-medium text-slate-700">{totalTasks}</span> tasks
          </>
        )}
      </p>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange?.(currentPage - 1)}
          disabled={!canPrev}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>

        <span className="px-2 text-xs font-medium text-slate-600 tabular-nums">
          Page {totalPages === 0 ? 0 : currentPage} of {totalPages === 0 ? 0 : safeTotalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange?.(currentPage + 1)}
          disabled={!canNext}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
