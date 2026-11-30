import fs from 'fs';
import path from 'path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ClubSectionScreen from '../../app/club/[section]';
import { Club, type ClubT } from '@/data/schemas';
import { TrainingSection } from '@/features/club/sections/TrainingSection';
import i18n from '@/i18n';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1');
const baseClub = Club.parse(JSON.parse(fs.readFileSync(path.join(dataDir, 'club.json'), 'utf8')));

let mockParams: Record<string, string> = { section: 'training' };
let mockReducedMotion = false;
const mockUseClub = jest.fn();

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
  router: { push: jest.fn() },
}));
jest.mock('@/data/queries', () => ({
  useClub: () => mockUseClub(),
}));
jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});
jest.mock('@/theme/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion,
}));

const photo = (id: string, category: 'pitches' | 'buildings' | 'aerial' = 'pitches') => ({
  url: `https://example.test/${id}.jpg`,
  kind: 'photo' as const,
  width: 1200,
  height: 800,
  license: 'CC BY-SA 4.0',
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
  id,
  caption: `Foto ${id}`,
  category,
});

beforeAll(async () => {
  await i18n.changeLanguage('es');
});

beforeEach(() => {
  mockParams = { section: 'training' };
  mockReducedMotion = false;
  mockUseClub.mockReset();
});

describe('Ciudad deportiva (TrainingSection)', () => {
  it('muestra estado vacío cuando trainingCenter es null y oculta bloques sin datos', async () => {
    const emptyClub: ClubT = { ...baseClub, trainingCenter: null };
    await render(<TrainingSection club={emptyClub} />);
    expect(screen.getByText('No hay datos de la ciudad deportiva.')).toBeTruthy();
    expect(screen.queryByTestId('training-gallery-section')).toBeNull();
    expect(screen.queryByTestId('training-plan-section')).toBeNull();
  });

  it('oculta galería, plano y MapActions cuando faltan fotos, plano y coordenadas', async () => {
    const noMediaClub: ClubT = {
      ...baseClub,
      trainingCenter: {
        ...baseClub.trainingCenter!,
        gallery: [],
        plan: null,
        coordinates: null,
      },
    };
    await render(<TrainingSection club={noMediaClub} />);
    expect(screen.getByText('Dépor Training Center')).toBeTruthy();
    expect(screen.getByTestId('training-location-card')).toBeTruthy();
    expect(screen.queryByTestId('training-gallery-section')).toBeNull();
    expect(screen.queryByTestId('training-plan-section')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cómo llegar' })).toBeNull();
  });

  it('renderiza stats, instalaciones, galería filtrable, plano ampliable, MapActions y pending_verification', async () => {
    mockReducedMotion = true;
    const richClub: ClubT = {
      ...baseClub,
      trainingCenter: {
        ...baseClub.trainingCenter!,
        coordinates: { lat: 43.23, lon: -8.29 },
        sourceUrl: 'https://www.rcdeportivo.es/es/ciudad-deportiva',
        stats: [
          {
            key: 'area',
            value: 140000,
            unit: 'm²',
            label: 'Superficie',
            sourceUrl: 'https://www.rcdeportivo.es',
            status: 'verified',
          },
          {
            key: 'riazor_pitches',
            value: 8,
            unit: null,
            label: 'Campos Riazor',
            sourceUrl: 'https://www.rcdeportivo.es',
            status: 'pending_verification',
          },
        ],
        facilityDetails: [
          {
            id: 'gimnasio',
            name: 'Gimnasio de alto rendimiento',
            category: 'gym',
            description: 'Zona de fuerza y readaptación.',
            media: null,
            sourceUrl: 'https://www.rcdeportivo.es',
            status: 'pending_verification',
          },
        ],
        gallery: [photo('campo-1', 'pitches'), photo('edificio-1', 'buildings')],
        plan: photo('plano', 'aerial'),
        highlights: ['Onde nace o futuro', 'Diseño de Populous'],
      },
    };

    await render(<TrainingSection club={richClub} />);

    expect(screen.getByText('140.000 m²')).toBeTruthy();
    expect(screen.getByText('Gimnasio de alto rendimiento')).toBeTruthy();
    expect(screen.getAllByText(/Pendiente de verificación/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId('training-gallery-carousel')).toBeTruthy();
    expect(screen.getByTestId('carousel-counter')).toHaveTextContent('1/2');
    expect(screen.getByRole('button', { name: 'Cómo llegar' })).toBeTruthy();
    expect(screen.getByText('Onde nace o futuro')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Campos' }));
    expect(screen.queryByTestId('carousel-counter')).toBeNull();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Ver imagen ampliada de Plano oficial' }),
    );
    await waitFor(() => {
      expect(screen.getByTestId('club-photo-fullscreen-viewer')).toBeTruthy();
    });
  });

  it('cubre estados de carga y error con reintento en /club/training', async () => {
    const refetch = jest.fn();
    mockUseClub.mockReturnValue({
      data: undefined,
      dataUpdatedAt: 0,
      isPending: true,
      isFetching: true,
      isError: false,
      refetch,
    });
    await render(<ClubSectionScreen />);
    expect(screen.getByLabelText('Cargando datos…')).toBeTruthy();

    mockUseClub.mockReturnValue({
      data: undefined,
      dataUpdatedAt: 0,
      isPending: false,
      isFetching: false,
      isError: true,
      refetch,
    });
    await render(<ClubSectionScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(refetch).toHaveBeenCalled();
  });
});
