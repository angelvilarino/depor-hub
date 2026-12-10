# ADR 0049 — Títulos: siete oficiales, carrusel y ficha con fotos de jugador

## Estado

Aceptada — 2026-12-09. Convive con la [ADR 0043](0043-ficha-rica-titulos.md),
que definió la ruta `/club/titulo/[slug]`, y con la
[ADR 0047](0047-rediseno-sofascore-fuentes-y-estadisticas.md), que fijó el
sistema visual oscuro, las fuentes centralizadas y la retirada de créditos de
las pantallas editoriales.

## Contexto

La pestaña de Títulos mezclaba los 21 títulos del palmarés sin distinguir los
reconocidos oficialmente por la RFEF y usaba una hoja de filtros con
competición, década y estado. La ficha rica solo existía para tres ediciones y
no mostraba la foto de cada jugador del once.

El club publica siete títulos oficiales en su página de trofeos. El resto
(Campeonato de Galicia, Segunda División, Copa Galicia, etc.) son títulos
históricos o de categoría que no deben competir visualmente con los siete
grandes.

## Decisión

### 1. Contrato aditivo

- `TitleEdition` gana `slug` estable (`titulos/<slug>`), `official`, `headline`,
  `highlights_video_id`, `lineup: TitleSquadMember[]` y `media[]`.
- `TitleSquadMember` gana `shirt_number`, `photo_url` y `photo: MediaRef`.
- `FinalMatch` gana `aggregate` para las finales a doble partido.
- `MediaKind` añade `newspaper` para las portadas del día siguiente.
- Todo es aditivo y con `default(null)`/`default([])`: Pydantic es la fuente y
  Zod el espejo regenerado con `python -m depor_hub.cli schemas`.

### 2. Siete oficiales y el resto plegado

- Los siete títulos oficiales son Liga 1999-00, Copa del Rey 1995 y 2002,
  Supercopa 1995, 2000 y 2002, y Concurso España 1912.
- La pestaña abre con el contador «7 títulos oficiales» y un carrusel de héroes
  con la foto del club, el año y el marcador de la final (global si hubo ida y
  vuelta).
- Una única `FilterBar` agrupa `Todos · Liga · Copa · Supercopa · Concurso
  España`. No hay hoja de filtros, décadas ni estados.
- El resto de ediciones vive en «Otros títulos», colapsado por defecto.

### 3. Ficha rica

- El hero usa `TitleDetail.hero` o, si falta, la primera foto de
  `TitleEdition.media`, y muestra el marcador como chips.
- Partido, sede, árbitro, entrenador y goles con minuto se leen del contrato
  existente. El resumen oficial de YouTube se reproduce con `VideoPlayer` y
  consentimiento previo; si no hay identificador, el bloque se oculta.
- La galería es horizontal (`HorizontalCarousel` + `MediaCard`) y admite fotos y
  portadas de periódico. Las imágenes de prensa siguen sin cargarse sin permiso
  explícito (ADR 0042).
- El once se pinta como lista con retrato, dorsal y nombre. Las fotos son URLs
  externas de Wikimedia Commons con autor, licencia y enlace al fichero; si no
  hay retrato verificado, se muestran las iniciales. No se inventa ninguna foto.

### 4. Créditos fuera de la ficha

- Ninguna pantalla de título muestra pies de crédito. La atribución de medios
  sigue viviendo en Ajustes › Fuentes y créditos, que recorre el contrato de
  forma recursiva (ADR 0047).

## Consecuencias

- La pestaña distingue lo oficial de lo histórico y reduce la carga visual.
- Cada edición tiene un identificador estable para que el Museo pueda enlazar
  `titulos/<slug>` sin depender de la ficha rica.
- Los retratos parciales no bloquean la ficha: el hueco se resuelve con
  iniciales y el contrato sigue admitiendo nuevas fotos verificadas.
- Los minutos en conflicto siguen en `null` (ADR 0035); no se corrigen por
  deducción.

## Verificación

- `python -m depor_hub.cli club titles` dos veces seguidas: la segunda pasada
  devuelve `changed=false`.
- `python -m depor_hub.cli club title-details` publica siete fichas.
- `pytest scripts`, `ruff`, `npm run lint`, `npm run typecheck` y `npm test` en
  verde.
- Pruebas de render: siete héroes oficiales, filtro por categoría, resto
  colapsado y caída a iniciales cuando falta el retrato.
