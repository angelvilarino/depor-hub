import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { radius, spacing, text, typography } from '@/theme/tokens';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Dato breve con etiqueta: «PJ 14», «Goles 6»… sin cajas pesadas. */
export function StatPill({
  label,
  value,
  icon,
  tone = 'neutral',
  accessibilityLabel,
}: {
  label: string;
  value: string | number;
  icon?: IconName;
  tone?: 'neutral' | 'accent';
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const accent = tone === 'accent';
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}
      style={[
        styles.pill,
        {
          backgroundColor: accent ? `${colors.primary}22` : colors.surface,
          borderColor: accent ? colors.primary : colors.border,
        },
      ]}
    >
      {icon ? (
        <Ionicons color={accent ? colors.primary : colors.textMuted} name={icon} size={16} />
      ) : null}
      <Text style={{ color: colors.textMuted, ...text.caption }}>{label}</Text>
      <Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={typography.displayMaxFontSizeMultiplier}
        numberOfLines={1}
        style={{ color: colors.text, fontFamily: typography.numeric, ...text.subtitle }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
