import { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  toDateInputValue,
} from '../../utils/taskOptions';

const INITIAL_STATE = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  dueDate: '',
};

function TaskForm({
  isOpen,
  initialTask = null,
  isSubmitting = false,
  submitError = '',
  serverFieldErrors = null,
  onSubmit,
  onClose,
}) {
  const isEditing = Boolean(initialTask);
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        status: initialTask.status || 'pending',
        priority: initialTask.priority || 'medium',
        dueDate: toDateInputValue(initialTask.dueDate),
      });
    } else {
      setForm(INITIAL_STATE);
    }
    setErrors({});
  }, [isOpen, initialTask]);

  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  if (!isOpen) return null;

  function validate(values) {
    const nextErrors = {};
    const trimmedTitle = values.title.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required.';
    } else if (trimmedTitle.length > 150) {
      nextErrors.title = 'Title must not exceed 150 characters.';
    }

    if (values.description.trim().length > 2000) {
      nextErrors.description = 'Description must not exceed 2,000 characters.';
    }

    if (!STATUS_OPTIONS.some((opt) => opt.value === values.status)) {
      nextErrors.status = 'Select a valid status.';
    }

    if (!PRIORITY_OPTIONS.some((opt) => opt.value === values.priority)) {
      nextErrors.priority = 'Select a valid priority.';
    }

    if (values.dueDate && Number.isNaN(Date.parse(values.dueDate))) {
      nextErrors.dueDate = 'Enter a valid due date.';
    }

    return nextErrors;
  }

  function handleChange(field) {
    return (event) => {
      const value = event.target.value;
      setForm((prev) => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
    };
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate(form);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate || null,
    };

    onSubmit?.(payload);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-form-title"
    >
      <div className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="task-form-title"
              className="text-base font-semibold text-slate-900"
            >
              {isEditing ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? 'Update task details, status, priority, or due date.'
                : 'Add details to organize your task clearly.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-5 py-5 sm:px-6">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={form.title}
              onChange={handleChange('title')}
              disabled={isSubmitting}
              placeholder="e.g., Prepare sprint review deck"
              maxLength={150}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'task-title-error' : undefined}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition focus:ring-2 focus:outline-none disabled:bg-slate-50 disabled:opacity-70 ${
                errors.title
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {errors.title && (
              <p id="task-title-error" className="mt-1 text-xs text-rose-600">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={form.description}
              onChange={handleChange('description')}
              disabled={isSubmitting}
              placeholder="Add helpful context or notes (optional)"
              maxLength={2000}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'task-description-error' : undefined}
              className={`w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition focus:ring-2 focus:outline-none disabled:bg-slate-50 disabled:opacity-70 ${
                errors.description
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {errors.description && (
              <p id="task-description-error" className="mt-1 text-xs text-rose-600">
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-status"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id="task-status"
                value={form.status}
                onChange={handleChange('status')}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:bg-slate-50 disabled:opacity-70"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.status && (
                <p className="mt-1 text-xs text-rose-600">{errors.status}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={form.priority}
                onChange={handleChange('priority')}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:bg-slate-50 disabled:opacity-70"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.priority && (
                <p className="mt-1 text-xs text-rose-600">{errors.priority}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="task-due-date"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Due date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={form.dueDate}
              onChange={handleChange('dueDate')}
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.dueDate)}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition focus:ring-2 focus:outline-none disabled:bg-slate-50 disabled:opacity-70 ${
                errors.dueDate
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {errors.dueDate && (
              <p className="mt-1 text-xs text-rose-600">{errors.dueDate}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <LoadingSpinner size="sm" label="" />}
              {isSubmitting
                ? isEditing
                  ? 'Saving...'
                  : 'Creating...'
                : isEditing
                  ? 'Save Changes'
                  : 'Save Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TaskForm;
