import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: 'sm' | 'md';
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, onClose, title, size = 'md', children, footer }: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#18100C]/55 backdrop-blur-[2px] p-0 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${
          size === 'sm' ? 'sm:max-w-md' : 'sm:max-w-xl'
        } bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-[fadeIn_0.16s_ease]`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE1D3] shrink-0">
          <h3 className="text-base font-bold text-[#241913]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#76675D] hover:bg-[#F3EDE2] hover:text-[#241913] transition cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#EAE1D3] bg-[#FCF9F4] pb-safe shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
