import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStudio();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-24 right-4 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />,
          info: <Info className="h-4 w-4 text-indigo-600 shrink-0" />,
          warning: <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />,
          error: <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />,
        };
        return (
          <div
            key={toast.id}
            className="glass-surface-strong flex items-center gap-3 rounded-2xl px-4 py-3 text-sm text-[#162033]"
          >
            {iconMap[toast.tone]}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fermer la notification"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
