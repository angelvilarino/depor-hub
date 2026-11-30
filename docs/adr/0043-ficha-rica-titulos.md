# ADR 0043 — Ficha rica de título: ruta, navegación y accesibilidad

## Estado

Aceptada — 2026-11-30. Completa la ADR 0035 (procedencia y conflictos) y la
ADR 0032 (palmarés).

## Contexto

El listado de títulos concentraba toda la información de cada edición: partido,
plantilla, goleadores, fuente y notas. Con 21 ediciones la pantalla se volvía un
muro de tarjetas y el detalle de las tres finales verificadas competía con las 18
pendientes. Además, el detalle necesitaba secciones de distinto peso (partido,
temporada, multimedia) que no todas las ediciones tienen.

## Decisión

### 1. Ruta propia y enlace explícito

- El listado deja de duplicar la ficha. Las ediciones `verified` muestran una
  tarjeta compacta que navega a `/club/titulo/[slug]`; las
  `pending_verification` muestran una tarjeta sin enlace y el aviso «Pendiente
  de verificación».
- El vínculo es explícito y estable: `TitleEdition.detailSlug` (opcional, `null`
  por defecto) apunta a `title-details/<slug>.json`. No se deriva del año ni del
  nombre de la competición.
- El contrato es aditivo: los JSON y cachés anteriores siguen validando sin
  cambiar `buster`. Al añadir `detailSlug` a `titles.json` el buster sube a
  `data-v13`.

### 2. Pantalla con hero colapsable y pestañas pegajosas

- Hero con año, competición, temporada, titular y resumen; el año se mantiene
  legible a tamaño de texto 2×.
- `SegmentedControl` pegajoso con las secciones **Resumen · Partido · Temporada ·
  Multimedia**, en ese orden.
- Solo se ofrecen secciones con contenido. Una sección vacía no aparece como
  pestaña ni deja un hueco.
- Con una sola sección el control desaparece por completo.
- Montaje perezoso: solo se monta la sección activa. Cambiar de pestaña desmonta
  la anterior (y con ella cualquier WebView).
- Con más de dos secciones el control se desplaza en horizontal para que las
  etiquetas no se trunquen con texto al 200 % o en un iPhone SE.

### 3. Contenido por sección

- **Resumen:** récords, curiosidades y citas con su fuente.
- **Partido:** marcador, goleadores, alineaciones, suplentes, árbitro, sede y
  nota (incluida la final suspendida de 1995). Los dorsales ausentes no se
  inventan.
- **Temporada:** clasificación, totales, entrenador, máximo goleador y plantilla
  cuando están publicados.
- **Multimedia:** vídeos con consentimiento, fotos con crédito y hemeroteca como
  enlace externo (ADR 0041 y 0042).

### 4. Accesibilidad y movimiento

- Objetivos táctiles de al menos 44 pt; las pestañas usan
  `accessibilityState.selected` y el control expone su rol de botón.
- Texto al 200 %: las pestañas se desplazan, las columnas envuelven y el hero no
  recorta el año.
- «Reducir movimiento» desactiva la barra compacta animada. Las cifras y bloques
  de la ficha no usan animaciones de entrada.
- Contraste AA en claro y oscuro; la miniatura del vídeo no sustituye a la
  etiqueta accesible.

## Consecuencias

- La lista se lee como un palmarés y la profundidad vive en una pantalla propia.
- Las 18 ediciones pendientes no fingen una ficha que no existe.
- El slug pasa a ser un contrato público: renombrarlo rompe enlaces y exige una
  redirección o una nueva edición, no un cambio silencioso.
