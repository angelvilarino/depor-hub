import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '@/i18n';
import { EMPTY_TITLE_FILTERS } from '@/features/club/titles/filters';
import { TitlesFilterSheet } from '@/features/club/titles/TitlesFilterSheet';

jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});
jest.mock('@/theme/useReducedMotion', () => ({ useReducedMotion: () => true }));
// La hoja nativa se prueba en el dispositivo; aquí basta con su contenido.
jest.mock('@/components/design/DetailSheet', () => ({
  DetailSheet: ({ children }: { children: React.ReactNode }) => children,
}));

beforeAll(async () => {
  await i18n.changeLanguage('es');
});

describe('hoja de filtros del palmarés', () => {
  it('agrupa los filtros en un panel y emite cada elección', async () => {
    const onChange = jest.fn();
    const onClear = jest.fn();
    await render(
      <TitlesFilterSheet
        visible
        onClose={jest.fn()}
        competitions={['Copa del Rey', 'Primera División']}
        decades={[2000, 1990]}
        filters={EMPTY_TITLE_FILTERS}
        onChange={onChange}
        onClear={onClear}
      />,
    );

    expect(screen.getByText('Competición')).toBeTruthy();
    expect(screen.getByText('Década')).toBeTruthy();
    expect(screen.getByText('Estado')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Todas' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Todas las décadas' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Todos los estados' })).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Copa del Rey' }));
    expect(onChange).toHaveBeenLastCalledWith({
      ...EMPTY_TITLE_FILTERS,
      competition: 'Copa del Rey',
    });

    fireEvent.press(screen.getByRole('button', { name: 'Años 1990' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...EMPTY_TITLE_FILTERS, decade: 1990 });

    fireEvent.press(screen.getByRole('button', { name: 'Verificado' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...EMPTY_TITLE_FILTERS, status: 'verified' });

    fireEvent.press(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
