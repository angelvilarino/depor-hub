import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { FilterBar } from '@/components/ui';

jest.mock('@/theme/useTheme', () => {
  const { lightColors } = jest.requireActual('@/theme/tokens');
  return { useTheme: () => ({ scheme: 'light', colors: lightColors }) };
});

const OPTIONS = [
  { value: 'home', label: 'Local' },
  { value: 'away', label: 'Visitante' },
];

function Harness() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <FilterBar
      allLabel="Todo"
      clearLabel="Limpiar"
      onChange={setValue}
      options={OPTIONS}
      value={value}
    />
  );
}

describe('FilterBar', () => {
  it('mantiene «Todo» y permite desactivar el chip activo', async () => {
    await render(<Harness />);
    expect(screen.getByText('Todo')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Local' }));
    expect(screen.getByRole('button', { name: 'Local' }).props.accessibilityState).toEqual({
      selected: true,
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Local' }));
    expect(screen.getByRole('button', { name: 'Local' }).props.accessibilityState).toEqual({
      selected: false,
    });
  });

  it('«Limpiar» devuelve el estado sin filtro', async () => {
    await render(<Harness />);
    await fireEvent.press(screen.getByRole('button', { name: 'Visitante' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Limpiar' }));
    expect(screen.getByRole('button', { name: 'Todo' }).props.accessibilityState).toEqual({
      selected: true,
    });
  });
});
