import { NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { TxType } from './types';

export type TabParamList = {
  Home: undefined;
  Transactions: undefined;
  Budgets: undefined;
  Wallet: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  TransactionForm: { id?: number; type?: TxType } | undefined;
  BudgetForm: { categoryId?: number } | undefined;
  AccountForm: { id?: number } | undefined;
  GoalForm: { id?: number } | undefined;
  Settings: undefined;
};

export type RootNav = NativeStackNavigationProp<RootStackParamList>;
export const useRootNav = () => useNavigation<RootNav>();
