import { PRIORITY_META } from '../../utils/taskOptions';

function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || {
    label: priority || 'Medium',
    badgeClass: 'bg-slate-100 text-slate-600 ring-slate-200/80',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export default PriorityBadge;
