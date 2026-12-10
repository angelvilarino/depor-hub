import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from '@/components/Pressable';
import { VideoPlayer } from '@/components/VideoPlayer';
import type { MediaRefT } from '@/data/schemas';
import { parseVideoId } from '@/features/club/logic';
import { ConsentSheet } from '@/features/club/title/ConsentSheet';
import { useSettings } from '@/store/settings';
import { imageTokens, minTouch, radius, spacing, text } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';

/**
 * Vídeo de un partido mítico.
 *
 * Nada de YouTube se pide antes del gesto: ni miniatura, ni iframe, ni script.
 * El consentimiento es el mismo interruptor de Ajustes › Vídeos y se puede
 * revocar; en ese caso el siguiente toque vuelve a preguntar. El reproductor
 * usa `youtube-nocookie.com` y la alternativa «Abrir en YouTube» siempre está.
 */
export function RivalryVideo({
  video,
  gradient,
  title,
}: {
  video: MediaRefT;
  gradient: readonly [string, string, string];
  title: string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const consent = useSettings((state) => state.embedVideos);
  const setConsent = useSettings((state) => state.setEmbedVideos);
  const [asking, setAsking] = useState(false);
  const [active, setActive] = useState(false);
  const videoId = parseVideoId(video.url);
  const url = video.sourceUrl ?? video.url;

  if (!videoId) return null;

  const requestPlay = () => {
    if (consent) setActive(true);
    else setAsking(true);
  };

  if (active) {
    return (
      <View style={styles.wrapper}>
        <VideoPlayer
          autoStart
          gradient={gradient}
          showThumbnail={false}
          title={title}
          videoId={videoId}
        />
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityLabel={`${t('club.himnos.videoPlay')}: ${title}`}
        accessibilityRole="button"
        onPress={requestPlay}
        style={[styles.cover, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={styles.playCircle}>
          <Ionicons name="play" size={28} color={colors.onPrimary} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={2}
            style={{ color: colors.text, ...text.bodyLarge, fontWeight: '800' }}
          >
            {title}
          </Text>
          <Text style={{ color: colors.textMuted, ...text.caption }}>
            {t('club.himnos.videoPrivacy')}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('club.himnos.videoOpen')}
        onPress={() => void openExternal(url)}
        style={styles.open}
      >
        <Ionicons name="logo-youtube" size={18} color={colors.primary} />
        <Text style={{ color: colors.primary, ...text.body, fontWeight: '700' }}>
          {t('club.himnos.videoOpen')}
        </Text>
      </Pressable>
      <ConsentSheet
        onAccept={() => {
          setConsent(true);
          setAsking(false);
          setActive(true);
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

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  cover: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: imageTokens.videoBackground,
  },
  open: {
    minHeight: minTouch,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
