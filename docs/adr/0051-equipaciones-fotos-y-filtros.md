# ADR 0051 — Equipaciones: fotos reales verificadas y filtros por tipo y década

## Estado

Aceptada — 2026-12-12. Convive con la identidad Cartel + Prensa (ADR 0019), el
rediseño Sofascore (ADR 0047) y la retirada de créditos visibles en pantalla
(ADR 0047, sección de fuentes). La petición citaba la ADR 0037, pero ese número
ya está asignado a «Himnos: reproductor, letra sincronizada y atribución»; el
siguiente libre era 0051.

## Contexto

La sección de Equipaciones cubría las 42 temporadas y las 44 equipaciones, pero
solo tres tenían foto real (1987-88 y 1999-00 de Wikimedia Commons, y la local
2026-27 de Deportienda). El resto eran ilustraciones SVG de respaldo. La
interfaz seguía usando tarjetas pequeñas de 78×98, un único filtro de tipo y un
selector de décadas que solo hacía scroll, sin encabezados fijos ni visor de
foto. Además, la cobertura publicada decía «crédito visible» cuando el rediseño
de la ADR 0047 ya había retirado los créditos de las pantallas.

## Decisión

### 1. Fotos reales, una por equipación, sin inventar

- Se busca una foto real para cada una de las 44 equipaciones en Wikimedia
  Commons, tiendas especializadas, museos de camisetas, coleccionistas y prensa.
  Cada candidata se guarda en `data/manual/kits_photos.yml` con `season`, `type`,
  `url`, `author`, `credit`, `source_url`, `license` y `status`.
- Las candidatas se comprueban con `python -m depor_hub.cli club probe-media`,
  ahora también para `kits_photos.yml` (`--kits-photos`). La comprobación hace
  HEAD y un GET mínimo, exige MIME de imagen y unas proporciones razonables.
  Solo las que pasan se copian a `Kit.media` de `club.yml` con `status:
verified`, dimensiones y `verified_at`. Las que fallan o no existen se quedan
  como `missing`.
- No se asigna ninguna foto dudosa por suposición. Las temporadas 1986-87,
  1988-89, 1989-90, 1990-91 y 1991-92 no tienen todavía una foto fiable y
  conservan su ilustración SVG etiquetada.
- Las imágenes externas se enlazan en caliente; no se añaden binarios al
  repositorio. Los derechos reservados se documentan como tales y el enlace
  original queda en `source_url`.

Resultado: **39 de 44 equipaciones con foto verificada** y **5 ilustraciones**.
Origen de las 39: 29 de OldFootballShirts.com, 5 de Footy Headlines, 2 de
Classic Football Shirts, 2 de Wikimedia Commons (CC0) y 1 de Deportienda (club
oficial).

### 2. Interfaz de tarjetas grandes

- Cada equipación se presenta en una tarjeta grande con la foto sobre fondo
  limpio y `contentFit="contain"`, para que la camiseta no se recorte. Debajo
  van tipo, fabricante, patrocinadores, colores y descripción.
- Los encabezados de década son fijos (`stickySectionHeadersEnabled`) y la lista
  sigue yendo de la temporada más reciente a la más antigua.
- Dos `FilterBar` reutilizables: una por tipo de equipación y otra por década.
  Ambas mantienen «Todo» siempre visible, permiten apagar el chip activo
  volviendo a pulsarlo, muestran «Limpiar» cuando hay filtro y usan objetivos de
  44 pt. El scroll horizontal incorpora un degradado de borde para indicar que
  hay más chips sin recortarlos. Si una combinación no devuelve equipaciones, el
  estado vacío conserva las dos barras para poder deshacer el filtro.
- Tocar una foto abre un visor modal a pantalla completa con cierre de 44 pt y
  animación desactivada si el sistema pide reducir movimiento. Las
  ilustraciones no abren el visor de foto.
- No se pinta ningún crédito ni insignia de confianza por tarjeta. La autoría,
  licencia y enlace siguen en el JSON y se consultan en **Ajustes → Fuentes y
  créditos**, que recoge las fotos de equipaciones automáticamente.

### 3. Contrato y cobertura

- No hay campos nuevos: `Kit.media` ya existía y admite `status`, dimensiones,
  autoría, licencia y `source_url`. Pydantic, JSON Schema y Zod no cambian.
- `docs/kits_coverage.md` se regenera con `python -m depor_hub.cli club` y pasa a
  distinguir «Fotos verificadas» de «Ilustraciones de respaldo SVG».
- Un test de Python comprueba que cada foto aplicada a `club.yml` tiene su
  entrada trazable y verificada en `kits_photos.yml`, y que las equipaciones sin
  foto están marcadas como `missing`.

## Consecuencias

- La sección de Equipaciones enseña por fin la camiseta real en casi todas las
  temporadas, con una lectura mucho más rápida y visual.
- `club_images.yml` separa las **15 fuentes descargables** (14 escudos y la foto
  2026-27) de las **43 ilustraciones SVG generadas**. Las ilustraciones ya no se
  declaran como URL remota, así que `club probe-media` las cuenta como locales en
  vez de rotas. Las fotos del once de los títulos usan la URL directa de
  `thumb.wikimedia.org` o `upload.wikimedia.org`, sin pasar por
  `Special:FilePath`, y dejan de aparecer bloqueadas por `robots.txt`.
- La cobertura es honesta: las cinco temporadas sin foto fiable se ven como
  ilustración etiquetada y aparecen en el informe, sin promesas falsas.
- El mantenimiento futuro consiste en añadir una entrada a `kits_photos.yml`,
  pasar `probe-media` y aplicar la foto; no hace falta tocar el contrato.
- El filtro por década y el de tipo comparten comportamiento y tokens con el
  resto de la app, incluido el degradado de borde del carrusel de chips.

## Alternativas descartadas

- **Copiar las fotos al repositorio.** Se descarta: el proyecto solo enlaza
  imágenes externas para no acumular binarios ni derechos.
- **Rellenar las cinco temporadas antiguas con la primera foto parecida.** Se
  descarta: confundiría temporadas y patrocinadores. Es preferible una
  ilustración declarada.
- **Mantener el selector de décadas como salto de scroll.** Se descarta porque
  no se puede desactivar ni combinar con el filtro de tipo; la `FilterBar`
  compartida ya resuelve ambos comportamientos.
- **Crédito por tarjeta.** Se descarta por la decisión de la ADR 0047: el crédito
  vive en el JSON y en la pantalla central de Fuentes y créditos.

## Verificación

- `pytest scripts/tests` (**322 passed**) y `ruff check scripts` en verde.
- `python -m depor_hub.cli club` idempotente (`changed=false` en la segunda
  pasada), `validate` (11 JSON + 36 fichas/detalles + 28 jugadores) y `schemas`
  sin diferencias.
- `club probe-media`: **202 medios**, **159 OK**, **43 locales**, **0 rotos**,
  **0 bloqueados** y **0 ausentes**. Las 43 ilustraciones se reconocen como
  locales y las fotos de Wikimedia ya usan URL directa.
- `npm run lint`, `npm run typecheck` y la suite móvil (**60 suites / 551
  pruebas**) en verde, con pruebas nuevas de filtro por tipo/década, alternancia
  del chip activo, visor de foto, caída de la foto al SVG local y paridad de
  `kits_photos.yml`.
- Capturas de Inicio, Club, Ajustes, Equipaciones y Fuentes y créditos en
  `docs/capturas/`.
