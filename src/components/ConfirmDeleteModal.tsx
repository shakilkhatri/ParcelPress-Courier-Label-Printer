import { X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDeleteModal({
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
}: ConfirmDeleteModalProps) {
  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/35 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-lg border border-[#dcdfe6] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#eceef2] px-5 py-3.5">
          <h2
            id="confirm-delete-title"
            className="text-sm font-semibold text-[#16181d]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel deletion"
            className="rounded-md p-1 text-[#667080] hover:bg-[#f2f4f7] hover:text-[#16181d] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-sm leading-relaxed text-[#4f5664]">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#eceef2] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#d6dae2] bg-white px-3.5 py-2 text-xs font-medium text-[#3b414d] hover:bg-[#f4f5f7] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-[#b91c1c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#991b1b] transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
