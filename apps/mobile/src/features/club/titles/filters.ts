export type TitleStatusFilter = 'all' | 'verified' | 'pending';

export type TitleFilters = {
  competition: string | null;
  decade: number | null;
  status: TitleStatusFilter;
};

export const EMPTY_TITLE_FILTERS: TitleFilters = {
  competition: null,
  decade: null,
  status: 'all',
};

export type FilterableEdition = {
  competition: string;
  year: number;
  status: string;
};

/** Década a la que pertenece un año: 2000 → 2000, 1995 → 1990. */
export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

export function editionMatches(edition: FilterableEdition, filters: TitleFilters): boolean {
  if (filters.competition && edition.competition !== filters.competition) return false;
  if (filters.decade !== null && decadeOf(edition.year) !== filters.decade) return false;
  if (filters.status === 'verified' && edition.status !== 'verified') return false;
  if (filters.status === 'pending' && edition.status === 'verified') return false;
  return true;
}

export function filterEditions<T extends FilterableEdition>(
  editions: T[],
  filters: TitleFilters,
): T[] {
  return editions.filter((edition) => editionMatches(edition, filters));
}

export function activeFilterCount(filters: TitleFilters): number {
  return (
    (filters.competition ? 1 : 0) +
    (filters.decade !== null ? 1 : 0) +
    (filters.status === 'all' ? 0 : 1)
  );
}

export type ShelfGroup = { competition: string; years: number[] };

/** Agrupa las ediciones visibles por competición para la estantería. */
export function shelfGroups(editions: FilterableEdition[]): ShelfGroup[] {
  const map = new Map<string, Set<number>>();
  for (const edition of editions) {
    const years = map.get(edition.competition) ?? new Set<number>();
    years.add(edition.year);
    map.set(edition.competition, years);
  }
  return [...map.entries()]
    .map(([competition, years]) => ({
      competition,
      years: [...years].sort((a, b) => b - a),
    }))
    .sort((a, b) => b.years.length - a.years.length || a.competition.localeCompare(b.competition));
}

export function decadesOf(editions: FilterableEdition[]): number[] {
  return [...new Set(editions.map((edition) => decadeOf(edition.year)))].sort((a, b) => b - a);
}
