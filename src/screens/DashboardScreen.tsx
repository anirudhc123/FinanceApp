import React, { useMemo, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { Card, EmptyState, FAB, MonthSwitcher, ProgressBar, Screen, SectionHeader, Button } from '../components/ui';
import { DonutChart, IncomeExpenseBars } from '../components/charts';
import { TransactionRow } from '../components/TransactionRow';
import { useData } from '../data/DataContext';
import { useRootNav } from '../navTypes';
import { spacing } from '../theme';
import { useTheme } from '../ThemeContext';
import { currentMonth, formatINR, formatINRShort } from '../utils/format';
import { monthTotals, monthlyTrend, spendByCategory } from '../utils/stats';

export default function DashboardScreen() {
  const nav = useRootNav();
  const { colors, styles } = useTheme();
  const { width } = useWindowDimensions();
  const { transactions, balances, categoryById, budgets } = useData();
  const [month, setMonth] = useState(currentMonth());

  const totals = useMemo(() => monthTotals(transactions, month), [transactions, month]);
  const trend = useMemo(() => monthlyTrend(transactions, month, 6), [transactions, month]);
  const byCategory = useMemo(() => {
    const map = spendByCategory(transactions, month);
    return [...map.entries()]
      .map(([id, value]) => ({ cat: categoryById.get(id), value }))
      .filter((x) => x.cat)
      .sort((a, b) => b.value - a.value);
  }, [transactions, month, categoryById]);

  const netWorth = [...balances.values()].reduce((s, v) => s + v, 0);
  const recent = transactions.filter((t) => t.date.startsWith(month)).slice(0, 5);

  const budgetAlerts = useMemo(() => {
    const spent = spendByCategory(transactions, month);
    return budgets
      .map((b) => ({ b, spent: spent.get(b.category_id) ?? 0, cat: categoryById.get(b.category_id) }))
      .filter((x) => x.cat && x.spent / x.b.amount >= 0.8)
      .sort((a, b) => b.spent / b.b.amount - a.spent / a.b.amount);
  }, [budgets, transactions, month, categoryById]);

  // Collapse long tails into "Others" so the donut stays readable.
  const top = byCategory.slice(0, 5);
  const othersValue = byCategory.slice(5).reduce((s, x) => s + x.value, 0);
  const slices = [
    ...top.map((x) => ({ label: x.cat!.name, color: x.cat!.color, value: x.value })),
    ...(othersValue > 0 ? [{ label: 'Others', color: colors.muted, value: othersValue }] : []),
  ];

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Card style={{ backgroundColor: colors.hero }}>
          <Text style={{ color: colors.heroMuted, fontSize: 13, fontWeight: '600' }}>Total balance</Text>
          <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>{formatINR(netWorth)}</Text>
          <Text style={{ color: colors.heroMuted, fontSize: 12 }}>across all accounts</Text>
        </Card>

        {transactions.length === 0 && (
          <Card>
            <SectionHeader title="Welcome 👋" />
            <Text style={styles.muted}>
              Tap + to add your first transaction. Reinstalled the app? Restore your data from a backup file.
            </Text>
            <Button title="Restore from backup" variant="secondary" icon="cloud-download-outline" onPress={() => nav.navigate('Settings')} />
          </Card>
        )}

        <MonthSwitcher month={month} onChange={setMonth} />

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Stat label="Income" value={totals.income} color={colors.income} />
          <Stat label="Expense" value={totals.expense} color={colors.expense} />
          <Stat label="Net" value={totals.net} color={totals.net >= 0 ? colors.income : colors.expense} />
        </View>

        {budgetAlerts.length > 0 && (
          <Card>
            <SectionHeader title="Budget alerts" action="See all" onAction={() => nav.navigate('Tabs', { screen: 'Budgets' })} />
            {budgetAlerts.slice(0, 3).map(({ b, spent, cat }) => {
              const over = spent > b.amount;
              return (
                <View key={b.id} style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.title}>{cat!.name}</Text>
                    <Text style={{ color: over ? colors.expense : colors.warning, fontWeight: '600', fontSize: 13 }}>
                      {over ? `Over by ${formatINR(spent - b.amount)}` : `${Math.round((spent / b.amount) * 100)}% used`}
                    </Text>
                  </View>
                  <ProgressBar value={spent / b.amount} color={over ? colors.expense : colors.warning} />
                </View>
              );
            })}
          </Card>
        )}

        <Card>
          <SectionHeader title="Spending by category" />
          {slices.length === 0 ? (
            <EmptyState icon="pie-chart-outline" text="No expenses this month yet" />
          ) : (
            <View style={[styles.row, { alignItems: 'center' }]}>
              <DonutChart data={slices} size={140} centerLabel="Spent" centerValue={formatINRShort(totals.expense)} />
              <View style={{ flex: 1, gap: 8 }}>
                {slices.map((s) => (
                  <View key={s.label} style={styles.row}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
                    <Text style={{ flex: 1, fontSize: 13, color: colors.text }} numberOfLines={1}>{s.label}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>
                      {Math.round((s.value / totals.expense) * 100)}%
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </Card>

        <Card>
          <SectionHeader title="Last 6 months" />
          <IncomeExpenseBars data={trend} width={width - spacing.lg * 4} />
          <View style={[styles.row, { justifyContent: 'center', gap: spacing.xl }]}>
            <Legend color={colors.income} label="Income" />
            <Legend color={colors.expense} label="Expense" />
          </View>
        </Card>

        <Card style={{ gap: 0 }}>
          <SectionHeader
            title="Recent transactions"
            action="See all"
            onAction={() => nav.navigate('Tabs', { screen: 'Transactions' })}
          />
          {recent.length === 0 ? (
            <EmptyState icon="receipt-outline" text={'No transactions this month.\nTap + to add one.'} />
          ) : (
            recent.map((t) => (
              <TransactionRow key={t.id} tx={t} onPress={() => nav.navigate('TransactionForm', { id: t.id })} />
            ))
          )}
        </Card>
      </Screen>
      <FAB onPress={() => nav.navigate('TransactionForm')} />
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  const { styles } = useTheme();
  return (
    <Card style={{ flex: 1, padding: spacing.md, gap: 4 }}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={{ color, fontWeight: '700', fontSize: 15 }} numberOfLines={1} adjustsFontSizeToFit>
        {formatINRShort(value)}
      </Text>
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const { styles } = useTheme();
  return (
    <View style={[styles.row, { gap: 6 }]}>
      <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color }} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}
