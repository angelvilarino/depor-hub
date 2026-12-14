// Lógica pura del Club (H7): temporadas, décadas, aforo, mapas e himnos.
// Sin React ni módulos nativos para poder probarla en Jest sin mocks.
import type {
  AnthemT,
  CapacityT,
  CrestVersionT,
  SeasonKitsT,
  TimedLyricT,
  TitleT,
} from '@/data/schemas';
import { anthemGradients, avatarPalette } from '@/theme/tokens';

export type ClubSectionId =
  | 'himnos'
  | 'escudo'
  | 'equipaciones'
  | 'estadio'
  | 'museo'
  | 'training'
  | 'junta'
  | 'patrocinadores'
  | 'titulos'
  | 'rivalidades'
  | 'redes';

export type ClubSection = {
  id: ClubSectionId;
  /** Nombre de icono de Ionicons; el tipo real se valida en la pantalla. */
  icon: string;
};

export const CLUB_SECTIONS: ClubSection[] = [
  { id: 'himnos', icon: 'musical-notes-outline' },
  { id: 'escudo', icon: 'shield-outline' },
  { id: 'equipaciones', icon: 'shirt-outline' },
  { id: 'estadio', icon: 'football-outline' },
  { id: 'museo', icon: 'business-outline' },
  { id: 'training', icon: 'barbell-outline' },
  { id: 'junta', icon: 'people-outline' },
  { id: 'patrocinadores', icon: 'pricetags-outline' },
  { id: 'titulos', icon: 'trophy-outline' },
  { id: 'rivalidades', icon: 'flame-outline' },
  { id: 'redes', icon: 'share-social-outline' },
];

const SEASON = /^(\d{4})-(\d{2})$/;

/** Año de inicio de una temporada `AAAA-AA`; null si el formato no es válido. */
export function seasonStart(season: string): number | null {
  const match = SEASON.exec(season);
  return match ? Number(match[1]) : null;
}

/** Ordena temporadas por año de inicio. `desc` deja la más reciente primero. */
export function sortSeasons(seasons: SeasonKitsT[], order: 'asc' | 'desc' = 'asc'): SeasonKitsT[] {
  const direction = order === 'asc' ? 1 : -1;
  return [...seasons].sort((a, b) => {
    const left = seasonStart(a.season) ?? 0;
    const right = seasonStart(b.season) ?? 0;
    if (left !== right) return (left - right) * direction;
    return a.season.localeCompare(b.season) * direction;
  });
}

/** Década a la que pertenece una temporada (1985-86 → 1980). */
export function decadeOf(season: string): number | null {
  const start = seasonStart(season);
  return start === null ? null : Math.floor(start / 10) * 10;
}

export function decadeLabel(decade: number): string {
  return `${decade}s`;
}

export type DecadeGroup = { decade: number; seasons: SeasonKitsT[] };

/**
 * Agrupa las temporadas por década. Por defecto la década más reciente va primero
 * y dentro de cada década las temporadas también van de más reciente a más antigua.
 */
export function groupSeasonsByDecade(
  seasons: SeasonKitsT[],
  order: 'asc' | 'desc' = 'desc',
): DecadeGroup[] {
  const groups = new Map<number, SeasonKitsT[]>();
  for (const season of seasons) {
    const decade = decadeOf(season.season);
    if (decade === null) continue;
    const bucket = groups.get(decade) ?? [];
    bucket.push(season);
    groups.set(decade, bucket);
  }
  const decades = [...groups.keys()].sort((a, b) => (order === 'asc' ? a - b : b - a));
  return decades.map((decade) => ({
    decade,
    seasons: sortSeasons(groups.get(decade) ?? [], order),
  }));
}

/** Rango legible de un escudo: `1906-1908` o `2026-actualidad`. */
export function crestYearRange(crest: CrestVersionT, presentLabel: string): string {
  return `${crest.yearFrom}-${crest.yearTo ?? presentLabel}`;
}

/** Año de cierre efectivo: el documentado o el año en curso si sigue vigente. */
export function crestEndYear(crest: CrestVersionT, currentYear: number): number {
  return crest.yearTo ?? currentYear;
}

/** Duración en años para el eje proporcional (nunca menor que uno). */
export function crestDuration(crest: CrestVersionT, currentYear: number): number {
  return Math.max(1, crestEndYear(crest, currentYear) - crest.yearFrom + 1);
}

export type CrestAxisSegment = {
  crest: CrestVersionT;
  duration: number;
  share: number;
};

/**
 * Reparte el eje temporal según los años que dura cada escudo, no a partes
 * iguales. `share` suma 1 y sirve para pintar el ancho proporcional.
 */
export function crestAxisSegments(
  crests: CrestVersionT[],
  currentYear: number,
): CrestAxisSegment[] {
  const durations = crests.map((crest) => crestDuration(crest, currentYear));
  const total = durations.reduce((sum, value) => sum + value, 0);
  return crests.map((crest, index) => ({
    crest,
    duration: durations[index]!,
    share: total > 0 ? durations[index]! / total : 0,
  }));
}

/** Escudo vigente: el que no tiene año de fin, o el de inicio más reciente. */
export function currentCrest(crests: CrestVersionT[]): CrestVersionT | null {
  if (crests.length === 0) return null;
  const open = crests.filter((crest) => crest.yearTo === null);
  const pool = open.length > 0 ? open : crests;
  return pool.reduce((latest, crest) => (crest.yearFrom > latest.yearFrom ? crest : latest));
}

/** Porcentaje de asientos sobre el aforo total, acotado entre 0 y 100. */
export function capacityShare(seats: number, total: number): number {
  if (!Number.isFinite(seats) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.max(0, (seats / total) * 100));
}

/** La suma del desglose, útil para validar el contrato en tests y pantallas. */
export function capacitySum(capacity: CapacityT): number {
  return capacity.breakdown.reduce((sum, zone) => sum + zone.seats, 0);
}

export function formatSeats(seats: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(seats);
}

export function formatPrice(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value);
}

/** Fecha ISO completa (`1944-10-29`) sin desplazamientos de zona horaria. */
export function formatDate(value: string | null | undefined, locale: string): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * URL de mapa nativo. iOS usa Apple Maps; Android usa el esquema `geo:`. En web o
 * como último recurso se devuelve una URL HTTPS de Google Maps.
 */
export function mapUrl(
  latitude: number,
  longitude: number,
  label: string,
  platform: string,
): string {
  const coords = `${latitude},${longitude}`;
  if (platform === 'ios') {
    return `http://maps.apple.com/?ll=${coords}&q=${encodeURIComponent(label)}`;
  }
  if (platform === 'android') {
    return `geo:${coords}?q=${coords}(${encodeURIComponent(label)})`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${coords}`;
}

/** Alternativa HTTPS si el esquema nativo no está disponible. */
export function webMapUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

/**
 * Ruta hasta el estadio en la app de mapas nativa. Apple Maps usa `daddr`;
 * Android usa el esquema de navegación de Google Maps. En web, la ruta de
 * Google Maps por HTTPS.
 */
export function directionsUrl(latitude: number, longitude: number, platform: string): string {
  const coords = `${latitude},${longitude}`;
  if (platform === 'ios') {
    return `http://maps.apple.com/?daddr=${coords}&dirflg=d`;
  }
  if (platform === 'android') {
    return `google.navigation:q=${coords}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${coords}`;
}

export function anthemKindKey(kind: AnthemT['kind']): string {
  return `club.anthemKinds.${kind ?? 'unknown'}`;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

/**
 * Extrae el id de un vídeo de YouTube de las formas que publica el responsable.
 * Acepta `watch?v=`, `youtu.be/`, `shorts/` y `embed/`; rechaza cualquier otro
 * host (incluidos parecidos como `youtube.com.evil.test`) y los ids que no
 * tengan exactamente 11 caracteres válidos.
 */
export function parseVideoId(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && VIDEO_ID.test(id) ? id : null;
  }
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/watch') {
    const id = url.searchParams.get('v');
    return id && VIDEO_ID.test(id) ? id : null;
  }
  const match = /^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})$/.exec(path);
  return match ? match[1]! : null;
}

export function youtubeThumbnailUrl(videoId: string | null | undefined): string | null {
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}

export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/** URL del reproductor embebido; siempre el dominio sin cookies de YouTube. */
export function buildYouTubeEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    enablejsapi: '1',
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
    controls: '1',
    fs: '1',
    autoplay: '0',
    iv_load_policy: '3',
  });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export type ParsedCreditLine = {
  original: string;
  person: string | null;
  instruments: string[];
};

/**
 * Separa una línea de créditos del tipo «Persona: instrumento, instrumento».
 * Solo parte por dos puntos y comas: no inventa instrumentos ni interpreta
 * «y». Si la línea no sigue el patrón (producción, grabación, una colaboración
 * sin dos puntos), se devuelve intacta para mostrarla tal cual.
 */
export function parseCreditLine(line: string): ParsedCreditLine {
  const original = line.trim();
  const match = /^([^:]{1,80}):\s*(.+)$/.exec(original);
  if (!match) return { original, person: null, instruments: [] };
  const person = match[1]!.trim();
  const rest = match[2]!.trim().replace(/\.\s*$/, '');
  if (!person || person.toLowerCase().includes('http') || !rest) {
    return { original, person: null, instruments: [] };
  }
  const instruments = rest
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return instruments.length > 0
    ? { original, person, instruments }
    : { original, person: null, instruments: [] };
}

/** Iniciales estables para el avatar: primera y última palabra. */
export function initials(name: string): string {
  const words = name.replace(/[.,]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ''}${words[words.length - 1]![0] ?? ''}`.toUpperCase();
}

export function stableHash(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function avatarColor(name: string): string {
  return avatarPalette[stableHash(name) % avatarPalette.length]!;
}

const CREDIT_ROLE_ICONS = {
  musicians: 'mic-outline',
  production: 'options-outline',
  recording: 'business-outline',
  technicians: 'build-outline',
  performance: 'musical-notes-outline',
} as const;

export type CreditRoleIcon =
  (typeof CREDIT_ROLE_ICONS)[keyof typeof CREDIT_ROLE_ICONS] | 'musical-note-outline';

export function isKnownCreditRole(role: string): boolean {
  return role in CREDIT_ROLE_ICONS;
}

export function creditRoleIcon(role: string): CreditRoleIcon {
  return (
    (CREDIT_ROLE_ICONS as Record<string, CreditRoleIcon | undefined>)[role] ??
    'musical-note-outline'
  );
}

/** Rol traducido si la clave es conocida; si no, el texto original del contrato. */
export function creditRoleLabel(role: string, t: (key: string) => string): string {
  return isKnownCreditRole(role) ? t(`club.himnos.creditRoles.${role}`) : role;
}

/** Degradado estable de la portada; el id del himno decide el par. */
export function anthemGradient(id: string) {
  return anthemGradients[stableHash(id) % anthemGradients.length]!;
}

/** Índice de la línea activa para un tiempo dado; -1 antes de la primera marca. */
export function activeLyricIndex(lines: TimedLyricT[], timeMs: number): number {
  if (lines.length === 0) return -1;
  if (timeMs < lines[0]!.timeMs) return -1;
  let low = 0;
  let high = lines.length - 1;
  let result = 0;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (lines[middle]!.timeMs <= timeMs) {
      result = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return result;
}

export function seekTargetMs(lines: TimedLyricT[], index: number): number | null {
  return lines[index]?.timeMs ?? null;
}

export function formatTimestamp(timeMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(timeMs / 1_000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Letra plana para el modo editorial y «Compartir», aunque solo exista .lrc. */
export function plainLyrics(anthem: AnthemT): string | null {
  if (anthem.lyrics) return anthem.lyrics;
  if (anthem.lyricsTimed && anthem.lyricsTimed.length > 0) {
    return anthem.lyricsTimed.map((line) => line.text).join('\n');
  }
  return null;
}

export function kitTypeKey(type: string): string {
  return `club.kitTypes.${type}`;
}

const KNOWN_CREDIT_ROLES = new Set([
  'musicians',
  'production',
  'recording',
  'technicians',
  'performance',
]);

export function creditRoleKey(role: string): string {
  return `club.himnos.creditRoles.${KNOWN_CREDIT_ROLES.has(role) ? role : 'other'}`;
}

/** Texto para el Share nativo: título, autoría y letra, sin datos internos. */
export function anthemShareText(anthem: AnthemT): string {
  const meta = [anthem.authors.join(', '), anthem.year?.toString()].filter(Boolean).join(' · ');
  const header = meta ? `${anthem.title}\n${meta}` : anthem.title;
  return anthem.lyrics ? `${header}\n\n${anthem.lyrics}` : header;
}

export function titleTotal(titles: TitleT[]): number {
  return titles.reduce((sum, title) => sum + title.years.length, 0);
}

/** Años completos de historia según el año local del instante recibido. */
export function yearsOfHistory(foundedYear: number, now: number): number {
  if (!Number.isFinite(foundedYear) || !Number.isFinite(now)) return 0;
  const currentYear = new Date(now).getFullYear();
  return Math.max(0, currentYear - foundedYear);
}

/** Número de piezas citado en la descripción del museo, si está publicado. */
export function museumPieces(text: string | null | undefined): number | null {
  const match = /(\d[\d.]*)\s*(?:piezas|obras|fondos)\b/i.exec(text ?? '');
  if (!match) return null;
  const value = Number(match[1]!.replace(/\./g, ''));
  return Number.isFinite(value) ? value : null;
}

/** Etiqueta compacta y legible de un enlace: `x.com/RCDeportivo`. */
export function linkHandle(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.hostname.replace(/^www\./, '')}${path}`;
  } catch {
    return url;
  }
}

export type FacilityFact = { value: number; suffix: string | null; label: string };

const FACILITY = /^(\d[\d.,]*)\s*(m²|m2|ha)?\s*(.*)$/;

/**
 * D-19: separa las instalaciones con cifra (superficie, campos) de las notas
 * cualitativas para poder darles jerarquía de dato, no de lista.
 */
export function trainingFacts(facilities: string[]): {
  facts: FacilityFact[];
  notes: string[];
} {
  const facts: FacilityFact[] = [];
  const notes: string[] = [];
  for (const facility of facilities) {
    const match = FACILITY.exec(facility.trim());
    const value = match ? Number(match[1]!.replace(/\./g, '').replace(',', '.')) : Number.NaN;
    if (!match || !Number.isFinite(value)) {
      notes.push(facility);
      continue;
    }
    const unit = match[2] ?? null;
    const label = match[3]!.trim().replace(/^de\s+/i, '');
    facts.push({
      value,
      suffix: unit === 'm²' ? ' m²' : unit ? ` ${unit}` : null,
      label: label || facility,
    });
  }
  return { facts, notes };
}
