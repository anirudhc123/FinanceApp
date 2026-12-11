import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import type {
  Account, Budget, Category, Goal, NewAccount, NewGoal, NewTransaction, Transaction,
} from '../types';
import { accountBalances } from '../utils/stats';
import { BackupData, restoreBackup, shareBackup, writeAutoBackup } from './backup';

interface DataState {
  ready: boolean;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[]; // newest first
  budgets: Budget[];
  goals: Goal[];
}

export type Settings = Partial<Record<'theme' | 'backupFolderUri' | 'backupFolderName' | 'lastBackupAt' | 'lastBackupError', string>>;
export type SettingKey = keyof Settings;

interface DataValue extends DataState {
  settings: Settings;
  balances: Map<number, number>;
  categoryById: Map<number, Category>;
  accountById: Map<number, Account>;
  saveTransaction(tx: NewTransaction, id?: number): Promise<void>;
  deleteTransaction(id: number): Promise<void>;
  saveAccount(a: NewAccount, id?: number): Promise<void>;
  /** Returns false if the account still has transactions and cannot be deleted. */
  deleteAccount(id: number): Promise<boolean>;
  saveBudget(categoryId: number, amount: number): Promise<void>;
  deleteBudget(categoryId: number): Promise<void>;
  saveGoal(g: NewGoal, id?: number): Promise<void>;
  deleteGoal(id: number): Promise<void>;
  setSetting(key: SettingKey, value: string | null): Promise<void>;
  /** Writes the auto-backup now. Throws if no folder is set or writing fails. */
  backupNow(): Promise<void>;
  shareBackup(): Promise<void>;
  restore(b: BackupData): Promise<void>;
}

const DataContext = createContext<DataValue | null>(null);

const AUTO_BACKUP_DELAY_MS = 3000;

export function DataProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [state, setState] = useState<DataState>({
    ready: false, accounts: [], categories: [], transactions: [], budgets: [], goals: [],
  });
  const [settings, setSettings] = useState<Settings>({});
  // Bumped after every user change to data; drives the automatic backup.
  const [changeCount, setChangeCount] = useState(0);

  const reload = useCallback(async () => {
    const accounts = await db.getAllAsync<Account>('SELECT * FROM accounts ORDER BY id');
    const categories = await db.getAllAsync<Category>('SELECT * FROM categories ORDER BY type, name');
    const transactions = await db.getAllAsync<Transaction>(
      'SELECT * FROM transactions ORDER BY date DESC, id DESC',
    );
    const budgets = await db.getAllAsync<Budget>('SELECT * FROM budgets');
    const goals = await db.getAllAsync<Goal>('SELECT * FROM goals ORDER BY id');
    setState({ ready: true, accounts, categories, transactions, budgets, goals });
  }, [db]);

  const loadSettings = useCallback(async () => {
    const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
    setSettings(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  }, [db]);

  useEffect(() => {
    reload();
    loadSettings();
  }, [reload, loadSettings]);

  const setSetting = useCallback(async (key: SettingKey, value: string | null) => {
    if (value == null) await db.runAsync('DELETE FROM settings WHERE key=?', key);
    else {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
        key, value,
      );
    }
    setSettings((s) => {
      const next = { ...s };
      if (value == null) delete next[key];
      else next[key] = value;
      return next;
    });
  }, [db]);

  /** Reload after a data change and schedule an auto-backup. */
  const changed = useCallback(async () => {
    await reload();
    setChangeCount((n) => n + 1);
  }, [reload]);

  const backupNow = useCallback(async () => {
    const folder = (await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM settings WHERE key='backupFolderUri'",
    ))?.value;
    if (!folder) throw new Error('Choose a backup folder first.');
    try {
      await writeAutoBackup(db, folder);
      await setSetting('lastBackupAt', new Date().toISOString());
      await setSetting('lastBackupError', null);
    } catch (e) {
      await setSetting('lastBackupError', String((e as Error)?.message ?? e));
      throw e;
    }
  }, [db, setSetting]);

  // Debounced automatic backup after changes (only when a folder is configured).
  const backupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (changeCount === 0 || !settings.backupFolderUri) return;
    if (backupTimer.current) clearTimeout(backupTimer.current);
    backupTimer.current = setTimeout(() => {
      backupNow().catch(() => { /* error is stored in settings and shown in Settings */ });
    }, AUTO_BACKUP_DELAY_MS);
    return () => {
      if (backupTimer.current) clearTimeout(backupTimer.current);
    };
  }, [changeCount, settings.backupFolderUri, backupNow]);

  const actions = useMemo(() => ({
    async saveTransaction(tx: NewTransaction, id?: number) {
      const params = [
        tx.type, tx.amount, tx.account_id,
        tx.type === 'transfer' ? tx.to_account_id : null,
        tx.type === 'transfer' ? null : tx.category_id,
        tx.date, tx.note.trim(),
      ];
      if (id) {
        await db.runAsync(
          `UPDATE transactions SET type=?, amount=?, account_id=?, to_account_id=?, category_id=?,
           date=?, note=? WHERE id=?`,
          ...params, id,
        );
      } else {
        await db.runAsync(
          `INSERT INTO transactions (type, amount, account_id, to_account_id, category_id, date, note)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          ...params,
        );
      }
      await changed();
    },
    async deleteTransaction(id: number) {
      await db.runAsync('DELETE FROM transactions WHERE id=?', id);
      await changed();
    },
    async saveAccount(a: NewAccount, id?: number) {
      if (id) {
        await db.runAsync(
          'UPDATE accounts SET name=?, type=?, opening_balance=? WHERE id=?',
          a.name.trim(), a.type, a.opening_balance, id,
        );
      } else {
        await db.runAsync(
          'INSERT INTO accounts (name, type, opening_balance) VALUES (?, ?, ?)',
          a.name.trim(), a.type, a.opening_balance,
        );
      }
      await changed();
    },
    async deleteAccount(id: number) {
      const used = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM transactions WHERE account_id=? OR to_account_id=?', id, id,
      );
      if (used && used.n > 0) return false;
      await db.runAsync('DELETE FROM accounts WHERE id=?', id);
      await changed();
      return true;
    },
    async saveBudget(categoryId: number, amount: number) {
      await db.runAsync(
        `INSERT INTO budgets (category_id, amount) VALUES (?, ?)
         ON CONFLICT(category_id) DO UPDATE SET amount=excluded.amount`,
        categoryId, amount,
      );
      await changed();
    },
    async deleteBudget(categoryId: number) {
      await db.runAsync('DELETE FROM budgets WHERE category_id=?', categoryId);
      await changed();
    },
    async saveGoal(g: NewGoal, id?: number) {
      const params = [g.name.trim(), g.target, g.saved, g.deadline, g.color];
      if (id) {
        await db.runAsync(
          'UPDATE goals SET name=?, target=?, saved=?, deadline=?, color=? WHERE id=?', ...params, id,
        );
      } else {
        await db.runAsync(
          'INSERT INTO goals (name, target, saved, deadline, color) VALUES (?, ?, ?, ?, ?)', ...params,
        );
      }
      await changed();
    },
    async deleteGoal(id: number) {
      await db.runAsync('DELETE FROM goals WHERE id=?', id);
      await changed();
    },
    async shareBackup() {
      await shareBackup(db);
    },
    async restore(b: BackupData) {
      await restoreBackup(db, b);
      await changed();
    },
  }), [db, changed]);

  const value = useMemo<DataValue>(() => ({
    ...state,
    ...actions,
    settings,
    setSetting,
    backupNow,
    balances: accountBalances(state.accounts, state.transactions),
    categoryById: new Map(state.categories.map((c) => [c.id, c])),
    accountById: new Map(state.accounts.map((a) => [a.id, a])),
  }), [state, actions, settings, setSetting, backupNow]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
