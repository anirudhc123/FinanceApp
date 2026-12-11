import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, EmptyState, IconBubble, ProgressBar, Screen, SectionHeader } from '../components/ui';
import { useData } from '../data/DataContext';
import { useRootNav } from '../navTypes';
import { spacing } from '../theme';
import { useTheme } from '../ThemeContext';
import { ACCOUNT_TYPES } from '../constants';
import { formatDate, formatINR } from '../utils/format';

export default function WalletScreen() {
  const nav = useRootNav();
  const { colors, styles } = useTheme();
  const { accounts, balances, goals } = useData();

  const netWorth = accounts.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0);
  const assets = accounts.reduce((s, a) => s + Math.max(0, balances.get(a.id) ?? 0), 0);
  const liabilities = assets - netWorth;
  const totalSaved = goals.reduce((s, g) => s + g.saved, 0);

  return (
    <Screen padBottom={40}>
      <Card>
        <Text style={styles.muted}>Net worth</Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: netWorth >= 0 ? colors.text : colors.expense }}>
          {formatINR(netWorth)}
        </Text>
        <View style={[styles.row, { gap: spacing.xl }]}>
          <Text style={styles.muted}>Assets <Text style={{ color: colors.income, fontWeight: '600' }}>{formatINR(assets)}</Text></Text>
          <Text style={styles.muted}>Owed <Text style={{ color: colors.expense, fontWeight: '600' }}>{formatINR(liabilities)}</Text></Text>
        </View>
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <SectionHeader title="Accounts" action="+ Add" onAction={() => nav.navigate('AccountForm')} />
        {accounts.map((a) => {
          const t = ACCOUNT_TYPES[a.type];
          const bal = balances.get(a.id) ?? 0;
          return (
            <Pressable
              key={a.id}
              onPress={() => nav.navigate('AccountForm', { id: a.id })}
              style={({ pressed }) => [styles.row, { paddingVertical: 6, opacity: pressed ? 0.6 : 1 }]}
            >
              <IconBubble name={t.icon} color={t.color} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{a.name}</Text>
                <Text style={styles.muted}>{t.label}</Text>
              </View>
              <Text style={{ fontWeight: '700', fontSize: 15, color: bal < 0 ? colors.expense : colors.text }}>
                {formatINR(bal)}
              </Text>
            </Pressable>
          );
        })}
      </Card>

      <Card style={{ gap: spacing.md }}>
        <SectionHeader title="Savings goals" action="+ Add" onAction={() => nav.navigate('GoalForm')} />
        {goals.length === 0 ? (
          <EmptyState icon="flag-outline" text={'No goals yet.\nSave towards a phone, trip or emergency fund.'} />
        ) : (
          <>
            <Text style={styles.muted}>Total saved: {formatINR(totalSaved)}</Text>
            {goals.map((g) => {
              const ratio = g.saved / g.target;
              const done = ratio >= 1;
              return (
                <Pressable
                  key={g.id}
                  onPress={() => nav.navigate('GoalForm', { id: g.id })}
                  style={({ pressed }) => ({ gap: 6, opacity: pressed ? 0.6 : 1 })}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.title}>{done ? '🎉 ' : ''}{g.name}</Text>
                    <Text style={{ fontWeight: '700', color: g.color }}>{Math.min(100, Math.round(ratio * 100))}%</Text>
                  </View>
                  <ProgressBar value={ratio} color={g.color} />
                  <View style={styles.rowBetween}>
                    <Text style={styles.muted}>{formatINR(g.saved)} of {formatINR(g.target)}</Text>
                    {g.deadline && <Text style={styles.muted}>by {formatDate(g.deadline)}</Text>}
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </Card>
    </Screen>
  );
}
