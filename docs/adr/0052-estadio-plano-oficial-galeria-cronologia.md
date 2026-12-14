# ADR 0052 — Estadio: plano oficial, galería grande y cronología visual

## Estado

Aceptada — 2026-12-13. Sustituye la ilustración esquemática de gradas de la ADR
0039 y convive con la retirada de créditos visibles de la ADR 0047. Mantiene el
aforo único de **32.490** de la ADR 0034 y no añade cifras por sector.

## Contexto

La sección de Estadio seguía enseñando un plano SVG dibujado a mano con ocho
rectángulos y chips que abrían una hoja por grada. Era honesto, pero no se
parecía al recinto y obligaba a mantener una geometría inventada. El club sí
publica un plano de sectores real, con la leyenda integrada, en su CDN; el resto
de la ficha ya tenía 13 fotos verificadas (7 del club y 6 de Wikimedia Commons),
capacidad contrastada, servicios oficiales y una cronología de 1944, 1982 y 1998.

La petición pedía además una galería grande con visor a pantalla completa,
fotos históricas en la cronología y accesos de mapa prominentes. Todo sin
introducir binarios en el repositorio ni créditos en pantalla.

## Decisión

### 1. Un plano oficial, no una ilustración

- Se retira por completo `StadiumPlan`, `PLAN_ZONES`, los chips de grada y la
  hoja `DetailSheet`.
- El plano pasa a ser una imagen oficial enlazada en caliente desde el CDN del
  club (`scdn.ovixia.app`), con la leyenda de zonas hospitality incluida en la
  propia imagen. No se recorta ni se redibuja.
- Se muestra a ancho completo, con `contentFit="contain"`, zoom por pellizco
  (hasta 3×), doble toque para ampliar o volver y desplazamiento con dos dedos
  para no competir con el scroll vertical. Con «reducir movimiento» activo, los
  cambios de escala son instantáneos.
- Si la URL falla, el hueco lo ocupa un marcador explícito («No se ha podido
  cargar el plano oficial»). No se sustituye por una ilustración inventada.
- Los ocho nombres de grada publicados se mantienen como texto accesible bajo el
  plano, sin prometer asientos, aforo por zona ni interactividad que la imagen no
  tenga.

### 2. Procedencia en el contrato, no en la pantalla

- `Stadium.plan` es un `MediaRef` opcional y aditivo (`default null`) con `url`,
  `caption`, `credit`, `license`, `source_url`, `status` y `verified_at`.
  `plan_url` se conserva como alias heredado.
- Pydantic sigue siendo la fuente; el JSON Schema se regenera con
  `python -m depor_hub.cli schemas` y el espejo Zod se actualiza a mano.
- La ficha no pinta ningún crédito, enlace de fuente ni insignia de confianza.
  La autoría y el enlace original se consultan en **Ajustes → Fuentes y
  créditos**, que recoge el plano automáticamente al recorrer los JSON.

### 3. Portada, galería y cronología

- La cabecera usa `HeroCard` con la foto destacada del estadio, el degradado
  editorial y las cifras de aforo e inauguración.
- Dos botones nativos y visibles: **Abrir en el mapa** y **Cómo llegar**. El
  segundo usa `directionsUrl` (Apple Maps en iOS, `google.navigation:` en
  Android) y cae a la ruta web de Google Maps.
- La galería usa `ImageCarousel` a 240 pt de alto con las 13 fotos verificadas,
  contador, puntos y visor modal. El visor admite flechas, contador, cierre de
  44 pt y ahora también deslizamiento horizontal.
- La cronología es visual: año, título, detalle y, cuando existe una foto
  histórica inequívoca, su miniatura. La placa conmemorativa acompaña a 1944 y
  el monumento del Mundial acompaña a 1982; 1998 no tiene foto propia y no se
  reutiliza otra como si lo fuera.
- Los filtros de galería mantienen el comportamiento de `FilterBar`: «Todas»
  siempre visible, chip activo que se apaga al volver a pulsarlo y objetivos de
  44 pt.

## Consecuencias

- La ficha se parece al estadio real y deja de mantener una geometría paralela.
- El plano oficial disponible es el de sectores/hospitality del club; se declara
  como tal en el pie y no se presenta como un plano de asientos numerados.
- El contrato crece con un campo aditivo; los documentos antiguos siguen
  validando porque `plan` tiene `default null`.
- Las fotos siguen sin copiarse al repositorio y los derechos reservados se
  documentan como tales.
- La galería y la cronología reutilizan componentes ya probados; el único
  componente nuevo es el visor con zoom del plano.

## Alternativas descartadas

- **Mantener el SVG esquemático y añadir el plano como enlace.** Se descarta:
  duplicaba información y seguía mostrando una geometría inventada.
- **Extraer el plano de los PDF de abonos y publicarlo como binario.** Se
  descarta: el proyecto solo enlaza imágenes externas y no añade binarios.
- **Usar el mapa 2D/3D del ticket store.** Se descarta: Secutix sirve URLs
  firmadas de 300 s, no aptas para enlazar en caliente.
- **Inventar aforo por grada a partir del plano.** Se descarta por la ADR 0034:
  solo se publica el total contrastado de 32.490.
- **Asignar una foto cualquiera a cada hito.** Se descarta: 1998 se queda sin
  foto antes que mostrar una imagen que no le corresponde.

## Verificación

- `pytest scripts/tests` (**322 passed**).
- `python -m depor_hub.cli schemas` sin diferencias y `club` regenerado con
  `plan` validado.
- `npm run lint`, `npm run typecheck` y la suite móvil (**60 suites / 552
  pruebas**) en verde, con pruebas nuevas de plano y su fallback, filtro de
  galería, visor modal, fotos de la cronología y URL de ruta.
- Capturas de Inicio ([`inicio-2026-12-13.png`](../capturas/inicio-2026-12-13.png)),
  Club ([`club-2026-12-13.png`](../capturas/club-2026-12-13.png)), Ajustes
  ([`ajustes-2026-12-13.png`](../capturas/ajustes-2026-12-13.png)), plano
  ([`estadio-plano-2026-12-13.png`](../capturas/estadio-plano-2026-12-13.png)) y
  galería ([`estadio-galeria-2026-12-13.png`](../capturas/estadio-galeria-2026-12-13.png))
  desde el simulador iOS con datos locales.
