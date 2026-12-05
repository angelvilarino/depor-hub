# ADR 0047 — Rediseño Sofascore, fuentes centralizadas y refresco de estadísticas

## Estado

Aceptada — 2026-12-05. Convive con el sistema Cartel de la ADR 0019 y con la
portada del Club de la ADR 0046. La petición citaba la ADR 0037, pero ese número
ya está asignado a «Himnos: reproductor, letra sincronizada y atribución»; el
siguiente libre es 0047.

## Contexto

La app mezclaba dos lenguajes visuales: el cartel azul de la identidad y
superficies heredadas con mucho texto auxiliar. Los créditos de imagen, la
confianza y la fuente ocupaban espacio en cada ficha, a la vez que no existía un
único lugar donde consultar licencias y enlaces. El filtro de Equipaciones
tampoco se podía desactivar: volver a pulsar el chip activo lo dejaba fijo.

En datos, `fixtures.json` se refresca con `ingest`, pero `depor_matches`,
`careerTotals` y la temporada actual solo cambian con `enrich --apply`, que no
estaba automatizado. El resultado era una plantilla con estadísticas congeladas
y una app que podía seguir enseñando una caché de fixtures anterior al último
partido.

## Decisión

### 1. Sistema visual oscuro y tarjetas grandes

- Se añade `src/components/ui` con `HeroCard`, `MediaCard`, `StatPill`,
  `SectionHeader`, `HorizontalCarousel`, `FilterBar` y `PhotoImage`.
- Las tarjetas usan imagen a sangre, degradado y texto encima; las listas usan
  superficies `colors.surface` con borde hairline y radios existentes.
- El movimiento es corto y funcional: fundido/escala de entrada y escala al
  pulsar. `useReducedMotion` desactiva entrada, transición de imagen y escala.
- No se añaden dependencias: `expo-image`, `expo-linear-gradient` y Reanimated ya
  estaban en el proyecto.

### 2. FilterBar

Una sola fila con «Todo» fijo a la izquierda, chips desplazables y «Limpiar» a
la derecha. Un chip activo se puede volver a pulsar para desactivarlo; «Todo» y
«Limpiar» devuelven el estado sin filtro. Todos los objetivos miden al menos
44 pt. Equipaciones pasa a usarlo y corrige el bug de los tipos de equipación.

### 3. Créditos fuera de las fichas, fuentes en Ajustes

- `MediaCredit`, `ConfidenceBadge` y `ProvenanceLine` dejan de pintar nada. La
  procedencia, la confianza y el crédito siguen intactos en los JSON.
- Se retiran de la ficha de jugador las líneas de autoría, licencia y enlace de
  la foto, y del rival el texto de confianza y el subtítulo «Fuente: …».
- Ajustes incorpora **Fuentes y créditos**, agrupada por partidos, plantilla,
  noticias, club, historia, imágenes, tiempo y escudos. Cada grupo declara
  fuente, licencia o condición y enlace.
- La lista de imágenes se genera en ejecución desde los documentos ya
  descargados (`club`, `news`, `squad`, `titles`, `rivalries`): recorre
  `credit`, `author`, `license`, `licenseUrl` y `sourceUrl`, y deduplica por
  autor + ficha original.
- Las pantallas con fotos de terceros muestran un icono «i» discreto de 44 pt
  que abre la sección de imágenes. El engranaje de Ajustes conserva su sitio.

### 4. Estadísticas de jugador automatizadas

- Nuevo `python -m depor_hub.cli enrich --only-matches`.
- Solo actualiza `career`, `career_totals` y `depor_matches`; no vuelve a pedir
  fotos, redes ni datos biográficos.
- Reutiliza la resolución por fecha de nacimiento y el cliente educado con
  caché y 1 s por host. Conserva los escudos ya resueltos y, si BDFutbol falla
  para un jugador, mantiene el historial anterior en vez de vaciarlo.
- La segunda pasada idéntica produce `changed=false` porque el hash ignora las
  marcas volátiles (`updatedAt`, `capturedAt`, `generatedAt`).

### 5. Workflow `squad-stats.yml`

- Cron semanal (lunes 08:00 UTC), `workflow_dispatch` y disparo tras una pasada
  correcta de `Data refresh` si hay un partido terminado en las últimas 36 h.
- Grupo `main-write`, `validate` antes del commit, rebase con reintentos y
  despliegue mediante el workflow reutilizable `publish.yml`.
- Caché de `data/raw/enrich` para no repetir descargas de BDFutbol.

### 6. Frescura en la app

- `fixtures.json` caduca a los 60 s y se comprueba al volver a primer plano y al
  recuperar conexión. Inicio y Calendario mantienen su pull-to-refresh.
- La caché persistida sigue sirviendo para arrancar sin red, pero no impide una
  comprobación posterior.

## Consecuencias

- Menos ruido en las fichas y un único lugar auditable para licencias.
- Las estadísticas dejan de depender de una ejecución manual; el workflow es
  barato y conserva datos cuando la fuente falla.
- El rediseño es incremental: los componentes nuevos conviven con
  `DesignSystem` y las pantallas se migran sin cambiar el contrato.
- Riesgo asumido: ocultar la confianza en la ficha reduce la señal visual de
  calidad; se compensa con la sección de fuentes y con `status.json`.

## Verificación

- `pytest scripts/tests/test_enrich.py`: idempotencia, actualización de partidos
  y conservación ante fallo de BDFutbol.
- `npm test`: FilterBar (toggle y limpiar), créditos automáticos, y suites de
  Club/Jugador actualizadas a la ausencia de créditos visibles.
- `ruff`, `npm run lint`, `npm run typecheck`, `npm test` y
  `python -m depor_hub.cli validate`.
