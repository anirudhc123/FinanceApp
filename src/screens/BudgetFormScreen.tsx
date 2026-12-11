import React, { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chips, ErrorText, IconName, Label, Screen } from '../components/ui';
import { AmountInput } from '../components/AmountInput';
import { useData } from '../data/DataContext';
import type { RootStackParamList } from '../navTypes';
import { useTheme } from '../ThemeContext';
import { exprToPaise, paiseToExpr } from '../utils/calc';
import { formatINR } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'BudgetForm'>;

export default function BudgetFormScreen({ route, navigation }: Props) {
  const { styles } = useTheme();
  const { budgets, categories, categoryById, saveBudget, deleteBudget } = useData();
  const editingCatId = route.params?.categoryId;
  const existing = editingCatId != null ? budgets.find((b) => b.category_id === editingCatId) : undefined;

  const [categoryId, setCategoryId] = useState<number | null>(editingCatId ?? null);
  const [amount, setAmount] = useState(existing ? paiseToExpr(existing.amount) : '');
  const [errors, setErrors] = useState<{ category?: string; amount?: string }>({});

  useEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit budget' : 'New budget' });
  }, [navigation, existing]);

  const available = categories.filter(
    (c) => c.type === 'expense' && (c.id === editingCatId || !budgets.some((b) => b.category_id === c.id)),
  );

  const paise = exprToPaise(amount);

  async function onSave() {
    const e: typeof errors = {};
    if (categoryId == null) e.category = 'Choose a category';
    if (paise == null) e.amount = 'Enter a monthly amount above 0';
    setErrors(e);
    if (e.category || e.amount) return;
    await saveBudget(categoryId!, paise!);
    navigation.goBack();
  }

  function onDelete() {
    if (editingCatId == null) return;
    Alert.alert('Remove budget?', `Stop tracking a budget for ${categoryById.get(editingCatId)?.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => { await deleteBudget(editingCatId); navigation.goBack(); },
      },
    ]);
  }

  return (
    <Screen padBottom={40}>
      <Card>
        <Label>Category</Label>
        {existing ? (
          <Text style={styles.title}>{categoryById.get(existing.category_id)?.name}</Text>
        ) : (
          <Chips
            value={categoryId}
            onChange={setCategoryId}
            wrap
            options={available.map((c) => ({ value: c.id, label: c.name, color: c.color, icon: c.icon as IconName }))}
          />
        )}
        <ErrorText>{errors.category}</ErrorText>
      </Card>
      <AmountInput
        label="Monthly limit — e.g. 3000+1500 for food + groceries"
        value={amount}
        onChange={setAmount}
        error={errors.amount}
        placeholder="e.g. 5000"
      />
      {paise ? <Text style={styles.muted}>≈ {formatINR(Math.round(paise / 30))} per day</Text> : null}
      <Button title="Save budget" icon="checkmark" onPress={onSave} />
      {existing && <Button title="Remove budget" variant="danger" icon="trash-outline" onPress={onDelete} />}
    </Screen>
  );
}
