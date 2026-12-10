import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/Screen';
import { VideoPlayer } from '@/components/VideoPlayer';
import type { AnthemT } from '@/data/schemas';
import { anthemGradient, anthemKindKey, parseVideoId } from '@/features/club/logic';
import { AnthemCredits } from '@/features/club/AnthemCredits';
import { SectionTitle, Tag } from '@/features/club/sections/ui';
import { imageTokens, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Props = {
  anthem: AnthemT;
  /** `?play=1` desde un toque en la lista: gesto de usuario. */
  autoplay?: boolean;
};

/**
 * Ficha de un himno: reproductor, datos, descripción y créditos musicales.
 *
 * La letra no se pinta ni se publica en la interfaz (ADR 0048). El contrato
 * conserva `lyrics`/`lyricsTimed`/`lyricsRights` por compatibilidad, pero esta
 * pantalla no los lee ni los muestra.
 */
export function AnthemDetail({ anthem, autoplay = false }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const meta = [anthem.year?.toString(), anthem.authors.join(', ')].filter(Boolean).join(' · ');
  const media = anthem.media?.kind === 'video' ? anthem.media : null;
  const videoId = parseVideoId(media?.url ?? '');
  const official = media?.origin === 'club_official' && media.status === 'verified';
  const gradient = anthemGradient(anthem.id);

  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        {videoId ? (
          <VideoPlayer
            autoStart={autoplay}
            gradient={gradient}
            title={anthem.title}
            url={media?.url}
            videoId={media?.youtubeId ?? videoId}
          />
        ) : (
          <LinearGradient
            colors={[...gradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fallbackCover}
          >
            <Ionicons name="musical-notes-outline" size={40} color={imageTokens.text} />
            <Text style={styles.fallbackTitle}>{anthem.title}</Text>
            <Text style={styles.fallbackHint}>{t('club.himnos.noVideo')}</Text>
          </LinearGradient>
        )}

        <View style={{ gap: spacing.xs }}>
          <Text
            accessibilityRole="header"
            style={{ color: colors.text, fontFamily: typography.headline, ...text.display }}
          >
            {anthem.title}
          </Text>
          <View style={styles.tags}>
            <Tag>{t(anthemKindKey(anthem.kind))}</Tag>
            {meta ? <Tag>{meta}</Tag> : null}
            {media ? (
              <View style={[styles.badge, { borderColor: official ? colors.win : colors.draw }]}>
                <Ionicons
                  name={official ? 'checkmark-circle' : 'alert-circle'}
                  size={14}
                  color={official ? colors.win : colors.draw}
                />
                <Text style={[styles.badgeLabel, { color: official ? colors.win : colors.draw }]}>
                  {t(official ? 'club.himnos.videoOfficial' : 'club.himnos.videoOther')}
                </Text>
              </View>
            ) : null}
          </View>
          {anthem.description ? (
            <Text style={{ color: colors.text, ...text.bodyLarge, lineHeight: 22 }}>
              {anthem.description}
            </Text>
          ) : null}
        </View>
      </Card>

      {anthem.credits.length > 0 ? (
        <Card>
          <SectionTitle>{t('club.himnos.credits')}</SectionTitle>
          <AnthemCredits credits={anthem.credits} />
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  badge: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeLabel: { ...text.caption, fontWeight: '800' },
  fallbackCover: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  fallbackTitle: {
    color: imageTokens.text,
    fontFamily: typography.headline,
    ...text.title,
    textAlign: 'center',
  },
  fallbackHint: { color: imageTokens.muted, ...text.body, textAlign: 'center' },
});
