import React from 'react';
import { Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { spacing } from '../theme';
import { monthLabel, shiftMonth } from '../utils/format';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, padBottom = 96 }: { children: React.ReactNode; padBottom?: number }) {
  const { colors } = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: padBottom, gap: spacing.lg }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { styles } = useTheme();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionHeader({ title, action, onAction }: {
  title: string; action?: string; onAction?: () => void;
}) {
  const { styles } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled, icon }: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  icon?: IconName;
}) {
  const { colors, styles } = useTheme();
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.dangerBg : colors.primaryLight;
  const fg = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.expense : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={fg} />}
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const { colors, styles } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[styles.input, error ? { borderColor: colors.expense } : null, props.style]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  const { styles } = useTheme();
  return <Text style={styles.label}>{children}</Text>;
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  const { styles } = useTheme();
  if (!children) return null;
  return <Text style={styles.error}>⚠ {children}</Text>;
}

/** Horizontal selectable chips (single select). */
export function Chips<T extends string | number>({ options, value, onChange, wrap }: {
  options: { value: T; label: string; color?: string; icon?: IconName }[];
  value: T | null;
  onChange: (v: T) => void;
  wrap?: boolean;
}) {
  const { colors, styles } = useTheme();
  const chips = options.map((o) => {
    const active = o.value === value;
    const tint = o.color ?? colors.primary;
    const activeText = o.color ? '#fff' : colors.onPrimary;
    return (
      <Pressable
        key={String(o.value)}
        onPress={() => onChange(o.value)}
        style={[styles.chip, active && { backgroundColor: tint, borderColor: tint }]}
      >
        {o.icon && <Ionicons name={o.icon} size={14} color={active ? activeText : tint} />}
        {o.label ? <Text style={[styles.chipText, active && { color: activeText }]}>{o.label}</Text> : null}
      </Pressable>
    );
  });
  if (wrap) return <View style={styles.chipWrap}>{chips}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
      {chips}
    </ScrollView>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const { colors, styles } = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color ?? colors.primary }]} />
    </View>
  );
}

export function IconBubble({ name, color, size = 36 }: { name: IconName; color: string; size?: number }) {
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, backgroundColor: color + '26',
      alignItems: 'center', justifyContent: 'center',
    }}>
      <Ionicons name={name} size={size * 0.5} color={color} />
    </View>
  );
}

export function EmptyState({ icon, text }: { icon: IconName; text: string }) {
  const { colors, styles } = useTheme();
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={36} color={colors.muted} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

export function FAB({ onPress }: { onPress: () => void }) {
  const { colors, styles } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.85 : 1 }]}
      accessibilityLabel="Add transaction"
    >
      <Ionicons name="add" size={30} color={colors.onPrimary} />
    </Pressable>
  );
}

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const { colors, styles } = useTheme();
  return (
    <View style={styles.monthRow}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} hitSlop={12}>
        <Ionicons name="chevron-back" size={22} color={colors.primary} />
      </Pressable>
      <Text style={styles.monthText}>{monthLabel(month)}</Text>
      <Pressable onPress={() => onChange(shiftMonth(month, 1))} hitSlop={12}>
        <Ionicons name="chevron-forward" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}
