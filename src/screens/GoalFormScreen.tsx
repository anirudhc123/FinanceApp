import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chips, Field, Label, ProgressBar, Screen } from '../components/ui';
import { AmountInput } from '../components/AmountInput';
import { useData } from '../data/DataContext';
import type { RootStackParamList } from '../navTypes';
import { palette, spacing } from '../theme';
import { useTheme } from '../ThemeContext';
import { exprToPaise, paiseToExpr } from '../utils/calc';
import { formatINR, isValidDate, today } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'GoalForm'>;

export default function GoalFormScreen({ route, navigation }: Props) {
  const { styles } = useTheme();
  const { goals, saveGoal, deleteGoal } = useData();
  const existing = route.params?.id ? goals.find((g) => g.id === route.params!.id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [target, setTarget] = useState(existing ? paiseToExpr(existing.target) : '');
  const [saved, setSaved] = useState(existing ? paiseToExpr(existing.saved) : '0');
  const [deadline, setDeadline] = useState(existing?.deadline ?? '');
  const [color, setColor] = useState(existing?.color ?? palette[0]);
  const [contribution, setContribution] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit goal' : 'New goal' });
  }, [navigation, existing]);

  const t = exprToPaise(target);
  const s = exprToPaise(saved || '0', { allowZero: true });

  async function onSave() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Give your goal a name';
    if (t == null) e.target = 'Enter a target amount above 0';
    if (s == null) e.saved = 'Enter a valid amount';
    if (deadline && !isValidDate(deadline)) e.deadline = 'Use the format YYYY-MM-DD';
    setErrors(e);
    if (Object.keys(e).length) return;
    await saveGoal({ name, target: t!, saved: s!, deadline: deadline || null, color }, existing?.id);
    navigation.goBack();
  }

  async function onContribute(sign: 1 | -1) {
    if (!existing) return;
    const c = exprToPaise(contribution);
    if (c == null) return setErrors({ contribution: 'Enter an amount above 0' });
    const newSaved = Math.max(0, existing.saved + sign * c);
    await saveGoal({ ...existing, saved: newSaved }, existing.id);
    setSaved(paiseToExpr(newSaved));
    setContribution('');
    setErrors({});
    if (sign === 1 && newSaved >= existing.target && existing.saved < existing.target) {
      Alert.alert('🎉 Goal reached!', `You've saved ${formatINR(newSaved)} for ${existing.name}.`);
    }
  }

  function onDelete() {
    if (!existing) return;
    Alert.alert('Delete goal?', `"${existing.name}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteGoal(existing.id); navigation.goBack(); } },
    ]);
  }

  // Suggest a monthly saving amount if a deadline is set.
  let monthlyHint = '';
  if (t && s != null && deadline && isValidDate(deadline) && deadline > today() && t > s) {
    const now = new Date();
    const [y, m] = deadline.split('-').map(Number);
    const months = Math.max(1, (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()));
    monthlyHint = `Save about ${formatINR(Math.ceil((t - s) / months))} per month to reach it on time.`;
  }

  return (
    <Screen padBottom={40}>
      {existing && (
        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>{formatINR(existing.saved)} saved</Text>
            <Text style={styles.muted}>of {formatINR(existing.target)}</Text>
          </View>
          <ProgressBar value={existing.saved / existing.target} color={existing.color} />
          <AmountInput
            label="Add or withdraw money — e.g. 500+250"
            value={contribution}
            onChange={setContribution}
            placeholder="e.g. 1000"
            error={errors.contribution}
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}><Button title="Add" icon="add" onPress={() => onContribute(1)} /></View>
            <View style={{ flex: 1 }}><Button title="Withdraw" variant="secondary" icon="remove" onPress={() => onContribute(-1)} /></View>
          </View>
        </Card>
      )}

      <Field label="Goal name" value={name} onChangeText={setName} placeholder="e.g. Emergency fund" error={errors.name} />
      <AmountInput label="Target amount" value={target} onChange={setTarget} placeholder="e.g. 100000" error={errors.target} />
      <AmountInput label="Already saved" value={saved} onChange={setSaved} error={errors.saved} />
      <Field label="Target date (optional)" value={deadline} onChangeText={setDeadline} placeholder="YYYY-MM-DD" error={errors.deadline} />
      {monthlyHint ? <Text style={styles.muted}>{monthlyHint}</Text> : null}

      <View style={{ gap: spacing.sm }}>
        <Label>Colour</Label>
        <Chips value={color} onChange={setColor} options={palette.map((c) => ({ value: c, label: '', color: c, icon: 'ellipse' }))} />
      </View>

      <Button title={existing ? 'Save changes' : 'Create goal'} icon="checkmark" onPress={onSave} />
      {existing && <Button title="Delete goal" variant="danger" icon="trash-outline" onPress={onDelete} />}
    </Screen>
  );
}
