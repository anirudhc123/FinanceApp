import React, { useMemo, useState } from 'react';
import { SectionList, Text, TextInput, View } from 'react-native';
import { Chips, EmptyState, FAB } from '../components/ui';
import { TransactionRow } from '../components/TransactionRow';
import { useData } from '../data/DataContext';
import { useRootNav } from '../navTypes';
import { radius, spacing } from '../theme';
import { useTheme } from '../ThemeContext';
import type { Transaction, TxType } from '../types';
import { formatDayHeader, formatINR } from '../utils/format';

type Filter = 'all' | TxType;

export default function TransactionsScreen() {
  const nav = useRootNav();
  const { colors, styles: ui } = useTheme();
  const { transactions, categoryById, accountById } = useData();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = transactions.filter((t) => {
      if (filter !== 'all' && t.type !== filter) return false;
      if (!q) return true;
      const cat = t.category_id != null ? categoryById.get(t.category_id)?.name : '';
      const acc = accountById.get(t.account_id)?.name;
      return [t.note, cat, acc, String(t.amount / 100)].some((s) => s?.toLowerCase().includes(q));
    });

    // Group by date (transactions are already sorted newest first).
    const groups: { title: string; total: number; data: Transaction[] }[] = [];
    for (const t of filtered) {
      let g = groups[groups.length - 1];
      if (!g || g.title !== t.date) {
        g = { title: t.date, total: 0, data: [] };
        groups.push(g);
      }
      g.data.push(t);
      if (t.type === 'income') g.total += t.amount;
      if (t.type === 'expense') g.total -= t.amount;
    }
    return groups;
  }, [transactions, filter, query, categoryById, accountById]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes, categories, accounts…"
          placeholderTextColor={colors.muted}
          style={[ui.input, { borderRadius: radius.pill }]}
          clearButtonMode="while-editing"
        />
        <Chips<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'expense', label: 'Expenses', color: colors.expense },
            { value: 'income', label: 'Income', color: colors.income },
            { value: 'transfer', label: 'Transfers', color: colors.transfer },
          ]}
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 100 }}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={[ui.rowBetween, { marginTop: spacing.md, marginBottom: spacing.xs }]}>
            <Text style={{ fontWeight: '700', color: colors.muted, fontSize: 13 }}>{formatDayHeader(section.title)}</Text>
            {section.total !== 0 && (
              <Text style={{ fontWeight: '600', color: colors.muted, fontSize: 13 }}>
                {formatINR(section.total, { sign: true })}
              </Text>
            )}
          </View>
        )}
        renderItem={({ item }) => (
          <View style={{ backgroundColor: colors.card, paddingHorizontal: spacing.md, borderRadius: radius.md, marginBottom: 6 }}>
            <TransactionRow tx={item} onPress={() => nav.navigate('TransactionForm', { id: item.id })} />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            text={transactions.length ? 'No matching transactions' : 'No transactions yet.\nTap + to add your first one.'}
          />
        }
      />
      <FAB onPress={() => nav.navigate('TransactionForm', filter === 'all' ? undefined : { type: filter })} />
    </View>
  );
}
