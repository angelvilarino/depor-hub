import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTheme } from '@/theme/useTheme';
import { minTouch, radius, spacing, text } from '@/theme/tokens';

export type FilterOption = { value: string; label: string };

/**
 * Fila única de filtros.
 *
 * - «Todo» está siempre a la vista, fuera del scroll.
 * - Un chip activo se puede volver a pulsar para desactivarlo.
 * - «Limpiar» aparece a la derecha y devuelve el estado sin filtro.
 * - Todos los objetivos miden al menos 44 pt.
 */
export function FilterBar({
  options,
  value,
  onChange,
  allLabel,
  clearLabel,
  accessibilityLabel,
  testID,
  showClear = true,
}: {
  options: readonly FilterOption[];
  value: string | null;
  onChange: (next: string | null) => void;
  allLabel: string;
  clearLabel: string;
  accessibilityLabel?: string;
  testID?: string;
  showClear?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel={accessibilityLabel} style={styles.row} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: value === null }}
        onPress={() => onChange(null)}
        style={[
          styles.chip,
          styles.fixedChip,
          {
            backgroundColor: value === null ? colors.primary : colors.surface,
            borderColor: value === null ? colors.primary : colors.border,
          },
        ]}
      >
        <Text style={[styles.label, { color: value === null ? colors.onPrimary : colors.text }]}>
          {allLabel}
        </Text>
      </Pressable>

      <View style={styles.scrollWrap}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.scrollView}
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onChange(selected ? null : option.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.label, { color: selected ? colors.onPrimary : colors.text }]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <LinearGradient
          colors={['transparent', colors.background]}
          end={{ x: 1, y: 0.5 }}
          pointerEvents="none"
          start={{ x: 0, y: 0.5 }}
          style={styles.fade}
        />
      </View>

      <Pressable
        accessibilityLabel={clearLabel}
        accessibilityRole="button"
        accessibilityState={{ disabled: value === null }}
        disabled={value === null}
        onPress={() => onChange(null)}
        style={[
          styles.clear,
          {
            borderColor: colors.border,
            opacity: value === null ? 0.45 : 1,
            display: showClear && value !== null ? 'flex' : 'none',
          },
        ]}
      >
        <Ionicons color={colors.textMuted} name="close-circle-outline" size={18} />
        <Text style={{ color: colors.textMuted, ...text.caption, fontWeight: '700' }}>
          {clearLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  scrollWrap: { flex: 1, minWidth: 0 },
  scrollView: { flex: 1, minWidth: 0 },
  fade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 20,
  },
  scroll: { gap: spacing.xs, paddingRight: spacing.xs },
  chip: {
    minHeight: minTouch,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  fixedChip: { flexShrink: 0 },
  label: { ...text.body, fontWeight: '700' },
  clear: {
    minHeight: minTouch,
    flexShrink: 0,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
