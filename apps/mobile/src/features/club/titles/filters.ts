/**
 * Categorías editoriales del palmarés.
 *
 * El contrato conserva el nombre oficial de la competición; aquí solo se agrupa
 * para la barra única de filtros de la pestaña de Títulos. Los títulos que no
 * pertenecen a ninguna de las cuatro categorías oficiales se muestran aparte,
 * en «Otros títulos».
 */
export const TITLE_CATEGORIES = ['liga', 'copa', 'supercopa', 'concurso'] as const;
export type TitleCategory = (typeof TITLE_CATEGORIES)[number];

export function categoryOf(competition: string): TitleCategory | null {
  if (competition === 'Primera División') return 'liga';
  if (competition === 'Copa del Rey') return 'copa';
  if (competition === 'Supercopa de España') return 'supercopa';
  if (competition === 'Concurso España') return 'concurso';
  return null;
}
