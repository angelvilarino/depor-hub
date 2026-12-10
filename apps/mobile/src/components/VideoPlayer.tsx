import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentType } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { Pressable } from '@/components/Pressable';
import { useOnline } from '@/data/useOnline';
import { parseVideoId, youtubeWatchUrl } from '@/features/club/logic';
import { imageTokens, minTouch, radius, spacing, text, typography } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';
import { openExternal } from '@/utils/openExternal';

export type VideoPlayerPhase = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';

// `react-native-webview@14` declara `WebView<P = undefined>`, que con los tipos
// de React 19 colapsa los props a `never`. El componente real acepta
// `WebViewProps`, así que se estrecha una sola vez aquí.
const PlayerWebView = WebView as unknown as ComponentType<WebViewProps>;

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

// ADR 0048: el WebView se presenta como un navegador móvil real. YouTube
// rechaza con los códigos 101/150/153 algunos embeds servidos desde un WebView
// sin UA o con un origen distinto al de la página que aloja la IFrame API.
const MOBILE_USER_AGENT = Platform.select({
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  default:
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
});

function resolveVideoId(videoId?: string | null, url?: string | null): string | null {
  if (videoId && VIDEO_ID.test(videoId)) return videoId;
  return url ? parseVideoId(url) : null;
}

/**
 * Reproductor de YouTube reutilizable para himnos y fichas de títulos.
 *
 * - Relación 16:9 fija con `aspectRatio` y `width: '100%'`; nunca una altura
 *   fija que recorte los controles.
 * - Antes del toque solo se pinta la miniatura (`maxresdefault` → `hqdefault`) y
 *   un botón de reproducción centrado. Nada de YouTube se solicita hasta que la
 *   persona pulsa.
 * - El embed usa `youtube-nocookie.com`, pero la página del WebView se sirve con
 *   `baseUrl` de `https://www.youtube.com` y `origin` coherente para evitar el
 *   error 153 de origen.
 * - Estados de carga, error y sin conexión. «Abrir en YouTube» siempre queda.
 */
export function VideoPlayer({
  videoId,
  url,
  title,
  autoStart = false,
  showThumbnail = true,
  thumbnailUrl,
  gradient,
  borderless = false,
  mode = 'api',
  onPhaseChange,
  webViewTestID = 'video-player-webview',
}: {
  /** Id de 11 caracteres. Alternativa a `url`. */
  videoId?: string | null;
  /** URL de YouTube (`watch`, `youtu.be`, `shorts` o `embed`). */
  url?: string | null;
  title: string;
  /** Monta el reproductor al aparecer. Solo cuando el toque previo es el gesto. */
  autoStart?: boolean;
  showThumbnail?: boolean;
  /** Miniatura propia (por ejemplo, la publicada en el contrato). */
  thumbnailUrl?: string | null;
  /** Degradado de respaldo cuando no hay miniatura. */
  gradient?: readonly [string, string, string];
  /** Sin radio en la caja del vídeo, para héroes a sangre. */
  borderless?: boolean;
  /**
   * `api` controla el reproductor con la IFrame API (himnos).
   * `embed` monta solo la URL embebida, sin scripts inyectados (títulos).
   */
  mode?: 'api' | 'embed';
  onPhaseChange?: (phase: VideoPlayerPhase) => void;
  webViewTestID?: string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const online = useOnline();
  const reduced = useReducedMotion();
  const id = resolveVideoId(videoId, url);
  const [started, setStarted] = useState(autoStart);
  const [phase, setPhase] = useState<VideoPlayerPhase>(autoStart ? 'loading' : 'idle');
  const [attempt, setAttempt] = useState(0);
  const [offlineBlocked, setOfflineBlocked] = useState(false);
  const thumbKey = `${id ?? ''}|${thumbnailUrl ?? ''}`;
  const [thumbState, setThumbState] = useState<{ key: string | null; index: number }>({
    key: null,
    index: 0,
  });
  const thumbIndex = thumbState.key === thumbKey ? thumbState.index : 0;
  const watchUrl = id ? youtubeWatchUrl(id) : null;

  const thumbnails = useMemo(() => {
    const list: string[] = [];
    if (thumbnailUrl) list.push(thumbnailUrl);
    if (id) {
      list.push(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
      list.push(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
    }
    return [...new Set(list)];
  }, [id, thumbnailUrl]);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [onPhaseChange, phase]);

  // Si la IFrame API no responde, no se deja una rueda girando para siempre.
  useEffect(() => {
    if (phase !== 'loading') return;
    const timeout = setTimeout(() => {
      setPhase((current) => (current === 'loading' ? 'error' : current));
    }, 15_000);
    return () => clearTimeout(timeout);
  }, [phase]);

  const start = () => {
    if (!id) return;
    if (!online) {
      setOfflineBlocked(true);
      return;
    }
    setOfflineBlocked(false);
    setStarted(true);
    setPhase('loading');
  };

  const retry = () => {
    if (!online) {
      setOfflineBlocked(true);
      return;
    }
    setOfflineBlocked(false);
    setAttempt((value) => value + 1);
    setPhase('loading');
  };

  const openOnYouTube = () => {
    if (watchUrl) void openExternal(watchUrl);
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    let message: unknown;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    const payload = message as { type?: unknown; state?: unknown };
    if (payload.type === 'ready') {
      setPhase((current) => (current === 'error' ? current : 'paused'));
      return;
    }
    if (payload.type === 'state' && typeof payload.state === 'number') {
      if (payload.state === 1) setPhase('playing');
      else if (payload.state === 2) setPhase('paused');
      else if (payload.state === 0) setPhase('ended');
      return;
    }
    if (payload.type === 'error') setPhase('error');
  };

  if (!id) {
    return (
      <View style={styles.wrapper}>
        <View style={[styles.cover, { backgroundColor: colors.surface }]}>
          <Ionicons name="videocam-off-outline" size={34} color={colors.textMuted} />
          <Text style={[styles.coverTitle, { color: colors.textMuted }]}>
            {t('club.himnos.noVideo')}
          </Text>
        </View>
      </View>
    );
  }

  if (!started) {
    const thumb = showThumbnail ? thumbnails[thumbIndex] : undefined;
    return (
      <View style={styles.wrapper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('club.himnos.videoPlay')}: ${title}`}
          onPress={start}
          style={[styles.cover, borderless && styles.borderless]}
          testID="video-play-button"
        >
          {gradient ? (
            <LinearGradient
              colors={[...gradient]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: imageTokens.videoBackground }]}
            />
          )}
          {thumb ? (
            <Image
              accessibilityLabel={t('club.himnos.videoCover', { title })}
              contentFit="cover"
              onError={() => setThumbState({ key: thumbKey, index: thumbIndex + 1 })}
              source={{ uri: thumb }}
              style={StyleSheet.absoluteFill}
              testID={`video-cover-image-${thumbIndex}`}
              transition={reduced ? 0 : 200}
            />
          ) : null}
          <LinearGradient
            colors={[imageTokens.heroFrom, 'rgba(4,19,36,0.28)', imageTokens.heroTo]}
            locations={[0, 0.45, 1]}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.playCircle}>
            <Ionicons name="play" size={32} color={imageTokens.text} />
          </View>
          <Text numberOfLines={2} style={styles.coverTitle}>
            {title}
          </Text>
        </Pressable>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          {offlineBlocked ? t('club.himnos.videoOffline') : t('club.himnos.videoPrivacy')}
        </Text>
      </View>
    );
  }

  const useApi = mode === 'api';
  const source = useApi
    ? { html: playerHtml(id), baseUrl: 'https://www.youtube.com' }
    : { uri: embedUrl(id) };

  return (
    <View style={styles.wrapper}>
      <View style={[styles.stage, borderless && styles.borderless]}>
        {phase !== 'error' ? (
          <PlayerWebView
            key={attempt}
            testID={webViewTestID}
            source={source}
            originWhitelist={[
              'https://www.youtube.com',
              'https://www.youtube-nocookie.com',
              'about:blank',
            ]}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            allowsFullscreenVideo
            mediaPlaybackRequiresUserAction={false}
            setSupportMultipleWindows={false}
            userAgent={MOBILE_USER_AGENT}
            onMessage={useApi ? handleMessage : undefined}
            onError={() => setPhase('error')}
            onHttpError={() => setPhase('error')}
            onLoadEnd={() => {
              if (!useApi) setPhase((current) => (current === 'loading' ? 'playing' : current));
            }}
            onShouldStartLoadWithRequest={(request: { url: string; isTopFrame?: boolean }) => {
              const { url: target } = request;
              if (target.startsWith('about:') || target.startsWith('data:')) return true;
              try {
                if (YOUTUBE_HOSTS.has(new URL(target).hostname)) return true;
              } catch {
                return false;
              }
              // Fuera de YouTube: se abre en el navegador, no dentro del WebView.
              if (request.isTopFrame) void openExternal(target);
              return false;
            }}
            style={styles.webview}
          />
        ) : null}

        {phase === 'loading' ? (
          <View style={styles.overlay}>
            <ActivityIndicator color={imageTokens.text} />
            <Text style={styles.overlayText}>{t('club.himnos.videoLoading')}</Text>
          </View>
        ) : null}

        {phase === 'error' ? (
          <View style={styles.overlay}>
            <Ionicons name="alert-circle-outline" size={34} color={imageTokens.text} />
            <Text style={styles.overlayText} testID="video-error-message">
              {t('club.himnos.videoError')}
            </Text>
            <View style={styles.errorActions}>
              <Pressable accessibilityRole="button" onPress={retry} style={styles.errorButton}>
                <Text style={styles.errorButtonLabel}>{t('common.retry')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={t('club.himnos.videoOpen')}
                onPress={openOnYouTube}
                style={styles.errorButton}
                testID="video-error-open"
              >
                <Text style={styles.errorButtonLabel}>{t('club.himnos.videoOpen')}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      <View style={[styles.footer, borderless && styles.footerBorderless]}>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          {t('club.himnos.videoPrivacy')}
        </Text>
        <View style={styles.footerActions}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('club.himnos.videoOpen')}
            onPress={openOnYouTube}
            style={styles.action}
          >
            <Ionicons name="open-outline" size={18} color={colors.primary} />
            <Text style={[styles.actionLabel, { color: colors.primary }]}>
              {t('club.himnos.videoOpen')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** URL mínima del reproductor sin scripts (modo `embed`). */
function embedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?playsinline=1&rel=0&autoplay=1`;
}

/**
 * Página que aloja la IFrame API. Se construye solo al montar el WebView, es
 * decir, después del toque. El iframe viaja a `youtube-nocookie.com`, pero la
 * página base y el `origin` son `https://www.youtube.com` para que YouTube no
 * rechace el embed por origen.
 */
function playerHtml(videoId: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: ${imageTokens.videoBackground}; overflow: hidden; }
    #player { position: absolute; inset: 0; width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div id="player"></div>
  <script>
    (function () {
      var post = function (message) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(message));
        }
      };
      var player = null;
      function create() {
        player = new YT.Player('player', {
          videoId: ${JSON.stringify(videoId)},
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 1,
            enablejsapi: 1,
            fs: 1,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: 'https://www.youtube.com'
          },
          events: {
            onReady: function () {
              post({ type: 'ready' });
              if (typeof player.playVideo === 'function') player.playVideo();
            },
            onStateChange: function (event) {
              post({ type: 'state', state: event.data });
            },
            onError: function (event) {
              post({ type: 'error', code: event.data });
            }
          }
        });
      }
      window.onYouTubeIframeAPIReady = create;
      var script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = function () { post({ type: 'error', code: 'api' }); };
      document.head.appendChild(script);
    })();
  </script>
</body>
</html>`;
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm, width: '100%' },
  cover: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: radius.md,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: imageTokens.videoBackground,
  },
  coverTitle: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.sm,
    color: imageTokens.text,
    fontFamily: typography.headline,
    ...text.bodyLarge,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowRadius: 6,
  },
  playCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: imageTokens.scrim,
    borderWidth: 2,
    borderColor: imageTokens.text,
  },
  borderless: { borderRadius: 0 },
  stage: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: imageTokens.videoBackground,
    justifyContent: 'center',
    alignItems: 'center',
  },
  webview: { flex: 1, width: '100%', backgroundColor: imageTokens.videoBackground },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: imageTokens.videoBackground,
  },
  overlayText: { color: imageTokens.text, ...text.body, textAlign: 'center' },
  errorActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  errorButton: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: imageTokens.text,
  },
  errorButtonLabel: { color: imageTokens.text, ...text.body, fontWeight: '700' },
  footer: { gap: spacing.xs },
  footerBorderless: { paddingHorizontal: spacing.md },
  footerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  hint: { ...text.caption },
  action: {
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionLabel: { ...text.body, fontWeight: '700' },
});
