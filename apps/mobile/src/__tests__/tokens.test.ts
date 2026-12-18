import {
  anthemGradients,
  avatarPalette,
  crestGradients,
  darkColors,
  imageTokens,
  lightColors,
  roomAccents,
  sponsorPlate,
} from '@/theme/tokens';
import { contrastRatio } from '@/utils/contrast';

const AA = 4.5;

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('contraste AA (%s)', (_name, c) => {
  it.each([
    ['text/background', c.text, c.background],
    ['text/surface', c.text, c.surface],
    ['textMuted/background', c.textMuted, c.background],
    ['textMuted/surface', c.textMuted, c.surface],
    ['onPrimary/primary', c.onPrimary, c.primary],
    ['primary/surface', c.primary, c.surface],
    ['danger/surface', c.danger, c.surface],
    ['win/surface', c.win, c.surface],
    ['draw/surface', c.draw, c.surface],
    ['loss/surface', c.loss, c.surface],
    ['paper/text', c.paper.text, c.paper.background],
    ['paper/muted', c.paper.muted, c.paper.background],
    ['paper/accent', c.paper.accent, c.paper.background],
  ])('%s >= 4.5', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it.each(c.poster.stops.map((stop, index) => [`poster stop ${index + 1}`, c.poster.text, stop]))(
    '%s has readable poster text',
    (_label, fg, bg) => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
    },
  );

  // ADR 0046: el hero de la portada pinta subtítulo y aviso sobre todo el
  // degradado; el acento del icono también debe leerse en cada parada.
  it.each(
    c.poster.stops.flatMap((stop, index) => [
      [`poster muted stop ${index + 1}`, c.poster.muted, stop],
      [`poster accent stop ${index + 1}`, c.poster.accent, stop],
    ]),
  )('%s has readable hero text', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it.each(
    c.news.sourceBadges.map((badge, index) => [`news source ${index + 1}`, c.poster.text, badge]),
  )('%s has readable monogram text', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it.each(
    anthemGradients.flatMap((gradient, index) =>
      gradient.map((stop, stopIndex) => [`anthem ${index}-${stopIndex}`, imageTokens.text, stop]),
    ),
  )('%s has readable cover text', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it.each(avatarPalette.map((color, index) => [`avatar ${index + 1}`, imageTokens.text, color]))(
    '%s has readable initials',
    (_label, fg, bg) => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
    },
  );

  it.each(
    Object.entries(crestGradients).flatMap(([epoch, stops]) =>
      stops.map((stop, index) => [`crest ${epoch}-${index}`, imageTokens.text, stop]),
    ),
  )('%s has readable crest text', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  it.each([
    ['win', c.poster.outcome.winText, c.poster.outcome.winBackground],
    ['draw', c.poster.outcome.drawText, c.poster.outcome.drawBackground],
    ['loss', c.poster.outcome.lossText, c.poster.outcome.lossBackground],
  ])('poster outcome %s >= 4.5', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  // ADR 0038: los logotipos son blancos y el plato es el mismo en ambos temas.
  it.each([
    ['sponsor monogram', sponsorPlate.text, sponsorPlate.background],
    ['sponsor muted', sponsorPlate.muted, sponsorPlate.background],
  ])('%s >= 4.5', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });

  // D-12: el papel debe leerse como una superficie; el borde lo separa del
  // fondo cuando el contraste de relleno no llega.
  it('paper border is visible against paper (>= 1.3)', () => {
    expect(contrastRatio(c.paper.border, c.paper.background)).toBeGreaterThanOrEqual(1.3);
  });
});

describe('separación de superficies (D-12)', () => {
  it('el papel oscuro se separa del fondo >= 1.3:1', () => {
    expect(
      contrastRatio(darkColors.paper.background, darkColors.background),
    ).toBeGreaterThanOrEqual(1.3);
  });
});

describe('acentos de salas del museo AA (ADR 0040)', () => {
  it.each([
    ['light/white/text', roomAccents.light.white.text, roomAccents.light.white.background],
    ['light/white/icon', roomAccents.light.white.icon, roomAccents.light.white.background],
    ['light/gold/text', roomAccents.light.gold.text, roomAccents.light.gold.background],
    ['light/gold/icon', roomAccents.light.gold.icon, roomAccents.light.gold.background],
    ['light/blue/text', roomAccents.light.blue.text, roomAccents.light.blue.background],
    ['light/blue/icon', roomAccents.light.blue.icon, roomAccents.light.blue.background],
    ['dark/white/text', roomAccents.dark.white.text, roomAccents.dark.white.background],
    ['dark/white/icon', roomAccents.dark.white.icon, roomAccents.dark.white.background],
    ['dark/gold/text', roomAccents.dark.gold.text, roomAccents.dark.gold.background],
    ['dark/gold/icon', roomAccents.dark.gold.icon, roomAccents.dark.gold.background],
    ['dark/blue/text', roomAccents.dark.blue.text, roomAccents.dark.blue.background],
    ['dark/blue/icon', roomAccents.dark.blue.icon, roomAccents.dark.blue.background],
  ])('%s >= 4.5', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA);
  });
});
