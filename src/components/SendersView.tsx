import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { SenderAddress } from '../types/labels';
import { normalizeAddress } from '../utils/labelLogic';

interface SendersViewProps {
  senders: SenderAddress[];
  onAddSender: (data: { title: string; address: string }) => void;
  onUpdateSender: (id: string, data: { title: string; address: string }) => void;
  onDeleteSender: (sender: SenderAddress) => void;
}

export function SendersView({
  senders,
  onAddSender,
  onUpdateSender,
  onDeleteSender,
}: SendersViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setAddress('');
    setError(null);
    setIsCreating(true);
  };

  const openEdit = (sender: SenderAddress) => {
    setIsCreating(false);
    setEditingId(sender.id);
    setTitle(sender.title);
    setAddress(sender.address);
    setError(null);
  };

  const closeForm = () => {
    setIsCreating(false);
    setEditingId(null);
    setTitle('');
    setAddress('');
    setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedTitle = title.trim();
    const cleanedAddress = normalizeAddress(address);
    if (!cleanedTitle) {
      setError('Please enter a short title for this sender (for example, Main Warehouse).');
      return;
    }
    if (!cleanedAddress) {
      setError('Please enter the sender return address.');
      return;
    }
    if (editingId) {
      onUpdateSender(editingId, { title: cleanedTitle, address: cleanedAddress });
    } else {
      onAddSender({ title: cleanedTitle, address: cleanedAddress });
    }
    closeForm();
  };

  const showForm = isCreating || editingId !== null;

  return (
    <main className="no-print mx-auto max-w-[900px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e2e5ea] pb-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#16181d]">
            Sender addresses
          </h1>
          <p className="mt-1 text-sm text-[#5b6270]">
            Preconfigured "From" profiles picked by title whenever you select a recipient.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#162c49] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add sender
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-lg border border-[#d6dae2] bg-white p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#16181d]">
              {editingId ? 'Edit sender profile' : 'New sender profile'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close sender form"
              className="rounded p-1 text-[#667080] hover:bg-[#f2f4f7] hover:text-[#16181d]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="sender-title-input"
                className="mb-1.5 block text-sm font-medium text-[#16181d]"
              >
                Title
              </label>
              <input
                id="sender-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Main Warehouse, Retail Store, Returns Desk"
                className="w-full rounded-md border border-[#cfd4dc] px-3.5 py-2 text-sm text-[#16181d] placeholder:text-[#8b94a3] focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/15"
              />
            </div>

            <div>
              <label
                htmlFor="sender-address-textarea"
                className="mb-1.5 block text-sm font-medium text-[#16181d]"
              >
                Return address
              </label>
              <textarea
                id="sender-address-textarea"
                rows={4}
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={'Company or Sender Name\nStreet Address\nCity, Postcode\nPhone (optional)'}
                className="w-full resize-y rounded-md border border-[#cfd4dc] px-3.5 py-2.5 text-sm leading-relaxed text-[#16181d] placeholder:text-[#8b94a3] focus:border-[#1e3a5f] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/15"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#b91c1c]">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-md border border-[#d6dae2] bg-white px-4 py-2 text-xs font-medium text-[#3b414d] hover:bg-[#f4f5f7] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162c49] transition-colors"
              >
                {editingId ? 'Save changes' : 'Save sender'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="mt-6 divide-y divide-[#e2e5ea] rounded-lg border border-[#e2e5ea] bg-white">
        {senders.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#16181d]">
              No sender addresses configured
            </p>
            <p className="mt-1 text-xs text-[#667080]">
              Add your 3–4 dispatch addresses so they appear when selecting a recipient.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162c49]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add first sender
            </button>
          </div>
        ) : (
          senders.map((sender, index) => (
            <div
              key={sender.id}
              className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-start sm:px-6"
            >
              <div className="flex min-w-0 items-start gap-4">
                <span className="mt-0.5 w-5 shrink-0 font-mono text-xs tabular-nums text-[#8b94a3]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#16181d]">
                    {sender.title}
                  </h3>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#5b6270]">
                    {sender.address}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                <button
                  type="button"
                  onClick={() => openEdit(sender)}
                  aria-label={`Edit sender '${sender.title}'`}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#4f5664] hover:bg-[#f2f4f7] hover:text-[#16181d] transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSender(sender)}
                  aria-label={`Delete sender '${sender.title}'`}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#667080] hover:bg-[#fee2e2] hover:text-[#b91c1c] transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
