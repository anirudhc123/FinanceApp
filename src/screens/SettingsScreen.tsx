import React, { useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Chips, Screen, SectionHeader } from '../components/ui';
import { useData } from '../data/DataContext';
import { pickBackupFile, pickBackupFolder } from '../data/backup';
import { spacing, ThemeMode } from '../theme';
import { useTheme } from '../ThemeContext';
import { formatDate } from '../utils/format';

function formatWhen(iso?: string) {
  if (!iso) return 'never';
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${formatDate(day)}, ${time}`;
}

export default function SettingsScreen() {
  const { colors, styles, mode, setMode } = useTheme();
  const data = useData();
  const { settings, setSetting, backupNow, transactions, accounts, goals, budgets } = data;
  const [busy, setBusy] = useState<string | null>(null);

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      Alert.alert('Something went wrong', String((e as Error)?.message ?? e));
    } finally {
      setBusy(null);
    }
  }

  const chooseFolder = () => run('folder', async () => {
    let picked;
    try {
      picked = await pickBackupFolder();
    } catch {
      return; // user cancelled the folder picker
    }
    await setSetting('backupFolderUri', picked.uri);
    await setSetting('backupFolderName', picked.name);
    await backupNow();
    Alert.alert('Auto-backup is on', `Your data will be saved to "${picked.name}" after every change.`);
  });

  const turnOff = () => Alert.alert('Turn off auto-backup?', 'Existing backup files in the folder are kept.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Turn off', style: 'destructive',
      onPress: async () => {
        await setSetting('backupFolderUri', null);
        await setSetting('backupFolderName', null);
        await setSetting('lastBackupError', null);
      },
    },
  ]);

  const restore = () => run('restore', async () => {
    const backup = await pickBackupFile();
    if (!backup) return;
    const summary =
      `${backup.transactions.length} transactions, ${backup.accounts.length} accounts, ` +
      `${backup.budgets.length} budgets, ${backup.goals.length} goals\n` +
      `Saved on ${formatWhen(backup.exportedAt)}`;
    const current = transactions.length + goals.length + budgets.length;
    await new Promise<void>((resolve) => {
      Alert.alert(
        'Restore this backup?',
        `${summary}\n\n${current > 0 ? '⚠ This REPLACES all data currently in the app.' : ''}`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve() },
          {
            text: 'Restore', style: 'destructive',
            onPress: async () => {
              try {
                await data.restore(backup);
                Alert.alert('Restored ✅', 'Your data is back.');
              } catch (e) {
                Alert.alert('Restore failed', String((e as Error)?.message ?? e));
              }
              resolve();
            },
          },
        ],
        { onDismiss: () => resolve() },
      );
    });
  });

  const folderOn = !!settings.backupFolderUri;

  return (
    <Screen padBottom={40}>
      <Card>
        <SectionHeader title="Appearance" />
        <Chips<ThemeMode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
            { value: 'light', label: 'Light', icon: 'sunny-outline' },
            { value: 'dark', label: 'Dark', icon: 'moon-outline' },
          ]}
        />
        <Text style={styles.muted}>"System" follows your phone's dark mode setting.</Text>
      </Card>

      <Card>
        <SectionHeader title="Auto-backup" />
        <Text style={styles.muted}>
          Saves a backup file to a folder on your phone after every change. Files in that folder stay even if you
          uninstall the app, so you can always restore. Tip: create a folder like Documents/FinanceBackup.
        </Text>
        {folderOn ? (
          <>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Ionicons name="folder-open-outline" size={20} color={colors.income} />
              <Text style={[styles.title, { flex: 1 }]} numberOfLines={2}>{settings.backupFolderName}</Text>
            </View>
            <Text style={styles.muted}>Last backup: {formatWhen(settings.lastBackupAt)}</Text>
            {settings.lastBackupError ? (
              <Text style={styles.error}>⚠ Last backup failed: {settings.lastBackupError}. Try choosing the folder again.</Text>
            ) : null}
            <Button title="Back up now" icon="save-outline" onPress={() => run('now', async () => { await backupNow(); Alert.alert('Backed up ✅'); })} disabled={!!busy} />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}><Button title="Change folder" variant="secondary" onPress={chooseFolder} disabled={!!busy} /></View>
              <View style={{ flex: 1 }}><Button title="Turn off" variant="danger" onPress={turnOff} disabled={!!busy} /></View>
            </View>
          </>
        ) : (
          <Button title="Choose backup folder" icon="folder-outline" onPress={chooseFolder} disabled={!!busy} />
        )}
      </Card>

      <Card>
        <SectionHeader title="Backup file" />
        <Text style={styles.muted}>
          Send a copy of all your data to Google Drive, email, WhatsApp or Files — useful when moving to a new phone.
        </Text>
        <Button title="Export / share backup" icon="share-outline" variant="secondary" onPress={() => run('share', data.shareBackup)} disabled={!!busy} />
      </Card>

      <Card>
        <SectionHeader title="Restore" />
        <Text style={styles.muted}>
          Load a backup file (finance-tracker-backup.json) — for example after reinstalling the app or on a new phone.
        </Text>
        <Button title="Restore from backup file" icon="cloud-download-outline" variant="secondary" onPress={restore} disabled={!!busy} />
      </Card>

      <Card>
        <SectionHeader title="About your data" />
        <Text style={styles.muted}>
          • Installing a new version over the old one keeps all your data.{'\n'}
          • Uninstalling deletes the app's data — keep auto-backup on so you can restore.{'\n'}
          • Everything is stored only on this phone. Nothing is uploaded.{'\n'}
          • Currently: {accounts.length} accounts, {transactions.length} transactions, {budgets.length} budgets, {goals.length} goals.
        </Text>
      </Card>

      {busy && <ActivityIndicator color={colors.primary} />}
    </Screen>
  );
}
