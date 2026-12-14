# ADR 0050 — Museo: sala de trofeos y galería

## Estado

Aceptada — 2026-12-10. Convive con la identidad Cartel + Prensa (ADR 0019), el
museo visual de la ADR 0040 y el rediseño Sofascore (ADR 0047). La petición
citaba la ADR 0037, pero ese número ya está asignado a «Himnos: reproductor,
letra sincronizada y atribución»; el siguiente libre es 0050.

## Contexto

El Museo presentaba los trofeos como tarjetas pequeñas dentro de un carrusel de
texto y derivaba las ediciones de `titles.json`. La portada del museo, las salas
y la galería no compartían el lenguaje visual de las tarjetas grandes de Inicio y
Club. Además, la foto de la edición del Concurso España de 1912 era una imagen
de equipo y no mostraba el trofeo que la RFEF entregó al club el 8 de abril de 2023.

## Decisión

### 1. Sala de trofeos sin duplicar datos

- La sala reutiliza `titles.json` y el filtro ya existente
  `Museum.trophyEditions`; **no** se copian fotos, nombres ni años a `club.json`.
  Así se mantiene una única fuente para el palmarés y para la ficha rica.
- Las siete ediciones oficiales se muestran en un carrusel de `HeroCard` de
  280 pt, con foto a sangre, año, competición y titular. Un toque abre
  `/club/titulo/[slug]` mediante `detailSlug`; si una edición no tuviera ficha,
  conserva el enlace anterior a `/club/titulos` con competición y año.
- Si una edición no tiene foto verificada, se pinta una ilustración neutra
  (degradado del cartel, icono de trofeo y año). Nunca queda un hueco ni se
  inventa una URL.

### 2. Foto de los siete trofeos y Concurso España

- La edición `concurso-espana-1912` de `titles.yml` y su ficha rica usan una
  foto de la RFEF con los siete trofeos durante la entrega del Concurso España.
  Se enlaza en caliente, sin binarios en el repositorio, con `credit: © RFEF`,
  licencia editorial explícita (sin reutilización) y `source_url` a la noticia
  oficial. El texto documenta la entrega del **8 de abril de 2023**.
- La foto **no** se copia a `Museum.media`: el museo sigue leyendo el palmarés
  de `titles.json` y no duplica datos de títulos (ADR 0040). Antes la edición
  mostraba una foto de equipo que no enseñaba el trofeo.

### 3. Galería y jerarquía

- El orden del museo pasa a ser: portada → colección y servicios → **sala de
  trofeos** → **galería** → salas → piezas → datos prácticos → visitas y
  enlaces. La galería usa `ImageCarousel`, con modal a pantalla completa, swipe,
  contador `n/N` y cierre de 44 pt.
- Se usa el `SectionHeader` compartido y se retira de la pantalla el chrome de
  confianza (`ConfidenceBadge`, `MediaCredit`) que ya no pinta nada. La ficha
  de una pieza conserva un único enlace «Ver fuente oficial» cuando el JSON
  trae `sourceUrl`; la procedencia y el crédito siguen intactos en los JSON y
  se consultan en **Ajustes → Fuentes y créditos**.
- El movimiento de entrada y de pulsación lo aportan `HeroCard`/`MediaCard` y
  respeta `useReducedMotion`. Los controles mantienen 44 pt y el contraste AA.

### 4. Contrato y reglas de imagen

- No hay campos nuevos: `Museum.media`, `Museum.trophyEditions`,
  `TitleEdition.media` y `TitleEdition.detailSlug` ya existían. Pydantic, JSON
  Schema y Zod no cambian; `default(null)`/`default([])` siguen protegiendo
  cachés anteriores.
- No se añaden binarios. Las fotos son URLs externas con autor, crédito,
  licencia y enlace; la lista de **Fuentes y créditos** las recoge
  automáticamente al recorrer `credit`/`author`/`license`/`sourceUrl`.

## Consecuencias

- El museo se lee como una sala de trofeos: foto grande, nombre y año, con la
  ficha completa a un toque.
- El Concurso España deja de mostrar una foto que no era su trofeo y explica la
  entrega de la RFEF.
- Se mantiene la regla de no duplicar el palmarés: cualquier cambio en
  `titles.yml` se refleja en Museo sin tocar `club.yml`.
- Riesgo asumido: la foto de la RFEF se enlaza en caliente con uso editorial y
  crédito, sin afirmar permiso de reutilización. Es el mismo criterio que las
  fotos oficiales del club (ADR 0039) y queda registrado aquí.

## Verificación

- `npm run lint`, `npm run typecheck` y `npm test` (60 suites, 551 pruebas).
- `pytest scripts/tests/test_club.py` (31 pruebas), `ruff check scripts` y
  `python -m depor_hub.cli validate`.
- `python -m depor_hub.cli schemas` sin diferencias en `packages/schemas`.
- Pruebas de Museo: los siete trofeos navegan a `/club/titulo/[slug]`, se
  muestra el contador de siete títulos y una edición sin foto cae a la
  ilustración neutra.
