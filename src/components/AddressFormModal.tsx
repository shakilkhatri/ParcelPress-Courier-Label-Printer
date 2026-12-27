import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { SavedAddress } from '../types/labels';
import { normalizeAddress } from '../utils/labelLogic';

interface AddressFormModalProps {
  mode: 'add' | 'edit';
  initialAddress?: SavedAddress;
  onClose: () => void;
  onSubmit: (data: { address: string }) => void;
}

/**
 * Clean minimal form for saving reusable recipient addresses.
 * Order weight is entered separately when adding a label to the print queue.
 */
export function AddressFormModal({
  mode,
  initialAddress,
  onClose,
  onSubmit,
}: AddressFormModalProps) {
  const [address, setAddress] = useState(initialAddress?.address ?? '');
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    const cleanedAddress = normalizeAddress(address);
    if (!cleanedAddress) {
      setError('Please enter an address before saving.');
      textareaRef.current?.focus();
      return;
    }
    onSubmit({ address: cleanedAddress });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/35 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="address-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-[#dcdfe6] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#eceef2] px-6 py-4">
          <h2
            id="address-form-title"
            className="text-base font-semibold tracking-tight text-[#16181d]"
          >
            {mode === 'add' ? 'Add address' : 'Edit address'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-[#667080] hover:bg-[#f2f4f7] hover:text-[#16181d] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label
              htmlFor="recipient-address-textarea"
              className="mb-2 block text-sm font-medium text-[#16181d]"
            >
              Address
            </label>
            <textarea
              ref={textareaRef}
              id="recipient-address-textarea"
              rows={6}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  handleSubmit();
                }
              }}
              placeholder={'Recipient Name\nStreet Address, Apt or Suite\nCity, State / Postcode\nPhone (optional)'}
              className="w-full resize-y rounded-md border border-[#cfd4dc] bg-white px-3.5 py-3 text-sm leading-relaxed text-[#16181d] placeholder:text-[#8b94a3] focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/15"
            />
            <p className="mt-1.5 text-xs text-[#667080]">
              First line is used as the name for search and label headings. Weight is asked
              when adding to the print sheet.
            </p>
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#b91c1c]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#eceef2] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#d6dae2] bg-white px-4 py-2 text-xs font-medium text-[#3b414d] hover:bg-[#f4f5f7] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162c49] transition-colors"
            >
              {mode === 'add' ? 'Save address' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
