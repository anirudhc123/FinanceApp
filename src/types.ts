// All money values are stored as integer paise (₹1 = 100 paise) to avoid floating-point errors.

export type AccountType = 'cash' | 'bank' | 'card' | 'wallet';
export type CategoryType = 'income' | 'expense';
export type TxType = 'income' | 'expense' | 'transfer';

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  opening_balance: number;
}

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

export interface Transaction {
  id: number;
  type: TxType;
  amount: number;
  account_id: number;
  to_account_id: number | null;
  category_id: number | null;
  date: string; // YYYY-MM-DD
  note: string;
}

export interface Budget {
  id: number;
  category_id: number;
  amount: number; // monthly limit
}

export interface Goal {
  id: number;
  name: string;
  target: number;
  saved: number;
  deadline: string | null; // YYYY-MM-DD
  color: string;
}

export type NewTransaction = Omit<Transaction, 'id'>;
export type NewAccount = Omit<Account, 'id'>;
export type NewGoal = Omit<Goal, 'id'>;
