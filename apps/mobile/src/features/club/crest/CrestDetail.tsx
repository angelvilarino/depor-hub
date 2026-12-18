import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { ClubImage } from '@/components/club/ClubImage';
import type { CrestVersionT } from '@/data/schemas';
import { crestYearRange, decadeLabel } from '@/features/club/logic';
import { minTouch, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const IMAGE_SIZE = 176;

/**
 * Ficha de la versión seleccionada dentro de la hoja. La imagen es el PNG de
 * 512 px (o el SVG vigente), nunca la miniatura WebP de la lista. Sin crédito
 * visible: la procedencia vive en Ajustes → Fuentes y créditos (ADR 0047).
 */
export function CrestDetail({
  crest,
  onOpenFullscreen,
}: {
  crest: CrestVersionT;
  onOpenFullscreen: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const years = crestYearRange(crest, t('club.escudo.present'));
  const decade = Math.floor(crest.yearFrom / 10) * 10;

  return (
    <View style={styles.root}>
      <View
        style={[styles.hero, { backgroundColor: colors.background, borderColor: colors.border }]}
      >
        <ClubImage
          path={crest.image}
          label={t('club.escudo.versionName', { years })}
          width={IMAGE_SIZE}
          height={IMAGE_SIZE}
          borderRadius={radius.lg}
          testID="crest-detail-image"
        />
      </View>

      <View
        style={[styles.decade, { backgroundColor: colors.background, borderColor: colors.border }]}
      >
        <Ionicons name="time-outline" size={16} color={colors.textMuted} />
        <Text style={[styles.decadeText, { color: colors.textMuted }]}>
          {t('club.escudo.featuredDecade', { decade: decadeLabel(decade) })}
        </Text>
      </View>

      {crest.description ? (
        <Text style={[styles.description, { color: colors.text }]}>{crest.description}</Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('club.escudo.openFullscreen')}
        onPress={onOpenFullscreen}
        style={[styles.action, { backgroundColor: colors.primary, borderColor: colors.primary }]}
      >
        <Ionicons name="expand-outline" size={20} color={colors.onPrimary} />
        <Text style={[styles.actionText, { color: colors.onPrimary }]}>
          {t('club.escudo.openFullscreen')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.lg,
  },
  decade: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  decadeText: {
    ...text.caption,
    fontWeight: '700',
  },
  description: {
    fontFamily: typography.body,
    ...text.bodyLarge,
    lineHeight: 22,
  },
  action: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
  },
  actionText: {
    fontFamily: typography.headline,
    ...text.bodyLarge,
    fontWeight: '700',
  },
});
