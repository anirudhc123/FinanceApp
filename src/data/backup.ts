import type { SQLiteDatabase } from 'expo-sqlite';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { Account, Budget, Category, Goal, Transaction } from '../types';
import { SCHEMA_VERSION } from '../db/schema';
import { today } from '../utils/format';

/** The JSON file format. Bump FORMAT_VERSION only for incompatible changes. */
const FORMAT_VERSION = 1;
const APP_ID = 'finance-tracker';
export const LATEST_BACKUP_NAME = 'finance-tracker-backup.json';
const DAILY_PREFIX = 'finance-tracker-';
const KEEP_DAILY = 7;

export interface BackupData {
  app: typeof APP_ID;
  format: number;
  schema: number;
  exportedAt: string;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}

export async function buildBackup(db: SQLiteDatabase): Promise<BackupData> {
  return {
    app: APP_ID,
    format: FORMAT_VERSION,
    schema: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    accounts: await db.getAllAsync<Account>('SELECT * FROM accounts ORDER BY id'),
    categories: await db.getAllAsync<Category>('SELECT * FROM categories ORDER BY id'),
    transactions: await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY id'),
    budgets: await db.getAllAsync<Budget>('SELECT * FROM budgets ORDER BY id'),
    goals: await db.getAllAsync<Goal>('SELECT * FROM goals ORDER BY id'),
  };
}

/** Throws a readable error if the file isn't a valid backup from this app. */
export function parseBackup(text: string): BackupData {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid backup (it is not JSON).');
  }
  if (!data || data.app !== APP_ID) throw new Error('This file is not a Finance Tracker backup.');
  if (typeof data.format !== 'number' || data.format > FORMAT_VERSION) {
    throw new Error('This backup was made by a newer version of the app. Please update the app first.');
  }
  for (const key of ['accounts', 'categories', 'transactions', 'budgets', 'goals']) {
    if (!Array.isArray(data[key])) throw new Error(`Backup is damaged: "${key}" is missing.`);
  }
  if (data.accounts.length === 0) throw new Error('Backup is damaged: it has no accounts.');
  return data as BackupData;
}

/** Replaces ALL data in the database with the backup's contents, atomically. */
export async function restoreBackup(db: SQLiteDatabase, b: BackupData): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM budgets; DELETE FROM transactions; DELETE FROM goals;
      DELETE FROM accounts; DELETE FROM categories;
    `);
    for (const c of b.categories) {
      await db.runAsync('INSERT INTO categories (id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)',
        c.id, c.name, c.type, c.color, c.icon);
    }
    for (const a of b.accounts) {
      await db.runAsync('INSERT INTO accounts (id, name, type, opening_balance) VALUES (?, ?, ?, ?)',
        a.id, a.name, a.type, a.opening_balance);
    }
    for (const t of b.transactions) {
      await db.runAsync(
        `INSERT INTO transactions (id, type, amount, account_id, to_account_id, category_id, date, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        t.id, t.type, t.amount, t.account_id, t.to_account_id, t.category_id, t.date, t.note ?? '');
    }
    for (const x of b.budgets) {
      await db.runAsync('INSERT INTO budgets (id, category_id, amount) VALUES (?, ?, ?)', x.id, x.category_id, x.amount);
    }
    for (const g of b.goals) {
      await db.runAsync('INSERT INTO goals (id, name, target, saved, deadline, color) VALUES (?, ?, ?, ?, ?, ?)',
        g.id, g.name, g.target, g.saved, g.deadline, g.color);
    }
  });
}

/** Writes a backup to a temp file and opens the share sheet (save to Drive, Files, WhatsApp…). */
export async function shareBackup(db: SQLiteDatabase): Promise<void> {
  const file = new File(Paths.cache, `finance-tracker-backup-${today()}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(await buildBackup(db)));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Save your Finance Tracker backup',
  });
}

/** Lets the user pick a backup file and returns its parsed contents (null if cancelled). */
export async function pickBackupFile(): Promise<BackupData | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const text = await new File(res.assets[0].uri).text();
  return parseBackup(text);
}

/** Asks the user for a folder (e.g. Documents/FinanceBackup). Access survives app restarts. */
export async function pickBackupFolder(): Promise<{ uri: string; name: string }> {
  const dir = await Directory.pickDirectoryAsync();
  return { uri: dir.uri, name: decodeFolderName(dir.uri) };
}

/** "content://…/tree/primary%3ADocuments%2FBackup" -> "Documents/Backup" */
export function decodeFolderName(uri: string): string {
  try {
    const last = decodeURIComponent(uri.split('/tree/').pop() ?? uri);
    return last.replace(/^primary:/, 'Internal storage/').replace(/^[^:]+:/, '') || 'Selected folder';
  } catch {
    return 'Selected folder';
  }
}

function writeOrCreate(dir: Directory, existing: (File | Directory)[], name: string, content: string) {
  const found = existing.find((f): f is File => f instanceof File && f.name === name);
  const file = found ?? dir.createFile(name, 'application/json');
  file.writeSync(content);
}

/**
 * Writes the latest backup plus a dated daily copy into the user's chosen folder,
 * keeping the last KEEP_DAILY daily copies. Files there survive uninstalling the app.
 */
export async function writeAutoBackup(db: SQLiteDatabase, folderUri: string): Promise<void> {
  const dir = new Directory(folderUri);
  const content = JSON.stringify(await buildBackup(db));
  const files = dir.list();

  writeOrCreate(dir, files, LATEST_BACKUP_NAME, content);
  writeOrCreate(dir, files, `${DAILY_PREFIX}${today()}.json`, content);

  // Prune old daily copies (only files this app created, matched by exact name pattern).
  const daily = files
    .filter((f): f is File => f instanceof File && /^finance-tracker-\d{4}-\d{2}-\d{2}\.json$/.test(f.name))
    .map((f) => f.name)
    .concat(`${DAILY_PREFIX}${today()}.json`);
  const unique = [...new Set(daily)].sort().reverse();
  for (const name of unique.slice(KEEP_DAILY)) {
    const old = files.find((f) => f instanceof File && f.name === name);
    try { old?.delete(); } catch { /* ignore */ }
  }
}
