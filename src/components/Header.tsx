import { Printer } from 'lucide-react';
import type { AppView } from '../types/labels';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  queueCount: number;
  onPrint: () => void;
}

export function Header({
  activeView,
  onChangeView,
  queueCount,
  onPrint,
}: HeaderProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'workspace', label: 'Dashboard' },
    { id: 'senders', label: 'Senders' },
    { id: 'backup', label: 'Backup' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 shrink-0 border-b border-[#e2e5ea] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('workspace')}
          className="text-sm font-semibold tracking-tight text-[#16181d] whitespace-nowrap shrink-0 hover:text-[#1e3a5f] transition-colors sm:text-base"
        >
          ParcelPress
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3 sm:gap-7"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-xs font-medium whitespace-nowrap shrink-0 transition-colors sm:text-sm ${
                  isActive
                    ? 'text-[#1e3a5f]'
                    : 'text-[#5b6270] hover:text-[#16181d]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1e3a5f]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrint}
            disabled={queueCount === 0}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#162c49] disabled:cursor-not-allowed disabled:bg-[#cbd2dc] disabled:text-[#667080] sm:gap-2 sm:px-3.5 sm:py-2"
          >
            <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <span className="sm:hidden">Print</span>
              <span className="hidden sm:inline">Print labels</span>
              {queueCount > 0 ? (
                <span className="tabular-nums opacity-85">{` (${queueCount})`}</span>
              ) : null}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
