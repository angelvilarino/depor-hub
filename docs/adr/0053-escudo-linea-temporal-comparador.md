# ADR 0053 — Escudo: carrusel por épocas y comparador

## Estado

Aceptada — 2026-12-16. Revisa la retirada del comparador de la ADR 0039 y
convive con la retirada de créditos visibles de la ADR 0047. No cambia el
contrato de `club.json`: las 14 versiones ya incluían `image` (PNG de 512 px o
SVG vigente) y `thumbnail` (WebP).

## Contexto

La ficha del Escudo resolvía la cronología con un eje de tramos proporcionales a
los años de cada versión y una nota explicando su ancho. Ese recurso era
correcto, pero el eje resultaba difícil de leer en pantalla pequeña y el detalle
quedaba separado de la exploración visual. Además, el crédito de imagen seguía
apareciendo en la ficha aunque la procedencia ya vive en Ajustes → Fuentes y
créditos.

La petición pedía dar protagonismo a la evolución del Escudo —sin una pieza
fija de «escudo vigente» que restara espacio— con un recorrido horizontal por
épocas y un comparador antes/después arrastrable para apreciar los cambios
entre dos versiones. Una iteración posterior retiró la línea vertical y su
regla de décadas para dejar un único carrusel más limpio e integrado con el
resto de la app.

## Decisión

### 1. Un único carrusel, sin héroe ni línea aparte

- Se retira el héroe del escudo vigente y su etiqueta para que la pantalla
  empiece directamente por la evolución de las 14 versiones.
- Se retira la vista Línea con sus nodos, la regla de décadas, la háptica y la
  dependencia `expo-haptics`. La exploración es un único carrusel con snap.
- Cada época mantiene su degradado en `crestGradients`, validado para contraste
  AA con texto blanco en `tokens.test.ts`.

### 2. Tarjetas neutras integradas con la app

- El carrusel usa una `FlatList` horizontal con `snapToInterval` a sangre
  (`marginHorizontal` negativo), con la tarjeta activa centrada en pantalla y
  tarjetas con la superficie, borde, radio y elevación estándar de la app.
- Cada tarjeta muestra **solo el escudo y su periodo**, sin fondos ni acentos
  por época: la miniatura WebP sobre la superficie neutra y, debajo, el periodo
  en tipografía de titular separado por una línea fina.
- La tarjeta seleccionada usa el borde y la elevación principales; la
  navegación anterior/siguiente y el contador viven fuera de la tarjeta en
  botones de 44 pt con colores del tema. Debajo, una fila de 14 segmentos
  indica la posición sin robar protagonismo.
- La información ampliada de cada escudo (descripción, década y acceso a «Ver
  en grande») se muestra al pulsar la tarjeta en una hoja inferior, no debajo
  del carrusel. La hoja presenta una ficha limpia sin tarjeta anidada: escudo
  grande centrado en un panel neutro, chip de década, descripción y acción
  principal «Ver en grande» con el PNG de detalle de 512 px (o SVG vigente).

### 3. Comparador antes/después con selectores

- El comparador permite elegir cada fecha mediante un **selector** que abre una
  hoja con las versiones válidas (anteriores para «Antes», posteriores para
  «Después») en lugar de flechas paso a paso. La selección mantiene el orden
  cronológico antes < después.
- El divisor se mueve con gesto `Pan` en el hilo de UI y también con acciones de
  accesibilidad `adjustable` (incrementos del 10 %).
- Ambas capas usan el PNG de detalle de 512 px (o SVG vigente), nunca la
  miniatura WebP.

### 4. Imágenes y procedencia

- El carrusel usa `thumbnail` WebP; ficha, comparador y visor a pantalla
  completa usan `image` (PNG 512 o SVG). El visor permite paginar, pellizcar,
  doble toque y cerrar con objetivos de 44 pt.
- Ningún componente del Escudo pinta «Crédito de imagen»; la autoría y licencia
  siguen accesibles en Ajustes → Fuentes y créditos.
- Se eliminan las claves i18n obsoletas del eje, la línea, los modos, el héroe y
  las flechas del comparador, manteniendo paridad ES/EN.

## Consecuencias

- La exploración del Escudo es visual y táctil, con un carrusel coherente con
  el resto de tarjetas de la app y respeto a «Reducir movimiento» en la entrada
  de tarjetas, el desplazamiento y el visor.
- El comparador vuelve a existir con interacción explícita y selección por
  hojas, sin introducir créditos en pantalla.
- Los tests de render cubren carrusel con tarjetas periodo+imagen WebP, ficha
  bajo demanda con PNG, navegación entre versiones, comparador con selectores y
  «Reducir movimiento»; la lógica pura de rangos y épocas queda cubierta en
  `clubLogic.test.ts`.
