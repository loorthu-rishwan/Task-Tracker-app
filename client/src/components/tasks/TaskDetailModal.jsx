import { Calendar, Clock, Pencil, Trash2, X } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import PriorityBadge from '../common/PriorityBadge';
import { formatDate, formatDueDate } from '../../utils/taskOptions';

function TaskDetailModal({ task, onClose, onEdit, onDelete }) {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
    >
      <div className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2
              id="task-detail-title"
              className="break-words text-base font-semibold text-slate-900"
            >
              {task.title}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Description
            </p>
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/75 p-3.5 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Due Date
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {formatDueDate(task.dueDate)}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Created
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {formatDate(task.createdAt)}
              </p>
            </div>
            {task.updatedAt && (
              <div className="sm:col-span-2">
                <p className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                  Last Updated
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {formatDate(task.updatedAt, { includeTime: true })}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={() => onDelete?.(task)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onEdit?.(task)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Task
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TaskDetailModal;
