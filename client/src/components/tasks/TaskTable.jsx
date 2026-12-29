import { Calendar, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import PriorityBadge from '../common/PriorityBadge';
import { formatDate, formatDueDate } from '../../utils/taskOptions';

function TaskTable({ tasks = [], onView, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            <th scope="col" className="px-5 py-3">
              Task
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Priority
            </th>
            <th scope="col" className="px-4 py-3">
              Due Date
            </th>
            <th scope="col" className="px-4 py-3">
              Created
            </th>
            <th scope="col" className="px-5 py-3 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {tasks.map((task) => (
            <tr key={task.id} className="transition hover:bg-slate-50/75">
              <td className="max-w-xs px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => onView?.(task)}
                  className="block w-full truncate text-left text-sm font-medium text-slate-900 transition hover:text-indigo-600"
                >
                  {task.title}
                </button>
                {task.description && (
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {task.description}
                  </p>
                )}
              </td>
              <td className="px-4 py-3.5">
                <StatusBadge status={task.status} />
              </td>
              <td className="px-4 py-3.5">
                <PriorityBadge priority={task.priority} />
              </td>
              <td className="px-4 py-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {formatDueDate(task.dueDate)}
                </span>
              </td>
              <td className="px-4 py-3.5">
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  {formatDate(task.createdAt)}
                </span>
              </td>
              <td className="px-5 py-3.5 text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit?.(task)}
                    aria-label={`Edit ${task.title}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete?.(task)}
                    aria-label={`Delete ${task.title}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default TaskTable;
