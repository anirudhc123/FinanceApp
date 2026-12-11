import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'finance.db';

const DEFAULT_CATEGORIES: [string, 'income' | 'expense', string, string][] = [
  // name, type, color, Ionicons icon name
  ['Food & Dining', 'expense', '#EA580C', 'restaurant'],
  ['Groceries', 'expense', '#65A30D', 'cart'],
  ['Transport', 'expense', '#2563EB', 'car'],
  ['Rent', 'expense', '#7C3AED', 'home'],
  ['Bills & Utilities', 'expense', '#0891B2', 'flash'],
  ['Shopping', 'expense', '#DB2777', 'bag-handle'],
  ['Entertainment', 'expense', '#D97706', 'film'],
  ['Health', 'expense', '#DC2626', 'medkit'],
  ['Education', 'expense', '#4F46E5', 'school'],
  ['Travel', 'expense', '#0D9488', 'airplane'],
  ['Other Expense', 'expense', '#6B7280', 'ellipsis-horizontal'],
  ['Salary', 'income', '#059669', 'briefcase'],
  ['Business', 'income', '#0891B2', 'storefront'],
  ['Interest', 'income', '#7C3AED', 'trending-up'],
  ['Gift', 'income', '#DB2777', 'gift'],
  ['Other Income', 'income', '#6B7280', 'cash'],
];

/** Runs once when the database opens; upgrades the schema step by step using PRAGMA user_version. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE accounts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('cash','bank','card','wallet')),
          opening_balance INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK (type IN ('income','expense')),
          color TEXT NOT NULL,
          icon TEXT NOT NULL
        );

        CREATE TABLE transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL CHECK (type IN ('income','expense','transfer')),
          amount INTEGER NOT NULL CHECK (amount > 0),
          account_id INTEGER NOT NULL REFERENCES accounts(id),
          to_account_id INTEGER REFERENCES accounts(id),
          category_id INTEGER REFERENCES categories(id),
          date TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT ''
        );
        CREATE INDEX idx_transactions_date ON transactions(date);

        CREATE TABLE budgets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          category_id INTEGER NOT NULL UNIQUE REFERENCES categories(id) ON DELETE CASCADE,
          amount INTEGER NOT NULL CHECK (amount > 0)
        );

        CREATE TABLE goals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          target INTEGER NOT NULL CHECK (target > 0),
          saved INTEGER NOT NULL DEFAULT 0,
          deadline TEXT,
          color TEXT NOT NULL
        );
      `);

      for (const [name, type, color, icon] of DEFAULT_CATEGORIES) {
        await db.runAsync(
          'INSERT INTO categories (name, type, color, icon) VALUES (?, ?, ?, ?)',
          name, type, color, icon,
        );
      }
      await db.runAsync(
        "INSERT INTO accounts (name, type, opening_balance) VALUES ('Cash', 'cash', 0)",
      );
    });
    await db.execAsync('PRAGMA user_version = 1');
  }

  // v2: key/value settings (theme, backup folder, last backup time). Existing data is untouched.
  if (version < 2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      PRAGMA user_version = 2;
    `);
  }
  // Future schema changes: add `if (version < 3) { ALTER TABLE ...; PRAGMA user_version = 3 }`.
  // Never drop or recreate tables here: this code runs on users' phones with real data.
}

export const SCHEMA_VERSION = 2;
