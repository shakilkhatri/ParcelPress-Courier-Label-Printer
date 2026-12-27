import type { PrintQueueItem, PrintSettings } from '../types/labels';
import { extractBodyLines, extractName } from '../utils/labelLogic';

interface LabelCardProps {
  item: PrintQueueItem;
  settings: PrintSettings;
  isPrintMode?: boolean;
  showBottomCutLine?: boolean;
  slotIndex?: number;
}

const DENSITY_CLASSES = {
  compact: {
    toName: 'text-[15px] leading-tight',
    toBody: 'text-[12px] leading-[1.35]',
    fromText: 'text-[10.5px] leading-[1.35]',
    weight: 'text-[13px]',
  },
  standard: {
    toName: 'text-[18px] leading-tight',
    toBody: 'text-[13.5px] leading-[1.38]',
    fromText: 'text-[11px] leading-[1.35]',
    weight: 'text-[14px]',
  },
  large: {
    toName: 'text-[21px] leading-tight',
    toBody: 'text-[15px] leading-[1.38]',
    fromText: 'text-[11.5px] leading-[1.35]',
    weight: 'text-[15px]',
  },
  xlarge: {
    toName: 'text-[24px] leading-tight',
    toBody: 'text-[16.5px] leading-[1.35]',
    fromText: 'text-[12px] leading-[1.32]',
    weight: 'text-[16px]',
  },
  xxlarge: {
    toName: 'text-[27px] leading-tight',
    toBody: 'text-[18px] leading-[1.32]',
    fromText: 'text-[12.5px] leading-[1.3]',
    weight: 'text-[17px]',
  },
} as const;

const PRINT_DENSITY_STYLES = {
  compact: {
    toName: '15pt',
    toBody: '10.5pt',
    fromText: '8.5pt',
    eyebrow: '7pt',
    weight: '11pt',
  },
  standard: {
    toName: '18.5pt',
    toBody: '12pt',
    fromText: '9.5pt',
    eyebrow: '7.5pt',
    weight: '12pt',
  },
  large: {
    toName: '21.5pt',
    toBody: '13.5pt',
    fromText: '10pt',
    eyebrow: '8pt',
    weight: '13pt',
  },
  xlarge: {
    toName: '24.5pt',
    toBody: '15pt',
    fromText: '10.5pt',
    eyebrow: '8.5pt',
    weight: '14pt',
  },
  xxlarge: {
    toName: '27.5pt',
    toBody: '16.5pt',
    fromText: '11pt',
    eyebrow: '9pt',
    weight: '15pt',
  },
} as const;

export function LabelCard({
  item,
  settings,
  isPrintMode = false,
  showBottomCutLine = false,
}: LabelCardProps) {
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

  if (isPrintMode) {
    const p = PRINT_DENSITY_STYLES[settings.density];
    return (
      <div
        className="print-label-slot relative flex flex-col justify-between bg-white text-black"
        style={{
          padding: '8mm 11mm 7mm 11mm',
          borderBottom: showBottomCutLine ? '1px dashed #6b7280' : 'none',
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        }}
      >
        <div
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
                <span className="font-normal text-[#374151]" style={{ fontSize: p.fromText }}>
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
          className="flex items-end justify-between border-t border-[#111827]/25"
          style={{ paddingTop: '3mm', marginTop: '3mm' }}
        >
          <div className="min-w-0 pr-6">
            <div
              className="font-semibold tracking-[0.12em] text-[#4b5563]"
              style={{ fontSize: p.eyebrow, marginBottom: '0.8mm' }}
            >
              FROM{settings.showSenderLabel && item.fromTitle ? ` · ${item.fromTitle}` : ''}
            </div>
            <div
              className="text-[#1f2937]"
              style={{ fontSize: p.fromText, lineHeight: 1.32 }}
            >
              {fromLines.join(', ')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const d = DENSITY_CLASSES[settings.density];

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between bg-white px-5 py-4 text-[#111318] sm:px-6 sm:py-4.5 ${
        showBottomCutLine ? 'border-b border-dashed border-[#9aa3b2]' : ''
      }`}
    >
      <div className="min-h-0 flex-1 overflow-hidden">
        <div className="mb-1 flex items-baseline justify-between gap-4">
          <span className="text-[10px] font-semibold tracking-[0.14em] text-[#5b6270]">
            DELIVER TO
          </span>
          <div className="flex items-baseline gap-3 font-mono tabular-nums text-[#111318]">
            {settings.showDateOnLabel && (
              <span className="text-[10px] font-normal text-[#5b6270]">
                {todayFormatted}
              </span>
            )}
            {item.weight && (
              <span className={`font-semibold ${d.weight}`}>WT: {item.weight}</span>
            )}
          </div>
        </div>

        <div className={`font-bold tracking-tight text-[#111318] ${d.toName}`}>
          {toName}
        </div>
        <div className={`mt-1 text-[#262a33] ${d.toBody}`}>
          {toBodyLines.map((line, index) => (
            <div key={index} className="truncate sm:whitespace-normal">
              {line}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2 border-t border-[#16181d]/15 pt-2">
        <div className="mb-0.5 text-[10px] font-semibold tracking-[0.12em] text-[#5b6270]">
          FROM{settings.showSenderLabel && item.fromTitle ? ` · ${item.fromTitle}` : ''}
        </div>
        <div className={`line-clamp-2 text-[#2c313b] ${d.fromText}`}>
          {fromLines.join(', ')}
        </div>
      </div>
    </div>
  );
}
