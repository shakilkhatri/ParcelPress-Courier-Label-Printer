import type {
  PrintQueueItem,
  PrintSettings,
  SavedAddress,
  SenderAddress,
} from '../types/labels';
import { DEFAULT_PRINT_SETTINGS } from './labelLogic';

const STORAGE_KEYS = {
  addresses: 'parcelpress_addresses_v1',
  senders: 'parcelpress_senders_v1',
  queue: 'parcelpress_queue_v1',
  settings: 'parcelpress_settings_v1',
  lastBackupAt: 'parcelpress_last_backup_at_v1',
  firstUsedAt: 'parcelpress_first_used_at_v1',
} as const;

export const DEFAULT_SENDERS: SenderAddress[] = [
  {
    id: 'snd_warehouse',
    title: 'Main Warehouse',
    address:
      'Northgate Goods Co.\nUnit 14, Industrial Estate\nDock Road, Manchester M1 4BT\nTel: 0161 555 0142',
  },
  {
    id: 'snd_retail',
    title: 'City Retail Store',
    address:
      'Northgate Flagship Store\n28 High Street, Ground Floor\nLeeds LS1 6AZ\nTel: 0113 555 0198',
  },
  {
    id: 'snd_online',
    title: 'Online Dispatch',
    address:
      'Northgate Online Fulfillment\nBay 4, Meadow Lane Park\nSheffield S2 4PU\nTel: 0114 555 0175',
  },
  {
    id: 'snd_returns',
    title: 'Returns Desk',
    address:
      'Northgate Returns Dept.\nSuite B, Station Annex\nYork YO1 6JT\nTel: 01904 555 0119',
  },
];

export const DEFAULT_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr_1',
    address:
      'Aarav Mehta\n42 Parkview Residency, Flat 3B\nKoregaon Park, Pune 411001\nPh: +91 98201 44512',
    createdAt: '2026-12-20T09:15:00.000Z',
    updatedAt: '2026-12-20T09:15:00.000Z',
  },
  {
    id: 'addr_2',
    address:
      'Hannah Lindqvist\n18 Cedar Avenue, Suite 204\nBristol BS8 2LR\nTel: 0117 555 0183',
    createdAt: '2026-12-21T11:30:00.000Z',
    updatedAt: '2026-12-21T11:30:00.000Z',
  },
  {
    id: 'addr_3',
    address:
      'Kiran Patel & Sons\nPlot 7, Timber Market Road\nAhmedabad 380002\nPh: +91 98980 23104',
    createdAt: '2026-12-22T14:05:00.000Z',
    updatedAt: '2026-12-22T14:05:00.000Z',
  },
  {
    id: 'addr_4',
    address:
      'Maya Brooks Studio\n91 Harbourfront Walk\nEdinburgh EH6 6QX\nTel: 0131 555 0164',
    createdAt: '2026-12-23T16:40:00.000Z',
    updatedAt: '2026-12-23T16:40:00.000Z',
  },
  {
    id: 'addr_5',
    address:
      'David Okafor\n7B Kingsland Terrace\nBirmingham B1 2HF\nTel: 0121 555 0150',
    createdAt: '2026-12-24T10:12:00.000Z',
    updatedAt: '2026-12-24T10:12:00.000Z',
  },
];

export const DEFAULT_QUEUE: PrintQueueItem[] = [
  {
    id: 'q_seed_1',
    toAddressId: 'addr_1',
    toAddress: DEFAULT_ADDRESSES[0].address,
    weight: '850 g',
    fromSenderId: DEFAULT_SENDERS[0].id,
    fromTitle: DEFAULT_SENDERS[0].title,
    fromAddress: DEFAULT_SENDERS[0].address,
    addedAt: '2026-12-25T08:00:00.000Z',
  },
  {
    id: 'q_seed_2',
    toAddressId: 'addr_2',
    toAddress: DEFAULT_ADDRESSES[1].address,
    weight: '1.4 kg',
    fromSenderId: DEFAULT_SENDERS[2].id,
    fromTitle: DEFAULT_SENDERS[2].title,
    fromAddress: DEFAULT_SENDERS[2].address,
    addedAt: '2026-12-25T08:01:00.000Z',
  },
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadInitialAddresses(): SavedAddress[] {
  const loaded = safeReadJson<Array<SavedAddress & { weight?: string }> | null>(
    STORAGE_KEYS.addresses,
    null,
  );
  if (!Array.isArray(loaded)) return DEFAULT_ADDRESSES;
  return loaded.map((item) => ({
    id: item.id,
    address: item.address,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }));
}

export function saveAddresses(addresses: SavedAddress[]): boolean {
  return safeWriteJson(STORAGE_KEYS.addresses, addresses);
}

export function loadInitialSenders(): SenderAddress[] {
  const loaded = safeReadJson<SenderAddress[] | null>(STORAGE_KEYS.senders, null);
  return Array.isArray(loaded) ? loaded : DEFAULT_SENDERS;
}

export function saveSenders(senders: SenderAddress[]): boolean {
  return safeWriteJson(STORAGE_KEYS.senders, senders);
}

export function loadInitialQueue(): PrintQueueItem[] {
  const loaded = safeReadJson<PrintQueueItem[] | null>(STORAGE_KEYS.queue, null);
  return Array.isArray(loaded) ? loaded : DEFAULT_QUEUE;
}

export function saveQueue(queue: PrintQueueItem[]): boolean {
  return safeWriteJson(STORAGE_KEYS.queue, queue);
}

export function loadInitialSettings(): PrintSettings {
  const loaded = safeReadJson<Partial<PrintSettings> | null>(
    STORAGE_KEYS.settings,
    null,
  );
  if (!loaded || typeof loaded !== 'object') return DEFAULT_PRINT_SETTINGS;
  return {
    showCutLines:
      typeof loaded.showCutLines === 'boolean'
        ? loaded.showCutLines
        : DEFAULT_PRINT_SETTINGS.showCutLines,
    showSenderLabel:
      typeof loaded.showSenderLabel === 'boolean'
        ? loaded.showSenderLabel
        : DEFAULT_PRINT_SETTINGS.showSenderLabel,
    density:
      loaded.density === 'compact' ||
      loaded.density === 'standard' ||
      loaded.density === 'large' ||
      loaded.density === 'xlarge' ||
      loaded.density === 'xxlarge'
        ? loaded.density
        : DEFAULT_PRINT_SETTINGS.density,
    showDateOnLabel:
      typeof loaded.showDateOnLabel === 'boolean'
        ? loaded.showDateOnLabel
        : DEFAULT_PRINT_SETTINGS.showDateOnLabel,
  };
}

export function saveSettings(settings: PrintSettings): boolean {
  return safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function loadLastBackupAt(): string | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.lastBackupAt);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === 'string' && !Number.isNaN(Date.parse(parsed))
      ? parsed
      : null;
  } catch {
    return null;
  }
}

export function saveLastBackupAt(isoDate: string): boolean {
  return safeWriteJson(STORAGE_KEYS.lastBackupAt, isoDate);
}

export function loadOrInitFirstUsedAt(): string {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.firstUsedAt);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (typeof parsed === 'string' && !Number.isNaN(Date.parse(parsed))) {
        return parsed;
      }
    }
  } catch {
    // Fall through to initialize a fresh timestamp
  }
  const nowIso = new Date().toISOString();
  safeWriteJson(STORAGE_KEYS.firstUsedAt, nowIso);
  return nowIso;
}
