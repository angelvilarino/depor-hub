import { TITLE_CATEGORIES, categoryOf } from '@/features/club/titles/filters';

describe('categorías del palmarés', () => {
  it('asigna cada competición oficial a su categoría', () => {
    expect(categoryOf('Primera División')).toBe('liga');
    expect(categoryOf('Copa del Rey')).toBe('copa');
    expect(categoryOf('Supercopa de España')).toBe('supercopa');
    expect(categoryOf('Concurso España')).toBe('concurso');
  });

  it('deja fuera de las categorías oficiales al resto de títulos', () => {
    expect(categoryOf('Segunda División')).toBeNull();
    expect(categoryOf('Campeonato de Galicia')).toBeNull();
    expect(categoryOf('Copa Galicia')).toBeNull();
  });

  it('mantiene el orden editorial de la barra de filtros', () => {
    expect(TITLE_CATEGORIES).toEqual(['liga', 'copa', 'supercopa', 'concurso']);
  });
});
