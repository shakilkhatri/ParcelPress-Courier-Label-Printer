import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import type { SenderAddress } from '../types/labels';
import { normalizeWeight } from '../utils/labelLogic';

interface SenderPickerModalProps {
  recipientName: string;
  senders: SenderAddress[];
  currentSenderId?: string | null;
  initialWeight?: string;
  heading?: string;
  onSelect: (sender: SenderAddress, weight?: string) => void;
  onManageSenders: () => void;
  onClose: () => void;
}

/**
 * Triggered immediately after selecting a "To" address so the user enters the order's
 * optional weight and picks the preconfigured "From" sender by title.
 */
export function SenderPickerModal({
  recipientName,
  senders,
  currentSenderId,
  initialWeight = '',
  heading = 'Add to print sheet',
  onSelect,
  onManageSenders,
  onClose,
}: SenderPickerModalProps) {
  const [weight, setWeight] = useState(initialWeight);
  const weightInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // Do not hijack digits while the user is typing a parcel weight
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const num = Number(event.key);
      if (Number.isInteger(num) && num >= 1 && num <= Math.min(9, senders.length)) {
        event.preventDefault();
        onSelect(senders[num - 1], normalizeWeight(weight));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [senders, onSelect, weight]);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/35 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sender-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-[#dcdfe6] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#eceef2] px-6 py-4">
          <div className="min-w-0 pr-4">
            <h2
              id="sender-picker-title"
              className="text-base font-semibold tracking-tight text-[#16181d]"
            >
              {heading}
            </h2>
            <p className="mt-1 truncate text-xs text-[#5b6270]">
              To: <span className="font-medium text-[#16181d]">{recipientName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sender selector"
            className="rounded-md p-1.5 text-[#667080] hover:bg-[#f2f4f7] hover:text-[#16181d] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Optional per-order weight input */}
        <div className="border-b border-[#eceef2] bg-[#f8f9fb] px-6 py-4">
          <label
            htmlFor="order-weight-input"
            className="mb-1.5 block text-xs font-semibold text-[#16181d]"
          >
            Order weight <span className="font-normal text-[#667080]">(optional)</span>
          </label>
          <input
            ref={weightInputRef}
            id="order-weight-input"
            type="text"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="e.g. 500 g or 1.4 kg"
            autoFocus
            className="w-full rounded-md border border-[#cfd4dc] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#16181d] placeholder:font-sans placeholder:text-[#8b94a3] focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/15"
          />
        </div>

        <div className="px-6 pt-3 pb-1">
          <span className="text-xs font-semibold text-[#16181d]">
            Select "From" address
          </span>
        </div>

        <div className="max-h-[48vh] overflow-y-auto px-4 pb-3 thin-scroll">
          {senders.length === 0 ? (
            <div className="px-2 py-8 text-center">
              <p className="text-sm font-medium text-[#16181d]">
                No sender addresses configured yet
              </p>
              <p className="mt-1 text-xs text-[#667080]">
                Add 3–4 "From" addresses by title to pick them quickly when printing.
              </p>
              <button
                type="button"
                onClick={onManageSenders}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162c49] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Configure senders
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#eceef2]">
              {senders.map((sender, idx) => {
                const isCurrent = currentSenderId === sender.id;
                const previewLine = sender.address
                  .split('\n')
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .join(', ');
                return (
                  <button
                    key={sender.id}
                    type="button"
                    onClick={() => onSelect(sender, normalizeWeight(weight))}
                    className={`group flex w-full items-center justify-between gap-3 rounded-md px-3 py-3 text-left transition-colors ${
                      isCurrent ? 'bg-[#eff3f8]' : 'hover:bg-[#f4f6f9]'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 w-4 shrink-0 font-mono text-xs tabular-nums text-[#8b94a3]">
                        {idx < 9 ? idx + 1 : '·'}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#16181d]">
                          <span className="truncate">{sender.title}</span>
                          {isCurrent && (
                            <span className="text-[11px] font-medium text-[#1e3a5f]">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[#667080]">
                          {previewLine}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#9aa3b2] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1e3a5f]"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#eceef2] px-6 py-3">
          <button
            type="button"
            onClick={onManageSenders}
            className="text-xs font-medium text-[#1e3a5f] hover:underline"
          >
            Manage sender titles
          </button>
          <span className="text-[11px] text-[#8b94a3]">
            {senders.length > 0 ? 'Click a sender to add' : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
