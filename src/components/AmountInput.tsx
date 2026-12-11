import React, { useEffect, useId, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { radius, spacing } from '../theme';
import { applyKey, evaluate, hasOperation } from '../utils/calc';
import { formatINR } from '../utils/format';

// Only one calculator keypad is open at a time across the screen.
const listeners = new Set<(openId: string | null) => void>();
function announceOpen(id: string | null) {
  listeners.forEach((l) => l(id));
}

const KEYS = [
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '−'],
  ['.', '0', '⌫', '+'],
];

/**
 * Amount field with a built-in calculator keypad.
 * Type "10+20" and it shows "= ₹30"; the parent receives the raw expression and
 * converts it with exprToPaise() when saving.
 */
export function AmountInput({
  label, value, onChange, error, placeholder = '0', autoOpen, big, color, allowNegative,
}: {
  label: string;
  value: string;
  onChange: (expr: string) => void;
  error?: string;
  placeholder?: string;
  autoOpen?: boolean;
  big?: boolean;
  color?: string;
  allowNegative?: boolean;
}) {
  const { colors, styles } = useTheme();
  const id = useId();
  const [open, setOpen] = useState(!!autoOpen);

  useEffect(() => {
    const l = (openId: string | null) => { if (openId !== id) setOpen(false); };
    listeners.add(l);
    if (autoOpen) announceOpen(id);
    return () => { listeners.delete(l); };
  }, [id, autoOpen]);

  function toggle() {
    Keyboard.dismiss();
    const next = !open;
    setOpen(next);
    if (next) announceOpen(id);
  }

  function press(key: string) {
    if (key === 'done') {
      const v = evaluate(value);
      if (v != null && hasOperation(value)) onChange(applyKey(value, '='));
      setOpen(false);
      return;
    }
    let next = applyKey(value, key);
    if (!allowNegative && next.startsWith('−')) next = next.slice(1);
    onChange(next);
  }

  const result = evaluate(value);
  const showResult = hasOperation(value) && result != null;
  const textColor = color ?? colors.text;

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={toggle}
        style={[
          styles.input,
          { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
          open && { borderColor: colors.primary, borderWidth: 2 },
          error ? { borderColor: colors.expense } : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || 'empty'}. Tap to open calculator`}
      >
        <Text style={{ fontSize: big ? 26 : 17, fontWeight: big ? '700' : '500', color: value ? textColor : colors.muted }}>
          ₹
        </Text>
        <Text
          style={{ flex: 1, fontSize: big ? 26 : 17, fontWeight: big ? '700' : '500', color: value ? textColor : colors.muted }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value || placeholder}
        </Text>
        <Ionicons name="calculator-outline" size={20} color={open ? colors.primary : colors.muted} />
      </Pressable>

      {showResult && (
        <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>= {formatINR(Math.round(result! * 100))}</Text>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {open && (
        <View style={{ backgroundColor: colors.keypad, borderRadius: radius.md, padding: spacing.sm, gap: spacing.sm }}>
          {KEYS.map((row) => (
            <View key={row.join('')} style={{ flexDirection: 'row', gap: spacing.sm }}>
              {row.map((k) => <Key key={k} k={k} onPress={press} />)}
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Key k="C" onPress={press} />
            <Key k="=" onPress={press} />
            <Key k="done" label="Done" onPress={press} flex={2} primary />
          </View>
        </View>
      )}
    </View>
  );
}

function Key({ k, label, onPress, flex = 1, primary }: {
  k: string; label?: string; onPress: (k: string) => void; flex?: number; primary?: boolean;
}) {
  const { colors } = useTheme();
  const isOp = ['÷', '×', '−', '+', '='].includes(k);
  const bg = primary ? colors.primary : colors.card;
  const fg = primary ? colors.onPrimary : isOp ? colors.primary : k === 'C' ? colors.expense : colors.text;
  return (
    <Pressable
      onPress={() => onPress(k)}
      style={({ pressed }) => ({
        flex, height: 48, borderRadius: radius.sm, backgroundColor: bg,
        alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1,
      })}
      accessibilityLabel={label ?? k}
    >
      {k === '⌫' ? (
        <Ionicons name="backspace-outline" size={22} color={fg} />
      ) : (
        <Text style={{ fontSize: label ? 16 : 22, fontWeight: isOp || primary ? '700' : '500', color: fg }}>{label ?? k}</Text>
      )}
    </Pressable>
  );
}
