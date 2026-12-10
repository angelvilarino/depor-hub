import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { PaperCard, SectionHeader } from '@/components/design/DesignSystem';
import { HorizontalCarousel, MediaCard } from '@/components/ui';
import { dataImageUrl, SHOW_PRESS_IMAGES } from '@/config';
import type {
  MediaRefT,
  TitleDetailT,
  TitleEditionT,
  TitlePressItemT,
  TitleVideoT,
} from '@/data/schemas';
import { formatDate } from '@/features/club/logic';
import { useSettings } from '@/store/settings';
import { imageTokens, minTouch, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';
import { ConsentSheet } from './ConsentSheet';
import { TitleVideoPlayer } from './TitleVideoPlayer';

/**
 * Multimedia y hemeroteca: vídeos, galería de fotos y portadas, y enlaces de
 * prensa. Las imágenes se enlazan desde su origen (nunca se copian) y los
 * créditos viven en Ajustes › Fuentes y créditos, no en la ficha.
 */
export function MultimediaSection({
  detail,
  edition,
  locale,
}: {
  detail: TitleDetailT;
  edition: TitleEditionT | null;
  locale: string;
}) {
  const { t } = useTranslation();
  // Un único reproductor montado: al elegir otro vídeo (o cambiar de pestaña)
  // el WebView anterior se desmonta.
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const photos = detail.photos.filter(
    (photo) => photo.kind === 'photo' || photo.kind === 'newspaper',
  );
  const videos = withHighlights(detail, edition);

  return (
    <View style={{ gap: spacing.md }}>
      {videos.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="videocam-outline" title={t('titleDetail.videos')} />
          {videos.map((video) => (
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
          <SectionHeader icon="images-outline" title={t('titleDetail.gallery')} />
          <HorizontalCarousel
            accessibilityLabel={t('titleDetail.gallery')}
            data={photos}
            itemWidth={240}
            keyExtractor={(photo) => photo.url}
            renderItem={(photo) => (
              <GalleryCard photo={photo} />
            )}
          />
        </PaperCard>
      ) : null}

      {detail.press.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="newspaper-outline" title={t('titleDetail.hemeroteca')} />
          {detail.press.map((item, index) => (
            <PressRow key={`${item.url}-${index}`} item={item} locale={locale} />
          ))}
        </PaperCard>
      ) : null}
    </View>
  );
}

/**
 * Mezcla los vídeos de la ficha con el resumen de la edición. El bloque se
 * oculta si no hay ninguno de los dos; nunca se inventa un identificador.
 */
function withHighlights(detail: TitleDetailT, edition: TitleEditionT | null): TitleVideoT[] {
  if (!edition?.highlightsVideoId) return detail.videos;
  if (detail.videos.some((video) => video.videoId === edition.highlightsVideoId)) {
    return detail.videos;
  }
  const highlight: TitleVideoT = {
    provider: 'youtube',
    videoId: edition.highlightsVideoId,
    title: edition.headline ?? `${edition.competition} ${edition.year}`,
    channel: null,
    durationSeconds: null,
    thumbnailUrl: `https://i.ytimg.com/vi/${edition.highlightsVideoId}/hqdefault.jpg`,
    publishedAt: null,
    official: false,
    sourceUrl: `https://www.youtube.com/watch?v=${edition.highlightsVideoId}`,
    status: 'verified',
    capturedAt: null,
  };
  return [highlight, ...detail.videos];
}

function GalleryCard({ photo }: { photo: MediaRefT }) {
  const { t } = useTranslation();
  // Las imágenes de prensa se enlazan, no se cargan (ADR 0042) salvo permiso.
  const hiddenPress = photo.origin === 'press' && !SHOW_PRESS_IMAGES;
  const title =
    photo.caption ??
    (photo.kind === 'newspaper' ? t('titleDetail.newspaperCover') : t('titleDetail.photo'));
  return (
    <MediaCard
      image={hiddenPress ? null : photo.url}
      meta={photo.kind === 'newspaper' ? t('titleDetail.newspaperCover') : null}
      testID="title-photo"
      title={title}
      width={240}
    />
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
    return <TitleVideoPlayer title={video.title} videoId={video.videoId} />;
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
