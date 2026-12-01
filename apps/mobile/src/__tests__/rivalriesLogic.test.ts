import type { HeadToHeadT, RivalryDetailT } from '@/data/schemas';
import {
  contrastRatio,
  darkenHex,
  decadeBars,
  initials,
  lastFiveMeetings,
  resultPercentages,
  rivalryGradient,
  shortTeamName,
  sortRivalries,
  spellLabel,
} from '@/features/club/rivalries/logic';
import { kitColors, lightColors, rivalryTokens } from '@/theme/tokens';

const head = (overrides: Partial<HeadToHeadT> = {}): HeadToHeadT =>
  ({
    scope: 'all_official_matches',
    source: 'BDFutbol',
    confidence: 'single_source',
    sourceUrl: 'https://www.bdfutbol.com/es/p/vs.php?e1=13&e2=11',
    played: 10,
    won: 5,
    drawn: 3,
    lost: 2,
    goalsFor: 20,
    goalsAgainst: 12,
    meetings: [],
    byDecade: [],
    firstMeeting: null,
    biggestWin: null,
    biggestDefeat: null,
    ...overrides,
  }) as HeadToHeadT;

const rivalry = (overrides: Partial<RivalryDetailT> = {}): RivalryDetailT =>
  ({
    rival: 'Rival',
    rivalBdfutbolId: '11',
    description: null,
    sinceYear: null,
    tier: 'historico',
    status: 'verified',
    team: null,
    headToHead: null,
    iconicMatches: [],
    topScorers: [],
    sharedPeople: [],
    facts: [],
    media: [],
    provenance: { source: 'test', confidence: 'verified', capturedAt: null, url: null },
    ...overrides,
  }) as RivalryDetailT;

describe('lógica de rivalidades', () => {
  it('pone los derbis delante y ordena por partidos dentro del grupo', () => {
    const sorted = sortRivalries([
      rivalry({ rival: 'Lugo', tier: 'historico', headToHead: head({ played: 18 }) }),
      rivalry({ rival: 'Racing', tier: 'derbi', headToHead: head({ played: 41 }) }),
      rivalry({ rival: 'Celta', tier: 'derbi', headToHead: head({ played: 133 }) }),
    ]);
    expect(sorted.map((item) => item.rival)).toEqual(['Celta', 'Racing', 'Lugo']);
  });

  it('reparte el balance en porcentajes y evita dividir por cero', () => {
    const percentages = resultPercentages(head());
    expect(percentages.won).toBeCloseTo(50);
    expect(percentages.drawn).toBeCloseTo(30);
    expect(percentages.lost).toBeCloseTo(20);
    expect(resultPercentages(head({ played: 0, won: 0, drawn: 0, lost: 0 }))).toEqual({
      won: 0,
      drawn: 0,
      lost: 0,
    });
    expect(resultPercentages(null)).toEqual({ won: 0, drawn: 0, lost: 0 });
  });

  it('ordena las décadas y escala la barra al máximo', () => {
    const bars = decadeBars(
      head({
        byDecade: [
          { decade: 2000, played: 4, won: 2, drawn: 1, lost: 1, goalsFor: 7, goalsAgainst: 5 },
          { decade: 1950, played: 8, won: 5, drawn: 2, lost: 1, goalsFor: 18, goalsAgainst: 8 },
        ],
      }),
    );
    expect(bars.map((bar) => bar.decade)).toEqual([1950, 2000]);
    expect(bars[0]!.width).toBe(100);
    expect(bars[1]!.width).toBe(50);
    expect(decadeBars(head())).toEqual([]);
  });

  it('devuelve los cinco cruces más recientes del más nuevo al más antiguo', () => {
    const meetings = Array.from({ length: 7 }, (_, index) => ({
      date: `200${index}-01-01`,
      competition: 'Liga',
      round: null,
      home: 'Deportivo de La Coruña',
      away: 'Rival',
      homeGoals: 1,
      awayGoals: 0,
      deporResult: 'W' as const,
      venue: null,
      deporGoals: 1,
      rivalGoals: 0,
    }));
    const last = lastFiveMeetings(head({ meetings }));
    expect(last).toHaveLength(5);
    expect(last[0]!.date).toBe('2006-01-01');
    expect(last[4]!.date).toBe('2002-01-01');
    expect(lastFiveMeetings(null)).toEqual([]);
  });

  it('garantiza contraste AA con texto blanco incluso para el blanco', () => {
    for (const color of [
      kitColors.white,
      kitColors.yellow,
      kitColors.lightBlue,
      kitColors.red,
      kitColors.green,
    ]) {
      expect(contrastRatio(darkenHex(color, 0.55), lightColors.poster.text)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrastRatio(darkenHex(color, 0.72), lightColors.poster.text)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
    expect(contrastRatio(rivalryTokens.deep, lightColors.poster.text)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(rivalryTokens.crestPlateText, rivalryTokens.crestPlate),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('usa el color verificado del rival y cae al azul del club sin color', () => {
    const celta = rivalry({
      team: {
        name: 'RC Celta',
        shortName: 'Celta',
        crestUrl: null,
        colors: [
          {
            hex: kitColors.lightBlue,
            provenance: { source: 'Wikidata', confidence: 'verified', capturedAt: null, url: null },
          },
        ],
        stadium: null,
      },
    });
    expect(rivalryGradient(celta, lightColors.poster.stops)[0]).toBe(
      darkenHex(kitColors.lightBlue, 0.55),
    );
    expect(rivalryGradient(rivalry(), lightColors.poster.stops)).toBe(lightColors.poster.stops);
  });

  it('construye etiquetas cortas y etapas legibles', () => {
    expect(shortTeamName('Deportivo de La Coruña', null)).toBe('Dépor');
    expect(shortTeamName('Celta de Vigo', 'Celta')).toBe('Celta');
    expect(initials('Racing Club de Ferrol')).toBe('RCF');
    expect(initials('Lugo')).toBe('LUG');
    expect(spellLabel({ from: 1999, to: 2004 })).toBe('1999–2004');
    expect(spellLabel({ from: 2009, to: 2009 })).toBe('2009');
    expect(spellLabel({ from: 2022, to: null })).toBe('2022–');
    expect(spellLabel({ from: null, to: null })).toBeNull();
  });
});
