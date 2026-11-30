import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';
import { imageTokens, radius } from '@/theme/tokens';

// `react-native-webview@14` declara `WebView<P = undefined>`, que con los tipos
// de React 19 colapsa los props a `never`. El componente real acepta
// `WebViewProps`, así que se estrecha una sola vez aquí.
const PlayerWebView = WebView as unknown as ComponentType<WebViewProps>;

const ALLOWED_HOSTS = new Set(['www.youtube-nocookie.com', 'youtube-nocookie.com']);

/**
 * Reproductor embebido de un vídeo de la ficha, sin scripts inyectados.
 *
 * Solo se monta después del consentimiento y del toque de la persona. Usa el
 * dominio sin cookies y limita la navegación al propio reproductor: cualquier
 * otro enlace se queda fuera, y para abrirlo está el botón «Abrir en YouTube»
 * que siempre acompaña al vídeo. Al desmontar la sección o cambiar de vídeo,
 * el WebView desaparece.
 */
export function TitleVideoPlayer({ videoId, title }: { videoId: string; title: string }) {
  const uri =
    `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}` +
    '?playsinline=1&rel=0&autoplay=1';

  return (
    <View style={styles.stage}>
      <PlayerWebView
        accessibilityLabel={title}
        allowsInlineMediaPlayback
        domStorageEnabled={false}
        javaScriptEnabled
        mediaPlaybackRequiresUserAction={false}
        onShouldStartLoadWithRequest={(request: { url: string }) => {
          const { url } = request;
          if (url.startsWith('about:') || url.startsWith('data:')) return true;
          try {
            return ALLOWED_HOSTS.has(new URL(url).hostname);
          } catch {
            return false;
          }
        }}
        originWhitelist={['https://www.youtube-nocookie.com']}
        setSupportMultipleWindows={false}
        source={{ uri }}
        style={styles.webview}
        testID="title-video-webview"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: imageTokens.videoBackground,
  },
  webview: { flex: 1 },
});
