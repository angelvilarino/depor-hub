import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { useTranslation } from 'react-i18next';
import { MediaCredit } from '@/components/club/Editorial';
import { PaperCard, SectionHeader } from '@/components/design/DesignSystem';
import { dataImageUrl } from '@/config';
import type { MediaRefT, TitleDetailT, TitlePressItemT, TitleVideoT } from '@/data/schemas';
import { formatDate } from '@/features/club/logic';
import { minTouch, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Multimedia y hemeroteca: vídeos (enlace externo), fotos con crédito y
 * enlaces de prensa. La hemeroteca no aloja copias: abre la fuente original.
 */
export function MultimediaSection({ detail, locale }: { detail: TitleDetailT; locale: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const photos = detail.photos.filter((photo) => photo.kind === 'photo');

  return (
    <View style={{ gap: spacing.md }}>
      {detail.videos.length > 0 ? (
        <PaperCard>
          <SectionHeader icon="videocam-outline" title={t('titleDetail.videos')} />
          {detail.videos.map((video) => (
            <VideoRow key={video.videoId} video={video} />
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

function VideoRow({ video }: { video: TitleVideoT }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const thumbnail = dataImageUrl(video.thumbnailUrl);
  const url = video.sourceUrl ?? `https://www.youtube.com/watch?v=${video.videoId}`;
  const duration =
    video.durationSeconds !== null
      ? `${Math.floor(video.durationSeconds / 60)}:${String(video.durationSeconds % 60).padStart(2, '0')}`
      : null;

  return (
    <View style={styles.video}>
      {thumbnail ? (
        <Image
          accessibilityLabel={[video.title, video.channel].filter(Boolean).join(' · ')}
          cachePolicy="memory-disk"
          contentFit="cover"
          source={{ uri: thumbnail }}
          style={styles.videoThumb}
        />
      ) : null}
      <Text style={{ color: colors.paper.text, ...text.bodyLarge, fontWeight: '700' }}>
        {video.title}
      </Text>
      {video.channel ? (
        <Text style={{ color: colors.paper.muted, ...text.caption }}>
          {[video.channel, duration].filter(Boolean).join(' · ')}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('titleDetail.openVideo')}
        onPress={() => void Linking.openURL(url)}
        style={[styles.action, { borderColor: colors.paper.border }]}
      >
        <Ionicons name="logo-youtube" size={18} color={colors.paper.accent} />
        <Text style={{ color: colors.paper.accent, ...text.body, fontWeight: '700' }}>
          {t('titleDetail.openVideo')}
        </Text>
      </Pressable>
    </View>
  );
}

function PhotoTile({ photo }: { photo: MediaRefT }) {
  const { colors } = useTheme();
  const uri = dataImageUrl(photo.url);
  const label = [photo.credit, photo.author].filter(Boolean).join(' · ') || photo.url;
  return (
    <View style={[styles.photo, { backgroundColor: colors.background }]}>
      {uri ? (
        <Image
          accessibilityLabel={label}
          cachePolicy="memory-disk"
          contentFit="cover"
          source={{ uri }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={styles.photoFallback}>
          <Ionicons name="image-outline" size={28} color={colors.textMuted} />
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
  photoFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoCredit: { padding: spacing.xs },
  video: { gap: spacing.xs },
  videoThumb: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(0,0,0,0.2)',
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
