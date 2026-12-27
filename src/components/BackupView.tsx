import { useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Download, Upload } from 'lucide-react';
import {
  LABEL_SPEC,
  type PrintSettings,
  type SavedAddress,
  type SenderAddress,
} from '../types/labels';
import {
  BACKUP_REMINDER_DAYS,
  formatBackupDate,
  getDaysSinceBackup,
  parseAndValidateBackup,
} from '../utils/labelLogic';

interface BackupViewProps {
  addresses: SavedAddress[];
  senders: SenderAddress[];
  lastBackupAt: string | null;
  backupOverdue: boolean;
  onExportBackup: () => void;
  onRestoreBackup: (data: {
    addresses: SavedAddress[];
    senders: SenderAddress[];
    settings: PrintSettings;
    exportedAt: string;
  }) => void;
}

export function BackupView({
  addresses,
  senders,
  lastBackupAt,
  backupOverdue,
  onExportBackup,
  onRestoreBackup,
}: BackupViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    fileName: string;
    exportedAt: string;
    addresses: SavedAddress[];
    senders: SenderAddress[];
    settings: PrintSettings;
  } | null>(null);

  const daysSinceBackup = getDaysSinceBackup(lastBackupAt);
  const daysRemaining =
    daysSinceBackup === null ? null : Math.max(0, BACKUP_REMINDER_DAYS - daysSinceBackup);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportError(null);
    setPendingRestore(null);

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackup(content);
      if (!result.ok) {
        setImportError(result.error);
      } else {
        setPendingRestore({
          fileName: file.name,
          ...result.data,
        });
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      setImportError('Could not read the selected file.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    onRestoreBackup({
      addresses: pendingRestore.addresses,
      senders: pendingRestore.senders,
      settings: pendingRestore.settings,
      exportedAt: pendingRestore.exportedAt,
    });
    setPendingRestore(null);
  };

  return (
    <main className="no-print mx-auto max-w-[900px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-[#e2e5ea] pb-5">
        <h1 className="text-xl font-semibold tracking-tight text-[#16181d]">
          Backup and restore
        </h1>
        <p className="mt-1 text-sm text-[#5b6270]">
          All changes are saved only in your browser — we do not save anything on any
          server. Please back up frequently to avoid losing your data.
        </p>
      </div>

      {/* Clean unboxed summary row */}
      <div className="grid grid-cols-1 gap-6 border-b border-[#e2e5ea] py-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="text-xs text-[#667080]">Saved addresses</div>
          <div className="mt-1 text-2xl font-semibold tracking-tight text-[#16181d] tabular-nums">
            {addresses.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#667080]">Preconfigured senders</div>
          <div className="mt-1 text-2xl font-semibold tracking-tight text-[#16181d] tabular-nums">
            {senders.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#667080]">Last backup</div>
          <div
            className={`mt-1 text-lg font-semibold tracking-tight ${
              backupOverdue ? 'text-[#b45309]' : 'text-[#16181d]'
            }`}
          >
            {lastBackupAt ? formatBackupDate(lastBackupAt) : 'Never'}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-[#667080] tabular-nums">
            {backupOverdue && (
              <AlertTriangle className="h-3 w-3 text-[#b45309]" aria-hidden="true" />
            )}
            {daysSinceBackup === null
              ? `Reminder after ${BACKUP_REMINDER_DAYS} days`
              : backupOverdue
                ? `${daysSinceBackup} days ago · Backup due`
                : daysSinceBackup === 0
                  ? `Today · Next due in ${BACKUP_REMINDER_DAYS} days`
                  : `${daysSinceBackup} ${daysSinceBackup === 1 ? 'day' : 'days'} ago · Next due in ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'}`}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#667080]">Label size constant</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#16181d] tabular-nums">
            {LABEL_SPEC.labelWidthMm} × {LABEL_SPEC.labelHeightMm} mm
          </div>
          <div className="mt-0.5 text-xs text-[#667080] tabular-nums">
            1/3rd of A4 ({LABEL_SPEC.labelsPerPage} per sheet)
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Export */}
        <section className="flex flex-col justify-between rounded-lg border border-[#e2e5ea] bg-white p-6">
          <div>
            <h2 className="text-base font-semibold text-[#16181d]">Export backup</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5b6270]">
              Download a JSON file containing every saved recipient address, sender
              profile, and print layout preference.
            </p>
          </div>
          <div className="mt-6">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 rounded-md bg-[#1e3a5f] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162c49] transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export backup JSON
            </button>
          </div>
        </section>

        {/* Import */}
        <section className="flex flex-col justify-between rounded-lg border border-[#e2e5ea] bg-white p-6">
          <div>
            <h2 className="text-base font-semibold text-[#16181d]">Import backup</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5b6270]">
              Restore a previously exported ParcelPress JSON file. Data is checked before
              replacing your current list.
            </p>
          </div>

          <div className="mt-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              aria-label="Choose backup JSON file"
              className="sr-only"
              id="backup-file-input"
            />
            <label
              htmlFor="backup-file-input"
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#1e3a5f] bg-white px-4 py-2.5 text-xs font-semibold text-[#1e3a5f] hover:bg-[#eff3f8] transition-colors"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Choose backup file
            </label>
          </div>
        </section>
      </div>

      {importError && (
        <div
          role="alert"
          className="mt-5 rounded-md border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b]"
        >
          {importError}
        </div>
      )}

      {pendingRestore && (
        <div className="mt-5 rounded-lg border border-[#cfd8e3] bg-[#f4f7fb] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#16181d]">
                Ready to restore "{pendingRestore.fileName}"
              </h3>
              <p className="mt-1 text-xs text-[#4f5664] tabular-nums">
                {pendingRestore.addresses.length} recipient addresses ·{' '}
                {pendingRestore.senders.length} sender profiles
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="rounded-md border border-[#d6dae2] bg-white px-3.5 py-2 text-xs font-medium text-[#3b414d] hover:bg-[#f4f5f7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestore}
                className="rounded-md bg-[#1e3a5f] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162c49]"
              >
                Restore backup
              </button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
