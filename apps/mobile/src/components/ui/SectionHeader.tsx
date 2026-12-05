import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { spacing, text, typography } from '@/theme/tokens';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Cabecera de sección con acción opcional. En el rediseño oscuro el título va
 * en la fuente de titular y el subtítulo en versalitas, sin caja alrededor.
 */
export function SectionHeader({
  title,
  subtitle,
  icon,
  action,
  tone = 'surface',
}: {
  title: string;
  subtitle?: string | null;
  icon?: IconName;
  action?: ReactNode;
  tone?: 'surface' | 'image';
}) {
  const { colors } = useTheme();
  const titleColor = tone === 'image' ? colors.onImage : colors.text;
  const mutedColor = tone === 'image' ? 'rgba(255,255,255,0.8)' : colors.textMuted;
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {subtitle ? (
          <View style={styles.subtitleRow}>
            {icon ? <Ionicons color={mutedColor} name={icon} size={14} /> : null}
            <Text style={{ color: mutedColor, ...text.caption, letterSpacing: 1.1 }}>
              {subtitle.toUpperCase()}
            </Text>
          </View>
        ) : null}
        <Text
          accessibilityRole="header"
          style={{ color: titleColor, fontFamily: typography.headline, ...text.heading }}
        >
          {title}
        </Text>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  copy: { flex: 1, gap: spacing.xs },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
