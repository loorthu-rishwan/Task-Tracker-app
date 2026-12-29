export const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Recently created' },
  { value: 'createdAt:asc', label: 'Oldest created' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'dueDate:asc', label: 'Due date (earliest)' },
  { value: 'dueDate:desc', label: 'Due date (latest)' },
  { value: 'priority:desc', label: 'Priority (high to low)' },
  { value: 'priority:asc', label: 'Priority (low to high)' },
  { value: 'title:asc', label: 'Title (A–Z)' },
  { value: 'title:desc', label: 'Title (Z–A)' },
];

export const STATUS_META = {
  pending: {
    label: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    dotClass: 'bg-amber-500',
  },
  'in-progress': {
    label: 'In Progress',
    badgeClass: 'bg-blue-50 text-blue-700 ring-blue-200/80',
    dotClass: 'bg-blue-500',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    dotClass: 'bg-emerald-500',
  },
};

export const PRIORITY_META = {
  low: {
    label: 'Low',
    badgeClass: 'bg-slate-100 text-slate-600 ring-slate-200/80',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  },
};

export function formatDueDate(isoDate) {
  if (!isoDate) return 'No due date';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'No due date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDate(isoDate, { includeTime = false } = {}) {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';

  const options = includeTime
    ? {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }
    : {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      };

  return date.toLocaleDateString('en-US', options);
}

export function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  return String(isoDate).slice(0, 10);
}
