import React, { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chips, Field, Label, Screen } from '../components/ui';
import { AmountInput } from '../components/AmountInput';
import { useData } from '../data/DataContext';
import type { RootStackParamList } from '../navTypes';
import { useTheme } from '../ThemeContext';
import type { AccountType } from '../types';
import { exprToPaise, paiseToExpr } from '../utils/calc';
import { formatINR } from '../utils/format';
import { ACCOUNT_TYPES } from '../constants';

type Props = NativeStackScreenProps<RootStackParamList, 'AccountForm'>;

export default function AccountFormScreen({ route, navigation }: Props) {
  const { styles } = useTheme();
  const { accounts, balances, saveAccount, deleteAccount } = useData();
  const existing = route.params?.id ? accounts.find((a) => a.id === route.params!.id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [type, setType] = useState<AccountType>(existing?.type ?? 'bank');
  const [opening, setOpening] = useState(existing ? paiseToExpr(existing.opening_balance) : '0');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit account' : 'New account' });
  }, [navigation, existing]);

  async function onSave() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Give the account a name';
    const paise = exprToPaise(opening || '0', { allowNegative: true, allowZero: true });
    if (paise == null) e.opening = 'Enter a valid amount';
    setErrors(e);
    if (Object.keys(e).length) return;
    await saveAccount({ name, type, opening_balance: paise! }, existing?.id);
    navigation.goBack();
  }

  function onDelete() {
    if (!existing) return;
    Alert.alert('Delete account?', `"${existing.name}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const ok = await deleteAccount(existing.id);
          if (ok) navigation.goBack();
          else Alert.alert('Account in use', 'Delete or move its transactions first, then try again.');
        },
      },
    ]);
  }

  return (
    <Screen padBottom={40}>
      <Field label="Account name" value={name} onChangeText={setName} placeholder="e.g. HDFC Savings" error={errors.name} />
      <Card>
        <Label>Type</Label>
        <Chips<AccountType>
          value={type}
          onChange={setType}
          wrap
          options={(Object.keys(ACCOUNT_TYPES) as AccountType[]).map((k) => ({
            value: k, label: ACCOUNT_TYPES[k].label, icon: ACCOUNT_TYPES[k].icon, color: ACCOUNT_TYPES[k].color,
          }))}
        />
      </Card>
      <AmountInput
        label="Opening balance"
        value={opening}
        onChange={setOpening}
        error={errors.opening}
        allowNegative
      />
      <Text style={styles.muted}>
        The balance before you started tracking. For a credit card, start with − and enter what you owe (e.g. −2500).
      </Text>
      {existing && (
        <Text style={styles.title}>Current balance: {formatINR(balances.get(existing.id) ?? 0)}</Text>
      )}
      <Button title={existing ? 'Save changes' : 'Add account'} icon="checkmark" onPress={onSave} />
      {existing && accounts.length > 1 && (
        <Button title="Delete account" variant="danger" icon="trash-outline" onPress={onDelete} />
      )}
    </Screen>
  );
}
