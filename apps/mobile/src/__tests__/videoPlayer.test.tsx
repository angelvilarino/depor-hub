import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { VideoPlayer } from '@/components/VideoPlayer';
import i18n from '@/i18n';

describe('VideoPlayer', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('es');
  });

  it('muestra el botón de play y la miniatura sin montar YouTube', async () => {
    await render(<VideoPlayer title="Voa" videoId="mM8hILp6G8c" />);

    expect(screen.getByTestId('video-play-button')).toBeTruthy();
    expect(screen.queryByTestId('video-player-webview')).toBeNull();
    expect(screen.getByTestId('video-cover-image-0')).toBeTruthy();
  });

  it('al pulsar monta el reproductor con youtube-nocookie y baseUrl de YouTube', async () => {
    await render(<VideoPlayer title="Voa" videoId="mM8hILp6G8c" />);

    fireEvent.press(screen.getByTestId('video-play-button'));
    await waitFor(() => expect(screen.getByTestId('video-player-webview')).toBeTruthy());

    const webview = screen.getByTestId('video-player-webview');
    expect(webview.props.source.baseUrl).toBe('https://www.youtube.com');
    expect(String(webview.props.source.html)).toContain('https://www.youtube-nocookie.com');
    expect(webview.props.allowsFullscreenVideo).toBe(true);
    expect(webview.props.allowsInlineMediaPlayback).toBe(true);
    expect(webview.props.mediaPlaybackRequiresUserAction).toBe(false);
    expect(webview.props.javaScriptEnabled).toBe(true);
  });

  it('cae de maxresdefault a hqdefault si la miniatura falla', async () => {
    await render(<VideoPlayer title="Voa" videoId="mM8hILp6G8c" />);

    expect(screen.getByTestId('video-cover-image-0')).toBeTruthy();
    fireEvent(screen.getByTestId('video-cover-image-0'), 'error', {
      nativeEvent: { error: '404' },
    });
    await waitFor(() => expect(screen.getByTestId('video-cover-image-1')).toBeTruthy());
  });

  it('acepta una URL de YouTube y avisa del error con salida externa', async () => {
    await render(<VideoPlayer title="Voa" url="https://youtu.be/mM8hILp6G8c?t=4" />);

    fireEvent.press(screen.getByTestId('video-play-button'));
    await waitFor(() => expect(screen.getByTestId('video-player-webview')).toBeTruthy());

    const webview = screen.getByTestId('video-player-webview');
    await act(async () => {
      webview.props.onMessage({ nativeEvent: { data: JSON.stringify({ type: 'error' }) } });
    });

    expect(screen.getByTestId('video-error-message')).toBeTruthy();
    expect(screen.getByTestId('video-error-open')).toBeTruthy();
  });
});
