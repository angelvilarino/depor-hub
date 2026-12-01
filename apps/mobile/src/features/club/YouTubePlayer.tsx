import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { Ref } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { Pressable } from '@/components/Pressable';
import { useOnline } from '@/data/useOnline';
import { openExternal } from '@/utils/openExternal';
import { youtubeThumbnailUrl, youtubeWatchUrl } from '@/features/club/logic';
import { imageTokens, minTouch, radius, spacing, text } from '@/theme/tokens';
import { useReducedMotion } from '@/theme/useReducedMotion';
import { useTheme } from '@/theme/useTheme';

export type PlayerPhase = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';

type PlayerHandle = { injectJavaScript: (script: string) => void };

// `react-native-webview@14` declara `WebView<P = undefined>`, que con los tipos
// de React 19 colapsa los props a `never`. El componente real acepta
// `WebViewProps`, así que se estrecha una sola vez aquí.
const PlayerWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: Ref<PlayerHandle> }
>;

type Props = {
  videoId: string;
  title: string;
  /** Portada de respaldo, estable por himno. */
  gradient: readonly [string, string, string];
  /** `?play=1` viene de un toque en la lista: es gesto de usuario. */
  autoStart?: boolean;
  /** Destino de un toque en la letra sincronizada. */
  seekMs?: number | null;
  seekNonce?: number;
  onPhaseChange?: (phase: PlayerPhase) => void;
  onProgress?: (timeMs: number) => void;
  /**
   * Portada remota antes del play. Las fichas de rivalidades lo desactivan:
   * ninguna petición a YouTube (ni la miniatura) ocurre antes del gesto.
   */
  showThumbnail?: boolean;
};

/**
 * Reproductor de YouTube embebido y perezoso.
 *
 * Nada del reproductor se pide hasta que la persona pulsa play: el WebView no
 * existe y el script de la IFrame API se inyecta dentro de él en ese momento.
 * El iframe usa `youtube-nocookie.com` (ADR 0037) y la reproducción nunca es
 * automática al abrir la ficha. La portada es la miniatura de `i.ytimg.com` con
 * degradado estable por id como respaldo.
 */
export function YouTubePlayer({
  videoId,
  title,
  gradient,
  autoStart = false,
  seekMs = null,
  seekNonce = 0,
  onPhaseChange,
  onProgress,
  showThumbnail = true,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const online = useOnline();
  const reduceMotion = useReducedMotion();
  const [started, setStarted] = useState(autoStart);
  const [phase, setPhase] = useState<PlayerPhase>(autoStart ? 'loading' : 'idle');
  const [attempt, setAttempt] = useState(0);
  const [coverFailed, setCoverFailed] = useState(false);
  const [offlineBlocked, setOfflineBlocked] = useState(false);
  const webViewRef = useRef<PlayerHandle>(null);
  const thumbnail = showThumbnail ? youtubeThumbnailUrl(videoId) : null;
  const watchUrl = youtubeWatchUrl(videoId);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [onPhaseChange, phase]);

  // Si el handshake con la IFrame API no llega, no se deja la rueda girando.
  useEffect(() => {
    if (phase !== 'loading') return;
    const id = setTimeout(() => {
      setPhase((current) => (current === 'loading' ? 'error' : current));
    }, 15_000);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (seekMs == null || !started) return;
    const ms = Math.max(0, Math.round(seekMs));
    webViewRef.current?.injectJavaScript(
      `window.__deporHubSeek && window.__deporHubSeek(${ms}); true;`,
    );
  }, [seekMs, seekNonce, started]);

  const start = () => {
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

  const handleMessage = (event: WebViewMessageEvent) => {
    let message: unknown;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    const payload = message as { type?: unknown; state?: unknown; ms?: unknown };
    if (payload.type === 'ready') {
      // El reproductor ya existe y muestra sus controles; si el navegador
      // bloquea el play programático, la persona puede pulsar dentro.
      setPhase((current) => (current === 'error' ? current : 'paused'));
      return;
    }
    if (payload.type === 'state' && typeof payload.state === 'number') {
      const state = payload.state;
      if (state === 1) setPhase('playing');
      else if (state === 2) setPhase('paused');
      else if (state === 0) setPhase('ended');
      return;
    }
    if (payload.type === 'time' && typeof payload.ms === 'number') {
      onProgress?.(Math.max(0, payload.ms));
      return;
    }
    if (payload.type === 'error') setPhase('error');
  };

  const openOnYouTube = () => {
    void openExternal(watchUrl);
  };

  if (!started) {
    return (
      <View style={styles.wrapper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('club.himnos.videoPlay')}
          onPress={start}
          style={styles.cover}
        >
          <LinearGradient
            colors={[...gradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {thumbnail && !coverFailed ? (
            <Image
              accessibilityLabel={t('club.himnos.videoCover', { title })}
              contentFit="cover"
              onError={() => setCoverFailed(true)}
              source={{ uri: thumbnail }}
              style={StyleSheet.absoluteFill}
              transition={reduceMotion ? 0 : 220}
            />
          ) : null}
          <LinearGradient
            colors={[imageTokens.heroFrom, imageTokens.heroTo]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.playCircle}>
            <Ionicons name="play" size={30} color={imageTokens.text} />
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

  return (
    <View style={styles.wrapper}>
      <View style={styles.stage}>
        {phase !== 'error' ? (
          <PlayerWebView
            key={attempt}
            ref={webViewRef}
            testID="anthem-player-webview"
            source={{ html: playerHtml(videoId), baseUrl: 'https://www.youtube-nocookie.com' }}
            originWhitelist={['https://www.youtube-nocookie.com', 'https://www.youtube.com']}
            javaScriptEnabled
            domStorageEnabled={false}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            setSupportMultipleWindows={false}
            onMessage={handleMessage}
            onError={() => setPhase('error')}
            onShouldStartLoadWithRequest={(request: { url: string }) => {
              const { url } = request;
              if (url.startsWith('about:') || url.startsWith('data:')) return true;
              try {
                const host = new URL(url).hostname;
                if (
                  host === 'www.youtube-nocookie.com' ||
                  host === 'youtube-nocookie.com' ||
                  host === 'www.youtube.com' ||
                  host === 'youtube.com'
                ) {
                  return true;
                }
              } catch {
                // URL no parseable: se trata como externa.
              }
              void openExternal(url);
              return false;
            }}
            style={styles.webview}
          />
        ) : null}

        {phase === 'loading' ? (
          <View style={[styles.overlay, { backgroundColor: imageTokens.videoBackground }]}>
            <ActivityIndicator color={imageTokens.text} />
            <Text style={styles.overlayText}>{t('club.himnos.videoLoading')}</Text>
          </View>
        ) : null}

        {phase === 'error' ? (
          <View style={[styles.overlay, { backgroundColor: imageTokens.videoBackground }]}>
            <Ionicons name="alert-circle-outline" size={32} color={imageTokens.text} />
            <Text style={styles.overlayText}>{t('club.himnos.videoError')}</Text>
            <View style={styles.errorActions}>
              <Pressable
                accessibilityRole="button"
                onPress={retry}
                style={[styles.errorButton, { borderColor: imageTokens.text }]}
              >
                <Text style={styles.errorButtonLabel}>{t('club.himnos.videoRetry')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                onPress={openOnYouTube}
                style={styles.errorButton}
              >
                <Text style={styles.errorButtonLabel}>{t('club.himnos.videoOpen')}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          {t('club.himnos.videoPrivacy')}
        </Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('club.himnos.videoOpen')}
          onPress={openOnYouTube}
          style={styles.openLink}
        >
          <Text style={[styles.openLabel, { color: colors.primary }]}>
            {t('club.himnos.videoOpen')}
          </Text>
          <Ionicons name="open-outline" size={16} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Página del reproductor. Se construye al montar el WebView (solo tras play) y
 * carga la IFrame API en ese momento. `videoId` ya está validado por
 * `parseVideoId` (11 caracteres seguros), por lo que se interpola con JSON.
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
      var timer = null;
      var last = -1;
      function tick() {
        if (!player || typeof player.getCurrentTime !== 'function') return;
        var ms = Math.round(player.getCurrentTime() * 1000);
        if (ms !== last) { last = ms; post({ type: 'time', ms: ms }); }
      }
      function startClock() { if (!timer) { timer = setInterval(tick, 250); } }
      function stopClock() { if (timer) { clearInterval(timer); timer = null; } }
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
            origin: 'https://www.youtube-nocookie.com'
          },
          events: {
            onReady: function () {
              post({ type: 'ready' });
              if (typeof player.playVideo === 'function') player.playVideo();
            },
            onStateChange: function (event) {
              post({ type: 'state', state: event.data });
              if (event.data === 1) { startClock(); tick(); } else { stopClock(); tick(); }
            },
            onError: function (event) {
              stopClock();
              post({ type: 'error', code: event.data });
            }
          }
        });
      }
      window.__deporHubSeek = function (ms) {
        if (!player) return;
        stopClock();
        last = -1;
        if (typeof player.seekTo === 'function') player.seekTo(ms / 1000, true);
        if (typeof player.playVideo === 'function') player.playVideo();
      };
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
  wrapper: { gap: spacing.sm },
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
    ...text.bodyLarge,
    fontWeight: '800',
  },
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
  hint: { ...text.caption },
  openLink: {
    alignSelf: 'flex-start',
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  openLabel: { ...text.body, fontWeight: '700' },
});
