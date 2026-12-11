import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  Button, Card, EmptyState, IconBubble, IconName, MonthSwitcher, ProgressBar, Screen,
} from '../components/ui';
import { useData } from '../data/DataContext';
import { useRootNav } from '../navTypes';
import type { Colors } from '../theme';
import { useTheme } from '../ThemeContext';
import { currentMonth, daysInMonth, formatINR } from '../utils/format';
import { spendByCategory } from '../utils/stats';

/** Green under 80%, amber 80-100%, red when over budget. */
export function statusColor(ratio: number, colors: Colors) {
  if (ratio > 1) return colors.expense;
  if (ratio >= 0.8) return colors.warning;
  return colors.income;
}

export default function BudgetsScreen() {
  const nav = useRootNav();
  const { colors, styles } = useTheme();
  const { budgets, transactions, categoryById, categories } = useData();
  const [month, setMonth] = useState(currentMonth());

  const rows = useMemo(() => {
    const spent = spendByCategory(transactions, month);
    return budgets
      .map((b) => ({ b, cat: categoryById.get(b.category_id)!, spent: spent.get(b.category_id) ?? 0 }))
      .filter((r) => r.cat)
      .sort((a, z) => z.spent / z.b.amount - a.spent / a.b.amount);
  }, [budgets, transactions, month, categoryById]);

  const totalBudget = rows.reduce((s, r) => s + r.b.amount, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
  const remaining = totalBudget - totalSpent;

  // How much can still be spent per day for the rest of the current month.
  const isCurrent = month === currentMonth();
  const daysLeft = isCurrent ? daysInMonth(month) - new Date().getDate() + 1 : 0;

  const unbudgeted = categories.filter((c) => c.type === 'expense' && !budgets.some((b) => b.category_id === c.id));

  return (
    <Screen>
      <MonthSwitcher month={month} onChange={setMonth} />

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon="pie-chart-outline"
            text={'No budgets yet.\nSet a monthly limit for a category to track your spending.'}
          />
          <Button title="Create a budget" icon="add" onPress={() => nav.navigate('BudgetForm')} />
        </Card>
      ) : (
        <>
          <Card>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.muted}>Spent</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{formatINR(totalSpent)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.muted}>of total budget</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{formatINR(totalBudget)}</Text>
              </View>
            </View>
            <ProgressBar value={totalSpent / totalBudget} color={statusColor(totalSpent / totalBudget, colors)} />
            <Text style={{ color: remaining >= 0 ? colors.income : colors.expense, fontWeight: '600' }}>
              {remaining >= 0 ? `${formatINR(remaining)} left` : `${formatINR(-remaining)} over budget`}
              {isCurrent && remaining > 0 && daysLeft > 0 ? ` · ${formatINR(Math.floor(remaining / daysLeft))}/day for ${daysLeft} days` : ''}
            </Text>
          </Card>

          <Card>
            {rows.map(({ b, cat, spent }) => {
              const ratio = spent / b.amount;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => nav.navigate('BudgetForm', { categoryId: b.category_id })}
                  style={({ pressed }) => ({ gap: 8, paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}
                >
                  <View style={styles.row}>
                    <IconBubble name={cat.icon as IconName} color={cat.color} size={32} />
                    <Text style={[styles.title, { flex: 1 }]}>{cat.name}</Text>
                    <Text style={{ fontWeight: '600', color: colors.text }}>
                      {formatINR(spent)} <Text style={styles.muted}>/ {formatINR(b.amount)}</Text>
                    </Text>
                  </View>
                  <ProgressBar value={ratio} color={statusColor(ratio, colors)} />
                  <Text style={[styles.muted, ratio > 1 && { color: colors.expense }]}>
                    {ratio > 1
                      ? `Over by ${formatINR(spent - b.amount)}`
                      : `${formatINR(b.amount - spent)} left · ${Math.round(ratio * 100)}% used`}
                  </Text>
                </Pressable>
              );
            })}
          </Card>

          {unbudgeted.length > 0 && (
            <Button title="Add budget" variant="secondary" icon="add" onPress={() => nav.navigate('BudgetForm')} />
          )}
        </>
      )}
    </Screen>
  );
}
