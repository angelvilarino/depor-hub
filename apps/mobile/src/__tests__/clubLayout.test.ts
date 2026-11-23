import { gridColumns } from '@/features/club/layout';

describe('rejilla editorial del Club', () => {
  it('usa dos columnas en un móvil normal a escala 1×', () => {
    expect(gridColumns(1, 390)).toBe(2);
  });

  it('pasa a una columna a 2× de escala tipográfica', () => {
    expect(gridColumns(2, 390)).toBe(1);
    expect(gridColumns(2.5, 430)).toBe(1);
  });

  it('pasa a una columna en pantallas muy estrechas', () => {
    expect(gridColumns(1, 320)).toBe(1);
    expect(gridColumns(1, 359)).toBe(1);
    expect(gridColumns(1, 360)).toBe(2);
  });
});
