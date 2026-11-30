import fs from 'fs';
import path from 'path';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TitleScreen from '../../app/club/titulo/[slug]';
import { TitleDetail } from '@/data/schemas';
import i18n from '@/i18n';
import { useSettings } from '@/store/settings';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1/title-details');
const load = (slug: string): unknown =>
  TitleDetail.parse(JSON.parse(fs.readFileSync(path.join(dataDir, `${slug}.json`), 'utf8')));

const details: Record<string, unknown> = {
  'liga-1999-2000': load('liga-1999-2000'),
  'copa-del-rey-1995': load('copa-del-rey-1995'),
  'copa-del-rey-2002': load('copa-del-rey-2002'),
};

let mockParams: Record<string, string> = {};
let mockReducedMotion = false;
const mockUseTitleDetail = jest.fn();

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/data/queries', () => ({
  useTitleDetail: (slug: string | null) => mockUseTitleDetail(slug),
}));
jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});
jest.mock('@/theme/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion,
}));

const query = (data: unknown, overrides: Record<string, unknown> = {}) => ({
  data,
  dataUpdatedAt: Date.parse('2026-11-29T10:00:00Z'),
  isPending: false,
  isFetching: false,
  isError: false,
  refetch: jest.fn(),
  ...overrides,
});

beforeAll(async () => {
  await i18n.changeLanguage('es');
});

beforeEach(() => {
  mockParams = { slug: 'liga-1999-2000' };
  mockReducedMotion = false;
  useSettings.setState({ embedVideos: false });
  mockUseTitleDetail.mockReset();
  mockUseTitleDetail.mockImplementation((slug: string | null) =>
    query(slug ? (details[slug] ?? null) : null),
  );
});

describe('ficha rica de un título', () => {
  it('abre la edición con su hero y las secciones que tienen contenido', async () => {
    await render(<TitleScreen />);

    expect(screen.getByTestId('title-detail-screen')).toBeTruthy();
    expect(screen.getByText('La Liga')).toBeTruthy();
    expect(screen.getByText('El partido que cerró el primer título de Liga')).toBeTruthy();
    expect(screen.getByTestId('title-detail-tabs')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Resumen' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Partido' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Temporada' })).toBeTruthy();
    // Sin vídeo ni prensa, la pestaña de multimedia no existe.
    expect(screen.queryByRole('button', { name: 'Multimedia' })).toBeNull();
  });

  it('monta solo la sección activa y cambia de pestaña', async () => {
    await render(<TitleScreen />);

    expect(screen.getByText('69')).toBeTruthy();
    expect(screen.queryByText('Goles')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Partido' }));
    expect(screen.getByText('2–0')).toBeTruthy();
    expect(screen.getByText('Donato · 3′')).toBeTruthy();
    expect(screen.getByText("1 · Songo'o")).toBeTruthy();
    expect(screen.queryByText('69')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Temporada' }));
    expect(screen.getByText('Puesto')).toBeTruthy();
    expect(screen.getByText('Máximo goleador')).toBeTruthy();
    expect(screen.queryByText('2–0')).toBeNull();
  });

  it('muestra la final suspendida de 1995 con sus alineaciones sin dorsales', async () => {
    mockParams = { slug: 'copa-del-rey-1995' };
    await render(<TitleScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Partido' }));
    expect(screen.getByText('2–1')).toBeTruthy();
    expect(screen.getByText('Alfredo Santaelena · 81′')).toBeTruthy();
    expect(screen.getByText('Francisco Liaño')).toBeTruthy();
    expect(screen.getByText(/José Manuel Rielo/)).toBeTruthy();
  });

  it('incluye multimedia y hemeroteca en la Copa de 2002', async () => {
    mockParams = { slug: 'copa-del-rey-2002' };
    await render(<TitleScreen />);

    expect(screen.getByRole('button', { name: 'Multimedia' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Multimedia' }));

    expect(
      screen.getByText('Final Copa del Rey 2001-02 R. Madrid 1-2 R.C. Deportivo 06.03.2002'),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Reproducir vídeo: Final Copa del Rey 2001-02 R. Madrid 1-2 R.C. Deportivo 06.03.2002 · RC Deportivo',
      }),
    ).toBeTruthy();
    expect(screen.getByText('Abrir en YouTube')).toBeTruthy();
    expect(screen.getByText('Una victoria para la eternidad')).toBeTruthy();
    expect(screen.getByText(/Solo enlace externo/)).toBeTruthy();
  });

  it('muestra las fotos con su pie y crédito y las oculta si fallan', async () => {
    const base = details['copa-del-rey-2002'] as Record<string, unknown>;
    mockUseTitleDetail.mockReturnValue(
      query({
        ...base,
        photos: [
          {
            url: 'https://example.test/final.jpg',
            kind: 'photo',
            caption: 'La plantilla con la Copa',
            credit: 'Foto: RC Deportivo',
            origin: 'club_official',
          },
        ],
      }),
    );
    mockParams = { slug: 'copa-del-rey-2002' };
    await render(<TitleScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Multimedia' }));

    const photo = screen.getByLabelText('La plantilla con la Copa · Foto: RC Deportivo');
    expect(photo).toBeTruthy();

    await fireEvent(photo, 'error', { nativeEvent: { error: 'boom' } });
    expect(screen.getByTestId('title-photo')).toBeTruthy();
    expect(screen.getByText('La plantilla con la Copa · Foto: RC Deportivo')).toBeTruthy();
  });

  it('no carga las imágenes de prensa sin permiso explícito', async () => {
    const base = details['copa-del-rey-2002'] as Record<string, unknown>;
    mockUseTitleDetail.mockReturnValue(
      query({
        ...base,
        photos: [
          {
            url: 'https://example.test/press.jpg',
            kind: 'photo',
            caption: 'Portada del día siguiente',
            credit: 'Foto: El País',
            origin: 'press',
          },
        ],
      }),
    );
    mockParams = { slug: 'copa-del-rey-2002' };
    await render(<TitleScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Multimedia' }));

    const photo = screen.getByTestId('title-photo');
    expect(photo.props.accessibilityLabel).toContain('Imagen no mostrada');
    expect(screen.queryByLabelText('Portada del día siguiente · Foto: El País')).toBeNull();
  });

  it('no carga el reproductor hasta aceptar el consentimiento', async () => {
    mockParams = { slug: 'copa-del-rey-2002' };
    await render(<TitleScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Multimedia' }));

    expect(screen.queryByTestId('title-video-webview')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Reproducir vídeo:/ }));
    expect(screen.getByTestId('title-video-consent')).toBeTruthy();
    expect(screen.queryByTestId('title-video-webview')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Aceptar y reproducir' }));
    expect(useSettings.getState().embedVideos).toBe(true);
    const webview = screen.getByTestId('title-video-webview');
    expect(webview.props.source.uri).toContain(
      'https://www.youtube-nocookie.com/embed/RLWE2_mZbY8?playsinline=1&rel=0&autoplay=1',
    );
    // Sin scripts inyectados: el reproductor es solo la URL embebida.
    expect(webview.props.source.html).toBeUndefined();
    expect(webview.props.injectedJavaScript).toBeUndefined();
  });

  it('reproduce directamente si el permiso ya está aceptado', async () => {
    useSettings.setState({ embedVideos: true });
    mockParams = { slug: 'copa-del-rey-2002' };
    await render(<TitleScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Multimedia' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Reproducir vídeo:/ }));

    expect(screen.queryByTestId('title-video-consent')).toBeNull();
    expect(screen.getByTestId('title-video-webview')).toBeTruthy();
  });

  it('oculta el control cuando la ficha solo tiene una sección', async () => {
    const base = details['liga-1999-2000'] as Record<string, unknown>;
    mockUseTitleDetail.mockReturnValue(
      query({
        ...base,
        records: [],
        curiosities: [],
        quotes: [],
        matches: [],
        seasonSummary: null,
      }),
    );
    await render(<TitleScreen />);

    expect(screen.queryByTestId('title-detail-tabs')).toBeNull();
    expect(screen.getByText('La Liga')).toBeTruthy();
  });

  it('avisa cuando la edición no tiene ficha publicada', async () => {
    mockParams = { slug: 'supercopa-2000' };
    await render(<TitleScreen />);
    expect(screen.getByText('No se ha encontrado esta ficha.')).toBeTruthy();
  });

  it('desplaza las pestañas con más de dos secciones para no truncar a 2×', async () => {
    await render(<TitleScreen />);
    expect(screen.getByTestId('segmented-scroll')).toBeTruthy();

    // Con dos secciones caben sin desplazamiento.
    const base = details['liga-1999-2000'] as Record<string, unknown>;
    mockUseTitleDetail.mockReturnValue(
      query({ ...base, seasonSummary: null, curiosities: [], quotes: [] }),
    );
    await render(<TitleScreen />);
    expect(screen.queryByTestId('segmented-scroll')).toBeNull();
  });

  it('respeta reducir movimiento sin barra compacta animada', async () => {
    mockReducedMotion = true;
    await render(<TitleScreen />);
    expect(screen.getByTestId('title-detail-tabs')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Partido' })).toBeTruthy();
    // La cabecera compacta que aparece al hacer scroll no se monta.
    expect(screen.queryByText('2000 · La Liga')).toBeNull();
  });
});
