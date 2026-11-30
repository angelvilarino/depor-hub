import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, Text, View } from 'react-native';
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

/** Fuente y confianza del bloque, con la URL extraída del texto si la trae. */
export function ProvenanceLine({ provenance }: { provenance: ProvenanceT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const url = provenance.source.match(/https?:\/\/[^\s)]+/)?.[0] ?? null;
  const label = t('titleDetail.provenance', {
    source: provenance.source,
    confidence: t(`common.confidenceLevel.${provenance.confidence}`),
  });
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ color: colors.textMuted, ...text.caption }}>{label}</Text>
      {url ? <SourceLink url={url} /> : null}
    </View>
  );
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
