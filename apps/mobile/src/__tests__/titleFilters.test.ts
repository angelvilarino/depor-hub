import {
  EMPTY_TITLE_FILTERS,
  activeFilterCount,
  decadeOf,
  decadesOf,
  editionMatches,
  filterEditions,
  shelfGroups,
  type FilterableEdition,
} from '@/features/club/titles/filters';

const editions: FilterableEdition[] = [
  { competition: 'Primera División', year: 2000, status: 'verified' },
  { competition: 'Copa del Rey', year: 1995, status: 'verified' },
  { competition: 'Copa del Rey', year: 2002, status: 'verified' },
  { competition: 'Segunda División', year: 1962, status: 'pending_verification' },
  { competition: 'Campeonato de Galicia', year: 1927, status: 'pending_verification' },
];

describe('filtros del palmarés', () => {
  it('calcula la década de cada año', () => {
    expect(decadeOf(2000)).toBe(2000);
    expect(decadeOf(1995)).toBe(1990);
    expect(decadeOf(1927)).toBe(1920);
  });

  it('filtra por competición, década y estado a la vez', () => {
    expect(
      filterEditions(editions, { ...EMPTY_TITLE_FILTERS, competition: 'Copa del Rey' }),
    ).toHaveLength(2);
    expect(filterEditions(editions, { ...EMPTY_TITLE_FILTERS, decade: 1990 })).toHaveLength(1);
    expect(filterEditions(editions, { ...EMPTY_TITLE_FILTERS, status: 'pending' })).toHaveLength(2);
    expect(
      filterEditions(editions, {
        competition: 'Copa del Rey',
        decade: 2000,
        status: 'verified',
      }),
    ).toEqual([{ competition: 'Copa del Rey', year: 2002, status: 'verified' }]);
  });

  it('cuenta solo los filtros activos', () => {
    expect(activeFilterCount(EMPTY_TITLE_FILTERS)).toBe(0);
    expect(activeFilterCount({ competition: null, decade: 2000, status: 'all' })).toBe(1);
    expect(
      activeFilterCount({ competition: 'Copa del Rey', decade: 2000, status: 'verified' }),
    ).toBe(3);
  });

  it('agrupa la estantería por competición y ordena los años', () => {
    expect(shelfGroups(editions)).toEqual([
      { competition: 'Copa del Rey', years: [2002, 1995] },
      { competition: 'Campeonato de Galicia', years: [1927] },
      { competition: 'Primera División', years: [2000] },
      { competition: 'Segunda División', years: [1962] },
    ]);
  });

  it('deduplica años repetidos de la misma competición', () => {
    expect(
      shelfGroups([
        { competition: 'Copa del Rey', year: 2002, status: 'verified' },
        { competition: 'Copa del Rey', year: 2002, status: 'pending_verification' },
      ]),
    ).toEqual([{ competition: 'Copa del Rey', years: [2002] }]);
  });

  it('lista las décadas de más reciente a más antigua', () => {
    expect(decadesOf(editions)).toEqual([2000, 1990, 1960, 1920]);
  });

  it('no considera activo el estado "all"', () => {
    expect(editionMatches(editions[0]!, EMPTY_TITLE_FILTERS)).toBe(true);
  });
});
