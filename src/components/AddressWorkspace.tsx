import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Copy,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  LABEL_SPEC,
  type LabelDensity,
  type PrintQueueItem,
  type PrintSettings,
  type SavedAddress,
} from '../types/labels';
import {
  calculatePageCount,
  extractBodyLines,
  extractName,
  filterAddresses,
  paginateLabels,
} from '../utils/labelLogic';
import { LabelCard } from './LabelCard';

interface AddressWorkspaceProps {
  addresses: SavedAddress[];
  queue: PrintQueueItem[];
  searchQuery: string;
  settings: PrintSettings;
  onSearchChange: (q: string) => void;
  onAddAddress: () => void;
  onSelectAddress: (addr: SavedAddress) => void;
  onEditAddress: (addr: SavedAddress) => void;
  onDeleteAddress: (addr: SavedAddress) => void;
  onChangeQueueSender: (item: PrintQueueItem) => void;
  onDuplicateQueueItem: (item: PrintQueueItem) => void;
  onRemoveQueueItem: (id: string) => void;
  onClearQueue: () => void;
  onUpdateSettings: (partial: Partial<PrintSettings>) => void;
}

const A4_WIDTH_PX = (LABEL_SPEC.a4WidthMm / 25.4) * 96; // 210mm in CSS px (96 dpi)

export function AddressWorkspace({
  addresses,
  queue,
  searchQuery,
  settings,
  onSearchChange,
  onAddAddress,
  onSelectAddress,
  onEditAddress,
  onDeleteAddress,
  onChangeQueueSender,
  onDuplicateQueueItem,
  onRemoveQueueItem,
  onClearQueue,
  onUpdateSettings,
}: AddressWorkspaceProps) {
  const filteredAddresses = filterAddresses(addresses, searchQuery);
  const pages = paginateLabels(queue);
  const pageCount = calculatePageCount(queue.length);

  const previewSheetWrapperRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(560 / A4_WIDTH_PX);
  const [overflowById, setOverflowById] = useState<Record<string, boolean>>({});

  const handleOverflowChange = useCallback(
    (itemId: string, isOverflowing: boolean) => {
      setOverflowById((prev) => {
        if (Boolean(prev[itemId]) === isOverflowing) return prev;
        return { ...prev, [itemId]: isOverflowing };
      });
    },
    [],
  );

  useEffect(() => {
    const el = previewSheetWrapperRef.current;
    if (!el) return;

    const updateScale = (width: number) => {
      if (width > 0) {
        setPreviewScale(width / A4_WIDTH_PX);
      }
    };

    updateScale(el.getBoundingClientRect().width);

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        updateScale(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [pages.length]);

  const densityOptions: Array<{ id: LabelDensity; label: string }> = [
    { id: 'compact', label: 'Compact' },
    { id: 'standard', label: 'Standard' },
    { id: 'large', label: 'Large' },
    { id: 'xlarge', label: 'XL' },
    { id: 'xxlarge', label: 'XXL' },
  ];

  return (
    <main className="no-print mx-auto grid w-full max-w-[1440px] grid-cols-1 lg:flex-1 lg:min-h-0 lg:overflow-hidden lg:grid-cols-[minmax(360px,430px)_1fr]">
      {/* Left column: Saved "To" addresses dashboard */}
      <section
        aria-label="Saved recipient addresses"
        className="flex flex-col border-b border-[#e2e5ea] bg-white lg:min-h-0 lg:overflow-hidden lg:border-r lg:border-b-0"
      >
        <div className="shrink-0 px-5 pt-5 pb-4 sm:px-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[#16181d]">
                Saved addresses
              </h1>
              <p className="mt-0.5 text-xs text-[#667080] tabular-nums">
                {addresses.length} {addresses.length === 1 ? 'address' : 'addresses'}
                <span aria-hidden="true" className="mx-1.5 text-[#c0c6d0]">
                  ·
                </span>
                Select one to choose sender
              </p>
            </div>
            <button
              type="button"
              onClick={onAddAddress}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1e3a5f] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e3a5f] whitespace-nowrap shrink-0 transition-colors hover:bg-[#eff3f8]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add address
            </button>
          </div>

          <div className="relative mt-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8b94a3]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by name"
              aria-label="Search saved addresses by name"
              className="w-full rounded-md border border-[#d6dae2] bg-[#f8f9fb] py-2 pr-9 pl-9 text-sm text-[#16181d] placeholder:text-[#8b94a3] transition-colors focus:border-[#1e3a5f] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#667080] hover:bg-[#eaedf2] hover:text-[#16181d]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 divide-y divide-[#eceef2] overflow-y-auto border-t border-[#eceef2] thin-scroll lg:min-h-0 lg:[scrollbar-gutter:stable]">
          {addresses.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-[#16181d]">
                No addresses saved yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#667080]">
                Add your first recipient address with a quick textarea and optional weight.
              </p>
              <button
                type="button"
                onClick={onAddAddress}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162c49] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add first address
              </button>
            </div>
          ) : filteredAddresses.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-[#16181d]">
                No matches for "{searchQuery.trim()}"
              </p>
              <p className="mt-1 text-xs text-[#667080]">
                Try a different recipient name or clear the search filter.
              </p>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="mt-3 text-xs font-medium text-[#1e3a5f] hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            filteredAddresses.map((addr) => {
              const name = extractName(addr.address);
              const previewLines = extractBodyLines(addr.address).join(', ');
              const queuedCount = queue.filter((q) => q.toAddressId === addr.id).length;

              return (
                <div
                  key={addr.id}
                  className="group flex items-start justify-between gap-2 px-5 py-3.5 transition-colors hover:bg-[#f6f7fa] sm:px-6"
                >
                  <button
                    type="button"
                    onClick={() => onSelectAddress(addr)}
                    aria-label={`Select '${name}' to add to print queue`}
                    className="min-w-0 flex-1 text-left focus-visible:rounded"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="truncate text-sm font-semibold text-[#16181d] group-hover:text-[#1e3a5f] transition-colors">
                        {name}
                      </span>
                      {queuedCount > 0 && (
                        <span className="text-[11px] font-medium tabular-nums text-[#1e3a5f]">
                          · {queuedCount} queued
                        </span>
                      )}
                    </div>
                    {previewLines && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5b6270]">
                        {previewLines}
                      </p>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onEditAddress(addr)}
                      aria-label={`Edit '${name}'`}
                      className="rounded p-1.5 text-[#7a8394] hover:bg-[#e6eaf0] hover:text-[#16181d] transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAddress(addr)}
                      aria-label={`Delete '${name}'`}
                      className="rounded p-1.5 text-[#7a8394] hover:bg-[#fee2e2] hover:text-[#b91c1c] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Right column: Live A4 3-up Print Preview Panel */}
      <section
        aria-label="A4 print preview"
        className="flex flex-col bg-[#f1f3f6] lg:min-h-0 lg:overflow-hidden"
      >
        {/* Minimal single-row preview toolbar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#e2e5ea] bg-white px-5 py-3 sm:gap-3 sm:px-6">
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
            <div className="text-xs text-[#5b6270] tabular-nums">
              <span className="font-semibold text-[#16181d]">
                {queue.length} {queue.length === 1 ? 'label' : 'labels'}
              </span>
              <span aria-hidden="true" className="mx-1.5 text-[#c0c6d0]">
                ·
              </span>
              <span>
                {pageCount} A4 {pageCount === 1 ? 'sheet' : 'sheets'}
              </span>
              <span aria-hidden="true" className="mx-1.5 text-[#c0c6d0]">
                ·
              </span>
              <span className="font-mono text-[11px]">
                {LABEL_SPEC.labelWidthMm}×{LABEL_SPEC.labelHeightMm} mm
              </span>
            </div>
            {queue.length > 0 && (
              <button
                type="button"
                onClick={onClearQueue}
                className="text-xs font-medium text-[#667080] hover:text-[#b91c1c] whitespace-nowrap transition-colors sm:hidden"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              role="group"
              aria-label="Label text size"
              className="flex items-center rounded-md bg-[#eef0f4] p-0.5"
            >
              {densityOptions.map((opt) => {
                const active = settings.density === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ density: opt.id })}
                    className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-white text-[#16181d] shadow-xs'
                        : 'text-[#5b6270] hover:text-[#16181d]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showCutLines: !settings.showCutLines })}
              aria-pressed={settings.showCutLines}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                settings.showCutLines
                  ? 'border-[#1e3a5f]/30 bg-[#eff3f8] text-[#1e3a5f]'
                  : 'border-[#d6dae2] bg-white text-[#5b6270] hover:text-[#16181d]'
              }`}
            >
              Cut lines
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ showDateOnLabel: !settings.showDateOnLabel })
              }
              aria-pressed={settings.showDateOnLabel}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                settings.showDateOnLabel
                  ? 'border-[#1e3a5f]/30 bg-[#eff3f8] text-[#1e3a5f]'
                  : 'border-[#d6dae2] bg-white text-[#5b6270] hover:text-[#16181d]'
              }`}
            >
              Date
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ showSenderLabel: !settings.showSenderLabel })
              }
              aria-pressed={settings.showSenderLabel}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                settings.showSenderLabel
                  ? 'border-[#1e3a5f]/30 bg-[#eff3f8] text-[#1e3a5f]'
                  : 'border-[#d6dae2] bg-white text-[#5b6270] hover:text-[#16181d]'
              }`}
            >
              Title
            </button>

            {queue.length > 0 && (
              <button
                type="button"
                onClick={onClearQueue}
                className="hidden text-xs font-medium text-[#667080] hover:text-[#b91c1c] whitespace-nowrap transition-colors sm:inline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Drafting canvas displaying proportional A4 sheets (3 labels per sheet) */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 thin-scroll lg:min-h-0 lg:[scrollbar-gutter:stable]">
          {pages.length === 0 ? (
            <div className="mx-auto flex max-w-[600px] flex-col items-center justify-center rounded-md border border-dashed border-[#c7cdd8] bg-white/75 px-8 py-20 text-center">
              <p className="text-sm font-semibold text-[#16181d]">
                Your print sheet is empty
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#5b6270]">
                Select any saved address on the left and pick a preconfigured sender to
                place labels onto an A4 sheet (3 labels per page).
              </p>
              <div className="mt-5 font-mono text-[11px] text-[#7a8394] tabular-nums">
                A4 {LABEL_SPEC.a4WidthMm}×{LABEL_SPEC.a4HeightMm} mm · 1/3rd label{' '}
                {LABEL_SPEC.labelWidthMm}×{LABEL_SPEC.labelHeightMm} mm
              </div>
            </div>
          ) : (
            <div
              ref={previewSheetWrapperRef}
              className="mx-auto flex max-w-[560px] flex-col items-center gap-8"
            >
              {pages.map((slots, pageIndex) => {
                const pageClippedCount = slots.reduce(
                  (count, slot) => (slot && overflowById[slot.id] ? count + 1 : count),
                  0,
                );
                return (
                <div key={`preview-page-${pageIndex}`} className="w-full">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-[#667080] tabular-nums">
                    <div className="flex items-center gap-2">
                      <span>
                        Page {pageIndex + 1} of {pages.length}
                      </span>
                      {pageClippedCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {pageClippedCount} clipped
                        </span>
                      )}
                    </div>
                    <span className="font-mono">
                      A4 portrait · {LABEL_SPEC.labelsPerPage} slots
                    </span>
                  </div>

                  {/* Proportional A4 sheet: 210 x 297 */}
                  <div
                    data-testid="preview-a4-sheet"
                    className="grid w-full grid-rows-3 overflow-hidden rounded-[3px] border border-[#cfd5df] bg-white shadow-[0_6px_24px_-12px_rgba(15,23,42,0.18)]"
                    style={{
                      aspectRatio: `${LABEL_SPEC.a4WidthMm} / ${LABEL_SPEC.a4HeightMm}`,
                    }}
                  >
                    {slots.map((item, slotIndex) => {
                      const isLastSlot = slotIndex === slots.length - 1;
                      if (!item) {
                        return (
                          <div
                            key={`preview-empty-${pageIndex}-${slotIndex}`}
                            className={`flex items-center justify-center bg-[#fafbfc] px-6 text-center ${
                              !isLastSlot && settings.showCutLines
                                ? 'border-b border-dashed border-[#c7cdd8]'
                                : !isLastSlot
                                  ? 'border-b border-[#eceef2]'
                                  : ''
                            }`}
                          >
                            <span className="text-xs text-[#9aa3b2] tabular-nums">
                              Empty slot {slotIndex + 1} of {LABEL_SPEC.labelsPerPage}
                            </span>
                          </div>
                        );
                      }

                      const labelName = extractName(item.toAddress);
                      const isOverflowing = Boolean(overflowById[item.id]);

                      return (
                        <div
                          key={`preview-item-${item.id}`}
                          data-testid="preview-label-slot"
                          className={`group relative h-full w-full overflow-hidden ${
                            settings.showCutLines && !isLastSlot
                              ? 'border-b border-dashed border-[#6b7280]'
                              : ''
                          }`}
                        >
                          <div
                            style={{
                              width: `${LABEL_SPEC.a4WidthMm}mm`,
                              height: `${LABEL_SPEC.labelHeightMm}mm`,
                              transform: `scale(${previewScale})`,
                              transformOrigin: 'top left',
                            }}
                          >
                            <LabelCard
                              item={item}
                              settings={settings}
                              showBottomCutLine={false}
                              slotIndex={slotIndex}
                              onOverflowChange={handleOverflowChange}
                            />
                          </div>

                          {isOverflowing && (
                            <>
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-amber-500/75"
                              />
                              <div
                                role="status"
                                title="Some address text exceeds the fixed 99mm label slot and will be cut off when printed. Shorten the text or pick a smaller size."
                                className="pointer-events-none absolute top-2 left-1/2 z-10 inline-flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-1 rounded-full border border-amber-300 bg-amber-50/95 px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-amber-800 shadow-xs"
                              >
                                <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" aria-hidden="true" />
                                <span>
                                  Text clipped
                                  <span className="hidden sm:inline"> — shorten or resize</span>
                                </span>
                              </div>
                            </>
                          )}

                          {/* Hover/focus label action controls positioned in open right-middle space so TO, WT, and FROM never collide */}
                          <div className="absolute top-[48%] right-4 flex -translate-y-1/2 items-center gap-1 rounded-md border border-[#cfd5df] bg-white p-1 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                            <button
                              type="button"
                              onClick={() => onChangeQueueSender(item)}
                              aria-label={`Edit sender and weight for '${labelName}'`}
                              title="Edit sender or weight"
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#3b414d] hover:bg-[#eef1f5] hover:text-[#1e3a5f] transition-colors"
                            >
                              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateQueueItem(item)}
                              aria-label={`Duplicate label for '${labelName}'`}
                              title="Duplicate label"
                              className="rounded p-1 text-[#3b414d] hover:bg-[#eef1f5] hover:text-[#1e3a5f] transition-colors"
                            >
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveQueueItem(item.id)}
                              aria-label={`Remove label for '${labelName}' from print sheet`}
                              title="Remove from sheet"
                              className="rounded p-1 text-[#3b414d] hover:bg-[#fee2e2] hover:text-[#b91c1c] transition-colors"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
