import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { MediaCredit } from '@/components/club/Editorial';
import { PaperCard, SectionHeader } from '@/components/design/DesignSystem';
import { dataImageUrl, SHOW_PRESS_IMAGES } from '@/config';
import type { MediaRefT, TitleDetailT, TitlePressItemT, TitleVideoT } from '@/data/schemas';
import { formatDate } from '@/features/club/logic';
import { useSettings } from '@/store/settings';
import { imageTokens, minTouch, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { YouTubePlayer } from '@/features/club/YouTubePlayer';
import { ConsentSheet } from './ConsentSheet';

/**
 * Multimedia y hemeroteca: vídeos (enlace externo), fotos con crédito y
 * enlaces de prensa. La hemeroteca no aloja copias: abre la fuente original.
 */
export function MultimediaSection({ detail, locale }: { detail: TitleDetailT; locale: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // Un único reproductor montado: al elegir otro vídeo (o cambiar de pestaña)
  // el WebView anterior se desmonta.
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const photos = detail.photos.filter((photo) => photo.kind === 'photo');

  return (
    <View style={{ gap: spacing.md }}>
      {detail.videos.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="videocam-outline" title={t('titleDetail.videos')} />
          {detail.videos.map((video) => (
            <VideoRow
              key={video.videoId}
              active={activeVideo === video.videoId}
              onPlay={() => setActiveVideo(video.videoId)}
              video={video}
            />
          ))}
        </PaperCard>
      ) : null}

      {photos.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="images-outline" title={t('titleDetail.photos')} />
          <View style={styles.photos}>
            {photos.map((photo) => (
              <PhotoTile key={photo.url} photo={photo} />
            ))}
          </View>
        </PaperCard>
      ) : null}

      {detail.press.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="newspaper-outline" title={t('titleDetail.hemeroteca')} />
          <Text style={{ color: colors.textMuted, ...text.caption }}>
            {t('titleDetail.hemerotecaNote')}
          </Text>
          {detail.press.map((item, index) => (
            <PressRow key={`${item.url}-${index}`} item={item} locale={locale} />
          ))}
        </PaperCard>
      ) : null}
    </View>
  );
}

function VideoRow({
  video,
  active,
  onPlay,
}: {
  video: TitleVideoT;
  active: boolean;
  onPlay: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const consent = useSettings((state) => state.embedVideos);
  const setConsent = useSettings((state) => state.setEmbedVideos);
  const [asking, setAsking] = useState(false);
  const thumbnail = dataImageUrl(video.thumbnailUrl);
  const url = video.sourceUrl ?? `https://www.youtube.com/watch?v=${video.videoId}`;
  const duration =
    video.durationSeconds !== null
      ? `${Math.floor(video.durationSeconds / 60)}:${String(video.durationSeconds % 60).padStart(2, '0')}`
      : null;
  const meta = [video.channel, duration].filter(Boolean).join(' · ');
  // «Reproducir vídeo: título, canal, duración»; solo con lo que existe.
  const playLabel = `${t('titleDetail.playVideo')} ${[video.title, video.channel, duration]
    .filter(Boolean)
    .join(' · ')}`;

  if (active) {
    return (
      <YouTubePlayer
        autoStart
        gradient={colors.poster.stops}
        title={video.title}
        videoId={video.videoId}
      />
    );
  }

  const requestPlay = () => {
    if (consent) onPlay();
    else setAsking(true);
  };

  return (
    <View style={styles.video}>
      <Pressable
        accessibilityLabel={playLabel}
        accessibilityRole="button"
        onPress={requestPlay}
        style={styles.videoCover}
      >
        {thumbnail ? (
          <Image
            accessible={false}
            cachePolicy="memory-disk"
            contentFit="cover"
            source={{ uri: thumbnail }}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.paper.border }]} />
        )}
        <View style={styles.videoScrim} />
        <View style={styles.playCircle}>
          <Ionicons name="play" size={26} color={imageTokens.text} />
        </View>
        <Text numberOfLines={2} style={styles.videoTitle}>
          {video.title}
        </Text>
      </Pressable>
      {meta ? <Text style={{ color: colors.paper.muted, ...text.caption }}>{meta}</Text> : null}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('titleDetail.openVideo')}
        onPress={() => void openExternal(url)}
        style={[styles.action, { borderColor: colors.paper.border }]}
      >
        <Ionicons name="logo-youtube" size={18} color={colors.paper.accent} />
        <Text style={{ color: colors.paper.accent, ...text.body, fontWeight: '700' }}>
          {t('titleDetail.openVideo')}
        </Text>
      </Pressable>
      <ConsentSheet
        onAccept={() => {
          setConsent(true);
          setAsking(false);
          onPlay();
        }}
        onClose={() => setAsking(false)}
        onOpenExternal={() => {
          setAsking(false);
          void openExternal(url);
        }}
        visible={asking}
      />
    </View>
  );
}

function PhotoTile({ photo }: { photo: MediaRefT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  // Las imágenes de prensa se enlazan, no se cargan (ADR 0042) salvo permiso.
  const hiddenPress = photo.origin === 'press' && !SHOW_PRESS_IMAGES;
  const uri = hiddenPress ? null : dataImageUrl(photo.url);
  // Etiqueta = pie + crédito; nunca se describe lo que no se ve.
  const label = [photo.caption, photo.credit ?? photo.author].filter(Boolean).join(' · ');
  const showImage = uri !== null && !failed;

  return (
    <View
      accessible={!showImage}
      accessibilityLabel={showImage ? undefined : [label, t('titleDetail.imageHidden')].join(' · ')}
      style={[styles.photo, { backgroundColor: colors.background }]}
      testID="title-photo"
    >
      {showImage ? (
        <Image
          accessibilityLabel={label || t('titleDetail.photo')}
          cachePolicy="memory-disk"
          contentFit="cover"
          onError={() => setFailed(true)}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={[styles.photoFallback, { borderColor: colors.border }]}>
          <Ionicons name="image-outline" size={28} color={colors.textMuted} />
          <Text numberOfLines={2} style={{ color: colors.textMuted, ...text.caption }}>
            {[photo.caption, photo.credit].filter(Boolean).join(' · ') ||
              t('titleDetail.imageHidden')}
          </Text>
        </View>
      )}
      <View style={styles.photoCredit}>
        <MediaCredit inline media={photo} />
      </View>
    </View>
  );
}

function PressRow({ item, locale }: { item: TitlePressItemT; locale: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const date = formatDate(item.date, locale);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint={t('titleDetail.openPress', { outlet: item.outlet })}
      onPress={() => void Linking.openURL(item.url)}
      style={[styles.press, { borderColor: colors.paper.border }]}
    >
      <Text style={{ color: colors.paper.muted, ...text.caption }}>
        {[item.outlet, date].filter(Boolean).join(' · ')}
      </Text>
      <Text style={{ color: colors.paper.text, ...text.bodyLarge, fontWeight: '700' }}>
        {item.headline}
      </Text>
      {item.excerpt ? (
        <Text style={{ color: colors.paper.text, ...text.body }}>{item.excerpt}</Text>
      ) : null}
      {item.credit ? (
        <Text style={{ color: colors.paper.muted, ...text.caption }}>{item.credit}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Text style={{ color: colors.paper.accent, ...text.body, fontWeight: '700' }}>
          {t('titleDetail.openPress', { outlet: item.outlet })}
        </Text>
        <Ionicons name="open-outline" size={16} color={colors.paper.accent} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  photo: {
    flexBasis: '45%',
    flexGrow: 1,
    aspectRatio: 4 / 3,
    borderRadius: radius.sm,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  photoCredit: { padding: spacing.xs },
  video: { gap: spacing.xs },
  videoCover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.sm,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: imageTokens.videoBackground,
  },
  videoScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: imageTokens.scrim,
  },
  videoTitle: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.sm,
    color: imageTokens.text,
    ...text.bodyLarge,
    fontWeight: '800',
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: imageTokens.text,
    backgroundColor: imageTokens.scrim,
  },
  action: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
  },
  press: {
    minHeight: minTouch,
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
