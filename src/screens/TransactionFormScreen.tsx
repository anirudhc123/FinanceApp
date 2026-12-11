import React, { useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chips, ErrorText, Field, IconName, Label, Screen } from '../components/ui';
import { AmountInput } from '../components/AmountInput';
import { useData } from '../data/DataContext';
import type { RootStackParamList } from '../navTypes';
import { spacing } from '../theme';
import { useTheme } from '../ThemeContext';
import type { TxType } from '../types';
import { exprToPaise, paiseToExpr } from '../utils/calc';
import { daysAgo, isValidDate, today } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionForm'>;

export default function TransactionFormScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { transactions, accounts, categories, saveTransaction, deleteTransaction } = useData();
  const editing = route.params?.id ? transactions.find((t) => t.id === route.params!.id) : undefined;

  const [type, setType] = useState<TxType>(editing?.type ?? route.params?.type ?? 'expense');
  const [amount, setAmount] = useState(editing ? paiseToExpr(editing.amount) : '');
  const [accountId, setAccountId] = useState<number | null>(editing?.account_id ?? accounts[0]?.id ?? null);
  const [toAccountId, setToAccountId] = useState<number | null>(editing?.to_account_id ?? null);
  const [categoryId, setCategoryId] = useState<number | null>(editing?.category_id ?? null);
  const [date, setDate] = useState(editing?.date ?? today());
  const [note, setNote] = useState(editing?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: editing ? 'Edit transaction' : 'New transaction' });
  }, [navigation, editing]);

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type],
  );

  // When switching between income/expense, drop a category that no longer fits.
  useEffect(() => {
    if (categoryId != null && !typeCategories.some((c) => c.id === categoryId)) setCategoryId(null);
  }, [typeCategories, categoryId]);

  const accountOptions = accounts.map((a) => ({ value: a.id, label: a.name }));

  async function onSave() {
    const e: Record<string, string> = {};
    const paise = exprToPaise(amount);
    if (paise == null) e.amount = 'Enter an amount above 0 (you can use + − × ÷, e.g. 10+20)';
    if (accountId == null) e.account = 'Choose an account';
    if (type === 'transfer') {
      if (toAccountId == null) e.toAccount = 'Choose the destination account';
      else if (toAccountId === accountId) e.toAccount = 'Pick a different account';
    } else if (categoryId == null) e.category = 'Choose a category';
    if (!isValidDate(date)) e.date = 'Use the format YYYY-MM-DD';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await saveTransaction(
        {
          type, amount: paise!, account_id: accountId!,
          to_account_id: toAccountId, category_id: categoryId, date, note,
        },
        editing?.id,
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert('Could not save', String(err));
      setSaving(false);
    }
  }

  function onDelete() {
    if (!editing) return;
    Alert.alert('Delete transaction?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { await deleteTransaction(editing.id); navigation.goBack(); },
      },
    ]);
  }

  const accent = type === 'income' ? colors.income : type === 'expense' ? colors.expense : colors.transfer;

  return (
    <Screen padBottom={40}>
      <Chips<TxType>
        value={type}
        onChange={setType}
        options={[
          { value: 'expense', label: 'Expense', color: colors.expense, icon: 'arrow-up' },
          { value: 'income', label: 'Income', color: colors.income, icon: 'arrow-down' },
          { value: 'transfer', label: 'Transfer', color: colors.transfer, icon: 'swap-horizontal' },
        ]}
      />

      <AmountInput
        label="Amount — tap to use calculator (e.g. 10+20)"
        value={amount}
        onChange={setAmount}
        autoOpen={!editing}
        big
        color={accent}
        error={errors.amount}
      />

      <Card>
        <Label>{type === 'transfer' ? 'From account' : 'Account'}</Label>
        <Chips value={accountId} onChange={setAccountId} options={accountOptions} wrap />
        <ErrorText>{errors.account}</ErrorText>

        {type === 'transfer' ? (
          <>
            <Label>To account</Label>
            <Chips
              value={toAccountId}
              onChange={setToAccountId}
              options={accountOptions.filter((o) => o.value !== accountId)}
              wrap
            />
            <ErrorText>{errors.toAccount}</ErrorText>
          </>
        ) : (
          <>
            <Label>Category</Label>
            <Chips
              value={categoryId}
              onChange={setCategoryId}
              options={typeCategories.map((c) => ({
                value: c.id, label: c.name, color: c.color, icon: c.icon as IconName,
              }))}
              wrap
            />
            <ErrorText>{errors.category}</ErrorText>
          </>
        )}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Field label="Date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" error={errors.date} />
        <Chips
          value={date}
          onChange={setDate}
          options={[
            { value: today(), label: 'Today' },
            { value: daysAgo(1), label: 'Yesterday' },
            { value: daysAgo(2), label: '2 days ago' },
          ]}
        />
      </View>

      <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="e.g. Tea + snacks" />

      <Button title={editing ? 'Save changes' : 'Add transaction'} onPress={onSave} disabled={saving} icon="checkmark" />
      {editing && <Button title="Delete" variant="danger" onPress={onDelete} icon="trash-outline" />}
    </Screen>
  );
}
