import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';

/** Enlace de una hoja de detalle: misma altura táctil y jerarquía en toda la app. */
export function DetailLink({ label, url }: { label: string; url: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void openExternal(url)}
      style={[styles.link, { borderColor: colors.border }]}
    >
      <Ionicons name="open-outline" size={18} color={colors.primary} />
      <Text style={{ color: colors.primary, flex: 1, ...text.bodyLarge, fontWeight: '700' }}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
});
