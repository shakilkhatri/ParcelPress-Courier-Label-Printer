import { AlertTriangle, Download } from 'lucide-react';
import {
  BACKUP_REMINDER_DAYS,
  formatBackupDate,
  getDaysSinceBackup,
} from '../utils/labelLogic';

interface BackupReminderModalProps {
  lastBackupAt: string | null;
  firstUsedAt: string;
  addressCount: number;
  senderCount: number;
  onBackupNow: () => void;
  onSkipForSession: () => void;
}

export function BackupReminderModal({
  lastBackupAt,
  firstUsedAt,
  addressCount,
  senderCount,
  onBackupNow,
  onSkipForSession,
}: BackupReminderModalProps) {
  const daysElapsed = getDaysSinceBackup(lastBackupAt ?? firstUsedAt) ?? BACKUP_REMINDER_DAYS;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/50 p-4 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="backup-reminder-title"
      aria-describedby="backup-reminder-desc"
    >
      <div className="w-full max-w-md rounded-lg border border-[#f59e0b]/40 bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-[#eceef2] px-5 py-4">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fef3c7] text-[#b45309]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="backup-reminder-title"
              className="text-sm font-semibold text-[#16181d]"
            >
              Backup required — {daysElapsed} days since last backup
            </h2>
            <p className="mt-0.5 text-xs text-[#667080]">
              Last backup:{' '}
              <span className="font-medium text-[#16181d]">
                {lastBackupAt ? formatBackupDate(lastBackupAt) : 'Never'}
              </span>
            </p>
          </div>
        </div>

        <div id="backup-reminder-desc" className="space-y-3 px-5 py-4 text-sm leading-relaxed text-[#4f5664]">
          <p>
            All changes are saved <strong className="font-semibold text-[#16181d]">only in this browser</strong>.
            Nothing is saved on any server, so clearing browser data or switching devices
            will permanently erase your saved addresses and senders.
          </p>
          <div className="rounded-md border border-[#e2e5ea] bg-[#f8f9fb] px-3.5 py-2.5 text-xs text-[#4f5664] tabular-nums">
            Current local data:{' '}
            <strong className="font-semibold text-[#16181d]">
              {addressCount} {addressCount === 1 ? 'address' : 'addresses'}
            </strong>{' '}
            ·{' '}
            <strong className="font-semibold text-[#16181d]">
              {senderCount} {senderCount === 1 ? 'sender' : 'senders'}
            </strong>
          </div>
          <p className="text-xs text-[#667080]">
            ParcelPress prompts for a backup every {BACKUP_REMINDER_DAYS} days to keep
            your data safe.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eceef2] px-5 py-3.5">
          <button
            type="button"
            onClick={onSkipForSession}
            className="text-xs font-medium text-[#667080] hover:text-[#16181d] transition-colors"
          >
            Remind me next visit
          </button>
          <button
            type="button"
            onClick={onBackupNow}
            className="inline-flex items-center gap-2 rounded-md bg-[#1e3a5f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162c49] transition-colors"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download backup now
          </button>
        </div>
      </div>
    </div>
  );
}
