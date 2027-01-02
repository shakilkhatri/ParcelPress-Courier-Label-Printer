import { useCallback, useEffect, useState } from 'react';
import { AddressFormModal } from './components/AddressFormModal';
import { AddressWorkspace } from './components/AddressWorkspace';
import { BackupReminderModal } from './components/BackupReminderModal';
import { BackupView } from './components/BackupView';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { Header } from './components/Header';
import { PrintSheetContainer } from './components/PrintSheetContainer';
import { SenderPickerModal } from './components/SenderPickerModal';
import { SendersView } from './components/SendersView';
import type {
  AppView,
  ModalState,
  PrintQueueItem,
  PrintSettings,
  SavedAddress,
  SenderAddress,
} from './types/labels';
import {
  createBackupFilename,
  createBackupPayload,
  extractName,
  generateId,
  isBackupDue,
} from './utils/labelLogic';
import {
  loadInitialAddresses,
  loadInitialQueue,
  loadInitialSenders,
  loadInitialSettings,
  loadLastBackupAt,
  loadOrInitFirstUsedAt,
  saveAddresses,
  saveLastBackupAt,
  saveQueue,
  saveSenders,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('workspace');
  const [addresses, setAddresses] = useState<SavedAddress[]>(() =>
    loadInitialAddresses(),
  );
  const [senders, setSenders] = useState<SenderAddress[]>(() =>
    loadInitialSenders(),
  );
  const [queue, setQueue] = useState<PrintQueueItem[]>(() => loadInitialQueue());
  const [settings, setSettings] = useState<PrintSettings>(() =>
    loadInitialSettings(),
  );
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    loadLastBackupAt(),
  );
  const [firstUsedAt] = useState<string>(() => loadOrInitFirstUsedAt());
  const [reminderDismissedForSession, setReminderDismissedForSession] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [notice, setNotice] = useState<string | null>(null);

  const backupOverdue = isBackupDue(lastBackupAt ?? firstUsedAt);

  // Persist all client state locally in localStorage
  useEffect(() => {
    saveAddresses(addresses);
  }, [addresses]);

  useEffect(() => {
    saveSenders(senders);
  }, [senders]);

  useEffect(() => {
    saveQueue(queue);
  }, [queue]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Auto-dismiss quiet confirmation notices
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Close open dialogs with Escape
  useEffect(() => {
    if (modal.type === 'none') return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModal({ type: 'none' });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modal.type]);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  const handlePrint = useCallback(() => {
    if (queue.length === 0) return;
    window.print();
  }, [queue.length]);

  // Recipient address CRUD
  const handleCreateAddress = (data: { address: string }) => {
    const now = new Date().toISOString();
    const next: SavedAddress = {
      id: generateId('addr'),
      address: data.address,
      createdAt: now,
      updatedAt: now,
    };
    setAddresses((prev) => [next, ...prev]);
    setModal({ type: 'none' });
    showNotice(`Saved "${extractName(next.address)}"`);
  };

  const handleUpdateAddress = (id: string, data: { address: string }) => {
    const now = new Date().toISOString();
    setAddresses((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, address: data.address, updatedAt: now }
          : item,
      ),
    );
    // Keep matching queued label address text in sync while preserving each order's own weight
    setQueue((prev) =>
      prev.map((q) =>
        q.toAddressId === id ? { ...q, toAddress: data.address } : q,
      ),
    );
    setModal({ type: 'none' });
    showNotice(`Updated "${extractName(data.address)}"`);
  };

  const handleDeleteAddress = (id: string) => {
    const removed = addresses.find((a) => a.id === id);
    setAddresses((prev) => prev.filter((item) => item.id !== id));
    setModal({ type: 'none' });
    if (removed) {
      showNotice(`Deleted "${extractName(removed.address)}"`);
    }
  };

  // Sender + optional order weight -> immediately adds label to print sheet
  const handlePickSenderForAddress = (
    address: SavedAddress,
    sender: SenderAddress,
    weight?: string,
  ) => {
    const item: PrintQueueItem = {
      id: generateId('lbl'),
      toAddressId: address.id,
      toAddress: address.address,
      weight,
      fromSenderId: sender.id,
      fromTitle: sender.title,
      fromAddress: sender.address,
      addedAt: new Date().toISOString(),
    };
    setQueue((prev) => [...prev, item]);
    setModal({ type: 'none' });
    showNotice(`Added "${extractName(address.address)}" from ${sender.title}`);
  };

  const handleChangeSenderForQueueItem = (
    queueId: string,
    sender: SenderAddress,
    weight?: string,
  ) => {
    setQueue((prev) =>
      prev.map((q) =>
        q.id === queueId
          ? {
              ...q,
              weight,
              fromSenderId: sender.id,
              fromTitle: sender.title,
              fromAddress: sender.address,
            }
          : q,
      ),
    );
    setModal({ type: 'none' });
    showNotice(`Updated label sender to ${sender.title}`);
  };

  const handleDuplicateQueueItem = (item: PrintQueueItem) => {
    const duplicate: PrintQueueItem = {
      ...item,
      id: generateId('lbl'),
      addedAt: new Date().toISOString(),
    };
    setQueue((prev) => {
      const idx = prev.findIndex((q) => q.id === item.id);
      if (idx === -1) return [...prev, duplicate];
      const next = [...prev];
      next.splice(idx + 1, 0, duplicate);
      return next;
    });
    showNotice(`Duplicated label for "${extractName(item.toAddress)}"`);
  };

  const handleRemoveQueueItem = (id: string) => {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  };

  const handleClearQueue = () => {
    setQueue([]);
    showNotice('Cleared print sheet');
  };

  // Sender profile CRUD
  const handleAddSender = (data: { title: string; address: string }) => {
    const next: SenderAddress = {
      id: generateId('snd'),
      title: data.title,
      address: data.address,
    };
    setSenders((prev) => [...prev, next]);
    showNotice(`Added sender "${next.title}"`);
  };

  const handleUpdateSender = (
    id: string,
    data: { title: string; address: string },
  ) => {
    setSenders((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, title: data.title, address: data.address } : item,
      ),
    );
    setQueue((prev) =>
      prev.map((q) =>
        q.fromSenderId === id
          ? { ...q, fromTitle: data.title, fromAddress: data.address }
          : q,
      ),
    );
    showNotice(`Updated sender "${data.title}"`);
  };

  const handleDeleteSender = (id: string) => {
    const removed = senders.find((s) => s.id === id);
    setSenders((prev) => prev.filter((item) => item.id !== id));
    setModal({ type: 'none' });
    if (removed) {
      showNotice(`Deleted sender "${removed.title}"`);
    }
  };

  const handleExportBackup = useCallback(() => {
    const now = new Date();
    const payload = createBackupPayload({ addresses, senders, settings, now });
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = createBackupFilename(now);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    const savedAt = now.toISOString();
    saveLastBackupAt(savedAt);
    setLastBackupAt(savedAt);
    setReminderDismissedForSession(false);
    showNotice('Backup downloaded and date saved');
  }, [addresses, senders, settings, showNotice]);

  const handleRestoreBackup = (data: {
    addresses: SavedAddress[];
    senders: SenderAddress[];
    settings: PrintSettings;
    exportedAt: string;
  }) => {
    setAddresses(data.addresses);
    setSenders(data.senders);
    setSettings(data.settings);
    if (!Number.isNaN(Date.parse(data.exportedAt))) {
      saveLastBackupAt(data.exportedAt);
      setLastBackupAt(data.exportedAt);
    }
    showNotice(
      `Restored ${data.addresses.length} addresses and ${data.senders.length} senders`,
    );
  };

  const handleUpdateSettings = (partial: Partial<PrintSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f5f7] text-[#16181d] lg:h-dvh lg:overflow-hidden print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        queueCount={queue.length}
        onPrint={handlePrint}
      />

      {activeView === 'workspace' && (
        <AddressWorkspace
          addresses={addresses}
          queue={queue}
          searchQuery={searchQuery}
          settings={settings}
          onSearchChange={setSearchQuery}
          onAddAddress={() => setModal({ type: 'add-address' })}
          onSelectAddress={(address) => setModal({ type: 'pick-sender', address })}
          onEditAddress={(address) => setModal({ type: 'edit-address', address })}
          onDeleteAddress={(address) => setModal({ type: 'delete-address', address })}
          onChangeQueueSender={(item) =>
            setModal({ type: 'change-queue-sender', item })
          }
          onDuplicateQueueItem={handleDuplicateQueueItem}
          onRemoveQueueItem={handleRemoveQueueItem}
          onClearQueue={handleClearQueue}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {(activeView === 'senders' || activeView === 'backup') && (
        <div
          key={activeView}
          className="no-print thin-scroll lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]"
        >
          {activeView === 'senders' && (
            <SendersView
              senders={senders}
              onAddSender={handleAddSender}
              onUpdateSender={handleUpdateSender}
              onDeleteSender={(sender) => setModal({ type: 'delete-sender', sender })}
            />
          )}

          {activeView === 'backup' && (
            <BackupView
              addresses={addresses}
              senders={senders}
              lastBackupAt={lastBackupAt}
              backupOverdue={backupOverdue}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
            />
          )}
        </div>
      )}

      {/* Forced 30-day backup reminder */}
      {backupOverdue && !reminderDismissedForSession && (
        <BackupReminderModal
          lastBackupAt={lastBackupAt}
          firstUsedAt={firstUsedAt}
          addressCount={addresses.length}
          senderCount={senders.length}
          onBackupNow={handleExportBackup}
          onSkipForSession={() => setReminderDismissedForSession(true)}
        />
      )}

      {/* Modals */}
      {modal.type === 'add-address' && (
        <AddressFormModal
          mode="add"
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleCreateAddress}
        />
      )}

      {modal.type === 'edit-address' && (
        <AddressFormModal
          mode="edit"
          initialAddress={modal.address}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={(data) => handleUpdateAddress(modal.address.id, data)}
        />
      )}

      {modal.type === 'delete-address' && (
        <ConfirmDeleteModal
          title="Delete address"
          description={`Remove "${extractName(modal.address.address)}" from your saved address book? Labels already placed on the print sheet will stay intact.`}
          confirmLabel="Delete address"
          onClose={() => setModal({ type: 'none' })}
          onConfirm={() => handleDeleteAddress(modal.address.id)}
        />
      )}

      {modal.type === 'delete-sender' && (
        <ConfirmDeleteModal
          title="Delete sender profile"
          description={`Remove "${modal.sender.title}" from your preconfigured "From" list? Labels already on the print sheet will keep this sender address.`}
          confirmLabel="Delete sender"
          onClose={() => setModal({ type: 'none' })}
          onConfirm={() => handleDeleteSender(modal.sender.id)}
        />
      )}

      {modal.type === 'pick-sender' && (
        <SenderPickerModal
          recipientName={extractName(modal.address.address)}
          senders={senders}
          onSelect={(sender, weight) =>
            handlePickSenderForAddress(modal.address, sender, weight)
          }
          onManageSenders={() => {
            setModal({ type: 'none' });
            setActiveView('senders');
          }}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {modal.type === 'change-queue-sender' && (
        <SenderPickerModal
          heading="Edit order label"
          recipientName={extractName(modal.item.toAddress)}
          senders={senders}
          currentSenderId={modal.item.fromSenderId}
          initialWeight={modal.item.weight ?? ''}
          onSelect={(sender, weight) =>
            handleChangeSenderForQueueItem(modal.item.id, sender, weight)
          }
          onManageSenders={() => {
            setModal({ type: 'none' });
            setActiveView('senders');
          }}
          onClose={() => setModal({ type: 'none' })}
        />
      )}

      {/* Quiet ephemeral confirmation notice */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-5 bottom-5 z-40 rounded-md bg-[#16181d] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {notice}
        </div>
      )}

      {/* Exact millimeter print DOM (hidden on screen, shown only during printing) */}
      <PrintSheetContainer queue={queue} settings={settings} />
    </div>
  );
}
