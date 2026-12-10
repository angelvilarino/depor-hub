import { VideoPlayer } from '@/components/VideoPlayer';

/**
 * Reproductor embebido de una ficha de título.
 *
 * Reutiliza `VideoPlayer` en modo `embed`: monta solo la URL de
 * `youtube-nocookie.com`, sin scripts inyectados, y ya viene precedido por el
 * consentimiento de ADR 0041. El WebView solo existe después del toque y se
 * desmonta al cambiar de vídeo o de sección.
 */
export function TitleVideoPlayer({ videoId, title }: { videoId: string; title: string }) {
  return (
    <VideoPlayer
      autoStart
      mode="embed"
      title={title}
      videoId={videoId}
      webViewTestID="title-video-webview"
    />
  );
}
