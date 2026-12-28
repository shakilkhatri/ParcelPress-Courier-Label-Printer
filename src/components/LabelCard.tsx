import { useLayoutEffect, useRef } from 'react';
import type { PrintQueueItem, PrintSettings } from '../types/labels';
import { extractBodyLines, extractName } from '../utils/labelLogic';

interface LabelCardProps {
  item: PrintQueueItem;
  settings: PrintSettings;
  isPrintMode?: boolean;
  showBottomCutLine?: boolean;
  slotIndex?: number;
  onOverflowChange?: (itemId: string, isOverflowing: boolean) => void;
}

const LABEL_DENSITY_STYLES = {
  compact: {
    toName: '15pt',
    toBody: '10.5pt',
    fromText: '9.5pt',
    eyebrow: '7pt',
    weight: '11pt',
  },
  standard: {
    toName: '18.5pt',
    toBody: '12pt',
    fromText: '11pt',
    eyebrow: '7.5pt',
    weight: '12pt',
  },
  large: {
    toName: '21.5pt',
    toBody: '13.5pt',
    fromText: '12pt',
    eyebrow: '8pt',
    weight: '13pt',
  },
  xlarge: {
    toName: '24.5pt',
    toBody: '15pt',
    fromText: '13pt',
    eyebrow: '8.5pt',
    weight: '14pt',
  },
  xxlarge: {
    toName: '27.5pt',
    toBody: '16.5pt',
    fromText: '14pt',
    eyebrow: '9pt',
    weight: '15pt',
  },
} as const;

export function LabelCard({
  item,
  settings,
  isPrintMode = false,
  showBottomCutLine = false,
  onOverflowChange,
}: LabelCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const toSectionRef = useRef<HTMLDivElement>(null);
  const fromSectionRef = useRef<HTMLDivElement>(null);

  const toName = extractName(item.toAddress);
  const toBodyLines = extractBodyLines(item.toAddress);
  const fromLines = item.fromAddress
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const todayFormatted = new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const p = LABEL_DENSITY_STYLES[settings.density];

  useLayoutEffect(() => {
    if (isPrintMode || !onOverflowChange) return;

    let active = true;
    const checkOverflow = () => {
      if (!active) return;
      const card = cardRef.current;
      const toSection = toSectionRef.current;
      const fromSection = fromSectionRef.current;
      const tolerance = 2; // Ignore sub-pixel rounding and descender hairlines

      const isOverflowing = Boolean(
        (card &&
          (card.scrollHeight > card.clientHeight + tolerance ||
            card.scrollWidth > card.clientWidth + tolerance)) ||
          (toSection &&
            (toSection.scrollHeight > toSection.clientHeight + tolerance ||
              toSection.scrollWidth > toSection.clientWidth + tolerance)) ||
          (fromSection &&
            fromSection.scrollWidth > fromSection.clientWidth + tolerance),
      );

      onOverflowChange(item.id, isOverflowing);
    };

    checkOverflow();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(checkOverflow);
    }

    return () => {
      active = false;
    };
  }, [
    isPrintMode,
    onOverflowChange,
    item.id,
    item.toAddress,
    item.fromAddress,
    item.fromTitle,
    item.weight,
    settings.density,
    settings.showDateOnLabel,
    settings.showSenderLabel,
  ]);

  // Single unified physical-mm layout used for both scaled dashboard preview and real print output
  return (
    <div
      ref={cardRef}
      className={`${isPrintMode ? 'print-label-slot ' : ''}relative flex flex-col justify-between bg-white text-black`}
      style={{
        width: '210mm',
        height: '99mm',
        boxSizing: 'border-box',
        overflow: 'hidden',
        padding: '8mm 11mm 7mm 11mm',
        borderBottom: showBottomCutLine ? '1px dashed #6b7280' : 'none',
        fontFamily:
          'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <div
        ref={toSectionRef}
        className="flex flex-1 flex-col justify-start"
        style={{ minHeight: 0, overflow: 'hidden' }}
      >
        <div
          className="flex items-baseline justify-between"
          style={{ marginBottom: '2.5mm' }}
        >
          <span
            className="font-semibold tracking-[0.14em] text-[#374151]"
            style={{ fontSize: p.eyebrow }}
          >
            DELIVER TO
          </span>
          <div
            className="flex items-baseline gap-4 font-mono tabular-nums text-black"
            style={{ fontSize: p.weight }}
          >
            {settings.showDateOnLabel && (
              <span
                className="font-normal text-[#374151]"
                style={{ fontSize: p.fromText }}
              >
                {todayFormatted}
              </span>
            )}
            {item.weight && (
              <span className="font-bold">WT: {item.weight}</span>
            )}
          </div>
        </div>

        <div
          className="font-bold tracking-tight text-black"
          style={{ fontSize: p.toName, lineHeight: 1.15, marginBottom: '1.5mm' }}
        >
          {toName}
        </div>

        <div
          className="text-[#111827]"
          style={{ fontSize: p.toBody, lineHeight: 1.38 }}
        >
          {toBodyLines.map((line, index) => (
            <div key={index}>{line}</div>
          ))}
        </div>
      </div>

      <div
        ref={fromSectionRef}
        className="flex items-end justify-end border-t border-[#111827]/20"
        style={{ paddingTop: '3mm', marginTop: '3mm' }}
      >
        <div className="ml-auto min-w-0 max-w-[90%] text-right">
          <div
            className="font-semibold tracking-[0.06em] text-[#374151]"
            style={{ fontSize: p.fromText, marginBottom: '1mm' }}
          >
            FROM{settings.showSenderLabel && item.fromTitle ? ` · ${item.fromTitle}` : ''}
          </div>
          <div
            className="text-[#1f2937]"
            style={{ fontSize: p.toBody, lineHeight: 1.38 }}
          >
            {fromLines.join(', ')}
          </div>
        </div>
      </div>
    </div>
  );
}
