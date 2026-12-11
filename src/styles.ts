import { StyleSheet } from 'react-native';
import { Colors, radius, spacing } from './theme';

/** Shared styles, rebuilt whenever the light/dark colours change. */
export function makeStyles(c: Colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.md,
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sectionTitle: { fontSize: 17, fontWeight: '700', color: c.text },
    sectionAction: { fontSize: 14, fontWeight: '600', color: c.primary },
    button: {
      flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center',
      paddingVertical: 14, paddingHorizontal: spacing.md, borderRadius: radius.md,
    },
    buttonText: { fontSize: 16, fontWeight: '600' },
    label: { fontSize: 13, fontWeight: '600', color: c.muted },
    input: {
      backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: radius.md,
      paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 16, color: c.text,
    },
    error: { fontSize: 12, color: c.expense },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
      borderWidth: 1, borderColor: c.border, backgroundColor: c.card,
    },
    chipText: { fontSize: 14, color: c.text, fontWeight: '500' },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    progressTrack: { height: 8, borderRadius: 4, backgroundColor: c.border, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 4 },
    empty: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
    emptyText: { color: c.muted, fontSize: 14, textAlign: 'center' },
    fab: {
      position: 'absolute', right: spacing.lg, bottom: spacing.lg,
      width: 58, height: 58, borderRadius: 29, backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
      shadowColor: c.primary, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
      elevation: 5,
    },
    monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
    monthText: { fontSize: 16, fontWeight: '700', color: c.text, minWidth: 100, textAlign: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    muted: { color: c.muted, fontSize: 13 },
    title: { fontSize: 15, fontWeight: '600', color: c.text },
    text: { fontSize: 15, color: c.text },
  });
}

export type AppStyles = ReturnType<typeof makeStyles>;
