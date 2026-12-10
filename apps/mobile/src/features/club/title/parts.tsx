import { Ionicons } from '@expo/vector-icons';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { PhotoImage } from '@/components/ui';
import { useTranslation } from 'react-i18next';
import type { ProvenanceT } from '@/data/schemas';
import { minTouch, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Iniciales del jugador cuando no hay retrato verificado. */
export function initialsOf(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ''}${words[words.length - 1]![0] ?? ''}`.toUpperCase();
}

/**
 * Retrato del jugador con caída a iniciales. La foto es una URL externa
 * (Commons u origen permitido); si falla o no existe, nunca se muestra un
 * icono roto ni se inventa un retrato.
 */
export function PlayerAvatar({
  name,
  photoUrl,
  size = 40,
}: {
  name: string;
  photoUrl?: string | null;
  size?: number;
}) {
  const { colors } = useTheme();
  const initials = initialsOf(name);
  return (
    <PhotoImage
      accessibilityLabel={photoUrl ? name : undefined}
      fallback={
        <View style={styles.avatarFallback}>
          <Text
            style={{
              color: colors.text,
              fontFamily: typography.headline,
              fontSize: Math.max(12, size * 0.32),
              fontWeight: '800',
            }}
          >
            {initials}
          </Text>
        </View>
      }
      rounded={size / 2}
      style={{ width: size, height: size }}
      uri={photoUrl}
    />
  );
}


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
  avatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
