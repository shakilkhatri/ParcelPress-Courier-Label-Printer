import type { PrintQueueItem, PrintSettings } from '../types/labels';
import { paginateLabels } from '../utils/labelLogic';
import { LabelCard } from './LabelCard';

interface PrintSheetContainerProps {
  queue: PrintQueueItem[];
  settings: PrintSettings;
}

export function PrintSheetContainer({
  queue,
  settings,
}: PrintSheetContainerProps) {
  const pages = paginateLabels(queue);

  if (pages.length === 0) return null;

  return (
    <div className="print-only-container" aria-hidden="true">
      {pages.map((slots, pageIndex) => (
        <div key={`print-page-${pageIndex}`} className="print-a4-sheet">
          {slots.map((item, slotIndex) => {
            const isLastSlot = slotIndex === slots.length - 1;
            if (!item) {
              return (
                <div
                  key={`print-empty-${pageIndex}-${slotIndex}`}
                  className="print-label-slot"
                  style={{
                    borderBottom:
                      settings.showCutLines && !isLastSlot
                        ? '1px dashed #d1d5db'
                        : 'none',
                  }}
                />
              );
            }
            return (
              <LabelCard
                key={`print-item-${item.id}`}
                item={item}
                settings={settings}
                isPrintMode
                showBottomCutLine={settings.showCutLines && !isLastSlot}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
