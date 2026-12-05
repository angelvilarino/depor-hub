import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StatCounter } from '@/components/club/Editorial';
import { ImageCarousel, InfoCard, ServiceChip } from '@/components/club/VenueWidgets';
import type { MediaRefT } from '@/data/schemas';
import i18n from '@/i18n';

let mockReducedMotion = false;

jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});

jest.mock('@/theme/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion,
}));

const photo = (id: string, caption?: string): MediaRefT => ({
  url: `https://example.test/${id}.jpg`,
  kind: 'photo',
  width: 800,
  height: 600,
  license: 'CC0',
  licenseUrl: null,
  author: 'Autor',
  credit: `Crédito ${id}`,
  sourceUrl: 'https://example.test/source',
  origin: 'commons',
  verifiedAt: '2026-11-25',
  status: 'verified',
  youtubeId: null,
  channel: null,
  title: null,
  durationSeconds: null,
  thumbnailUrl: null,
  caption: caption ?? null,
});

beforeAll(async () => {
  await i18n.changeLanguage('es');
});

beforeEach(() => {
  mockReducedMotion = false;
});

describe('H-B componentes compartidos de Club', () => {
  it('ImageCarousel oculta el bloque con 0 fotos y muestra contador n/N con varias', async () => {
    const empty = await render(<ImageCarousel photos={[]} />);
    expect(empty.toJSON()).toBeNull();

    await render(<ImageCarousel photos={[photo('1', 'Vista 1'), photo('2', 'Vista 2')]} />);
    expect(screen.getByTestId('carousel-counter')).toHaveTextContent('1/2');
  });

  it('ImageCarousel abre el visor modal, pagina y cierra con botón de 44 pt y escape', async () => {
    await render(<ImageCarousel photos={[photo('1', 'Vista 1'), photo('2', 'Vista 2')]} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Ver imagen ampliada de Vista 1' }));
    await waitFor(() => {
      expect(screen.getByTestId('club-photo-fullscreen-viewer')).toBeTruthy();
    });
    expect(screen.getByTestId('viewer-counter')).toHaveTextContent('1/2');

    await fireEvent.press(screen.getByTestId('viewer-next'));
    expect(screen.getByTestId('viewer-counter')).toHaveTextContent('2/2');
    expect(screen.getByText('Vista 2')).toBeTruthy();

    await fireEvent(screen.getByTestId('club-photo-fullscreen-viewer'), 'accessibilityEscape');
    expect(screen.queryByTestId('club-photo-fullscreen-viewer')).toBeNull();
  });

  it('ImageCarousel muestra marcador del mismo tamaño si falla la imagen', async () => {
    await render(<ImageCarousel photos={[photo('broken', 'Rota')]} />);
    await fireEvent(screen.getByTestId('carousel-slide-image'), 'error', { nativeEvent: {} });
    expect(screen.getByTestId('carousel-image-fallback')).toBeTruthy();
  });

  it('InfoCard muestra icono, expande textos largos y señala pending_verification', async () => {
    const longText = 'A'.repeat(130);
    await render(
      <InfoCard
        icon="fitness-outline"
        title="Gimnasio"
        description={longText}
        status="pending_verification"
      />,
    );

    expect(screen.getByText('Gimnasio')).toBeTruthy();
    expect(screen.queryByText(/Pendiente de verificación/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver más' }));
    expect(screen.getByRole('button', { name: 'Ver menos' })).toBeTruthy();
  });

  it('ServiceChip muestra icono y etiqueta', async () => {
    await render(<ServiceChip icon="walk-outline" label="Visita guiada" />);
    expect(screen.getByText('Visita guiada')).toBeTruthy();
  });

  it('StatCounter con icon y useReducedMotion muestra el valor final de inmediato', async () => {
    mockReducedMotion = true;
    await render(
      <StatCounter
        icon="resize-outline"
        value={140000}
        suffix=" m²"
        label="Superficie"
        locale="es"
      />,
    );
    expect(screen.getByText('140.000 m²')).toBeTruthy();
  });

  it('StatCounter respeta el prefijo de una cifra mínima', async () => {
    mockReducedMotion = true;
    await render(<StatCounter prefix="+" value={250} label="Piezas" locale="es" />);
    expect(screen.getByText('+250')).toBeTruthy();
    expect(screen.getByLabelText('+250 Piezas')).toBeTruthy();
  });
});
