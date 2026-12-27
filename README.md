# ParcelPress — Courier Label Printer

A clean, offline-first web app for managing saved courier addresses and printing precision **1/3rd A4 shipping labels** (3 labels per A4 portrait sheet, `210 × 99 mm` each).

All data—recipient addresses, sender profiles, print queues, and layout settings—is stored locally in your browser's `localStorage`. No backend, account, or API key is required.

## Live App & Download

Always up to date on every push to `main`:

- **Open live in browser**: [shakilkhatri.github.io/ParcelPress-Courier-Label-Printer](https://shakilkhatri.github.io/ParcelPress-Courier-Label-Printer/)
- **Download standalone offline HTML**: [`index.html` (latest release)](https://github.com/shakilkhatri/ParcelPress-Courier-Label-Printer/releases/latest/download/index.html)

You can also open the downloaded `index.html` directly in any modern browser with no internet connection.

## Features

- **Dashboard**: Save, search, edit, and delete reusable recipient addresses. Click any address to pick a sender profile and add an optional package weight (`WT:`) directly to the print sheet.
- **Preconfigured Senders**: Manage multiple "From" sender profiles (title + address) for fast dispatch selection.
- **Live A4 Print Preview**: Preview proportional A4 portrait sheets (`210 × 297 mm`, 3 slots per page) before printing. Duplicate, edit sender/weight, or remove individual labels directly on the sheet.
- **Print Customization**:
  - **5 text sizes**: `Compact`, `Standard`, `Large`, `XL`, and `XXL`
  - **Cut lines**: Toggle dashed horizontal divider lines between labels
  - **Date**: Toggle today's date on each label
  - **Title**: Toggle the sender profile title (`FROM · <Title>`) on each label
- **Backup & Restore**: Export and import your saved addresses, sender profiles, and print settings as validated JSON files.
- **Single-File Offline Build**: The production build inlines all CSS and JavaScript into a single self-contained `index.html` file that works offline.

## Label Specifications

| Property | Value |
| --- | --- |
| Sheet size | A4 portrait (`210 × 297 mm`) |
| Labels per sheet | `3` |
| Label dimensions | `210 × 99 mm` (exact 1/3rd A4) |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)

### Install & Run Locally

```bash
npm install --legacy-peer-deps
npm run dev
```

The dev server starts at `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Build the production app and generate standalone HTML |
| `npm run build:html` | Same as `build`; outputs single-file `dist/index.html` |
| `npm run preview` | Preview the production build locally |

## Standalone HTML Output

Running `npm run build:html` emits a self-contained HTML file with zero external asset dependencies:

- `dist/index.html`

You can open it directly in any modern browser and print labels immediately.

## Project Structure

```text
src/
├── App.tsx                       # App state, persistence, modals, and views
├── components/
│   ├── Header.tsx                # Navigation (Dashboard, Senders, Backup) & Print action
│   ├── AddressWorkspace.tsx      # Recipient list, live A4 preview, and print toolbar
│   ├── AddressFormModal.tsx      # Add/edit recipient address dialog
│   ├── SenderPickerModal.tsx     # Select sender profile & optional order weight
│   ├── SendersView.tsx           # Manage preconfigured sender profiles
│   ├── BackupView.tsx            # JSON export and validated import
│   ├── LabelCard.tsx             # Screen preview and exact-mm print label renderer
│   ├── PrintSheetContainer.tsx   # Dedicated A4 @media print sheet container
│   └── ConfirmDeleteModal.tsx    # Delete confirmation dialog
├── types/
│   └── labels.ts                 # Type definitions and LABEL_SPEC constants
└── utils/
    ├── labelLogic.ts             # Parsing, filtering, pagination, and backup validation
    ├── labelLogic.test.ts        # Unit tests for label logic
    └── storage.ts                # Safe localStorage read/write helpers
```
