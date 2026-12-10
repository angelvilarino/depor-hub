import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { router } from 'expo-router';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { VideoPlayer } from '@/components/VideoPlayer';
import { EmptyState } from '@/components/StateViews';
import type { AnthemT, ClubT } from '@/data/schemas';
import { anthemGradient, anthemKindKey, parseVideoId } from '@/features/club/logic';
import { imageTokens, minTouch, radius, spacing, text, typography } from '@/theme/tokens';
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

function videoIdOf(anthem: AnthemT): string | null {
  if (anthem.media?.kind !== 'video') return null;
  return anthem.media.youtubeId ?? parseVideoId(anthem.media.url);
}

function AnthemBadge({ anthem }: { anthem: AnthemT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const official = isOfficialVideo(anthem);
  return (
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
  );
}

function AnthemThumb({ anthem }: { anthem: AnthemT }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const id = videoIdOf(anthem);
  const [index, setIndex] = useState(0);
  const gradient = anthemGradient(anthem.id);
  const thumbnails = id
    ? [
        `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      ]
    : [];
  const thumb = thumbnails[index];

  return (
    <View style={styles.cardImage}>
      <LinearGradient
        colors={[...gradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {thumb ? (
        <Image
          accessibilityLabel={t('club.himnos.videoCover', { title: anthem.title })}
          contentFit="cover"
          onError={() => setIndex((current) => current + 1)}
          source={{ uri: thumb }}
          style={StyleSheet.absoluteFill}
          transition={reduced ? 0 : 200}
        />
      ) : null}
      <LinearGradient
        colors={[imageTokens.heroFrom, 'rgba(4,19,36,0.2)', imageTokens.heroTo]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.cardPlay}>
        <Ionicons name="play" size={22} color={imageTokens.text} />
      </View>
    </View>
  );
}

/**
 * Lista de himnos como reproductor (ADR 0048): héroe con el vídeo oficial y
 * tarjetas grandes para el resto. La letra y sus metadatos no se pintan.
 */
export function HimnosSection({ club }: { club: ClubT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [active, setActive] = useState<AnthemT | null>(null);

  if (club.anthems.length === 0) {
    return <EmptyState message={t('club.himnos.empty')} />;
  }

  const featured = club.anthems.find((anthem) => anthem.kind === 'oficial') ?? club.anthems[0]!;
  const rest = club.anthems.filter((anthem) => anthem.id !== featured.id);
  const featuredMeta = [featured.year?.toString(), featured.authors.join(', ')]
    .filter(Boolean)
    .join(' · ');
  const featuredVideoId = videoIdOf(featured);
  const activeVideoId = active ? videoIdOf(active) : null;

  const open = (anthem: AnthemT) => {
    if (videoIdOf(anthem)) {
      setActive(anthem);
      return;
    }
    router.push({ pathname: '/club/himno/[id]', params: { id: anthem.id } });
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {featuredVideoId ? (
          <VideoPlayer
            borderless
            gradient={anthemGradient(featured.id)}
            title={featured.title}
            url={featured.media?.url}
            videoId={featuredVideoId}
          />
        ) : (
          <LinearGradient
            colors={[...anthemGradient(featured.id)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.fallbackCover, styles.heroFallback]}
          >
            <Ionicons name="musical-notes-outline" size={40} color={imageTokens.text} />
            <Text style={styles.fallbackTitle}>{featured.title}</Text>
            <Text style={styles.fallbackHint}>{t('club.himnos.noVideo')}</Text>
          </LinearGradient>
        )}

        <View style={styles.heroBody}>
          <View style={styles.heroChips}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>
              {t(anthemKindKey(featured.kind))}
            </Text>
            {featuredVideoId ? <AnthemBadge anthem={featured} /> : null}
          </View>
          <Text
            accessibilityRole="header"
            style={{ color: colors.text, fontFamily: typography.display, ...text.hero }}
          >
            {featured.title}
          </Text>
          {featuredMeta ? (
            <Text style={{ color: colors.textMuted, ...text.bodyLarge, fontWeight: '600' }}>
              {featuredMeta}
            </Text>
          ) : null}
          {featured.description ? (
            <Text style={{ color: colors.text, ...text.body }}>{featured.description}</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('club.himnos.openDetail')}: ${featured.title}`}
            onPress={() =>
              router.push({ pathname: '/club/himno/[id]', params: { id: featured.id } })
            }
            style={styles.detailHint}
          >
            <Text style={{ color: colors.primary, ...text.body, fontWeight: '800' }}>
              {t('club.himnos.openDetail')}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Pressable>
        </View>
      </View>

      {rest.length > 0 ? (
        <View style={{ gap: spacing.md }}>
          <SectionTitle>{t('club.himnos.other')}</SectionTitle>
          {rest.map((anthem) => {
            const meta = [anthem.year?.toString(), anthem.authors.join(', ')]
              .filter(Boolean)
              .join(' · ');
            return (
              <Pressable
                key={anthem.id}
                accessibilityRole="button"
                accessibilityLabel={`${t('club.himnos.videoPlay')}: ${anthem.title}`}
                onPress={() => open(anthem)}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <AnthemThumb anthem={anthem} />
                <View style={styles.cardBody}>
                  <View style={styles.cardTitleRow}>
                    <Text
                      numberOfLines={2}
                      style={{
                        color: colors.text,
                        fontFamily: typography.headline,
                        ...text.title,
                        flex: 1,
                      }}
                    >
                      {anthem.title}
                    </Text>
                    <Ionicons name="play-circle-outline" size={28} color={colors.primary} />
                  </View>
                  {meta ? (
                    <Text style={{ color: colors.textMuted, ...text.body }}>{meta}</Text>
                  ) : null}
                  {videoIdOf(anthem) ? <AnthemBadge anthem={anthem} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Modal
        animationType={reduced ? 'none' : 'fade'}
        onRequestClose={() => setActive(null)}
        statusBarTranslucent
        transparent
        visible={active !== null}
      >
        <View style={styles.modal}>
          <SafeAreaView edges={['top', 'bottom']} style={styles.modalSafe}>
            <View style={styles.modalHeader}>
              <Text
                numberOfLines={1}
                style={{ color: imageTokens.text, ...text.subtitle, fontWeight: '800', flex: 1 }}
              >
                {active?.title ?? ''}
              </Text>
              <Pressable
                accessibilityLabel={t('common.close')}
                accessibilityRole="button"
                onPress={() => setActive(null)}
                style={styles.modalClose}
              >
                <Ionicons name="close" size={26} color={imageTokens.text} />
              </Pressable>
            </View>
            <View style={styles.modalBody}>
              {active && activeVideoId ? (
                <VideoPlayer
                  autoStart
                  title={active.title}
                  url={active.media?.url}
                  videoId={activeVideoId}
                />
              ) : (
                <EmptyState message={t('club.himnos.noVideo')} />
              )}
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginHorizontal: -spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    gap: spacing.md,
  },
  heroBody: { gap: spacing.sm, padding: spacing.md, paddingTop: 0 },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  eyebrow: { ...text.caption, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  badge: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeLabel: { ...text.caption, fontWeight: '800' },
  detailHint: { minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: imageTokens.videoBackground,
  },
  cardPlay: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: imageTokens.scrim,
    borderWidth: 2,
    borderColor: imageTokens.text,
  },
  cardBody: { padding: spacing.md, gap: spacing.xs },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fallbackCover: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  heroFallback: { borderRadius: 0 },
  fallbackTitle: {
    color: imageTokens.text,
    fontFamily: typography.headline,
    ...text.title,
    textAlign: 'center',
  },
  fallbackHint: { color: imageTokens.muted, ...text.body, textAlign: 'center' },
  modal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' },
  modalSafe: { flex: 1 },
  modalHeader: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  modalClose: {
    width: minTouch,
    height: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: { flex: 1, justifyContent: 'center', padding: spacing.md },
});
