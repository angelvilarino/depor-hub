# ADR 0048 — Himnos: reproductor reutilizable sin letra

## Estado

Aceptada — 2026-12-08. Sustituye a la [ADR 0033](0033-himnos-reproduccion-oficial.md)
y reemplaza la parte de letra de la
[ADR 0037](0037-himnos-reproductor-letra-sincronizada.md). La petición citaba la
ADR 0038, pero ese número ya está asignado a «Patrocinadores y junta desde la web
oficial del club»; siguiendo el precedente del repositorio se asigna el siguiente
libre, 0048.

## Contexto

La ADR 0033 decidió no usar `react-native-webview` y abrir el vídeo oficial en el
navegador del sistema. La ADR 0037 cambió esa decisión para reproducir el vídeo
dentro de la app y añadió letra sincronizada, karaoke y «Compartir letra». La
experiencia acumuló dos problemas:

- La letra y sus metadatos ocupaban la ficha, competían con el vídeo y obligaban a
  mantener estados de derechos, sincronización y compartición que el producto ya
  no quiere presentar.
- Cada consumidor de vídeo (himnos, títulos y partidos míticos) tenía su propia
  portada, su propio WebView y su propio tratamiento de errores. El reproductor
  de títulos y el de rivalidades no compartían ni la relación 16:9 ni los estados
  de carga, error y sin conexión.

## Decisión

### 1. Un único `VideoPlayer`

- Se añade `src/components/VideoPlayer.tsx`, reutilizado por himnos, títulos y
  partidos míticos.
- Acepta `videoId` o una URL de YouTube (`watch`, `youtu.be`, `shorts`, `embed`) y
  resuelve el identificador con `parseVideoId`.
- La caja es siempre 16:9 con `aspectRatio` y `width: '100%'`; no hay alturas
  fijas que recorten controles.
- Antes del toque solo se pinta la miniatura de `i.ytimg.com` (`maxresdefault` →
  `hqdefault` como respaldo) y un botón de reproducción centrado y completo. Si
  no hay miniatura se usa el degradado estable del himno.
- El WebView se monta solo después de la pulsación. La página base usa
  `baseUrl: 'https://www.youtube.com'`, el iframe viaja a
  `youtube-nocookie.com` y el `origin` es coherente para evitar los errores
  101/150/153 de YouTube.
- Se activan `allowsInlineMediaPlayback`, `allowsFullscreenVideo`,
  `mediaPlaybackRequiresUserAction={false}` y `javaScriptEnabled`; el WebView se
  presenta con un `userAgent` de Safari/Chrome móvil. La pantalla completa usa el
  botón nativo del reproductor de YouTube (`fs: 1`), que es el único que puede
  invocar el fullscreen del `<video>` dentro del iframe de otro origen.
- Estados explícitos de carga, error («No se pudo cargar el vídeo.» + «Abrir en
  YouTube») y sin conexión. La salida externa está siempre disponible.
- `useReducedMotion` desactiva transiciones y la animación del modal.
- Se evaluó `react-native-youtube-iframe@2.4.1`, pero su HTML local fija
  `www.youtube.com` y no permite garantizar el host `youtube-nocookie`; se
  descartó y no queda como dependencia. `react-native-webview` ya estaba en el
  proyecto (14.0.1) y es la base del componente.

### 2. Himnos sin letra

- Se retiran de la interfaz «Leer la letra», la vista de letra, «Compartir letra»,
  las insignias «Letra», la sincronización, el karaoke y cualquier lectura de
  `lyricsRights`.
- `lyrics`, `lyricsTimed` y `lyricsRights` siguen en el contrato por
  compatibilidad, pero la app no los pinta ni los publica en Himnos.
- La lista pasa a ser un reproductor: héroe a sangre con el vídeo oficial y
  tarjetas grandes con miniatura, año y autoría para los otros dos himnos. Un
  toque en una tarjeta abre el reproductor en un modal a pantalla completa.
- La ficha individual conserva título, tipo, año, autoría, descripción, créditos
  musicales y un chip pequeño de «Vídeo oficial» / «Vídeo no oficial».

### 3. Identificadores y consumidores

- `data/manual/club.yml` declara `youtube_id` para los tres himnos
  (`mM8hILp6G8c`, `75fs6Wh-mk0`, `TDuYKsOZ-x4`); el publicador lo copia a
  `club.json` y Zod lo sigue leyendo como campo aditivo.
- `TitleVideoPlayer` y `RivalryVideo` delegan en `VideoPlayer` y conservan su
  consentimiento previo (ADR 0041 y ADR 0044). `RivalryVideo` mantiene
  `showThumbnail={false}` para no pedir nada a YouTube antes del gesto.
- Se eliminan el antiguo `YouTubePlayer` y `KaraokeLyrics`.

## Consecuencias

- Una sola implementación de vídeo, con el mismo comportamiento en las tres
  pantallas y menos código que mantener.
- La marca «Voa» gana protagonismo y las otras dos canciones se leen como una
  lista editorial, sin la densidad de la letra.
- La decisión de la ADR 0033 de no usar WebView queda revocada; el WebView sigue
  siendo perezoso y solo se monta tras un gesto.
- Las letras siguen disponibles en los datos y en `data/manual/himnos/` para
  futuros usos editoriales, pero ya no forman parte de la experiencia de Himnos.
- Riesgo asumido: algunos vídeos pueden bloquear el embed por derechos del
  propietario. El estado de error y «Abrir en YouTube» cubren ese caso.

## Verificación

- `src/__tests__/videoPlayer.test.tsx`: play visible sin montar YouTube,
  `youtube-nocookie` + `baseUrl` de YouTube, respaldo de miniatura y error con
  salida externa.
- `src/__tests__/club.test.tsx`: lista como reproductor, modal de las tarjetas,
  ausencia de toda la interfaz de letra y ficha con créditos.
- `npm run lint`, `npm run typecheck`, `npm test`, `ruff check scripts` y
  `pytest scripts/tests` en verde.
- Revisión manual pendiente en iPhone y Android reales con red, modo avión y
  vídeo bloqueado.
