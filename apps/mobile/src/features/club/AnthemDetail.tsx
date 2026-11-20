import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { Card } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import type { AnthemT } from '@/data/schemas';
import {
  activeLyricIndex,
  anthemGradient,
  anthemKindKey,
  anthemShareText,
  parseVideoId,
  plainLyrics,
} from '@/features/club/logic';
import { AnthemCredits } from '@/features/club/AnthemCredits';
import { KaraokeLyrics } from '@/features/club/KaraokeLyrics';
import { YouTubePlayer, type PlayerPhase } from '@/features/club/YouTubePlayer';
import { SectionTitle, Tag } from '@/features/club/sections/ui';
import { imageTokens, radius, spacing, text, typography } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';

type Props = {
  anthem: AnthemT;
  /** `?play=1` desde un toque en la lista: gesto de usuario. */
  autoplay?: boolean;
  /** `?focus=lyrics`: permite desplazar la pantalla hasta la letra. */
  onLyricsLayout?: (y: number) => void;
};

export function AnthemDetail({ anthem, autoplay = false, onLyricsLayout }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [phase, setPhase] = useState<PlayerPhase>('idle');
  const [timeMs, setTimeMs] = useState(0);
  const [seek, setSeek] = useState<{ ms: number; nonce: number } | null>(null);

  const meta = [anthem.year?.toString(), anthem.authors.join(', ')].filter(Boolean).join(' · ');
  const media = anthem.media?.kind === 'video' ? anthem.media : null;
  const videoId = parseVideoId(media?.url ?? '');
  const official = media?.origin === 'club_official' && media.status === 'verified';
  const gradient = anthemGradient(anthem.id);
  const lyrics = plainLyrics(anthem);
  const timed = anthem.lyricsTimed ?? [];
  const started = phase === 'playing' || phase === 'paused' || phase === 'ended';
  const karaoke = timed.length > 0 && started;
  const activeIndex =
    phase === 'ended' && timed.length > 0 ? timed.length - 1 : activeLyricIndex(timed, timeMs);

  const handlePhase = useCallback((next: PlayerPhase) => setPhase(next), []);

  const handleSeek = (ms: number) => {
    setSeek((previous) => ({ ms, nonce: (previous?.nonce ?? 0) + 1 }));
  };

  const share = async () => {
    try {
      await Share.share({ message: anthemShareText(anthem), title: anthem.title });
    } catch {
      Alert.alert(t('club.himnos.shareError'));
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        {videoId ? (
          <YouTubePlayer
            autoStart={autoplay}
            gradient={gradient}
            onPhaseChange={handlePhase}
            onProgress={setTimeMs}
            seekMs={seek?.ms ?? null}
            seekNonce={seek?.nonce ?? 0}
            title={anthem.title}
            videoId={videoId}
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
          {media?.credit ? (
            <Text style={{ color: colors.textMuted, ...text.caption }}>
              {t('club.himnos.videoCredit', { credit: media.credit })}
            </Text>
          ) : null}
        </View>
      </Card>

      <View onLayout={(event) => onLyricsLayout?.(event.nativeEvent.layout.y)}>
        <Card>
          <SectionTitle>{t('club.himnos.lyrics')}</SectionTitle>
          {lyrics ? (
            <>
              <View style={styles.lyricsMeta}>
                <Tag>
                  {timed.length > 0 ? t('club.himnos.lyricsTimed') : t('club.himnos.lyricsPlain')}
                </Tag>
                {karaoke ? (
                  <Text style={{ color: colors.textMuted, ...text.caption }}>
                    {t('club.himnos.karaokeHint')}
                  </Text>
                ) : null}
              </View>

              {karaoke ? (
                <KaraokeLyrics
                  activeIndex={activeIndex}
                  lines={timed}
                  onSeek={handleSeek}
                  playing={phase === 'playing'}
                />
              ) : (
                <Text
                  selectable
                  maxFontSizeMultiplier={2}
                  style={[
                    styles.editorialLyrics,
                    { color: colors.text, fontFamily: typography.headline },
                  ]}
                >
                  {lyrics}
                </Text>
              )}

              <Text style={{ color: colors.textMuted, ...text.body }}>
                {t('club.himnos.readHint')}
              </Text>
              {anthem.lyricsRights?.holder ? (
                <Text style={{ color: colors.textMuted, ...text.caption }}>
                  {t('club.himnos.lyricsHolder', { holder: anthem.lyricsRights.holder })}
                </Text>
              ) : null}
              <Text style={{ color: colors.textMuted, ...text.caption, lineHeight: 18 }}>
                {t('club.himnos.lyricsAttribution')}
              </Text>
              <Button label={t('club.himnos.share')} onPress={() => void share()} />
              {anthem.lyricsRights?.sourceUrl ? (
                <Button
                  label={t('club.himnos.sourceLyrics')}
                  onPress={() => void openExternal(anthem.lyricsRights!.sourceUrl!)}
                  variant="secondary"
                />
              ) : null}
            </>
          ) : (
            <>
              <EmptyState message={t('club.himnos.noLyrics')} />
              {anthem.lyricsRights?.sourceUrl ? (
                <Button
                  label={t('club.himnos.sourceLyrics')}
                  onPress={() => void openExternal(anthem.lyricsRights!.sourceUrl!)}
                  variant="secondary"
                />
              ) : null}
            </>
          )}
        </Card>
      </View>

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
  lyricsMeta: { gap: spacing.xs },
  editorialLyrics: { ...text.subtitle, lineHeight: 30 },
  fallbackCover: {
    aspectRatio: 16 / 9,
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
