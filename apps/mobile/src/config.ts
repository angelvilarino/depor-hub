import Constants from 'expo-constants';

// URL base de los JSON públicos (ADR 0002). Ej.: https://<usuario>.github.io/depor-hub/v1
// Se define en apps/mobile/.env como EXPO_PUBLIC_DATA_BASE_URL (no es un secreto).
const CONFIGURED_DATA_BASE_URL = process.env.EXPO_PUBLIC_DATA_BASE_URL?.trim() ?? '';

const DATA_PORT = process.env.EXPO_PUBLIC_DATA_PORT?.trim() || '8000';

/**
 * En desarrollo `npm run mobile` levanta un servidor estático con `data/public`.
 * Usamos el host del propio Metro para que funcione igual en simulador y en un
 * móvil conectado a la misma red, sin depender de una IP fija.
 */
function localDevDataBaseUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:${DATA_PORT}/v1`;
  return `http://localhost:${DATA_PORT}/v1`;
}

export const DATA_BASE_URL = CONFIGURED_DATA_BASE_URL || (__DEV__ ? localDevDataBaseUrl() : '');

// Proxy de solo lectura para el marcador en directo (Hito 4). Vacío = sin directo:
// la app usa solo los datos estáticos. El token vive en el Worker, nunca aquí.
export const LIVE_BASE_URL = process.env.EXPO_PUBLIC_LIVE_BASE_URL?.trim() ?? '';

/** Solo para diagnóstico: indica de dónde salen los datos. */
export const USING_LOCAL_DATA = !CONFIGURED_DATA_BASE_URL && __DEV__;

/**
 * Resuelve una ruta relativa del contrato contra la base de datos. Se usa para
 * las imágenes locales del club y para las miniaturas propias de la portada.
 * Nunca se guardan URLs externas en esos campos: si llega una absoluta (datos
 * antiguos), se respeta para no romper la caché.
 */
export function dataImageUrl(path: string | null | undefined): string | null {
  const value = path?.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  if (!DATA_BASE_URL) return null;
  return `${DATA_BASE_URL.replace(/\/$/, '')}/${value.replace(/^\//, '')}`;
}

/** Alias histórico del contrato Club; comparte resolución con las miniaturas. */
export const clubImageUrl = dataImageUrl;

// Escudos de los equipos (ADR 0006): se cargan desde la URL de la API, nunca se almacenan en el repo.
// Ponlo a false para volver a monogramas sin tocar nada más.
export const SHOW_TEAM_CREST = true;

// Brand use was explicitly requested; keep it separate from the app icon and splash.
export const SHOW_CLUB_CREST_AS_BRAND = true;

// Rival player photos/stats are intentionally omitted until a reliable free source is chosen.
export const SHOW_RIVAL_PHOTOS = false;

// ADR 0038: logotipos y fotos oficiales enlazados desde el CDN del club.
// Si se desactivan, la UI cae a monogramas/iniciales sin tocar los datos.
export const SHOW_SPONSOR_LOGOS = true;
export const SHOW_BOARD_PHOTOS = true;

// ADR 0042: las imágenes de hemeroteca (prensa) no se muestran por defecto.
// La ficha enlaza la fuente y enseña el crédito; solo con `true` se carga la
// imagen remota del medio.
export const SHOW_PRESS_IMAGES = false;
