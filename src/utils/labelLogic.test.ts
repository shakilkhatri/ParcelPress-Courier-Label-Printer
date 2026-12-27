import test from 'node:test';
import assert from 'node:assert/strict';
import { LABEL_SPEC, type PrintQueueItem, type SavedAddress } from '../types/labels';
import {
  DEFAULT_PRINT_SETTINGS,
  BACKUP_REMINDER_DAYS,
  calculatePageCount,
  createBackupFilename,
  createBackupPayload,
  extractBodyLines,
  extractName,
  filterAddresses,
  getDaysSinceBackup,
  isBackupDue,
  normalizeAddress,
  normalizeWeight,
  paginateLabels,
  parseAndValidateBackup,
} from './labelLogic';

const sampleAddresses: SavedAddress[] = [
  {
    id: 'a1',
    address: 'Maya Brooks\n12 River Street\nBristol BS1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'a2',
    address: 'Aarav Mehta\n42 Parkview\nPune 411001',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'a3',
    address: 'Kiran Patel\n7 Maya Plaza\nAhmedabad 380002',
    createdAt: '2026-01-03T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
];

function makeQueueItem(id: string): PrintQueueItem {
  return {
    id,
    toAddressId: 'a1',
    toAddress: 'Recipient\nStreet',
    fromSenderId: 's1',
    fromTitle: 'Warehouse',
    fromAddress: 'Sender\nDepot',
    addedAt: '2026-01-01T00:00:00.000Z',
  };
}

test('LABEL_SPEC divides A4 portrait cleanly into 3 equal labels', () => {
  assert.equal(LABEL_SPEC.a4WidthMm, 210);
  assert.equal(LABEL_SPEC.a4HeightMm, 297);
  assert.equal(LABEL_SPEC.labelsPerPage, 3);
  assert.equal(LABEL_SPEC.labelWidthMm, 210);
  assert.equal(LABEL_SPEC.labelHeightMm * LABEL_SPEC.labelsPerPage, LABEL_SPEC.a4HeightMm);
});

test('extractName and extractBodyLines handle multiline and whitespace cleanly', () => {
  const text = '  \n  Elena Vance  \r\n42 Maple Street\r\nPortland, OR 97205   \n\n';
  assert.equal(extractName(text), 'Elena Vance');
  assert.deepEqual(extractBodyLines(text), ['42 Maple Street', 'Portland, OR 97205']);
  assert.equal(extractName('   '), 'Untitled Recipient');
  assert.equal(normalizeAddress('Line 1  \r\nLine 2  '), 'Line 1\nLine 2');
  assert.equal(normalizeWeight('   '), undefined);
  assert.equal(normalizeWeight(' 750 g '), '750 g');
});

test('filterAddresses searches by name first and falls back to address text', () => {
  assert.equal(filterAddresses(sampleAddresses, '').length, 3);

  const mayaMatches = filterAddresses(sampleAddresses, 'maya');
  assert.equal(mayaMatches.length, 2);
  // Prefix name match ("Maya Brooks") ranks before body match ("7 Maya Plaza")
  assert.equal(mayaMatches[0].id, 'a1');
  assert.equal(mayaMatches[1].id, 'a3');

  const streetMatches = filterAddresses(sampleAddresses, 'parkview');
  assert.equal(streetMatches.length, 1);
  assert.equal(streetMatches[0].id, 'a2');
});

test('paginateLabels chunks into exact 3-slot A4 sheets', () => {
  assert.deepEqual(paginateLabels([]), []);
  assert.equal(calculatePageCount(0), 0);

  const onePage = paginateLabels([makeQueueItem('1'), makeQueueItem('2')]);
  assert.equal(onePage.length, 1);
  assert.equal(onePage[0].length, 3);
  assert.equal(onePage[0][0]?.id, '1');
  assert.equal(onePage[0][1]?.id, '2');
  assert.equal(onePage[0][2], null);

  const twoPages = paginateLabels([
    makeQueueItem('1'),
    makeQueueItem('2'),
    makeQueueItem('3'),
    makeQueueItem('4'),
  ]);
  assert.equal(twoPages.length, 2);
  assert.equal(calculatePageCount(4), 2);
  assert.equal(twoPages[0].filter(Boolean).length, 3);
  assert.equal(twoPages[1].filter(Boolean).length, 1);
  assert.equal(twoPages[1][1], null);
  assert.equal(twoPages[1][2], null);
});

test('backup export and import round-trip validates schema and strips legacy address weight', () => {
  const payload = createBackupPayload({
    addresses: sampleAddresses,
    senders: [{ id: 's1', title: 'Main Warehouse', address: 'Depot 1\nCity' }],
    settings: { ...DEFAULT_PRINT_SETTINGS, density: 'large', showDateOnLabel: true },
    now: new Date('2026-12-26T10:00:00.000Z'),
  });

  assert.equal(createBackupFilename(new Date(2026, 11, 26)), 'parcelpress-backup-2026-12-26.json');
  assert.equal(payload.labelSpec.labelHeightMm, 99);

  const legacyPayload = {
    ...payload,
    addresses: [{ ...sampleAddresses[0], weight: '999 g' }],
  };
  const parsedLegacy = parseAndValidateBackup(JSON.stringify(legacyPayload));
  assert.equal(parsedLegacy.ok, true);
  if (parsedLegacy.ok) {
    assert.equal('weight' in parsedLegacy.data.addresses[0], false);
  }

  const parsed = parseAndValidateBackup(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.addresses.length, 3);
    assert.equal(parsed.data.senders.length, 1);
    assert.equal(parsed.data.settings.density, 'large');
    assert.equal(parsed.data.settings.showDateOnLabel, true);
  }

  assert.equal(parseAndValidateBackup('').ok, false);
  assert.equal(parseAndValidateBackup('{not json').ok, false);
  assert.equal(parseAndValidateBackup(JSON.stringify({ addresses: 'bad' })).ok, false);
  assert.equal(
    parseAndValidateBackup(
      JSON.stringify({ addresses: [{ address: '   ' }], senders: [] }),
    ).ok,
    false,
  );
  assert.equal(
    parseAndValidateBackup(
      JSON.stringify({ addresses: [], senders: [{ title: 'Only Title', address: '' }] }),
    ).ok,
    false,
  );
});

test('backup reminder helpers calculate elapsed days and 30-day threshold', () => {
  const now = new Date('2026-12-27T12:00:00.000Z');
  assert.equal(BACKUP_REMINDER_DAYS, 30);
  assert.equal(getDaysSinceBackup(null, now), null);
  assert.equal(getDaysSinceBackup('not-a-date', now), null);
  assert.equal(isBackupDue(null, now), false);

  assert.equal(getDaysSinceBackup('2026-12-27T11:00:00.000Z', now), 0);
  assert.equal(isBackupDue('2026-12-27T11:00:00.000Z', now), false);

  assert.equal(getDaysSinceBackup('2026-11-28T12:00:00.000Z', now), 29);
  assert.equal(isBackupDue('2026-11-28T12:00:00.000Z', now), false);

  assert.equal(getDaysSinceBackup('2026-11-27T12:00:00.000Z', now), 30);
  assert.equal(isBackupDue('2026-11-27T12:00:00.000Z', now), true);

  assert.equal(getDaysSinceBackup('2026-10-01T12:00:00.000Z', now), 87);
  assert.equal(isBackupDue('2026-10-01T12:00:00.000Z', now), true);

  // Future timestamps clamp safely to 0 days
  assert.equal(getDaysSinceBackup('2027-01-05T12:00:00.000Z', now), 0);
  assert.equal(isBackupDue('2027-01-05T12:00:00.000Z', now), false);
});
