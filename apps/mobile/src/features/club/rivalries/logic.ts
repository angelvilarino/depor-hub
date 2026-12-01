import type {
  HeadToHeadMeetingT,
  HeadToHeadT,
  RivalryDetailT,
  RivalryMeetingT,
} from '@/data/schemas';
import { rivalryTokens } from '@/theme/tokens';

/** Escudo del Deportivo publicado por football-data.org (URL externa, ADR 0006). */
export const DEPOR_CREST_URL = 'https://crests.football-data.org/560.png';

export type RivalryResult = 'W' | 'D' | 'L';

export type DecadeBar = {
  decade: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  width: number;
};

/**
 * Ordena las rivalidades con los derbis delante.
 *
 * El orden dentro de cada grupo es estable y, a igualdad de nivel, prioriza el
 * rival con más partidos documentados para que el carrusel abra por el cruce
 * más representativo.
 */
export function sortRivalries(rivalries: RivalryDetailT[]): RivalryDetailT[] {
  return [...rivalries].sort((left, right) => {
    const tier = (item: RivalryDetailT) => (item.tier === 'derbi' ? 0 : 1);
    return (
      tier(left) - tier(right) ||
      (right.headToHead?.played ?? 0) - (left.headToHead?.played ?? 0) ||
      left.rival.localeCompare(right.rival, 'es')
    );
  });
}

export function resultPercentages(head: HeadToHeadT | null): {
  won: number;
  drawn: number;
  lost: number;
} {
  const total = head ? head.won + head.drawn + head.lost : 0;
  if (!head || total === 0) return { won: 0, drawn: 0, lost: 0 };
  return {
    won: (head.won / total) * 100,
    drawn: (head.drawn / total) * 100,
    lost: (head.lost / total) * 100,
  };
}

/** Barras por decade, ordenadas de la más antigua a la más reciente. */
export function decadeBars(head: HeadToHeadT | null): DecadeBar[] {
  if (!head || head.byDecade.length === 0) return [];
  const max = Math.max(...head.byDecade.map((item) => item.played), 1);
  return [...head.byDecade]
    .sort((left, right) => left.decade - right.decade)
    .map((item) => ({
      decade: item.decade,
      played: item.played,
      won: item.won,
      drawn: item.drawn,
      lost: item.lost,
      width: (item.played / max) * 100,
    }));
}

/** Los cinco cruces más recientes, del más nuevo al más antiguo. */
export function lastFiveMeetings(head: HeadToHeadT | null): HeadToHeadMeetingT[] {
  if (!head) return [];
  return [...head.meetings]
    .sort((left, right) => left.date.localeCompare(right.date))
    .slice(-5)
    .reverse();
}

export function meetingResult(result: 'W' | 'D' | 'L'): RivalryResult {
  return result;
}

/** Nombre corto y estable para tarjetas y bandas. */
export function shortTeamName(name: string, fallback: string | null | undefined): string {
  if (/deportivo/i.test(name)) return 'Dépor';
  return fallback?.trim() || name;
}

export type Rgb = { r: number; g: number; b: number };

export function parseHex(hex: string): Rgb | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const value = Number.parseInt(match[1]!, 16);
  return { r: (value >> 16) & 0xff, g: (value >> 8) & 0xff, b: value & 0xff };
}

function channelLuminance(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: string): number {
  const rgb = parseHex(color);
  if (!rgb) return 0;
  return (
    0.2126 * channelLuminance(rgb.r) +
    0.7152 * channelLuminance(rgb.g) +
    0.0722 * channelLuminance(rgb.b)
  );
}

export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Oscurece un color mezclándolo con negro. `amount` es la proporción de negro
 * (0 = color original, 1 = negro). Se usa para garantizar que cualquier color
 * de club, incluso el blanco, deja texto blanco con contraste AA en el cartel.
 */
export function darkenHex(hex: string, amount: number): string {
  const rgb = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
  const keep = 1 - Math.min(1, Math.max(0, amount));
  const channel = (value: number) =>
    Math.round(value * keep)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`;
}

/**
 * Degradado del cartel. Si el rival no tiene color verificado, se usa el azul
 * del club; nunca se deduce un color del escudo (ADR 0045).
 */
export function rivalryGradient(
  rivalry: RivalryDetailT,
  fallback: readonly [string, string, string],
): readonly [string, string, string] {
  const base = rivalry.team?.colors[0]?.hex;
  if (!base) return fallback;
  return [darkenHex(base, 0.55), darkenHex(base, 0.72), rivalryTokens.deep];
}

export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter(
      (word) =>
        !['de', 'del', 'la', 'las', 'el', 'los', 'y', 'real'].includes(
          word.toLocaleLowerCase('es'),
        ),
    );
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0]!.slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((word) => word[0]!.toUpperCase())
    .join('');
}

export function spellLabel(
  spell: { from: number | null; to: number | null } | null | undefined,
): string | null {
  if (!spell) return null;
  if (spell.from && spell.to && spell.from !== spell.to) return `${spell.from}–${spell.to}`;
  if (spell.from && spell.to) return `${spell.from}`;
  if (spell.from) return `${spell.from}–`;
  if (spell.to) return `–${spell.to}`;
  return null;
}

export function matchTitle(match: RivalryMeetingT): string {
  return `${match.home} ${match.homeGoals}–${match.awayGoals} ${match.away}`;
}

export function goalDifference(head: HeadToHeadT): number {
  return head.goalsFor - head.goalsAgainst;
}
