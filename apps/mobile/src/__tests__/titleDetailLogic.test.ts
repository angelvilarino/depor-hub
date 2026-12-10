import fs from 'fs';
import path from 'path';
import { TitleDetail } from '@/data/schemas';
import {
  availableSections,
  compactHeading,
  hasSection,
  scoreOf,
} from '@/features/club/title/logic';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1/title-details');
const load = (slug: string) =>
  TitleDetail.parse(JSON.parse(fs.readFileSync(path.join(dataDir, `${slug}.json`), 'utf8')));

describe('secciones de la ficha de título', () => {
  it('oculta las secciones sin contenido documentado', () => {
    const liga = load('liga-1999-2000');
    expect(availableSections(liga)).toEqual(['resumen', 'partido', 'temporada', 'multimedia']);

    const copa2002 = load('copa-del-rey-2002');
    expect(availableSections(copa2002)).toEqual(['resumen', 'partido', 'temporada', 'multimedia']);

    const copa1995 = load('copa-del-rey-1995');
    expect(availableSections(copa1995)).toEqual(['resumen', 'partido', 'multimedia']);
    expect(hasSection(copa1995, 'temporada')).toBe(false);
  });

  it('deja una sola sección cuando todo lo demás está vacío', () => {
    const liga = load('liga-1999-2000');
    const soloResumen = {
      ...liga,
      records: [],
      curiosities: [],
      quotes: [],
      matches: [],
      videos: [],
      photos: [],
      press: [],
      seasonSummary: null,
    };
    expect(availableSections(soloResumen)).toEqual(['resumen']);
  });

  it('no inventa marcador si falta un gol', () => {
    const match = load('liga-1999-2000').matches[0]!;
    expect(scoreOf(match)).toBe('2–0');
    expect(scoreOf({ ...match, awayGoals: null })).toBeNull();
  });

  it('resume la cabecera compacta con año y competición', () => {
    expect(compactHeading(load('copa-del-rey-1995'))).toBe('1995 · Copa del Rey');
  });
});
