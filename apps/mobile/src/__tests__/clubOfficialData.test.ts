import fs from 'fs';
import path from 'path';
import { Club } from '@/data/schemas';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1');
const club = Club.parse(JSON.parse(fs.readFileSync(path.join(dataDir, 'club.json'), 'utf8')));

const TRACKING_PARAM = /^(utm_|gclid$|gbraid$|hsa_|fbclid$|mc_|_hs)/i;

function expectNoTracking(url: string) {
  const parsed = new URL(url);
  for (const key of parsed.searchParams.keys()) {
    expect(key).not.toMatch(TRACKING_PARAM);
  }
}

describe('integridad de los datos publicados de patrocinadores y junta', () => {
  const sponsors = club.sponsors;
  const board = club.board;

  it('mantiene las listas heredadas y publica los 19 patrocinadores', () => {
    expect(sponsors).not.toBeNull();
    if (!sponsors) throw new Error('Sin patrocinadores');

    expect(sponsors.principal).toBe('ABANCA');
    expect(sponsors.technical).toBe('Nike');
    expect(sponsors.official).toHaveLength(17);
    expect(sponsors.collaborators).toEqual([]);
    expect(sponsors.details).toHaveLength(19);

    const roles = sponsors.details.reduce<Record<string, number>>((counts, detail) => {
      counts[detail.role] = (counts[detail.role] ?? 0) + 1;
      return counts;
    }, {});
    expect(roles).toEqual({ principal: 2, technical: 1, official: 16 });
  });

  it('cada patrocinador tiene logo verificado, crédito, fuente oficial y sin seguimiento', () => {
    if (!sponsors) throw new Error('Sin patrocinadores');

    for (const detail of sponsors.details) {
      expect(detail.name.trim()).not.toBe('');
      expect(detail.status).toBe('verified');
      expect(detail.sourceUrl).toMatch(/^https:\/\/www\.rcdeportivo\.es\//);
      expect(detail.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const logo = detail.logo;
      expect(logo).not.toBeNull();
      if (!logo) throw new Error(`Sin logo: ${detail.name}`);
      expect(logo.kind).toBe('logo');
      expect(logo.status).toBe('verified');
      expect(logo.url).toMatch(/^https:\/\/scdn\.ovixia\.app\//);
      expect(logo.credit).toBeTruthy();
      expect(logo.sourceUrl).toMatch(/^https:\/\/www\.rcdeportivo\.es\//);
      expect(logo.width).toBeGreaterThan(0);
      expect(logo.height).toBeGreaterThan(0);

      if (detail.url) expectNoTracking(detail.url);
    }
  });

  it('no duplica patrocinadores y cubre todas las listas heredadas', () => {
    if (!sponsors) throw new Error('Sin patrocinadores');

    const names = sponsors.details.map((detail) => detail.name.toLocaleLowerCase());
    expect(new Set(names).size).toBe(names.length);

    const legacy = [
      sponsors.principal,
      sponsors.technical,
      ...sponsors.official,
      ...sponsors.collaborators,
    ].filter((name): name is string => Boolean(name));
    for (const name of legacy) {
      expect(names).toContain(name.toLocaleLowerCase());
    }
  });

  it('mapea los roles y conserva los datos curados', () => {
    if (!sponsors) throw new Error('Sin patrocinadores');

    const abanca = sponsors.details.find((detail) => detail.name === 'ABANCA');
    const estrella = sponsors.details.find((detail) => detail.name === 'Estrella Galicia');
    const nike = sponsors.details.find((detail) => detail.name === 'Nike');

    expect(abanca?.role).toBe('principal');
    expect(abanca?.category).toBe('banca');
    expect(estrella?.role).toBe('principal');
    expect(nike?.role).toBe('technical');
    expect(nike?.category).toBe('equipación');
    expect(nike?.sinceYear).toBe(2026);
  });

  it('publica presidencia, cinco consejeros y fotos verificadas con fuente', () => {
    expect(board).not.toBeNull();
    if (!board) throw new Error('Sin junta');

    expect(board.president).toBe('Juan Carlos Escotet Rodríguez');
    expect(board.presidentProfile).not.toBeNull();
    expect(board.presidentProfile?.name).toBe(board.president);
    expect(board.members).toHaveLength(5);

    const people = [board.presidentProfile, ...board.members].filter(
      (person): person is NonNullable<typeof person> => Boolean(person),
    );
    expect(people).toHaveLength(6);

    for (const person of people) {
      expect(person.status).toBe('verified');
      expect(person.since).toBeTruthy();
      expect(person.sourceUrl).toMatch(/^https:\/\/www\.rcdeportivo\.es\//);
      expect(person.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const photo = person.photo;
      expect(photo).not.toBeNull();
      if (!photo) throw new Error(`Sin foto: ${person.name}`);
      expect(photo.kind).toBe('photo');
      expect(photo.status).toBe('verified');
      expect(photo.url).toMatch(/^https:\/\/scdn\.ovixia\.app\//);
      expect(photo.credit).toBeTruthy();
      expect(photo.sourceUrl).toMatch(/^https:\/\/www\.rcdeportivo\.es\//);
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);

      const bio = person.bio ?? '';
      expect(bio.trim().length).toBeGreaterThan(0);
      // El lugar y el año de nacimiento iban pegados al inicio de la biografía.
      expect(bio).not.toMatch(/^[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s]{2,}\s+\d{4}\b/);
    }
  });

  it('conserva las fechas publicadas y las aportadas por la dirección del proyecto', () => {
    if (!board) throw new Error('Sin junta');

    const since = Object.fromEntries(
      [board.presidentProfile, ...board.members]
        .filter((person): person is NonNullable<typeof person> => Boolean(person))
        .map((person) => [person.name, person.since]),
    );
    expect(since['Juan Carlos Escotet Rodríguez']).toBe('2024');
    expect(since['Michelle Clemente Escotet']).toBe('2023');
    expect(since['Massimo Adalberto Benassi']).toBe('2022');
    expect(since['Carlos Alberto Ballesta Edreira']).toBe('2023-07-17');
    expect(since['Benito Couceiro']).toBe('2024-10-11');
    expect(since['Marta Fernández Currás']).toBe('2024-10');

    const michelle = board.members.find((person) => person.name === 'Michelle Clemente Escotet');
    const benassi = board.members.find((person) => person.name === 'Massimo Adalberto Benassi');
    expect(michelle?.note).toContain('no publica');
    expect(benassi?.note).toContain('No es la fecha');
  });
});
