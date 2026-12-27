import {
  LABEL_SPEC,
  type AppBackupData,
  type LabelDensity,
  type PrintQueueItem,
  type PrintSettings,
  type SavedAddress,
  type SenderAddress,
} from '../types/labels';

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  showCutLines: true,
  showSenderLabel: true,
  density: 'standard',
  showDateOnLabel: false,
};

/**
 * Generates a collision-resistant local identifier without external libraries.
 */
export function generateId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`;
}

/**
 * Normalizes multiline address text: trims outer whitespace and normalizes line endings.
 */
export function normalizeAddress(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Normalizes optional weight string. Returns undefined when empty.
 */
export function normalizeWeight(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Extracts the recipient name from the first non-empty line of the address textarea.
 */
export function extractName(address: string): string {
  const lines = normalizeAddress(address)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines[0] ?? 'Untitled Recipient';
}

/**
 * Extracts all lines after the first non-empty line (street, city, postcode, phone).
 */
export function extractBodyLines(address: string): string[] {
  const lines = normalizeAddress(address)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return lines.slice(1);
}

/**
 * Filters saved addresses by recipient name (primary) or full address text.
 * Prioritizes exact/prefix name matches at the top of the returned array.
 */
export function filterAddresses(
  addresses: SavedAddress[],
  query: string,
): SavedAddress[] {
  const q = query.trim().toLowerCase();
  if (!q) return addresses;

  const matched = addresses.filter((item) => {
    const name = extractName(item.address).toLowerCase();
    const fullText = item.address.toLowerCase();
    return name.includes(q) || fullText.includes(q);
  });

  return matched.sort((a, b) => {
    const nameA = extractName(a.address).toLowerCase();
    const nameB = extractName(b.address).toLowerCase();
    const aStarts = nameA.startsWith(q) ? 0 : 1;
    const bStarts = nameB.startsWith(q) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    const aNameMatch = nameA.includes(q) ? 0 : 1;
    const bNameMatch = nameB.includes(q) ? 0 : 1;
    if (aNameMatch !== bNameMatch) return aNameMatch - bNameMatch;
    return nameA.localeCompare(nameB);
  });
}

/**
 * Chunks queued labels into A4 sheets of exactly LABEL_SPEC.labelsPerPage (3) slots.
 */
export function paginateLabels(
  items: PrintQueueItem[],
  perPage: number = LABEL_SPEC.labelsPerPage,
): Array<Array<PrintQueueItem | null>> {
  const safePerPage = Math.max(1, Math.floor(perPage));
  if (items.length === 0) return [];

  const pages: Array<Array<PrintQueueItem | null>> = [];
  for (let i = 0; i < items.length; i += safePerPage) {
    const chunk: Array<PrintQueueItem | null> = items.slice(i, i + safePerPage);
    while (chunk.length < safePerPage) {
      chunk.push(null);
    }
    pages.push(chunk);
  }
  return pages;
}

/**
 * Computes how many A4 sheets will be printed for a given queue length.
 */
export function calculatePageCount(
  labelCount: number,
  perPage: number = LABEL_SPEC.labelsPerPage,
): number {
  if (labelCount <= 0) return 0;
  return Math.ceil(labelCount / Math.max(1, Math.floor(perPage)));
}

/**
 * Builds a structured, versioned JSON backup object.
 */
export function createBackupPayload(params: {
  addresses: SavedAddress[];
  senders: SenderAddress[];
  settings: PrintSettings;
  now?: Date;
}): AppBackupData {
  return {
    app: 'ParcelPress',
    version: 1,
    exportedAt: (params.now ?? new Date()).toISOString(),
    labelSpec: { ...LABEL_SPEC },
    addresses: params.addresses,
    senders: params.senders,
    settings: { ...params.settings },
  };
}

export const BACKUP_REMINDER_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns whole days elapsed since the given ISO backup timestamp,
 * or null if missing or invalid.
 */
export function getDaysSinceBackup(
  lastBackupAt: string | null,
  now: Date = new Date(),
): number | null {
  if (!lastBackupAt) return null;
  const parsed = Date.parse(lastBackupAt);
  if (Number.isNaN(parsed)) return null;
  const diffMs = now.getTime() - parsed;
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / MS_PER_DAY);
}

/**
 * Returns true when a recorded backup is at least intervalDays (default 30) old.
 */
export function isBackupDue(
  lastBackupAt: string | null,
  now: Date = new Date(),
  intervalDays: number = BACKUP_REMINDER_DAYS,
): boolean {
  const days = getDaysSinceBackup(lastBackupAt, now);
  if (days === null) return false;
  return days >= intervalDays;
}

/**
 * Formats an ISO backup timestamp into a short local date string (e.g. "27 Dec 2026").
 */
export function formatBackupDate(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

/**
 * Generates a clean timestamped filename for backup exports.
 */
export function createBackupFilename(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `parcelpress-backup-${y}-${m}-${d}.json`;
}

function isValidDensity(value: unknown): value is LabelDensity {
  return (
    value === 'compact' ||
    value === 'standard' ||
    value === 'large' ||
    value === 'xlarge' ||
    value === 'xxlarge'
  );
}

export type BackupParseResult =
  | {
      ok: true;
      data: {
        addresses: SavedAddress[];
        senders: SenderAddress[];
        settings: PrintSettings;
        exportedAt: string;
      };
    }
  | { ok: false; error: string };

/**
 * Validates and parses an imported JSON backup file without mutating app state.
 */
export function parseAndValidateBackup(rawJson: string): BackupParseResult {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Could not read this file as valid JSON. Please choose a ParcelPress backup file.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup file format is invalid.' };
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.addresses) || !Array.isArray(record.senders)) {
    return {
      ok: false,
      error: 'Backup file is missing the saved addresses or sender list.',
    };
  }

  const nowIso = new Date().toISOString();
  const addresses: SavedAddress[] = [];
  for (const entry of record.addresses) {
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: 'Backup contains an invalid recipient address entry.' };
    }
    const item = entry as Record<string, unknown>;
    const normalizedAddr =
      typeof item.address === 'string' ? normalizeAddress(item.address) : '';
    if (!normalizedAddr) {
      return { ok: false, error: 'Backup contains an empty recipient address.' };
    }
    addresses.push({
      id:
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim()
          : generateId('addr'),
      address: normalizedAddr,
      createdAt:
        typeof item.createdAt === 'string' && item.createdAt.trim().length > 0
          ? item.createdAt
          : nowIso,
      updatedAt:
        typeof item.updatedAt === 'string' && item.updatedAt.trim().length > 0
          ? item.updatedAt
          : nowIso,
    });
  }

  const senders: SenderAddress[] = [];
  for (const entry of record.senders) {
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: 'Backup contains an invalid sender address entry.' };
    }
    const item = entry as Record<string, unknown>;
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const address =
      typeof item.address === 'string' ? normalizeAddress(item.address) : '';
    if (!title || !address) {
      return {
        ok: false,
        error: 'Backup contains a sender entry missing a title or address.',
      };
    }
    senders.push({
      id:
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim()
          : generateId('snd'),
      title,
      address,
    });
  }

  const rawSettings =
    record.settings && typeof record.settings === 'object'
      ? (record.settings as Record<string, unknown>)
      : {};

  const settings: PrintSettings = {
    showCutLines:
      typeof rawSettings.showCutLines === 'boolean'
        ? rawSettings.showCutLines
        : DEFAULT_PRINT_SETTINGS.showCutLines,
    showSenderLabel:
      typeof rawSettings.showSenderLabel === 'boolean'
        ? rawSettings.showSenderLabel
        : DEFAULT_PRINT_SETTINGS.showSenderLabel,
    density: isValidDensity(rawSettings.density)
      ? rawSettings.density
      : DEFAULT_PRINT_SETTINGS.density,
    showDateOnLabel:
      typeof rawSettings.showDateOnLabel === 'boolean'
        ? rawSettings.showDateOnLabel
        : DEFAULT_PRINT_SETTINGS.showDateOnLabel,
  };

  return {
    ok: true,
    data: {
      addresses,
      senders,
      settings,
      exportedAt:
        typeof record.exportedAt === 'string' ? record.exportedAt : nowIso,
    },
  };
}
