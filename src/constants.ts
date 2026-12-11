import type { IconName } from './components/ui';
import type { AccountType } from './types';

export const ACCOUNT_TYPES: Record<AccountType, { label: string; icon: IconName; color: string }> = {
  cash: { label: 'Cash', icon: 'cash-outline', color: '#059669' },
  bank: { label: 'Bank', icon: 'business-outline', color: '#2563EB' },
  card: { label: 'Credit Card', icon: 'card-outline', color: '#DC2626' },
  wallet: { label: 'UPI / Wallet', icon: 'phone-portrait-outline', color: '#7C3AED' },
};
