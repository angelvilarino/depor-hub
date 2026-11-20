import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { Card } from '@/components/Screen';
import { EmptyState } from '@/components/StateViews';
import { PosterCard } from '@/components/design/DesignSystem';
import type { AnthemT, ClubT } from '@/data/schemas';
import {
  anthemGradient,
  anthemKindKey,
  parseVideoId,
  plainLyrics,
  youtubeThumbnailUrl,
} from '@/features/club/logic';
import { imageTokens, radius, spacing, text, typography } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { SectionTitle } from './ui';

function isOfficialVideo(anthem: AnthemT): boolean {
  return (
    anthem.media?.kind === 'video' &&
    anthem.media.origin === 'club_official' &&
    anthem.media.status === 'verified'
  );
}

function hasVideo(anthem: AnthemT): boolean {
  return anthem.media?.kind === 'video';
}

function AnthemCover({ anthem, compact = false }: { anthem: AnthemT; compact?: boolean }) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const videoId = parseVideoId(anthem.media?.url ?? '');
  const thumbnail = youtubeThumbnailUrl(videoId);
  const gradient = anthemGradient(anthem.id);

  return (
    <View style={[styles.cover, compact ? styles.coverCompact : styles.coverWide]}>
      <LinearGradient
        colors={[...gradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {thumbnail && !failed ? (
        <Image
          accessibilityLabel={t('club.himnos.videoCover', { title: anthem.title })}
          contentFit="cover"
          onError={() => setFailed(true)}
          source={{ uri: thumbnail }}
          style={StyleSheet.absoluteFill}
          transition={reduceMotion ? 0 : 220}
        />
      ) : null}
      <LinearGradient
        colors={[imageTokens.heroFrom, imageTokens.heroTo]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

export function HimnosSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (club.anthems.length === 0) {
    return <EmptyState message={t('club.himnos.empty')} />;
  }

  const featured = club.anthems.find((anthem) => anthem.kind === 'oficial') ?? club.anthems[0]!;
  const rest = club.anthems.filter((anthem) => anthem.id !== featured.id);
  const featuredMeta = [featured.year?.toString(), featured.authors.join(', ')]
    .filter(Boolean)
    .join(' · ');
  const featuredVideo = hasVideo(featured);

  const openDetail = (anthem: AnthemT, play = false) => {
    if (play && hasVideo(anthem)) {
      router.push({
        pathname: '/club/himno/[id]',
        params: { id: anthem.id, play: '1' },
      });
      return;
    }
    router.push({ pathname: '/club/himno/[id]', params: { id: anthem.id } });
  };

  return (
    <View style={{ gap: spacing.md }}>
      <PosterCard style={styles.featured}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            featuredVideo
              ? `${t('club.himnos.videoPlay')}: ${featured.title}`
              : `${t('club.himnos.openDetail')}: ${featured.title}`
          }
          onPress={() => openDetail(featured, featuredVideo)}
          style={styles.featuredCoverButton}
        >
          <AnthemCover anthem={featured} />
          {featuredVideo ? (
            <View style={styles.playCircle}>
              <Ionicons name="play" size={30} color={imageTokens.text} />
            </View>
          ) : null}
        </Pressable>

        <View style={styles.featuredBody}>
          <View style={styles.badges}>
            <Text style={[styles.eyebrow, { color: colors.poster.accent }]}>
              {t(anthemKindKey(featured.kind))}
            </Text>
            {featuredVideo ? (
              <Text style={[styles.badge, { color: colors.poster.muted }]}>
                {t(
                  isOfficialVideo(featured)
                    ? 'club.himnos.videoOfficial'
                    : 'club.himnos.videoOther',
                )}
              </Text>
            ) : null}
            {plainLyrics(featured) ? (
              <Text style={[styles.badge, { color: colors.poster.muted }]}>
                {t('club.himnos.lyricsBadge')}
              </Text>
            ) : null}
          </View>
          <Text
            accessibilityRole="header"
            style={[styles.featuredTitle, { color: colors.poster.text }]}
          >
            {featured.title}
          </Text>
          {featuredMeta ? (
            <Text style={[styles.featuredMeta, { color: colors.poster.muted }]}>
              {featuredMeta}
            </Text>
          ) : null}
          {featured.description ? (
            <Text
              numberOfLines={3}
              style={[styles.featuredDescription, { color: colors.poster.muted }]}
            >
              {featured.description}
            </Text>
          ) : null}

          <View style={styles.featuredActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('club.himnos.openDetail')}: ${featured.title}`}
              onPress={() => openDetail(featured)}
              style={styles.detailHint}
            >
              <Text style={[styles.detailLabel, { color: colors.poster.accent }]}>
                {t('club.himnos.openDetail')}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.poster.accent} />
            </Pressable>
            {plainLyrics(featured) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('club.himnos.openLyrics')}: ${featured.title}`}
                onPress={() =>
                  router.push({
                    pathname: '/club/himno/[id]',
                    params: { id: featured.id, focus: 'lyrics' },
                  })
                }
                style={styles.detailHint}
              >
                <Text style={[styles.detailLabel, { color: colors.poster.muted }]}>
                  {t('club.himnos.openLyrics')}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.poster.muted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </PosterCard>

      {rest.length > 0 ? (
        <Card>
          <SectionTitle>{t('club.himnos.other')}</SectionTitle>
          {rest.map((anthem, index) => {
            const meta = [
              t(anthemKindKey(anthem.kind)),
              anthem.year?.toString(),
              anthem.authors.join(', '),
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <Pressable
                key={anthem.id}
                accessibilityRole="button"
                accessibilityLabel={`${anthem.title} · ${meta}`}
                onPress={() => openDetail(anthem)}
                style={[
                  styles.row,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('club.himnos.videoPlay')}: ${anthem.title}`}
                  disabled={!hasVideo(anthem)}
                  onPress={(event) => {
                    event.stopPropagation();
                    openDetail(anthem, true);
                  }}
                  style={styles.thumbButton}
                >
                  <AnthemCover anthem={anthem} compact />
                  {hasVideo(anthem) ? (
                    <View style={styles.thumbPlay}>
                      <Ionicons name="play" size={16} color={imageTokens.text} />
                    </View>
                  ) : null}
                </Pressable>

                <View style={styles.rowText}>
                  <Text style={{ color: colors.text, ...text.subtitle, fontWeight: '800' }}>
                    {anthem.title}
                  </Text>
                  <Text style={{ color: colors.textMuted, ...text.body }}>{meta}</Text>
                  <View style={styles.rowBadges}>
                    {hasVideo(anthem) ? (
                      <Text
                        style={[
                          styles.rowBadge,
                          {
                            color: isOfficialVideo(anthem) ? colors.win : colors.draw,
                            borderColor: isOfficialVideo(anthem) ? colors.win : colors.draw,
                          },
                        ]}
                      >
                        {t(
                          isOfficialVideo(anthem)
                            ? 'club.himnos.videoOfficial'
                            : 'club.himnos.videoOther',
                        )}
                      </Text>
                    ) : null}
                    {plainLyrics(anthem) ? (
                      <Text
                        style={[
                          styles.rowBadge,
                          { color: colors.textMuted, borderColor: colors.border },
                        ]}
                      >
                        {t('club.himnos.lyricsBadge')}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Pressable>
            );
          })}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  featured: { gap: spacing.sm },
  featuredCoverButton: {
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featuredBody: { gap: spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  eyebrow: { ...text.caption, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  badge: { ...text.caption, fontWeight: '700' },
  featuredTitle: { fontFamily: typography.display, ...text.hero },
  featuredMeta: { ...text.body, fontWeight: '600' },
  featuredDescription: { ...text.body },
  featuredActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  detailHint: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  detailLabel: { ...text.body, fontWeight: '700' },
  cover: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: imageTokens.videoBackground,
  },
  coverWide: { borderRadius: radius.md },
  coverCompact: { borderRadius: radius.sm },
  playCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: imageTokens.scrim,
    borderWidth: 2,
    borderColor: imageTokens.text,
  },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  thumbButton: {
    width: 96,
    aspectRatio: 16 / 9,
    borderRadius: radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbPlay: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: imageTokens.scrim,
  },
  rowText: { flex: 1, gap: spacing.xs },
  rowBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  rowBadge: {
    ...text.caption,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 0,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
