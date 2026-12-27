/**
 * Explicit print size constants for 1/3rd A4 courier address labels.
 * Three labels fit precisely on a single A4 portrait sheet (210mm × 297mm).
 */
export const LABEL_SPEC = {
  a4WidthMm: 210,
  a4HeightMm: 297,
  labelsPerPage: 3,
  labelWidthMm: 210,
  labelHeightMm: 99, // 297 / 3 = 99mm exact
  paddingMm: 9,
} as const;

export type LabelDensity = 'compact' | 'standard' | 'large' | 'xlarge' | 'xxlarge';

export interface SavedAddress {
  id: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface SenderAddress {
  id: string;
  title: string;
  address: string;
}

export interface PrintQueueItem {
  id: string;
  toAddressId: string | null;
  toAddress: string;
  weight?: string;
  fromSenderId: string | null;
  fromTitle: string;
  fromAddress: string;
  addedAt: string;
}

export interface PrintSettings {
  showCutLines: boolean;
  showSenderLabel: boolean;
  density: LabelDensity;
  showDateOnLabel: boolean;
}

export interface AppBackupData {
  app: 'ParcelPress';
  version: 1;
  exportedAt: string;
  labelSpec: typeof LABEL_SPEC;
  addresses: SavedAddress[];
  senders: SenderAddress[];
  settings: PrintSettings;
}

export type AppView = 'workspace' | 'senders' | 'backup';

export type ModalState =
  | { type: 'none' }
  | { type: 'add-address' }
  | { type: 'edit-address'; address: SavedAddress }
  | { type: 'delete-address'; address: SavedAddress }
  | { type: 'delete-sender'; sender: SenderAddress }
  | { type: 'pick-sender'; address: SavedAddress }
  | { type: 'change-queue-sender'; item: PrintQueueItem };
