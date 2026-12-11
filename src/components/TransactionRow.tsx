import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useData } from '../data/DataContext';
import { spacing } from '../theme';
import { useTheme } from '../ThemeContext';
import type { Transaction } from '../types';
import { formatINR } from '../utils/format';
import { IconBubble, IconName } from './ui';

export function TransactionRow({ tx, onPress }: { tx: Transaction; onPress?: () => void }) {
  const { categoryById, accountById } = useData();
  const { colors, styles } = useTheme();
  const cat = tx.category_id != null ? categoryById.get(tx.category_id) : undefined;
  const account = accountById.get(tx.account_id);

  let title: string;
  let subtitle: string;
  let icon: IconName;
  let tint: string;
  if (tx.type === 'transfer') {
    const to = tx.to_account_id != null ? accountById.get(tx.to_account_id) : undefined;
    title = 'Transfer';
    subtitle = `${account?.name ?? '?'} → ${to?.name ?? '?'}`;
    icon = 'swap-horizontal';
    tint = colors.transfer;
  } else {
    title = cat?.name ?? 'Uncategorised';
    subtitle = account?.name ?? '';
    icon = (cat?.icon as IconName) ?? 'help';
    tint = cat?.color ?? colors.muted;
  }
  if (tx.note) subtitle = `${subtitle} · ${tx.note}`;

  const amountColor = tx.type === 'income' ? colors.income : tx.type === 'expense' ? colors.expense : colors.transfer;
  const amount = tx.type === 'transfer' ? formatINR(tx.amount) : formatINR(tx.type === 'income' ? tx.amount : -tx.amount, { sign: true });

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, { paddingVertical: spacing.sm, opacity: pressed ? 0.6 : 1 }]}>
      <IconBubble name={icon} color={tint} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        <Text style={styles.muted} numberOfLines={1}>{subtitle}</Text>
      </View>
      <Text style={{ fontWeight: '700', fontSize: 15, color: amountColor }}>{amount}</Text>
    </Pressable>
  );
}
