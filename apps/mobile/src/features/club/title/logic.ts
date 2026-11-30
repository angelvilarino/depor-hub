import type { TitleDetailT, TitleMatchT } from '@/data/schemas';

/**
 * Secciones de la ficha rica, en el orden del control segmentado.
 *
 * Solo se muestran las que tienen contenido documentado: una sección vacía no
 * aparece como pestaña ni deja un hueco. Si queda una sola, el control se oculta.
 */
export const TITLE_SECTIONS = ['resumen', 'partido', 'temporada', 'multimedia'] as const;
export type TitleSectionId = (typeof TITLE_SECTIONS)[number];

export function hasSection(detail: TitleDetailT, id: TitleSectionId): boolean {
  switch (id) {
    case 'resumen':
      return Boolean(
        detail.headline ||
        detail.summary ||
        detail.records.length > 0 ||
        detail.curiosities.length > 0 ||
        detail.quotes.length > 0,
      );
    case 'partido':
      return detail.matches.length > 0;
    case 'temporada':
      return detail.seasonSummary !== null;
    case 'multimedia':
      return detail.videos.length + detail.photos.length + detail.press.length > 0;
  }
}

export function availableSections(detail: TitleDetailT): TitleSectionId[] {
  return TITLE_SECTIONS.filter((id) => hasSection(detail, id));
}

/** Marcador local–visitante, o `null` si falta alguno de los dos goles. */
export function scoreOf(match: TitleMatchT): string | null {
  if (match.homeGoals === null || match.awayGoals === null) return null;
  return `${match.homeGoals}–${match.awayGoals}`;
}

/** Texto de la ficha para la cabecera compacta: «2000 · La Liga». */
export function compactHeading(detail: TitleDetailT): string {
  return `${detail.year} · ${detail.competition}`;
}
