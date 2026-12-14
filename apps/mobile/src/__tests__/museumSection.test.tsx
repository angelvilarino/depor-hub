import fs from 'fs';
import path from 'path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Club, Titles, type ClubT } from '@/data/schemas';
import { MuseoSection } from '@/features/club/sections/MuseoSection';
import i18n from '@/i18n';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1');
const baseClub = Club.parse(JSON.parse(fs.readFileSync(path.join(dataDir, 'club.json'), 'utf8')));
const titlesData = Titles.parse(
  JSON.parse(fs.readFileSync(path.join(dataDir, 'titles.json'), 'utf8')),
);

let mockReducedMotion = false;
const mockPush = jest.fn();
const mockUseTitles = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));
jest.mock('@/data/queries', () => ({
  useTitles: () => mockUseTitles(),
}));
jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});
jest.mock('@/theme/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion,
}));

const verifiedPhoto = (id: string) => ({
  url: `https://example.test/${id}.jpg`,
  kind: 'photo' as const,
  width: 800,
  height: 600,
  caption: null,
  license: 'CC0',
  licenseUrl: null,
  author: 'Autor',
  credit: `Crédito ${id}`,
  sourceUrl: 'https://example.test/source',
  origin: 'commons' as const,
  verifiedAt: '2026-11-25',
  status: 'verified' as const,
  youtubeId: null,
  channel: null,
  title: null,
  durationSeconds: null,
  thumbnailUrl: null,
});

beforeAll(async () => {
  await i18n.changeLanguage('es');
});

beforeEach(() => {
  mockReducedMotion = false;
  mockPush.mockReset();
  mockUseTitles.mockReset();
  mockUseTitles.mockReturnValue({ data: titlesData });
});

describe('Museo (MuseoSection)', () => {
  it('muestra estado vacío cuando museum es null', async () => {
    const emptyClub: ClubT = { ...baseClub, museum: null };
    await render(<MuseoSection club={emptyClub} />);
    expect(screen.getByText('No hay datos del museo.')).toBeTruthy();
  });

  it('oculta galería de trofeos si titles.json devuelve 404/null y oculta bloques sin datos', async () => {
    mockUseTitles.mockReturnValue({ data: null });
    const minimalMuseumClub: ClubT = {
      ...baseClub,
      museum: {
        ...baseClub.museum!,
        rooms: [],
        services: [],
        pieces: [],
        media: [],
      },
    };
    await render(<MuseoSection club={minimalMuseumClub} />);

    expect(screen.queryByTestId('museum-trophies-section')).toBeNull();
    expect(screen.queryByTestId('museum-rooms-section')).toBeNull();
    expect(screen.queryByTestId('museum-services-section')).toBeNull();
    expect(screen.queryByTestId('museum-pieces-section')).toBeNull();
    expect(screen.queryByTestId('museum-gallery-section')).toBeNull();
    expect(screen.queryByText('Abierto')).toBeNull();
    expect(screen.queryByText('Cerrado')).toBeNull();
  });

  it('deriva los siete trofeos de titles.json y navega a su ficha', async () => {
    await render(<MuseoSection club={baseClub} />);

    expect(screen.getByTestId('museum-trophies-section')).toBeTruthy();
    expect(screen.getByText('Sala de trofeos')).toBeTruthy();
    expect(screen.getByText(/7 TÍTULOS OFICIALES/i)).toBeTruthy();
    for (const slug of [
      'liga-1999-2000',
      'copa-del-rey-1995',
      'copa-del-rey-2002',
      'supercopa-1995',
      'supercopa-2000',
      'supercopa-2002',
      'concurso-espana-1912',
    ]) {
      expect(screen.getByTestId(`museum-trophy-${slug}`)).toBeTruthy();
    }

    await fireEvent.press(screen.getByRole('button', { name: 'Primera División 2000' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/club/titulo/[slug]',
      params: { slug: 'liga-1999-2000' },
    });
  });

  it('usa una ilustración neutra cuando un trofeo no tiene foto', async () => {
    mockUseTitles.mockReturnValue({
      data: {
        ...titlesData,
        editions: titlesData.editions.map((edition) => ({ ...edition, media: [] })),
      },
    });
    await render(<MuseoSection club={baseClub} />);

    expect(screen.getByTestId('museum-trophies-section')).toBeTruthy();
    expect(screen.getAllByTestId('museum-trophy-fallback')).toHaveLength(7);
  });

  it('renderiza salas, chips con fallback literal, piezas con modal y pending_verification', async () => {
    mockReducedMotion = true;
    const richMuseumClub: ClubT = {
      ...baseClub,
      museum: {
        ...baseClub.museum!,
        collectionCount: 250,
        services: ['guided_tour', 'custom_service_key'],
        rooms: [
          {
            id: 'blanca',
            name: 'Sala Blanca',
            accent: 'white',
            description: 'Historia inicial del club.',
            media: [],
            sourceUrl: 'https://www.rcdeportivo.es/es/museo-and-tour',
            status: 'pending_verification',
          },
        ],
        pieces: [
          {
            id: 'camiseta-2000',
            title: 'Camiseta del título de Liga',
            category: 'jersey',
            year: 2000,
            description: 'Camiseta histórica de la temporada 1999-00.',
            media: verifiedPhoto('jersey'),
            sourceUrl: 'https://www.rcdeportivo.es/es/museo-and-tour',
            status: 'verified',
          },
        ],
        media: [verifiedPhoto('sala')],
      },
    };

    await render(<MuseoSection club={richMuseumClub} />);

    expect(screen.getByText('+250')).toBeTruthy();
    expect(screen.getByText('Visita guiada')).toBeTruthy();
    expect(screen.getByText('custom_service_key')).toBeTruthy();
    expect(screen.getByText('Acceso por la puerta del Estadio ABANCA-RIAZOR.')).toBeTruthy();
    expect(screen.getByTestId('museum-room-blanca')).toBeTruthy();
    expect(screen.queryAllByText(/Pendiente de verificación/)).toHaveLength(0);
    expect(screen.getByTestId('museum-gallery-carousel')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Camiseta del título de Liga' }));
    await waitFor(() => {
      expect(screen.getByTestId('museum-piece-modal')).toBeTruthy();
    });
    await fireEvent(screen.getByTestId('museum-piece-modal'), 'accessibilityEscape');
    expect(screen.queryByTestId('museum-piece-modal')).toBeNull();
  });
});
