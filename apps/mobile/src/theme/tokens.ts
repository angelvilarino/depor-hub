// Tokens de compatibilidad general y del sistema visual Cartel + Prensa.
export type PosterTokens = {
  stops: readonly [string, string, string];
  text: string;
  muted: string;
  accent: string;
  outcome: {
    winBackground: string;
    winText: string;
    drawBackground: string;
    drawText: string;
    lossBackground: string;
    lossText: string;
  };
};

export type PaperTokens = {
  background: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
};

export type NewsTokens = { sourceBadges: readonly string[] };

export type ColorTokens = {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  border: string;
  danger: string;
  win: string;
  draw: string;
  loss: string;
  onImage: string;
  rating: string;
  poster: PosterTokens;
  paper: PaperTokens;
  news: NewsTokens;
};

export const lightColors: ColorTokens = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  text: '#0B1B2B',
  textMuted: '#4A5B6C',
  primary: '#00478F',
  onPrimary: '#FFFFFF',
  border: '#D5DDE6',
  danger: '#B3261E',
  win: '#0B6B4F',
  draw: '#8A5A00',
  loss: '#B3261E',
  onImage: '#FFFFFF',
  rating: '#C5A13B',
  poster: {
    stops: ['#003D75', '#00478F', '#075FA3'],
    text: '#FFFFFF',
    muted: '#E3EFFB',
    accent: '#FFD166',
    outcome: {
      winBackground: '#C7F2DD',
      winText: '#07513C',
      drawBackground: '#FFF0BD',
      drawText: '#654A00',
      lossBackground: '#FFDAD7',
      lossText: '#7A1F1A',
    },
  },
  paper: {
    background: '#FFF9ED',
    text: '#18324B',
    muted: '#526273',
    border: '#D8D0C1',
    accent: '#00478F',
  },
  news: { sourceBadges: ['#003D75', '#00478F', '#075FA3', '#123A63', '#2E4263'] },
};

export const darkColors: ColorTokens = {
  background: '#0B1220',
  surface: '#121C2E',
  text: '#EAF0F7',
  textMuted: '#A7B4C4',
  primary: '#6FA8F5',
  onPrimary: '#0B1220',
  border: '#263449',
  danger: '#F2B8B5',
  win: '#5FD3A6',
  draw: '#F2C14E',
  loss: '#F2B8B5',
  onImage: '#FFFFFF',
  rating: '#F4C542',
  poster: {
    stops: ['#003D75', '#00478F', '#075FA3'],
    text: '#FFFFFF',
    muted: '#E3EFFB',
    accent: '#FFD166',
    outcome: {
      winBackground: '#C7F2DD',
      winText: '#07513C',
      drawBackground: '#FFF0BD',
      drawText: '#654A00',
      lossBackground: '#FFDAD7',
      lossText: '#7A1F1A',
    },
  },
  paper: {
    // D-12: el papel oscuro necesita separarse del fondo (1,35:1) para no
    // desaparecer como bloque editorial.
    background: '#202D42',
    text: '#F1F5F9',
    muted: '#B7C4D2',
    border: '#394555',
    accent: '#9FC8FF',
  },
  news: { sourceBadges: ['#003D75', '#00478F', '#075FA3', '#123A63', '#2E4263'] },
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
// Paleta de equipaciones y avatares: son colores de dominio, no de interfaz.
export const kitColors = {
  white: '#F8FAFC',
  blue: '#0876BD',
  navy: '#102A43',
  black: '#111827',
  red: '#C62828',
  yellow: '#F4C542',
  orange: '#F97316',
  gray: '#9CA3AF',
  green: '#16804A',
  purple: '#7047A3',
  maroon: '#7F1D35',
  pink: '#DB2777',
  gold: '#C5A13B',
  lightBlue: '#66B8E8',
  teal: '#0F9E9A',
  outline: '#475569',
} as const;
export const avatarPalette = [
  '#00478F',
  '#0B6B4F',
  '#7B3F98',
  '#9A3412',
  '#1F5F8B',
  '#8A2B4A',
] as const;
// D-17: colores de marca de los canales oficiales. Son colores de dominio,
// no de interfaz; viven aquí para no repetir hexadecimales en las pantallas.
export const socialColors = {
  x: '#0F1419',
  instagram: '#E4405F',
  tiktok: '#010101',
  youtube: '#FF0000',
  facebook: '#1877F2',
  twitch: '#9146FF',
  whatsapp: '#25D366',
} as const;
export type SocialColor = keyof typeof socialColors;
export const imageTokens = {
  text: '#FFFFFF',
  muted: '#F1F5F9',
  scrim: 'rgba(0,0,0,0.5)',
  backdrop: 'rgba(0,0,0,0.94)',
  veil: 'rgba(255,255,255,0.16)',
  heroFrom: 'rgba(4,19,36,0.14)',
  heroTo: 'rgba(4,19,36,0.92)',
  videoBackground: '#000000',
} as const;
// ADR 0045: el cartel de rivalidades oscurece el color del rival y usa un plato
// blanco fijo para que los escudos no pierdan contraste en ningún tema.
export const rivalryTokens = {
  deep: '#041324',
  crestPlate: '#FFFFFF',
  crestPlateText: '#0B1B2B',
  heroImageOpacity: 0.55,
} as const;
// Portadas de himno: degradados oscuros y estables por id. Todos los extremos
// se comprueban con texto blanco en `tokens.test.ts` (AA ≥ 4,5).
export const anthemGradients = [
  ['#003D75', '#00478F', '#075FA3'],
  ['#0B3D2E', '#0B6B4F', '#16804A'],
  ['#3A1030', '#6B1F4E', '#8E2C63'],
  ['#3B1B08', '#7A3A12', '#A8561B'],
  ['#1B1F3B', '#2E3566', '#454F91'],
  ['#2A0F1A', '#5E1B2E', '#8A2B4A'],
] as const;
export type AnthemGradient = (typeof anthemGradients)[number];
// Escudo: cada época tiene su degradado. Se usa como acento en la ficha; el
// texto blanco se valida en `tokens.test.ts`.
export const crestGradients = {
  origins: ['#2A1B12', '#5C3A24', '#8A5A35'],
  monogram: ['#08233D', '#0D3A63', '#155A8A'],
  republic: ['#3A0E16', '#6B1F2B', '#932E3C'],
  postwar: ['#2C2408', '#6B550F', '#806417'],
  classic: ['#082A4C', '#0B4C7A', '#1273A6'],
  modern: ['#1C1030', '#3A1F5E', '#5A2E8C'],
  current: ['#041324', '#07335C', '#0B5A8F'],
} as const;
export type CrestGradient = (typeof crestGradients)[keyof typeof crestGradients];
// ADR 0038: los 19 logotipos oficiales son blancos. El plato debe ser oscuro
// y neutro en ambos temas para no recolorear la marca ni perder contraste.
export const sponsorPlate = {
  background: '#1B2430',
  text: '#FFFFFF',
  muted: '#C9D4E0',
  border: 'rgba(255,255,255,0.18)',
} as const;
// ADR 0040: acentos de salas del museo (Blanca, Dorada, Azul) con contraste AA >= 4,5:1
// en claro y oscuro, verificados en `tokens.test.ts`.
export type RoomAccentToken = {
  background: string;
  border: string;
  text: string;
  icon: string;
};
export const roomAccents: Record<
  'light' | 'dark',
  Record<'white' | 'gold' | 'blue', RoomAccentToken>
> = {
  light: {
    white: { background: '#F1F5F9', border: '#CBD5E1', text: '#0F172A', icon: '#1E3A5F' },
    gold: { background: '#FEF7E0', border: '#D9A429', text: '#5C3D00', icon: '#7A5200' },
    blue: { background: '#E6F0FA', border: '#7EB0E6', text: '#00366E', icon: '#00478F' },
  },
  dark: {
    white: { background: '#1E293B', border: '#475569', text: '#F8FAFC', icon: '#CBD5E1' },
    gold: { background: '#2E230B', border: '#8A6512', text: '#FDE68A', icon: '#F4C542' },
    blue: { background: '#0F2544', border: '#2D5A9E', text: '#DBEAFE', icon: '#93C5FD' },
  },
};
export const radius = { sm: 8, md: 12, lg: 20, poster: 24, pill: 999 } as const;
export const minTouch = 44;
export const elevation = { paper: 1, poster: 4 } as const;
export const motion = { fast: 160, standard: 220, slow: 280, stagger: 60 } as const;
export const typography = {
  display: 'DeporDisplay',
  headline: 'DeporHeadline',
  body: 'DeporBody',
  numeric: 'DeporDisplay',
  displayMaxFontSizeMultiplier: 1.5,
} as const;
// D-04: escala única (8 pasos) con interlineado incluido. Migración por
// pantallas; los literales restantes se sustituyen por estos estilos.
export const text = {
  caption: { fontSize: 12, lineHeight: 16 },
  body: { fontSize: 14, lineHeight: 20 },
  bodyLarge: { fontSize: 16, lineHeight: 22 },
  subtitle: { fontSize: 18, lineHeight: 24 },
  title: { fontSize: 20, lineHeight: 26 },
  heading: { fontSize: 23, lineHeight: 29 },
  display: { fontSize: 32, lineHeight: 38 },
  hero: { fontSize: 40, lineHeight: 44 },
  numeral: { fontSize: 64, lineHeight: 66 },
} as const;
