import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, Text } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import type { ProvenanceT } from '@/data/schemas';
import { minTouch, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Enlace de salida a la fuente del dato. Nunca abre nada si no hay URL. */
export function SourceLink({ url, label }: { url: string | null; label?: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  if (!url) return null;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label ?? t('titleDetail.source')}
      onPress={() => void Linking.openURL(url)}
      style={styles.source}
    >
      <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
        {label ?? t('titleDetail.source')}
      </Text>
      <Ionicons name="open-outline" size={16} color={colors.primary} />
    </Pressable>
  );
}

/** ADR 0047: la procedencia vive en el JSON y en Fuentes y créditos, no en la ficha. */
export function ProvenanceLine(_props: { provenance: ProvenanceT }) {
  return null;
}

const styles = StyleSheet.create({
  source: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
  },
});
