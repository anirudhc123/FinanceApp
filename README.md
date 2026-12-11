# Finance Tracker

A personal finance app (Expo / React Native) for tracking and managing money in ₹.
All data stays on your phone in a local SQLite database — no account, no server.

## Features
- **Transactions** — income, expenses and transfers between accounts, with categories, dates and notes. Search and filter.
- **Budgets** — monthly limit per category, with progress bars, alerts at 80% and when over, and a "per day left" figure.
- **Dashboard** — total balance, monthly income/expense/net, spending-by-category donut, 6-month trend chart, recent activity.
- **Accounts** — cash, bank, credit card, UPI/wallet; balances calculated from the opening balance plus transactions.
- **Savings goals** — target, saved amount, optional deadline with a suggested monthly saving, add/withdraw money.
- **Calculator in every amount field** — type `10+20` (tea + snacks) and it saves ₹30. Supports + − × ÷.
- **Dark mode** — follows the phone setting, or force Light/Dark in Settings (gear icon, top right).
- **Backup & restore** — auto-backup to a folder you choose (survives uninstall), export/share a backup file,
  restore from a file after reinstalling or on a new phone.

## Keeping your data safe
- Installing a new build **over** the old one keeps all data (same package ID + same signing key, managed by EAS).
- Schema changes go in `src/db/schema.ts` as new `if (version < N)` steps — never drop/recreate tables.
- Uninstalling deletes app data, so keep auto-backup on (Settings → Auto-backup).

## Build an APK
```bash
npx eas-cli build --platform android --profile preview
```

## Run it
```bash
npm install
npx expo start
```
Scan the QR code with the **Expo Go** app on your phone (Android or iOS).

## Project layout
```
App.tsx                  root: SQLite provider -> data provider -> navigation
src/db/schema.ts         tables, default categories, migrations (PRAGMA user_version)
src/data/DataContext.tsx loads data, exposes save/delete actions
src/screens/             Dashboard, Transactions, Budgets, Wallet + form screens
src/components/          shared UI, charts (react-native-svg), transaction row
src/data/backup.ts       backup file format, export/share, auto-backup folder, restore
src/ThemeContext.tsx     light/dark theme
src/utils/               INR formatting, dates, stats, calculator (calc.ts)
```
Money is stored as integer **paise** to avoid rounding errors.
