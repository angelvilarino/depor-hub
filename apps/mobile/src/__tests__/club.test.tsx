import fs from 'fs';
import path from 'path';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Linking, StyleSheet } from 'react-native';
import ClubScreen from '../../app/(tabs)/club';
import ClubSectionScreen from '../../app/club/[section]';
import { ClubHero } from '@/components/club/ClubHero';
import AnthemScreen from '../../app/club/himno/[id]';
import { Club } from '@/data/schemas';
import i18n from '@/i18n';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1');
const clubData = Club.parse(JSON.parse(fs.readFileSync(path.join(dataDir, 'club.json'), 'utf8')));
const titlesData = JSON.parse(fs.readFileSync(path.join(dataDir, 'titles.json'), 'utf8'));
const rivalriesData = JSON.parse(fs.readFileSync(path.join(dataDir, 'rivalries.json'), 'utf8'));

let mockParams: Record<string, string> = {};
let mockReducedMotion = false;
const mockPush = jest.fn();
const mockUseClub = jest.fn();
const mockUseSquad = jest.fn();
const mockUseTitles = jest.fn();
const mockUseRivalries = jest.fn();

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));
jest.mock('@/config', () => {
  const actual = jest.requireActual('@/config');
  return {
    ...actual,
    DATA_BASE_URL: 'https://data.test/v1',
    clubImageUrl: (path: string | null | undefined) =>
      path && path.trim() ? `https://data.test/v1/${path.replace(/^\//, '')}` : null,
  };
});
jest.mock('@/utils/clock', () => ({
  nowMs: () => Date.parse('2026-06-01T00:00:00Z'),
}));
jest.mock('@/data/queries', () => ({
  useClub: () => mockUseClub(),
  useSquad: () => mockUseSquad(),
  useTitles: () => mockUseTitles(),
  useRivalries: () => mockUseRivalries(),
}));
jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});
jest.mock('@/theme/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion,
}));

const query = (data: unknown) => ({
  data,
  dataUpdatedAt: Date.parse('2026-11-01T10:14:07Z'),
  isPending: false,
  isFetching: false,
  isError: false,
  isRefetching: false,
  refetch: jest.fn(),
});

const squad = {
  updatedAt: '2026-10-25T10:00:00Z',
  coach: { name: 'Antonio Hidalgo', nationality: 'Spain' },
  players: [],
};

beforeAll(async () => {
  await i18n.changeLanguage('es');
});

beforeEach(() => {
  mockParams = {};
  mockReducedMotion = false;
  mockPush.mockReset();
  mockUseClub.mockReset();
  mockUseSquad.mockReset();
  mockUseTitles.mockReset();
  mockUseRivalries.mockReset();
  mockUseClub.mockReturnValue(query(clubData));
  mockUseSquad.mockReturnValue(query(squad));
  mockUseTitles.mockReturnValue(query(titlesData));
  mockUseRivalries.mockReturnValue(query(rivalriesData));
});

describe('pestaña Club', () => {
  it('muestra identidad, datos y accesos a todas las secciones', async () => {
    await render(<ClubScreen />);

    expect(screen.getByText(clubData.identity.officialName)).toBeTruthy();
    expect(screen.getByText('Fundado en 1906 · A Coruña')).toBeTruthy();
    expect(screen.getByText('Explorar el club')).toBeTruthy();
    expect(screen.getByText('Himnos')).toBeTruthy();
    expect(screen.getByText('Equipaciones')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Estadio' })).toBeTruthy();

    fireEvent.press(screen.getByText('Himnos'));
    expect(mockPush).toHaveBeenCalledWith('/club/himnos');
  });

  it('pinta el hero con escudo centrado, aviso legal y sin apodos dentro', async () => {
    await render(<ClubScreen />);

    const hero = screen.getByTestId('club-hero');
    expect(within(hero).getByRole('header', { name: 'RC Deportivo' })).toBeTruthy();
    expect(within(hero).getByText('Fundado en 1906 · A Coruña')).toBeTruthy();
    expect(
      within(hero).getByText(
        'Proyecto de aficionados sin vinculación oficial con el Real Club Deportivo de La Coruña, S.A.D.',
      ),
    ).toBeTruthy();
    expect(within(hero).getByLabelText('Escudo del club')).toBeTruthy();
    expect(within(hero).queryByText('Dépor')).toBeNull();
    expect(screen.getByText('Dépor')).toBeTruthy();
  });

  it('cae al monograma DH cuando el escudo está desactivado o la imagen falla', async () => {
    const disabled = await render(<ClubHero club={clubData} showCrest={false} />);
    expect(
      screen.getByTestId('club-hero-crest-placeholder', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.getByText('DH', { includeHiddenElements: true })).toBeTruthy();
    await disabled.unmount();

    await render(<ClubScreen />);
    const image = screen.getByTestId('club-hero-crest-resolved-image', {
      includeHiddenElements: true,
    });
    fireEvent(image, 'onError', { nativeEvent: { error: 'network' } });
    await waitFor(() => {
      expect(
        screen.getByTestId('club-hero-crest-placeholder', { includeHiddenElements: true }),
      ).toBeTruthy();
      expect(screen.getByText('DH', { includeHiddenElements: true })).toBeTruthy();
    });
  });

  it('resume el club en cuatro cifras 2×2, sin separador en los años', async () => {
    mockReducedMotion = true;
    await render(<ClubScreen />);

    const stats = within(screen.getByTestId('club-stats'));
    expect(stats.getByLabelText('Fundación: 1906')).toBeTruthy();
    expect(stats.getByLabelText('Años de historia: 120')).toBeTruthy();
    expect(stats.getByLabelText('Títulos: 21')).toBeTruthy();
    expect(stats.getByLabelText('Aforo: 32.490')).toBeTruthy();
    expect(stats.getByText('1906')).toBeTruthy();
    expect(stats.getByText('120')).toBeTruthy();
    expect(stats.queryByText('1.906')).toBeNull();
  });

  it('oculta la cifra de títulos si no hay ediciones ni palmarés', async () => {
    mockReducedMotion = true;
    mockUseTitles.mockReturnValueOnce(query({ updatedAt: '2026-01-01T00:00:00Z', editions: [] }));
    mockUseClub.mockReturnValueOnce(query({ ...clubData, titles: [] }));
    await render(<ClubScreen />);

    const stats = within(screen.getByTestId('club-stats'));
    expect(stats.queryByLabelText(/^Títulos:/)).toBeNull();
    expect(stats.getByLabelText('Fundación: 1906')).toBeTruthy();
  });

  it('retira la cronología de la portada sin perder los accesos por sección', async () => {
    await render(<ClubScreen />);

    expect(screen.queryByText('Cronología del club')).toBeNull();
    expect(screen.queryByText('Escudo 1906–1908')).toBeNull();
    expect(screen.queryByText('Inauguración de Estadio Abanca-Riazor')).toBeNull();
    expect(screen.queryByText('Composición actual de la junta')).toBeNull();
    expect(screen.queryByText('Acuerdo con Nike')).toBeNull();

    for (const name of ['Escudo', 'Estadio', 'Títulos', 'Patrocinadores', 'Junta y organigrama']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
  });

  it('cubre las 42 temporadas y las 44 equipaciones con imagen o patrón de respaldo', () => {
    const kits = clubData.kits.flatMap((season) => season.kits);
    expect(clubData.kits).toHaveLength(42);
    expect(kits).toHaveLength(44);
    expect(kits.every((kit) => Boolean(kit.image) || kit.colors.length > 0)).toBe(true);
    expect(
      kits.filter((kit) => kit.media?.kind === 'photo' && kit.media.status === 'verified'),
    ).toHaveLength(39);
  });

  it('renders a verified historical shirt photo without visible credit and keeps the SVG fallback', async () => {
    mockParams = { section: 'equipaciones' };
    const season = clubData.kits.find((item) => item.season === '1999-00')!;
    mockUseClub.mockReturnValueOnce(query({ ...clubData, kits: [season] }));
    await render(<ClubSectionScreen />);

    const image = screen.getByTestId('kit-1999-00-home-resolved-image', {
      includeHiddenElements: true,
    });
    expect(image.props.source).toEqual([{ uri: season.kits[0]!.media!.url }]);
    expect(season.kits[0]!.image).toMatch(/\.svg$/);
    expect(
      screen.queryByLabelText('Crédito de imagen: Magno2002 / Wikimedia Commons · Magno2002 · CC0'),
    ).toBeNull();

    await fireEvent.press(screen.getByLabelText('Ver foto de 1999-00 · Primera equipación'));
    await waitFor(() => expect(screen.getByTestId('kit-photo-viewer')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));

    fireEvent(image, 'onError', { nativeEvent: { error: 'network' } });
    await waitFor(() => {
      expect(
        screen.getByTestId('kit-1999-00-home-resolved-image', {
          includeHiddenElements: true,
        }).props.source,
      ).toEqual([
        {
          uri: `https://data.test/v1/${season.kits[0]!.image}`,
        },
      ]);
    });
  });

  it('pinta estado vacío sin contrato y error con reintento', async () => {
    mockUseClub.mockReturnValueOnce(query(null));
    const first = await render(<ClubScreen />);
    expect(screen.getByText('Todavía no hay datos del club publicados.')).toBeTruthy();
    await first.unmount();

    const refetch = jest.fn();
    mockUseClub.mockReturnValueOnce({
      ...query(null),
      isError: true,
      refetch,
    });
    await render(<ClubScreen />);
    expect(screen.getByText('No se han podido cargar los datos.')).toBeTruthy();
    fireEvent.press(screen.getByText('Reintentar'));
    expect(refetch).toHaveBeenCalled();
  });
});

describe('secciones del Club', () => {
  it('lista los himnos como reproductor, sin letra y con modal', async () => {
    mockParams = { section: 'himnos' };
    await render(<ClubSectionScreen />);

    expect(screen.getAllByText('Voa').length).toBeGreaterThan(0);
    expect(screen.getByText('Fillos de Breogán')).toBeTruthy();
    expect(screen.getByText('El Rock del Deportivo')).toBeTruthy();
    expect(screen.getAllByText('Vídeo oficial')).toHaveLength(1);
    expect(screen.getAllByText('Vídeo no oficial')).toHaveLength(2);
    expect(screen.queryByText('Letra')).toBeNull();
    expect(screen.queryByText('Leer la letra')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Leer la ficha: Voa' }));
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/club/himno/[id]',
        params: { id: 'voa' },
      }),
    );

    // El héroe reproduce en la propia pantalla, no navega.
    expect(screen.queryByTestId('video-player-webview')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Reproducir vídeo: Voa' }));
    await waitFor(() => expect(screen.getByTestId('video-player-webview')).toBeTruthy());

    // Las tarjetas abren un modal a pantalla completa con el reproductor.
    fireEvent.press(screen.getByRole('button', { name: 'Reproducir vídeo: Fillos de Breogán' }));
    await waitFor(() => expect(screen.getAllByText('Fillos de Breogán').length).toBeGreaterThan(0));
    expect(screen.getAllByTestId('video-player-webview').length).toBeGreaterThan(0);
  });

  it('muestra solo periodo e imagen en el carrusel y abre la ficha de detalle al pulsar', async () => {
    mockParams = { section: 'escudo' };
    await render(<ClubSectionScreen />);

    expect(clubData.crests).toHaveLength(14);
    expect(screen.queryByTestId('crest-hero')).toBeNull();
    expect(screen.queryByText('Escudo vigente')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Línea' })).toBeNull();
    expect(screen.queryByTestId('crest-timeline')).toBeNull();
    expect(screen.getByTestId('crest-carousel')).toBeTruthy();
    expect(
      screen.getByTestId('crest-carousel-progress', { includeHiddenElements: true }).children,
    ).toHaveLength(14);
    expect(screen.getAllByText('1906-1908').length).toBeGreaterThan(0);
    expect(
      screen.queryByText('Monograma azul con las iniciales «SC» de la Sala Calvet.'),
    ).toBeNull();
    expect(screen.queryByText('Década destacada · 1900s')).toBeNull();
    expect(screen.queryByTestId('crest-detail-sheet')).toBeNull();

    // La tarjeta usa la miniatura WebP; la ficha se abre al pulsarla con el PNG de 512 px.
    expect(screen.getByTestId('crest-card-image-escudo-1906').props.accessibilityLabel).toBe(
      'Escudo de 1906-1908',
    );
    expect(
      screen.getByTestId('crest-card-image-escudo-1906-resolved-image', {
        includeHiddenElements: true,
      }).props.source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/1906-thumb.webp' }]);

    fireEvent.press(screen.getByTestId('crest-card-escudo-1906'));
    await waitFor(() => expect(screen.getByTestId('crest-detail-sheet')).toBeTruthy());
    expect(
      screen.getByText('Monograma azul con las iniciales «SC» de la Sala Calvet.'),
    ).toBeTruthy();
    expect(screen.getByText('Década destacada · 1900s')).toBeTruthy();
    expect(
      screen.getByTestId('crest-detail-image-resolved-image', { includeHiddenElements: true }).props
        .source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/1906.png' }]);

    expect(
      screen.queryByText('El ancho de cada tramo representa los años que duró esa versión.'),
    ).toBeNull();
    expect(
      screen.queryAllByLabelText(
        'Crédito de imagen: Fuente: 1000logos.net · Licencia no verificada',
      ),
    ).toHaveLength(0);
    expect(screen.queryByText(/Crédito de imagen/)).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Ver en grande' }));
    await waitFor(() => {
      expect(screen.getByTestId('crest-fullscreen-viewer')).toBeTruthy();
      expect(screen.getAllByTestId(/^crest-zoom-/).length).toBeGreaterThan(0);
    });
    expect(screen.queryByTestId('crest-detail-sheet')).toBeNull();
    expect(
      screen.getByTestId('crest-zoom-escudo-1906-resolved-image', {
        includeHiddenElements: true,
      }).props.source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/1906.png' }]);
  });

  it('navega entre versiones con flechas y tarjetas manteniendo el PNG en la ficha', async () => {
    mockParams = { section: 'escudo' };
    await render(<ClubSectionScreen />);

    fireEvent.press(screen.getByLabelText('Escudo siguiente'));
    await waitFor(() => {
      expect(screen.getAllByText('1908-1910').length).toBeGreaterThan(0);
      expect(screen.getByText('2 de 14')).toBeTruthy();
    });
    expect(screen.getByTestId('crest-card-escudo-1908').props.accessibilityState).toEqual({
      selected: true,
    });

    fireEvent.press(screen.getByLabelText('Escudo anterior'));
    await waitFor(() => {
      expect(screen.getByText('1 de 14')).toBeTruthy();
      expect(screen.getAllByText('1906-1908').length).toBeGreaterThan(0);
    });

    fireEvent.press(screen.getByTestId('crest-card-escudo-1912'));
    await waitFor(() => {
      expect(screen.getByTestId('crest-detail-sheet')).toBeTruthy();
      expect(screen.getAllByText('1912-1928').length).toBeGreaterThan(0);
      expect(screen.getByText('5 de 14')).toBeTruthy();
    });
    expect(screen.getByTestId('crest-card-escudo-1912').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(
      screen.getByTestId('crest-detail-image-resolved-image', { includeHiddenElements: true }).props
        .source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/1912.png' }]);
    fireEvent.press(screen.getByTestId('detail-sheet-close'));
    await waitFor(() => expect(screen.queryByTestId('crest-detail-sheet')).toBeNull());
  });

  it('compara antes y después con selectores de versión y mueve el divisor con accesibilidad', async () => {
    mockParams = { section: 'escudo' };
    await render(<ClubSectionScreen />);

    expect(screen.getByTestId('crest-comparator')).toBeTruthy();
    expect(screen.getByText('Comparador antes / después')).toBeTruthy();
    expect(
      screen.getByTestId('crest-comparator-before-image-resolved-image', {
        includeHiddenElements: true,
      }).props.source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/2000.png' }]);
    expect(
      screen.getByTestId('crest-comparator-after-image-resolved-image', {
        includeHiddenElements: true,
      }).props.source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/2026.svg' }]);
    expect(screen.getByLabelText('Comparador entre 2000-2026 y 2026-actualidad')).toBeTruthy();

    fireEvent.press(screen.getByTestId('crest-comparator-before-selector'));
    await waitFor(() => expect(screen.getByTestId('crest-comparator-before-picker')).toBeTruthy());
    expect(screen.getByTestId('crest-comparator-before-option-escudo-1997')).toBeTruthy();
    expect(screen.queryByTestId('crest-comparator-before-option-escudo-2026')).toBeNull();
    fireEvent.press(screen.getByTestId('crest-comparator-before-option-escudo-1997'));
    await waitFor(() => {
      expect(screen.queryByTestId('crest-comparator-before-picker')).toBeNull();
      expect(
        screen.getByTestId('crest-comparator-before-image-resolved-image', {
          includeHiddenElements: true,
        }).props.source,
      ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/1997.png' }]);
    });

    fireEvent.press(screen.getByTestId('crest-comparator-after-selector'));
    await waitFor(() => expect(screen.getByTestId('crest-comparator-after-picker')).toBeTruthy());
    expect(screen.getByTestId('crest-comparator-after-option-escudo-2000')).toBeTruthy();
    expect(screen.queryByTestId('crest-comparator-after-option-escudo-1997')).toBeNull();
    fireEvent.press(screen.getByTestId('crest-comparator-after-option-escudo-2000'));
    await waitFor(() => {
      expect(screen.queryByTestId('crest-comparator-after-picker')).toBeNull();
      expect(
        screen.getByTestId('crest-comparator-after-image-resolved-image', {
          includeHiddenElements: true,
        }).props.source,
      ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/2000.png' }]);
      expect(screen.getByLabelText('Comparador entre 1997-2000 y 2000-2026')).toBeTruthy();
    });

    const comparator = screen.getByLabelText('Comparador entre 1997-2000 y 2000-2026');
    expect(comparator.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50 });
    fireEvent(comparator, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    await waitFor(() => {
      expect(
        screen.getByLabelText('Comparador entre 1997-2000 y 2000-2026').props.accessibilityValue,
      ).toEqual({ min: 0, max: 100, now: 60 });
    });
  });

  it('abre la ficha y el visor a pantalla completa respetando Reducir movimiento', async () => {
    mockParams = { section: 'escudo' };
    mockReducedMotion = true;
    await render(<ClubSectionScreen />);

    fireEvent.press(screen.getByTestId('crest-card-escudo-1906'));
    await waitFor(() => expect(screen.getByTestId('crest-detail-sheet')).toBeTruthy());
    fireEvent.press(screen.getByRole('button', { name: 'Ver en grande' }));
    await waitFor(() => {
      expect(screen.getByTestId('crest-fullscreen-viewer')).toBeTruthy();
      expect(screen.getAllByTestId(/^crest-zoom-/).length).toBeGreaterThan(0);
    });
    expect(
      screen.getByTestId('crest-zoom-escudo-1906-resolved-image', {
        includeHiddenElements: true,
      }).props.source,
    ).toEqual([{ uri: 'https://data.test/v1/img/club/escudos/1906.png' }]);
    expect(screen.queryByText(/Crédito de imagen/)).toBeNull();
    fireEvent.press(screen.getAllByRole('button', { name: 'Cerrar' })[0]!);
    await waitFor(() => expect(screen.queryByTestId('crest-fullscreen-viewer')).toBeNull());
  });

  it('agrupa equipaciones por década y muestra sus imágenes', async () => {
    mockParams = { section: 'equipaciones' };
    await render(<ClubSectionScreen />);

    expect(screen.getAllByText('2020s').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1980s').length).toBeGreaterThan(0);
    expect(screen.getByText('2026-27')).toBeTruthy();
    expect(screen.getByTestId('kit-2026-27-home-image')).toBeTruthy();
    expect(screen.getByTestId('kit-2026-27-away-image')).toBeTruthy();
    expect(
      screen.queryByLabelText(
        'Crédito de imagen: Foto de producto: Deportienda · Derechos reservados',
      ),
    ).toBeNull();

    // La barra de décadas filtra y se apaga al volver a pulsar el chip activo.
    await fireEvent.press(screen.getByRole('button', { name: '1980s' }));
    expect(screen.getByRole('button', { name: '1980s' }).props.accessibilityState).toEqual({
      selected: true,
    });
    expect(screen.queryByText('2026-27')).toBeNull();
    expect(screen.getByText('1989-90')).toBeTruthy();
    expect(screen.getAllByText('Ilustración').length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('button', { name: '1980s' }));
    expect(screen.getByRole('button', { name: '1980s' }).props.accessibilityState).toEqual({
      selected: false,
    });
    expect(screen.getByText('2026-27')).toBeTruthy();

    // La barra de tipos también vuelve a «Todas» al desactivar el chip.
    await fireEvent.press(screen.getByRole('button', { name: 'Segunda equipación' }));
    expect(screen.queryByTestId('kit-2026-27-home-image')).toBeNull();
    expect(screen.getByTestId('kit-2026-27-away-image')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Todas' }));
    expect(screen.getByTestId('kit-2026-27-home-image')).toBeTruthy();

    // Una combinación sin resultados conserva las barras para poder limpiarla.
    await fireEvent.press(screen.getByRole('button', { name: 'Tercera equipación' }));
    await fireEvent.press(screen.getByRole('button', { name: '1980s' }));
    await waitFor(() => expect(screen.getByText('No hay equipaciones documentadas.')).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Todas' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Todas las décadas' })).toBeTruthy();
  });

  it('muestra marcador de sustitución cuando una equipación no tiene imagen', async () => {
    mockParams = { section: 'equipaciones' };
    mockUseClub.mockReturnValueOnce(
      query({
        ...clubData,
        kits: [
          {
            season: '1906-07',
            kits: [{ type: 'home', colors: ['blanco'], image: null }],
          },
        ],
      }),
    );
    await render(<ClubSectionScreen />);
    expect(
      screen.getByTestId('kit-1906-07-home-placeholder', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      screen.getAllByText('Ilustración', { includeHiddenElements: true }).length,
    ).toBeGreaterThan(0);
  });

  it('muestra el aforo verificado, el plano, la historia y abre el mapa nativo', async () => {
    mockParams = { section: 'estadio' };
    mockReducedMotion = true;
    const linking = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<ClubSectionScreen />);

    expect(screen.getByLabelText('32.490 espectadores')).toBeTruthy();
    expect(screen.getByText('32.490')).toBeTruthy();
    expect(screen.queryByText(/Fuente oficial/)).toBeNull();
    expect(screen.getAllByText('1944').length).toBeGreaterThan(0);
    expect(screen.getByText('Inauguración de Riazor')).toBeTruthy();
    expect(screen.queryByText('Cifras alternativas publicadas')).toBeNull();
    expect(screen.getByTestId('estadio-hero')).toBeTruthy();
    expect(screen.getByTestId('estadio-plan-image')).toBeTruthy();
    expect(
      screen.getByLabelText('Placa conmemorativa de la construcción y ampliaciones del estadio.'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Monumento a la Copa del Mundo de 1982.')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Cómo llegar' }));
    await waitFor(() => expect(linking).toHaveBeenCalled());
    expect(String(linking.mock.calls[0]?.[0])).toContain('maps.apple.com');
    linking.mockRestore();
  });

  it('lista servicios, filtra la galería y abre el visor a pantalla completa', async () => {
    mockParams = { section: 'estadio' };
    mockReducedMotion = true;
    await render(<ClubSectionScreen />);

    expect(screen.getByTestId('estadio-plan-image')).toBeTruthy();
    expect(screen.queryByTestId('estadio-zone-sheet')).toBeNull();
    expect(screen.getByText('Vestuarios')).toBeTruthy();
    expect(screen.getByText('AsistiDÉ')).toBeTruthy();
    expect(screen.getByTestId('estadio-gallery')).toBeTruthy();
    expect(screen.getByTestId('carousel-counter')).toHaveTextContent('1/13');

    fireEvent.press(screen.getAllByText('Césped').at(-1)!);
    await waitFor(() =>
      expect(
        screen.getByLabelText('Ver imagen ampliada de Partido nocturno en Riazor.'),
      ).toBeTruthy(),
    );
    expect(
      screen.queryByLabelText('Ver imagen ampliada de Vestuario del primer equipo.'),
    ).toBeNull();
    fireEvent.press(screen.getByLabelText('Ver imagen ampliada de Partido nocturno en Riazor.'));
    await waitFor(() => expect(screen.getByTestId('club-photo-fullscreen-viewer')).toBeTruthy());
    expect(screen.getByText('Partido nocturno en Riazor.')).toBeTruthy();
  });

  it('muestra un marcador honesto si el plano oficial no carga', async () => {
    mockParams = { section: 'estadio' };
    await render(<ClubSectionScreen />);

    await fireEvent(screen.getByTestId('estadio-plan-image'), 'error', { nativeEvent: {} });
    expect(screen.getByTestId('estadio-plan-fallback')).toBeTruthy();
    expect(screen.getByText('No se ha podido cargar el plano oficial.')).toBeTruthy();
  });

  it('presenta cifras alternativas solo si incluyen fuente', async () => {
    mockParams = { section: 'estadio' };
    mockUseClub.mockReturnValueOnce(
      query({
        ...clubData,
        stadium: {
          ...clubData.stadium!,
          capacityAlternatives: [
            {
              label: 'Configuración sintética',
              total: 20000,
              note: 'Cifra exclusivamente sintética.',
              sourceUrl: 'https://example.org/capacity',
              status: 'pending_verification',
            },
            {
              label: 'Sin fuente',
              total: 35000,
              note: null,
              sourceUrl: null,
              status: 'pending_verification',
            },
          ],
        },
      }),
    );
    await render(<ClubSectionScreen />);

    expect(screen.getByText('Cifras alternativas publicadas')).toBeTruthy();
    expect(screen.getByText('Configuración sintética · 20.000')).toBeTruthy();
    expect(screen.queryByText('Sin fuente · 35.000')).toBeNull();
  });

  it('usa la ubicación del estadio para llegar al museo y oculta el horario desconocido', async () => {
    mockParams = { section: 'museo' };
    const linking = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<ClubSectionScreen />);

    expect(screen.queryByText('Horario')).toBeNull();
    expect(screen.queryByText('Abierto')).toBeNull();
    expect(screen.queryByText('Cerrado')).toBeNull();
    expect(screen.getByLabelText('+250 piezas en la colección')).toBeTruthy();
    expect(screen.getByText('Horario y disponibilidad en la web oficial.')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Cómo llegar'));
    await waitFor(() => expect(linking).toHaveBeenCalled());
    expect(String(linking.mock.calls[0]?.[0])).toContain('maps.apple.com');
    linking.mockRestore();
  });

  it('muestra en el museo solo fotos verificadas con crédito y visor', async () => {
    mockParams = { section: 'museo' };
    const photo = {
      url: 'https://example.org/museum.jpg',
      kind: 'photo',
      origin: 'club_official',
      status: 'verified',
      credit: 'Foto de ejemplo',
      sourceUrl: 'https://example.org/museum',
    };
    const pendingPhoto = {
      ...photo,
      url: 'https://example.org/unverified.jpg',
      status: 'pending_verification',
      credit: 'Foto sin verificar',
    };
    mockUseClub.mockReturnValueOnce(
      query({
        ...clubData,
        museum: { ...clubData.museum!, media: [photo, pendingPhoto] },
      }),
    );
    await render(<ClubSectionScreen />);

    fireEvent.press(screen.getByLabelText('Ver imagen ampliada de Foto de ejemplo'));
    expect(screen.queryByLabelText('Ver imagen ampliada de Foto sin verificar')).toBeNull();
    expect(screen.queryAllByLabelText('Crédito de imagen: Foto de ejemplo')).toHaveLength(0);
    await waitFor(() => {
      expect(screen.getByTestId('club-photo-fullscreen-viewer')).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId('club-photo-fullscreen-close-action'));
    await waitFor(() => expect(screen.queryByTestId('club-photo-fullscreen-viewer')).toBeNull());
  });

  it('representa la junta como organigrama con fotos, iniciales y ficha ampliada', async () => {
    mockParams = { section: 'junta' };
    await render(<ClubSectionScreen />);

    expect(screen.getByText('Juan Carlos Escotet Rodríguez')).toBeTruthy();
    expect(screen.getByLabelText('Juan Carlos Escotet Rodríguez')).toBeTruthy();
    expect(screen.getByText('Consejo')).toBeTruthy();
    expect(screen.getByText('Michelle Clemente Escotet')).toBeTruthy();
    expect(screen.getByLabelText('Michelle Clemente Escotet')).toBeTruthy();
    expect(screen.getByText('Desde 2024')).toBeTruthy();
    expect(screen.queryByText('Dirección deportiva')).toBeNull();
    expect(screen.getByText('Antonio Hidalgo')).toBeTruthy();

    fireEvent.press(
      screen.getByRole('button', {
        name: 'Ver información de Juan Carlos Escotet Rodríguez, Presidente',
      }),
    );
    await waitFor(() => expect(screen.getByTestId('board-detail-sheet')).toBeTruthy());
    expect(
      screen.getByText(/^Juan Carlos Escotet Rodríguez es presidente del RC Deportivo/),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Abrir fuente' })).toBeTruthy();
    expect(screen.getByText('Verificado el 2026-11-22')).toBeTruthy();
    expect(screen.getByTestId('board-detail-sheet').props.accessibilityViewIsModal).toBe(true);
    expect(
      screen.getByRole('button', {
        name: 'Ver información de Juan Carlos Escotet Rodríguez, Presidente',
      }).props.accessibilityState,
    ).toEqual({ expanded: true });
    expect(StyleSheet.flatten(screen.getByTestId('detail-sheet-close').props.style)).toMatchObject({
      width: 44,
      height: 44,
    });

    fireEvent.press(screen.getByTestId('detail-sheet-close'));
    await waitFor(() => expect(screen.queryByTestId('board-detail-sheet')).toBeNull());

    fireEvent.press(screen.getByText('Antonio Hidalgo'));
    expect(mockPush).toHaveBeenCalledWith('/coach');
  });

  it('cae a iniciales cuando una persona no tiene foto verificada', async () => {
    mockParams = { section: 'junta' };
    mockUseClub.mockReturnValueOnce(
      query({
        ...clubData,
        board: {
          president: null,
          presidentProfile: null,
          members: [
            {
              name: 'Ana Pérez',
              role: 'Consejera',
              photo: null,
              responsibilities: [],
              since: null,
              bio: null,
              note: null,
              sourceUrl: null,
              verifiedAt: null,
              status: 'pending_verification',
            },
          ],
          sportingDirector: null,
          note: null,
        },
      }),
    );
    await render(<ClubSectionScreen />);

    expect(screen.getByText('AP', { includeHiddenElements: true })).toBeTruthy();
    fireEvent.press(
      screen.getByRole('button', { name: 'Ver información de Ana Pérez, Consejera' }),
    );
    await waitFor(() => expect(screen.getByTestId('board-detail-sheet')).toBeTruthy());
    expect(screen.getByText('El club no publica más información sobre esta persona.')).toBeTruthy();
  });

  it('muestra una cuadrícula de patrocinadores y abre su ficha con fuente', async () => {
    mockParams = { section: 'patrocinadores' };
    await render(<ClubSectionScreen />);

    expect(screen.getByText('Patrocinio')).toBeTruthy();
    expect(screen.getAllByText('Principal')).toHaveLength(2);
    expect(screen.getByText('Proveedor técnico')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Ver información de / })).toHaveLength(
      clubData.sponsors?.details.length ?? 0,
    );
    expect(screen.getByText('ABANCA')).toBeTruthy();
    expect(screen.getAllByText('Nike')).toHaveLength(2);
    expect(screen.getByText('2026–actualidad')).toBeTruthy();

    const abancaCard = screen.getByRole('button', {
      name: 'Ver información de ABANCA, Patrocinador principal',
    });
    expect(abancaCard.props.accessibilityState).toEqual({ expanded: false });
    fireEvent.press(abancaCard);
    await waitFor(() => expect(screen.getByTestId('sponsor-detail-sheet')).toBeTruthy());
    expect(
      screen.getByText('Patrocinador principal y titular de los derechos de nombre del estadio.'),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Abrir web de ABANCA' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Abrir fuente' })).toBeTruthy();
    expect(screen.getByText(/^Logotipo: /)).toBeTruthy();
    expect(screen.getByTestId('sponsor-detail-sheet').props.accessibilityViewIsModal).toBe(true);
    expect(
      screen.getByRole('button', {
        name: 'Ver información de ABANCA, Patrocinador principal',
      }).props.accessibilityState,
    ).toEqual({ expanded: true });
    expect(StyleSheet.flatten(screen.getByTestId('detail-sheet-close').props.style)).toMatchObject({
      width: 44,
      height: 44,
    });

    fireEvent.press(screen.getByTestId('detail-sheet-close'));
    await waitFor(() => expect(screen.queryByTestId('sponsor-detail-sheet')).toBeNull());
  });

  it('usa monogramas y conserva las listas heredadas sin detalles', async () => {
    mockParams = { section: 'patrocinadores' };
    mockUseClub.mockReturnValueOnce(
      query({
        ...clubData,
        sponsors: { ...clubData.sponsors!, details: [] },
      }),
    );
    await render(<ClubSectionScreen />);

    expect(screen.getByText('AB', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Ver información de / })).toHaveLength(19);

    fireEvent.press(
      screen.getByRole('button', { name: 'Ver información de ABANCA, Patrocinador principal' }),
    );
    await waitFor(() => expect(screen.getByTestId('sponsor-detail-sheet')).toBeTruthy());
    expect(
      screen.getByText('El club no publica más información sobre este patrocinador.'),
    ).toBeTruthy();
    expect(screen.queryByText(/^Logotipo: /)).toBeNull();
  });

  it('abre con los siete títulos oficiales y deja el resto en «Otros títulos»', async () => {
    mockParams = { section: 'titulos' };
    await render(<ClubSectionScreen />);

    // Contador y carrusel de héroes: solo los siete títulos oficiales.
    expect(screen.getByTestId('titles-official-count')).toHaveTextContent('7 títulos oficiales');
    expect(screen.getAllByTestId(/^title-hero-/)).toHaveLength(7);
    expect(screen.queryByTestId('titles-others-list')).toBeNull();

    // Las otras ediciones viven en un bloque colapsado.
    const toggle = screen.getByTestId('titles-others-toggle');
    expect(toggle.props.accessibilityState).toEqual({ expanded: false });
    await fireEvent.press(toggle);
    expect(screen.getByTestId('titles-others-list')).toBeTruthy();

    await fireEvent.press(screen.getAllByLabelText(/^Copa del Rey 1995/)[0]!);
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/club/titulo/[slug]',
      params: { slug: 'copa-del-rey-1995' },
    });
  });

  it('muestra el marcador de la final en cada héroe oficial', async () => {
    mockParams = { section: 'titulos' };
    await render(<ClubSectionScreen />);

    // Final única y eliminatoria a doble partido (global).
    expect(screen.getAllByLabelText(/^Copa del Rey 2002/).length).toBeGreaterThan(0);
    expect(screen.getByText('Global 5–1')).toBeTruthy();
    expect(screen.getByText('2–0')).toBeTruthy();
  });

  it('filtra el palmarés con una única barra de categorías', async () => {
    mockParams = { section: 'titulos', competition: 'Copa del Rey' };
    await render(<ClubSectionScreen />);

    const bar = screen.getByTestId('titles-filter-bar');
    expect(bar).toBeTruthy();
    // «Todos» y las cuatro categorías oficiales, sin hoja de filtros.
    expect(screen.getByRole('button', { name: 'Todos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Liga' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copa' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Supercopa' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Concurso España' })).toBeTruthy();
    expect(screen.queryByTestId('titles-filter-button')).toBeNull();

    expect(screen.getAllByTestId(/^title-hero-/)).toHaveLength(2);
    expect(screen.getAllByLabelText(/^Copa del Rey 1995/).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('button', { name: 'Liga' }));
    expect(screen.getAllByTestId(/^title-hero-/)).toHaveLength(1);
    expect(screen.getAllByLabelText(/^Primera División 2000/).length).toBeGreaterThan(0);
  });

  it('presenta la ciudad deportiva con una cifra protagonista y sus notas', async () => {
    mockParams = { section: 'training' };
    await render(<ClubSectionScreen />);

    expect(screen.getByText('Dépor Training Center')).toBeTruthy();
    expect(screen.getByLabelText(/140\.000/)).toBeTruthy();
    expect(screen.getByText('de superficie')).toBeTruthy();
    expect(screen.getByText('campos con dimensiones de Riazor')).toBeTruthy();
    expect(screen.getByText('Energías renovables y reutilización de agua')).toBeTruthy();
  });

  it('rotula los canales con su marca y su ruta, sin el pájaro antiguo', async () => {
    mockParams = { section: 'redes' };
    await render(<ClubSectionScreen />);

    expect(screen.getByText('x.com/RCDeportivo')).toBeTruthy();
    expect(screen.getByText('instagram.com/rcdeportivo')).toBeTruthy();
    expect(screen.getByLabelText('X')).toBeTruthy();
    expect(screen.getByLabelText('Instagram')).toBeTruthy();
  });

  it('presenta la rivalidad como cartel con balance, décadas y partidos míticos', async () => {
    mockParams = { section: 'rivalidades' };
    await render(<ClubSectionScreen />);

    // Cabecera y carrusel: el derbi abre la pantalla y queda seleccionado.
    expect(screen.getByText('La rivalidad en números')).toBeTruthy();
    expect(screen.getByText('133 partidos oficiales')).toBeTruthy();
    // El balance usa StatPills con G/E/P y etiqueta accesible completa.
    expect(screen.getByLabelText('133 partidos jugados')).toBeTruthy();
    expect(screen.getByLabelText('49 victorias')).toBeTruthy();
    expect(screen.getByLabelText('32 empates')).toBeTruthy();
    expect(screen.getByLabelText('52 derrotas')).toBeTruthy();
    expect(screen.getByText('Protagonistas')).toBeTruthy();
    expect(screen.getAllByText('Diego Tristán').length).toBeGreaterThan(0);
    expect(screen.getByText('Momentos de derbi')).toBeTruthy();
    expect(screen.getByText('Documento')).toBeTruthy();
    expect(screen.getByText('Partidos míticos')).toBeTruthy();
    expect(screen.getByText('Últimos cinco cruces')).toBeTruthy();
    expect(screen.getByText('Goleadores históricos')).toBeTruthy();
    expect(screen.getByText('Sabías que…')).toBeTruthy();
    // La foto de cabecera del derbi se pinta con su pie accesible.
    expect(screen.getByLabelText(/Unha xogada do derbi/)).toBeTruthy();
    // Los cinco últimos cruces conservan ambos escudos.
    const lastFive = screen.getAllByTestId('rivalry-last-five-card');
    expect(lastFive.length).toBe(5);
    expect(within(lastFive[0]!).getAllByTestId('team-crest')).toHaveLength(2);
    // La procedencia y el balance comparten la misma ficha de BDFutbol: el pie
    // deduplica el enlace y no repite claves de React.
    expect(screen.getAllByRole('link', { name: /^Abrir la fuente:/ })).toHaveLength(1);

    const derby = screen.getByRole('button', { name: 'Ver la rivalidad con Celta' });
    expect(derby.props.accessibilityState).toEqual({ selected: true });

    // Cambiar de rival mueve el cartel y el balance sin recargar la pantalla.
    fireEvent.press(screen.getByRole('button', { name: 'Ver la rivalidad con Racing de Ferrol' }));
    await waitFor(() => {
      expect(screen.getByText('41 partidos oficiales')).toBeTruthy();
    });

    // La ficha del partido se abre en una hoja accesible y enlaza a BDFutbol.
    fireEvent.press(screen.getAllByRole('button', { name: /^Abrir la ficha de / })[0]!);
    await waitFor(() => {
      expect(screen.getByTestId('rivalry-match-sheet')).toBeTruthy();
      expect(screen.getByText('Ficha del partido')).toBeTruthy();
      expect(screen.getByText('Ver la ficha en BDFutbol')).toBeTruthy();
    });
    fireEvent.press(screen.getByTestId('detail-sheet-close'));
    await waitFor(() => {
      expect(screen.queryByTestId('rivalry-match-sheet')).toBeNull();
    });
  });

  it('usa el monograma cuando falta un escudo y no pide YouTube antes de play', async () => {
    mockParams = { section: 'rivalidades' };
    const withoutCrests = rivalriesData.rivalries.map(
      (rivalry: { team: { crestUrl: string } }) => ({
        ...rivalry,
        team: { ...rivalry.team, crestUrl: null },
      }),
    );
    mockUseRivalries.mockReturnValue(query({ ...rivalriesData, rivalries: withoutCrests }));
    await render(<ClubSectionScreen />);

    expect(screen.queryByTestId('video-player-webview')).toBeNull();
    expect(screen.queryByText('youtube-nocookie.com')).toBeNull();
    expect(screen.getAllByTestId('team-crest').length).toBeGreaterThan(0);
  });

  it('cae a las iniciales cuando un protagonista no tiene foto', async () => {
    mockParams = { section: 'rivalidades' };
    const withoutPhoto = rivalriesData.rivalries.map(
      (rivalry: { players: Record<string, unknown>[] }, index: number) =>
        index === 0
          ? {
              ...rivalry,
              players: rivalry.players.map((player, playerIndex) =>
                playerIndex === 0 ? { ...player, photoUrl: null, photo: null } : player,
              ),
            }
          : rivalry,
    );
    mockUseRivalries.mockReturnValue(query({ ...rivalriesData, rivalries: withoutPhoto }));
    await render(<ClubSectionScreen />);

    expect(screen.getByTestId('rivalry-player-fallback')).toBeTruthy();
    expect(screen.getByText('DT')).toBeTruthy();
  });

  it('cae a las iniciales cuando la foto de un protagonista falla al cargar', async () => {
    mockParams = { section: 'rivalidades' };
    await render(<ClubSectionScreen />);

    expect(screen.queryByTestId('rivalry-player-fallback')).toBeNull();
    fireEvent(screen.getByTestId('rivalry-player-photo-Diego Tristán'), 'onError', {
      nativeEvent: { error: 'network' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('rivalry-player-fallback')).toBeTruthy();
      expect(screen.getByText('DT')).toBeTruthy();
    });
  });
});

describe('detalle de himno', () => {
  beforeEach(() => {
    (globalThis as { __injectedScripts?: string[] }).__injectedScripts = [];
  });

  it('muestra ficha y créditos pero nunca la letra', async () => {
    mockParams = { id: 'voa' };
    await render(<AnthemScreen />);

    expect(screen.getAllByText('Voa').length).toBeGreaterThan(0);
    expect(screen.getByText('Músicos')).toBeTruthy();
    expect(screen.getByText('Xoel López')).toBeTruthy();
    expect(screen.getByText('voz principal')).toBeTruthy();
    expect(screen.queryByText(clubData.anthems[0]!.lyrics!)).toBeNull();
    expect(screen.queryByText('Letra')).toBeNull();
    expect(screen.queryByText('Compartir letra')).toBeNull();
    expect(screen.queryByText(/Letra incluida por decisión editorial/)).toBeNull();
    expect(screen.queryByText(/Titulares:/)).toBeNull();
  });

  it('no carga YouTube antes de pulsar play y lo abre dentro de la app', async () => {
    mockParams = { id: 'voa' };
    await render(<AnthemScreen />);

    expect(screen.queryByTestId('video-player-webview')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Reproducir vídeo: Voa' }));
    await waitFor(() => expect(screen.getByTestId('video-player-webview')).toBeTruthy());
    const webview = screen.getByTestId('video-player-webview');
    expect(webview.props.source.baseUrl).toBe('https://www.youtube.com');
    expect(String(webview.props.source.html)).toContain('youtube-nocookie.com');
  });

  it('arranca con ?play=1 y conserva la letra fuera de la pantalla', async () => {
    mockParams = { id: 'voa', play: '1' };
    mockUseClub.mockReturnValue(
      query({
        ...clubData,
        anthems: clubData.anthems.map((anthem) =>
          anthem.id === 'voa'
            ? {
                ...anthem,
                lyricsTimed: [
                  { timeMs: 0, text: 'Primeira liña' },
                  { timeMs: 5_000, text: 'Segunda liña' },
                ],
              }
            : anthem,
        ),
      }),
    );
    await render(<AnthemScreen />);

    expect(screen.getByTestId('video-player-webview')).toBeTruthy();
    expect(screen.queryByText('Primeira liña')).toBeNull();
    expect(screen.queryByText('Segunda liña')).toBeNull();
    expect(screen.queryByText('Letra sincronizada')).toBeNull();
  });

  it('muestra el vídeo y los datos aunque no haya letra en el contrato', async () => {
    mockParams = { id: 'voa' };
    mockUseClub.mockReturnValue(
      query({
        ...clubData,
        anthems: clubData.anthems.map((anthem) =>
          anthem.id === 'voa'
            ? { ...anthem, lyrics: null, lyricsTimed: null, lyricsRights: null }
            : anthem,
        ),
      }),
    );
    await render(<AnthemScreen />);

    expect(screen.getAllByText('Voa').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Reproducir vídeo: Voa' })).toBeTruthy();
    expect(screen.queryByText('La letra de este himno todavía no está disponible.')).toBeNull();
    expect(screen.queryByText('Ver letra en la fuente')).toBeNull();
  });

  it('avisa cuando el id no existe', async () => {
    mockParams = { id: 'no-existe' };
    await render(<AnthemScreen />);
    expect(screen.getByText('No se ha encontrado este himno.')).toBeTruthy();
  });
});
