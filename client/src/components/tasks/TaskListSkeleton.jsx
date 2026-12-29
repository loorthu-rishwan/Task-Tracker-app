function TaskListSkeleton({ rows = 5 }) {
  return (
    <div aria-busy="true" aria-label="Loading tasks">
      {/* Desktop table skeleton */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[740px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <th scope="col" className="px-5 py-3">Task</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Priority</th>
              <th scope="col" className="px-4 py-3">Due Date</th>
              <th scope="col" className="px-4 py-3">Created</th>
              <th scope="col" className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {Array.from({ length: rows }).map((_, idx) => (
              <tr key={idx} className="animate-pulse">
                <td className="px-5 py-4">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-64 rounded bg-slate-100" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-5 w-20 rounded-full bg-slate-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-5 w-16 rounded-md bg-slate-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-3.5 w-24 rounded bg-slate-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-3.5 w-20 rounded bg-slate-100" />
                </td>
                <td className="px-5 py-4">
                  <div className="ml-auto h-7 w-28 rounded-lg bg-slate-100" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card skeleton */}
      <div className="grid gap-3 p-4 md:hidden">
        {Array.from({ length: Math.min(rows, 4) }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-full rounded bg-slate-100" />
              </div>
              <div className="h-7 w-14 rounded-lg bg-slate-100" />
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <div className="h-5 w-20 rounded-full bg-slate-200" />
                <div className="h-5 w-14 rounded-md bg-slate-200" />
              </div>
              <div className="h-3.5 w-20 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TaskListSkeleton;
