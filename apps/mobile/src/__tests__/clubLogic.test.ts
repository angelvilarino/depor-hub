import fs from 'fs';
import path from 'path';
import { Club } from '@/data/schemas';
import { DATA_BASE_URL, clubImageUrl } from '@/config';
import {
  activeLyricIndex,
  anthemGradient,
  anthemShareText,
  avatarColor,
  buildYouTubeEmbedUrl,
  capacityShare,
  capacitySum,
  creditRoleLabel,
  crestEpoch,
  crestGradient,
  crestYearRange,
  currentCrest,
  decadeLabel,
  directionsUrl,
  decadeOf,
  formatDate,
  formatPrice,
  formatSeats,
  formatTimestamp,
  groupSeasonsByDecade,
  initials,
  linkHandle,
  mapUrl,
  museumPieces,
  parseCreditLine,
  parseVideoId,
  plainLyrics,
  seasonStart,
  seekTargetMs,
  sortSeasons,
  titleTotal,
  trainingFacts,
  yearsOfHistory,
  webMapUrl,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from '@/features/club/logic';

const dataDir = path.resolve(__dirname, '../../../../data/public/v1');
const read = (name: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(dataDir, name), 'utf8'));
const club = Club.parse(read('club.json'));

describe('lógica del Club', () => {
  it('valida el club.json real y el aforo verificado del estadio', () => {
    expect(club.stadium?.capacity).not.toBeNull();
    const capacity = club.stadium!.capacity!;
    expect(capacity.total).toBe(32490);
    expect(capacitySum(capacity)).toBe(capacity.total);
    expect(capacity.breakdown.map((zone) => zone.zone)).toEqual(['Localidades sentadas']);
    expect(capacity.sourceUrl).toBe('https://www.rcdeportivo.es/es/estadio-abanca-riazor');
    expect(capacity.confidence).toBe('cross_checked');
    expect(capacity.status).toBe('verified');
  });

  it('calcula el porcentaje de cada zona sin salirse de 0-100', () => {
    expect(capacityShare(32490, 32490)).toBe(100);
    expect(capacityShare(0, 32490)).toBe(0);
    expect(capacityShare(10, 0)).toBe(0);
    expect(capacityShare(40000, 32490)).toBe(100);
  });

  it('ordena temporadas y agrupa por décadas de la más reciente a la más antigua', () => {
    const ascending = sortSeasons(club.kits, 'asc');
    expect(ascending[0]?.season).toBe('1985-86');
    expect(ascending.at(-1)?.season).toBe('2026-27');

    const groups = groupSeasonsByDecade(club.kits, 'desc');
    expect(groups[0]?.decade).toBe(2020);
    expect(groups.at(-1)?.decade).toBe(1980);
    expect(groups[0]?.seasons[0]?.season).toBe('2026-27');
    expect(groups.flatMap((group) => group.seasons)).toHaveLength(club.kits.length);

    const allSeasons = groups.flatMap((group) => group.seasons.map((season) => season.season));
    expect(new Set(allSeasons).size).toBe(allSeasons.length);
  });

  it('extrae el año y la década de una temporada válida', () => {
    expect(seasonStart('1985-86')).toBe(1985);
    expect(seasonStart('2026-27')).toBe(2026);
    expect(seasonStart('2026-2027')).toBeNull();
    expect(decadeOf('1985-86')).toBe(1980);
    expect(decadeOf('2026-27')).toBe(2020);
    expect(decadeOf('sin temporada')).toBeNull();
    expect(decadeLabel(1980)).toBe('1980s');
  });

  it('elige el escudo vigente y describe los rangos de años', () => {
    const current = currentCrest(club.crests);
    expect(current?.yearFrom).toBe(2026);
    expect(current?.yearTo).toBeNull();
    expect(crestYearRange(current!, 'actualidad')).toBe('2026-actualidad');
    expect(crestYearRange(club.crests[0]!, 'actualidad')).toBe('1906-1908');
  });

  it('mapea cada escudo a su época visual y a un degradado estable', () => {
    expect(crestEpoch(1906)).toBe('origins');
    expect(crestEpoch(1912)).toBe('monogram');
    expect(crestEpoch(1931)).toBe('republic');
    expect(crestEpoch(1941)).toBe('postwar');
    expect(crestEpoch(1962)).toBe('classic');
    expect(crestEpoch(1997)).toBe('modern');
    expect(crestEpoch(2026)).toBe('current');
    const gradients = new Set(club.crests.map((crest) => crestGradient(crest).join(',')));
    expect(gradients.size).toBeGreaterThan(1);
    expect(crestGradient(club.crests[0]!)).toEqual(crestGradient(club.crests[1]!));
  });

  it('construye URLs de mapa nativas y alternativa web', () => {
    expect(mapUrl(43.368667, -8.417372, 'Riazor', 'ios')).toBe(
      'http://maps.apple.com/?ll=43.368667,-8.417372&q=Riazor',
    );
    expect(mapUrl(43.368667, -8.417372, 'Riazor', 'android')).toBe(
      'geo:43.368667,-8.417372?q=43.368667,-8.417372(Riazor)',
    );
    expect(mapUrl(43.368667, -8.417372, 'Riazor', 'web')).toContain(
      'https://www.google.com/maps/search/?api=1&query=43.368667,-8.417372',
    );
    expect(webMapUrl(1, 2)).toBe('https://www.google.com/maps/search/?api=1&query=1,2');
    expect(directionsUrl(43.368667, -8.417372, 'ios')).toBe(
      'http://maps.apple.com/?daddr=43.368667,-8.417372&dirflg=d',
    );
    expect(directionsUrl(43.368667, -8.417372, 'android')).toBe(
      'google.navigation:q=43.368667,-8.417372',
    );
    expect(directionsUrl(43.368667, -8.417372, 'web')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=43.368667,-8.417372',
    );
  });

  it('resuelve imágenes locales contra la base de datos y respeta URLs absolutas', () => {
    const relative = clubImageUrl('img/club/escudos/1906.png');
    expect(relative).toBe(DATA_BASE_URL ? `${DATA_BASE_URL}/img/club/escudos/1906.png` : null);
    expect(clubImageUrl('https://example.test/crest.png')).toBe('https://example.test/crest.png');
    expect(clubImageUrl(null)).toBeNull();
    expect(clubImageUrl('  ')).toBeNull();
  });

  it('formatea cifras, fechas y precios con el locale indicado', () => {
    expect(formatSeats(33225, 'es')).toBe('33.225');
    expect(formatDate('1944-10-29', 'es')).toContain('1944');
    expect(formatDate(null, 'es')).toBeNull();
    expect(formatPrice(10, 'es')).toContain('€');
  });

  it('extrae la cifra del museo y una etiqueta legible para cada enlace', () => {
    expect(museumPieces(club.museum?.description)).toBe(250);
    expect(museumPieces('Sin cifras publicadas')).toBeNull();
    expect(museumPieces(null)).toBeNull();
    expect(linkHandle('https://x.com/RCDeportivo')).toBe('x.com/RCDeportivo');
    expect(linkHandle('https://www.rcdeportivo.es/')).toBe('rcdeportivo.es');
    expect(linkHandle('texto sin formato')).toBe('texto sin formato');
  });

  it('separa las cifras de la ciudad deportiva de las notas cualitativas', () => {
    const { facts, notes } = trainingFacts(club.trainingCenter?.facilities ?? []);
    expect(facts).toEqual([
      { value: 140000, suffix: ' m²', label: 'superficie' },
      { value: 8, suffix: null, label: 'campos con las dimensiones de Riazor' },
      { value: 3, suffix: null, label: 'campos de calentamiento' },
    ]);
    expect(notes).toEqual([
      'Diseño del estudio Populous',
      'Energías renovables y reutilización de agua',
    ]);
  });

  it('calcula los años de historia con el reloj recibido', () => {
    expect(yearsOfHistory(1906, Date.parse('2026-06-01T00:00:00Z'))).toBe(120);
    expect(yearsOfHistory(1906, Date.parse('1905-12-31T23:59:59Z'))).toBe(0);
    expect(yearsOfHistory(Number.NaN, Date.parse('2026-06-01T00:00:00Z'))).toBe(0);
  });

  it('calcula el total de títulos y prepara el texto para compartir', () => {
    expect(titleTotal(club.titles)).toBe(
      club.titles.reduce((sum, title) => sum + title.years.length, 0),
    );
    const voa = club.anthems.find((anthem) => anthem.id === 'voa')!;
    const shared = anthemShareText(voa);
    expect(shared).toContain('Voa');
    expect(shared).toContain('Xoel López');
    expect(shared).toContain('Contra o vento');
    expect(shared).not.toContain('Créditos');
  });
});

describe('vídeo de YouTube', () => {
  it.each([
    ['https://www.youtube.com/watch?v=mM8hILp6G8c', 'mM8hILp6G8c'],
    ['https://youtu.be/TDuYKsOZ-x4?si=abc', 'TDuYKsOZ-x4'],
    ['https://www.youtube.com/shorts/75fs6Wh-mk0', '75fs6Wh-mk0'],
    ['https://youtube.com/embed/YqVvntTwVzs', 'YqVvntTwVzs'],
    ['https://m.youtube.com/watch?v=mM8hILp6G8c&t=10', 'mM8hILp6G8c'],
  ])('extrae el id de %s', (url, id) => {
    expect(parseVideoId(url)).toBe(id);
  });

  it.each([
    ['https://youtube.com.evil.test/watch?v=mM8hILp6G8c'],
    ['https://evil.test/youtube.com/watch?v=mM8hILp6G8c'],
    ['https://www.youtube.com/watch?v=corto'],
    ['https://www.youtube.com/playlist?list=abc'],
    ['https://vimeo.com/123456'],
    ['no es una url'],
    [''],
  ])('rechaza %s', (url) => {
    expect(parseVideoId(url)).toBeNull();
  });

  it('construye la portada, el enlace y el embed sin cookies', () => {
    expect(youtubeThumbnailUrl('mM8hILp6G8c')).toBe(
      'https://i.ytimg.com/vi/mM8hILp6G8c/hqdefault.jpg',
    );
    expect(youtubeThumbnailUrl(null)).toBeNull();
    expect(youtubeWatchUrl('mM8hILp6G8c')).toBe('https://www.youtube.com/watch?v=mM8hILp6G8c');
    const embed = buildYouTubeEmbedUrl('mM8hILp6G8c');
    expect(embed.startsWith('https://www.youtube-nocookie.com/embed/mM8hILp6G8c?')).toBe(true);
    expect(embed).toContain('autoplay=0');
    expect(embed).toContain('enablejsapi=1');
    expect(embed).not.toContain('youtube.com/embed');
  });
});

describe('créditos y presentación', () => {
  it('separa persona e instrumentos solo por comas y conserva el resto', () => {
    expect(
      parseCreditLine('Xoel López: voz principal, coros, guitarras eléctricas y sintes'),
    ).toEqual({
      original: 'Xoel López: voz principal, coros, guitarras eléctricas y sintes',
      person: 'Xoel López',
      instruments: ['voz principal', 'coros', 'guitarras eléctricas y sintes'],
    });
    expect(parseCreditLine('Julián Seijas: bajo.')).toEqual({
      original: 'Julián Seijas: bajo.',
      person: 'Julián Seijas',
      instruments: ['bajo'],
    });
    expect(parseCreditLine('Producido por Xoel López y Adrián Seijas')).toEqual({
      original: 'Producido por Xoel López y Adrián Seijas',
      person: null,
      instruments: [],
    });
    expect(parseCreditLine('Mar de Fondo').person).toBeNull();
  });

  it('genera iniciales, color estable y etiqueta de rol con fallback', () => {
    expect(initials('Xoel López')).toBe('XL');
    expect(initials('Orquesta Sinfónica de Galicia')).toBe('OG');
    expect(initials('Xacarandaina')).toBe('XA');
    expect(avatarColor('Xoel López')).toBe(avatarColor('Xoel López'));
    expect(creditRoleLabel('musicians', (key) => key)).toBe('club.himnos.creditRoles.musicians');
    expect(creditRoleLabel('role-inventado', (key) => key)).toBe('role-inventado');
    expect(formatTimestamp(65_400)).toBe('1:05');
    expect(formatTimestamp(-1)).toBe('0:00');
  });

  it('elige un degradado estable por id', () => {
    expect(anthemGradient('voa')).toEqual(anthemGradient('voa'));
    expect(anthemGradient('voa')).toHaveLength(3);
    expect(anthemGradient('fillos-de-breogan')).toHaveLength(3);
  });
});

describe('letra sincronizada', () => {
  const lines = [
    { timeMs: 0, text: 'Cero' },
    { timeMs: 5_000, text: 'Cinco' },
    { timeMs: 10_000, text: 'Diez' },
  ];

  it('encuentra la línea activa y no resalta antes de la primera marca', () => {
    expect(activeLyricIndex(lines, -1)).toBe(-1);
    expect(activeLyricIndex(lines, 0)).toBe(0);
    expect(activeLyricIndex(lines, 4_999)).toBe(0);
    expect(activeLyricIndex(lines, 5_000)).toBe(1);
    expect(activeLyricIndex(lines, 99_999)).toBe(2);
    expect(activeLyricIndex([], 1_000)).toBe(-1);
  });

  it('devuelve el tiempo de seek de una línea', () => {
    expect(seekTargetMs(lines, 1)).toBe(5_000);
    expect(seekTargetMs(lines, 9)).toBeNull();
  });

  it('deriva la letra plana del .lrc si el .txt no existe', () => {
    const voa = club.anthems.find((anthem) => anthem.id === 'voa')!;
    expect(plainLyrics(voa)).toBe(voa.lyrics);
    expect(
      plainLyrics({
        ...voa,
        lyrics: null,
        lyricsTimed: [
          { timeMs: 0, text: 'Voa' },
          { timeMs: 1_000, text: 'Voa' },
        ],
      }),
    ).toBe('Voa\nVoa');
    expect(plainLyrics({ ...voa, lyrics: null, lyricsTimed: null })).toBeNull();
  });
});
