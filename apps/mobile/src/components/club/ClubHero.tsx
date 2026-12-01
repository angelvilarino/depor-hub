import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ClubImage } from '@/components/club/ClubImage';
import { SHOW_CLUB_CREST_AS_BRAND } from '@/config';
import type { ClubT } from '@/data/schemas';
import { currentCrest } from '@/features/club/logic';
import { elevation, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const CREST_SIZE = 112;

/**
 * H7.11: portada editorial del Club. El escudo vigente manda, centrado sobre el
 * degradado de cartel; nombre, fundación y aviso no oficial viven dentro del
 * mismo bloque para que el aviso legal nunca quede flotando fuera.
 */
export function ClubHero({
  club,
  showCrest = SHOW_CLUB_CREST_AS_BRAND,
}: {
  club: ClubT;
  /** Permite probar el fallback DH sin depender de la constante de build. */
  showCrest?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const identity = club.identity;
  const crest = currentCrest(club.crests);
  const title = identity.shortName ?? identity.officialName;
  const founded = identity.foundedYear ? t('club.founded', { year: identity.foundedYear }) : null;
  const subtitle = [founded, identity.city].filter(Boolean).join(' · ');
  const remoteCrest = showCrest && crest?.media?.status === 'verified' ? crest.media.url : null;

  return (
    <LinearGradient
      testID="club-hero"
      colors={[...colors.poster.stops]}
      locations={[0, 0.56, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <ClubImage
        path={showCrest ? crest?.image : null}
        thumbnailPath={showCrest ? crest?.thumbnail : null}
        remoteUrl={remoteCrest}
        label={t('club.crestLabel')}
        width={CREST_SIZE}
        height={CREST_SIZE}
        borderRadius={radius.md}
        contentFit="contain"
        placeholderLabel={null}
        testID="club-hero-crest"
        fallback={
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.monogram, { color: colors.primary }]}
          >
            DH
          </Text>
        }
      />
      <Text accessibilityRole="header" style={[styles.title, { color: colors.poster.text }]}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.poster.muted }]}>{subtitle}</Text>
      ) : null}
      <View style={styles.notice}>
        <Ionicons
          name="information-circle-outline"
          size={16}
          color={colors.poster.accent}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <Text style={[styles.noticeText, { color: colors.poster.muted }]}>
          {t('common.unofficial')}
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    borderRadius: radius.poster,
    elevation: elevation.poster,
    gap: spacing.sm,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
  },
  title: {
    fontFamily: typography.display,
    ...text.hero,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: typography.headline,
    ...text.subtitle,
    textAlign: 'center',
  },
  notice: {
    alignItems: 'flex-start',
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  noticeText: {
    flex: 1,
    ...text.caption,
  },
  monogram: {
    fontFamily: typography.display,
    ...text.hero,
  },
});
