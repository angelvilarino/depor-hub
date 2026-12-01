# ADR 0045 — Rivalidades: contrato ampliado y pantalla de cartel

## Estado

Aceptada — 2026-12-01. Amplía la ADR 0032 (club, títulos y rivalidades) y
convive con la ADR 0019 (sistema Cartel).

## Contexto

La pestaña de rivalidades era una lista vertical con el balance y los cruces:
útil, pero plana frente al peso histórico del derbi. El contrato solo publicaba
el balance y los enfrentamientos, sin identidad visual del rival, agregados por
década ni contenido editorial. Además, la pantalla se renderizaba dentro del
`ScrollView` de `Screen`, lo que impedía una cabecera pegajosa y el parallax sin
anidar desplazamientos.

## Decisión

### 1. Contrato aditivo, sin romper JSON ni cachés

`RivalryDetail` gana, siempre con `default(null)` o `default([])`:

- `team`: nombre, nombre corto, escudo, colores con procedencia y estadio.
- `headToHead.byDecade`: partidos, victorias, empates, derrotas y goles por
  década.
- `headToHead.biggestWin` y `biggestDefeat`: marcador, fecha, rival y enlace.
- `iconicMatches[].video`: `MediaRef` opcional.
- `topScorers`, `sharedPeople`, `facts` y `media`, cada uno con `status` y
  `provenance`.

El espejo Zod y el JSON Schema se actualizan a la vez. `buster` sube a
`data-v14`. El pipeline rellena `byDecade`, los extremos y los cruces a partir
de las filas de `vs.php` **ya parseadas**: no hay peticiones nuevas ni scraping
extra. Empate en mayor victoria o derrota: se publica la más reciente y se deja
constancia aquí.

### 2. Orden y jerarquía de la pantalla

De arriba abajo:

1. Carrusel horizontal pegajoso de escudos, con los derbis primero (Celta y
   Racing de Ferrol) y el resto por partidos documentados.
2. Cartel del rival: degradado derivado de su color verificado (o el azul del
   club si no hay color), ambos escudos, contadores animados y barra G/E/P.
3. Barras por década y mayor victoria/derrota.
4. Carrusel de partidos míticos con hoja de detalle accesible.
5. Últimos cinco cruces.
6. Goleadores históricos.
7. Personas que vistieron ambos escudos.
8. «Sabías que…».
9. Galería con autor, licencia y enlace a Commons.
10. Pie con fuentes, fecha y aviso de proyecto no oficial.

La línea de tiempo vertical desaparece por completo.

### 3. Identidad visual y contraste

- Se reutiliza el sistema Cartel (`PosterCard`, `PaperCard`, Barlow Condensed,
  Source Serif 4 e Inter) y los tokens de claro/oscuro.
- El color del rival se oscurece con `darkenHex` hasta que el texto blanco
  alcanza AA (≥ 4,5) incluso para el blanco puro. Un test recorre blanco,
  amarillo, azul claro, rojo y verde.
- El escudo se apoya en un plato blanco fijo para no perder contraste en ningún
  tema. Si no hay escudo fiable se dibuja un monograma; no se deduce del color.
- No se deduce ningún color del escudo: sin hex verificado, el rival usa el
  degradado neutro del club.

### 4. Movimiento y accesibilidad

- Con «Reducir movimiento» se desactivan el parallax, el crossfade y el
  deslizamiento; los contadores se quedan en su valor final.
- Objetivos táctiles de al menos 44 pt; `accessibilityState.selected` en el
  carrusel, `accessibilityLabel` en barras y tarjetas, y hoja de detalle con
  cierre de 44 pt y `onAccessibilityEscape`.
- Texto al 200 % sin truncar etiquetas críticas.

### 5. Veracidad y estados

- Se publica lo que tiene fuente, aunque sea una sola, con badge
  `pending_verification`; lo dudoso va a `rivalries.proposed.yml` y no se
  muestra.
- Nada de marcadores, fechas, goleadores, colores, vídeos ni fotos inventados.
- Estados completos: carga con esqueleto, vacío por bloque, error con reintento
  y aviso de datos obsoletos o sin conexión con `FreshnessBanner`.

## Consecuencias

- La rivalidad se lee como un cartel y se compara como una ficha estadística.
- El contrato crece sin obligar a republicar los JSON anteriores.
- Los bloques sin datos simplemente no se pintan; no hay huecos ni placeholders
  falsos.
