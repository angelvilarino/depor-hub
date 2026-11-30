import fs from 'fs';
import path from 'path';
import { Club, Fixtures, Player, Rivalries, Squad, Standings, Titles } from '@/data/schemas';

// JSON publicado ANTES de ADR 0006 (sin crestUrl/venue/referee): debe seguir validando.
const oldTeam = { id: 1, name: 'A', shortName: null, tla: null };
const oldMatch = {
  id: 1,
  utcDate: '2026-10-24T19:00:00Z',
  status: 'TIMED',
  matchday: 10,
  stage: null,
  home: oldTeam,
  away: { ...oldTeam, id: 2, name: 'B' },
  score: { home: null, away: null, halfTimeHome: null, halfTimeAway: null, winner: null },
  deporIsHome: true,
};

describe('compatibilidad con JSON anterior a ADR 0006', () => {
  it('fixtures sin campos nuevos -> null', () => {
    const r = Fixtures.safeParse({
      updatedAt: '2026-10-20T10:00:00Z',
      season: '2026-27',
      matches: [oldMatch],
    });
    expect(r.success).toBe(true);
    if (r.success) {
      const m = r.data.matches[0]!;
      expect([m.venue, m.referee, m.home.crestUrl]).toEqual([null, null, null]);
    }
  });

  it('standings sin crestUrl -> null', () => {
    const row = {
      position: 1,
      team: oldTeam,
      played: 1,
      won: 1,
      draw: 0,
      lost: 0,
      points: 3,
      goalsFor: 1,
      goalsAgainst: 0,
      goalDifference: 1,
      form: null,
    };
    const r = Standings.safeParse({
      updatedAt: '2026-10-20T10:00:00Z',
      season: '2026-27',
      matchday: 1,
      table: [row],
    });
    expect(r.success).toBe(true);
  });
});

describe('compatibilidad con JSON anterior a ADR 0008', () => {
  const oldPlayer = {
    id: 1,
    name: 'Jugador Antiguo',
    position: 'Midfield',
    dateOfBirth: '2000-01-31',
    nationality: 'Spain',
    shirtNumber: null,
    contractUntil: null,
    heightCm: null,
  };

  it('detalle sin campos de enriquecimiento -> defaults seguros', () => {
    const r = Player.safeParse(oldPlayer);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.birthPlace).toBeNull();
    expect(r.data.preferredFoot).toBeNull();
    expect(r.data.loanTo).toBeNull();
    expect(r.data.social).toEqual({ x: null, instagram: null, tiktok: null });
    expect(r.data.career).toEqual([]);
    expect(r.data.careerTotals.appearances).toBeNull();
    expect(r.data.deporMatches).toEqual([]);
    expect(r.data.provenance).toEqual({});
    expect(r.data.photos).toEqual([]);
  });

  it('el resumen tolera una squad.json monolítica anterior', () => {
    const r = Squad.safeParse({
      updatedAt: '2026-10-20T10:00:00Z',
      coach: { name: 'Entrenador', nationality: 'Spain' },
      players: [oldPlayer],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.players[0]!.id).toBe(1);
    expect(r.data.coach?.birthDate).toBeNull();
    expect(r.data.coach?.provenance).toEqual({});
  });
});

describe('compatibilidad con JSON anterior a ADR 0037', () => {
  const published = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../../../../data/public/v1/club.json'), 'utf8'),
  ) as Record<string, unknown>;

  it('un himno sin lyricsTimed se lee como null', () => {
    const legacy = structuredClone(published) as {
      anthems: Record<string, unknown>[];
    };
    delete legacy.anthems[0]!.lyricsTimed;
    const parsed = Club.parse(legacy);
    expect(parsed.anthems[0]!.lyricsTimed).toBeNull();
  });

  it('un himno con lyricsTimed conserva tiempos y texto', () => {
    const current = structuredClone(published) as {
      anthems: Record<string, unknown>[];
    };
    current.anthems[0]!.lyricsTimed = [
      { timeMs: 0, text: 'Voa' },
      { timeMs: 2_500, text: 'Contra o vento' },
    ];
    const parsed = Club.parse(current);
    expect(parsed.anthems[0]!.lyricsTimed).toEqual([
      { timeMs: 0, text: 'Voa' },
      { timeMs: 2_500, text: 'Contra o vento' },
    ]);
  });
});

describe('compatibilidad con JSON anterior a ADR 0012', () => {
  it('carrera y partidos sin escudos -> null', () => {
    const r = Player.safeParse({
      id: 1,
      name: 'Jugador Antiguo',
      position: 'Midfield',
      dateOfBirth: '2000-01-31',
      nationality: 'Spain',
      shirtNumber: null,
      contractUntil: null,
      heightCm: null,
      career: [
        {
          club: 'Club Antiguo',
          from: '2014',
          to: '2017',
          appearances: 10,
          goals: 1,
          assists: null,
          minutes: 900,
          yellowCards: 1,
          redCards: 0,
          seasons: [],
        },
      ],
      deporMatches: [
        {
          date: '2026-05-24',
          opponent: 'Valladolid',
          competition: 'LaLiga',
          home: true,
          teamGoals: 2,
          opponentGoals: 0,
          result: 'W',
          started: true,
          minutes: 90,
          goals: 0,
          assists: null,
          yellowCards: 0,
          redCards: 0,
        },
      ],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.career[0]!.crestUrl).toBeNull();
    expect(r.data.deporMatches[0]!.opponentCrestUrl).toBeNull();
  });
});

describe('compatibilidad con JSON anterior a ADR 0014', () => {
  it('entrenador y carrera sin campos nuevos -> defaults seguros', () => {
    const r = Player.safeParse({
      id: 1,
      name: 'Jugador Antiguo',
      position: 'Midfield',
      dateOfBirth: '2000-01-31',
      nationality: 'Spain',
      shirtNumber: null,
      contractUntil: null,
      heightCm: null,
      career: [{ club: 'Club Antiguo', from: '2014', to: '2017' }],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.career[0]!.role).toBe('player');
    const s = Squad.safeParse({
      updatedAt: '2026-10-20T10:00:00Z',
      coach: { name: 'Entrenador', nationality: 'Spain' },
      players: [r.data],
    });
    expect(s.success).toBe(true);
    if (!s.success) return;
    expect(s.data.coach?.birthPlace).toBeNull();
    expect(s.data.coach?.photoUrl).toBeNull();
    expect(s.data.coach?.career).toEqual([]);
    expect(s.data.coach?.staff).toEqual([]);
  });
});

describe('compatibilidad con JSON anterior a ADR 0025 (Club)', () => {
  it('un club.json mínimo rellena arrays y objetos opcionales', () => {
    const r = Club.safeParse({
      updatedAt: '2026-11-01T10:00:00Z',
      identity: { officialName: 'RC Deportivo' },
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.identity.contact).toEqual({ email: null, phone: null, address: null });
    expect(r.data.identity.colors).toEqual([]);
    expect(r.data.anthems).toEqual([]);
    expect(r.data.crests).toEqual([]);
    expect(r.data.kits).toEqual([]);
    expect(r.data.stadium).toBeNull();
    expect(r.data.tickets).toBeNull();
    expect(r.data.museum).toBeNull();
    expect(r.data.trainingCenter).toBeNull();
    expect(r.data.board).toBeNull();
    expect(r.data.sponsors).toBeNull();
    expect(r.data.titles).toEqual([]);
    expect(r.data.rivalries).toEqual([]);
    expect(r.data.facts).toEqual([]);
    expect(r.data.links.website).toBeNull();
    expect(r.data.links.others).toEqual([]);
  });

  it('rellena los defaults aditivos del aforo y la galería del museo', () => {
    const r = Club.safeParse({
      updatedAt: '2026-11-01T10:00:00Z',
      identity: { officialName: 'RC Deportivo' },
      stadium: { name: 'Riazor', capacity: { total: 0 } },
      museum: {},
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.stadium?.capacity).toEqual({
      total: 0,
      breakdown: [],
      sourceUrl: null,
      confidence: 'single_source',
      status: 'pending_verification',
    });
    expect(r.data.museum?.media).toEqual([]);
  });

  it('rechaza una capacidad que no coincide con el desglose', () => {
    const r = Club.safeParse({
      updatedAt: '2026-11-01T10:00:00Z',
      identity: { officialName: 'RC Deportivo' },
      stadium: {
        name: 'Riazor',
        capacity: {
          total: 10,
          breakdown: [{ zone: 'Gradas', seats: 9 }],
        },
      },
    });
    expect(r.success).toBe(false);
  });
});

describe('compatibilidad con JSON anterior a ADR 0009', () => {
  it('foto con solo url -> defaults seguros', () => {
    const r = Player.safeParse({
      id: 1,
      name: 'Jugador Antiguo',
      position: 'Midfield',
      dateOfBirth: '2000-01-31',
      nationality: 'Spain',
      shirtNumber: null,
      contractUntil: null,
      heightCm: null,
      photos: [{ url: 'https://example.org/foto.jpg' }],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.photos[0]).toEqual({
      url: 'https://example.org/foto.jpg',
      role: 'portrait',
      width: null,
      height: null,
      license: null,
      licenseUrl: null,
      author: null,
      credit: null,
      sourceUrl: null,
    });
  });
});

describe('compatibilidad con JSON anterior a ADR 0032 (Titles / Rivalries)', () => {
  it('un TitleEdition sin finalMatch ni squad rellena con null/[]', () => {
    const r = Titles.safeParse({
      updatedAt: '2026-11-06T00:00:00Z',
      editions: [
        {
          competition: 'Copa del Rey',
          year: 1995,
          provenance: { source: 'manual' },
        },
      ],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    const e = r.data.editions[0]!;
    expect(e.coachProvenance).toBeNull();
    expect(e.finalMatch).toBeNull();
    expect(e.squad).toEqual([]);
    expect(e.squadProvenance).toBeNull();
    expect(e.topScorers).toEqual([]);
    expect(e.media).toEqual([]);
    expect(e.status).toBe('pending_verification');
  });

  it('un Titles sin ediciones rellena editions con []', () => {
    const r = Titles.safeParse({ updatedAt: '2026-11-06T00:00:00Z' });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.editions).toEqual([]);
  });

  it('un RivalryDetail sin headToHead ni iconicMatches rellena con null/[]', () => {
    const r = Rivalries.safeParse({
      updatedAt: '2026-11-06T00:00:00Z',
      rivalries: [
        {
          rival: 'RC Celta de Vigo',
          provenance: { source: 'BDFutbol', confidence: 'single_source', capturedAt: '2026-11-06' },
        },
      ],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    const rv = r.data.rivalries[0]!;
    expect(rv.headToHead).toBeNull();
    expect(rv.iconicMatches).toEqual([]);
    expect(rv.facts).toEqual([]);
    expect(rv.media).toEqual([]);
    expect(rv.rivalBdfutbolId).toBeNull();
    expect(rv.tier).toBeNull();
    expect(rv.team).toBeNull();
    expect(rv.topScorers).toEqual([]);
    expect(rv.sharedPeople).toEqual([]);
  });

  it('un HeadToHead anterior no tiene agregados y los rellena vacíos', () => {
    const r = Rivalries.safeParse({
      updatedAt: '2026-11-06T00:00:00Z',
      rivalries: [
        {
          rival: 'RC Celta de Vigo',
          headToHead: {
            sourceUrl: 'https://www.bdfutbol.com/es/p/vs.php?e1=13&e2=11',
            played: 1,
            won: 1,
            drawn: 0,
            lost: 0,
            goalsFor: 2,
            goalsAgainst: 0,
          },
          provenance: { source: 'BDFutbol' },
        },
      ],
    });
    expect(r.success).toBe(true);
    if (!r.success) return;
    const head = r.data.rivalries[0]!.headToHead!;
    expect(head.byDecade).toEqual([]);
    expect(head.firstMeeting).toBeNull();
    expect(head.biggestWin).toBeNull();
    expect(head.biggestDefeat).toBeNull();
  });

  it('un Rivalries sin rivalidades rellena con []', () => {
    const r = Rivalries.safeParse({ updatedAt: '2026-11-06T00:00:00Z' });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.rivalries).toEqual([]);
  });
});

describe('compatibilidad con JSON anterior a ADR 0040 (TrainingCenter / Museum)', () => {
  const published = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../../../../data/public/v1/club.json'), 'utf8'),
  ) as Record<string, unknown>;

  it('un club.json sin campos visuales de museo ni ciudad deportiva rellena con null/[]', () => {
    const legacy = structuredClone(published) as {
      museum: Record<string, unknown>;
      trainingCenter: Record<string, unknown>;
    };
    for (const key of [
      'collectionCount',
      'rooms',
      'services',
      'practical',
      'pieces',
      'trophyEditions',
    ]) {
      delete legacy.museum[key];
    }
    for (const key of ['gallery', 'plan', 'stats', 'facilityDetails', 'highlights', 'sourceUrl']) {
      delete legacy.trainingCenter[key];
    }
    const parsed = Club.parse(legacy);
    expect(parsed.museum?.collectionCount).toBeNull();
    expect(parsed.museum?.rooms).toEqual([]);
    expect(parsed.museum?.services).toEqual([]);
    expect(parsed.museum?.practical).toBeNull();
    expect(parsed.museum?.pieces).toEqual([]);
    expect(parsed.museum?.trophyEditions).toEqual([]);
    expect(parsed.trainingCenter?.gallery).toEqual([]);
    expect(parsed.trainingCenter?.plan).toBeNull();
    expect(parsed.trainingCenter?.stats).toEqual([]);
    expect(parsed.trainingCenter?.facilityDetails).toEqual([]);
    expect(parsed.trainingCenter?.highlights).toEqual([]);
    expect(parsed.trainingCenter?.sourceUrl).toBeNull();
  });
});
