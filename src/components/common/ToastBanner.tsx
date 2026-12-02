import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'success'
            ? 'bg-white border-[#168568]/30 text-[#17233B]'
            : toast.type === 'error'
              ? 'bg-white border-[#C44F55]/30 text-[#9B373D]'
              : 'bg-white border-[#E8E8E5] text-[#17233B]';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;

        const iconColor =
          toast.type === 'success'
            ? 'text-[#168568]'
            : toast.type === 'error'
              ? 'text-[#C44F55]'
              : 'text-[#3157C8]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`rounded-xl border shadow-[0_14px_30px_-6px_rgba(16,28,54,0.14)] px-4 py-3 flex items-start gap-3 text-xs ${styles}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <p className="flex-1 leading-relaxed font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-0.5 text-[#68738A] hover:text-[#17233B] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
