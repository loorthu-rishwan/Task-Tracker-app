import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => {
      onDismiss?.();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      className="fixed right-4 bottom-4 left-4 z-50 flex justify-center sm:left-auto sm:justify-end"
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div
        className={`flex w-full max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg ${
          isError
            ? 'border-rose-200 bg-white text-rose-700'
            : 'border-emerald-200 bg-white text-emerald-700'
        }`}
      >
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
        )}
        <p className="flex-1 text-xs leading-relaxed font-medium text-slate-800">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default Toast;
