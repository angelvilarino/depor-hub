# ADR 0037 — Himnos: reproductor embebido, letra sincronizada y atribución

## Estado

Aceptada — 2026-11-19. Sustituye parcialmente a la [ADR 0033](0033-himnos-reproduccion-oficial.md).

## Contexto

La ficha de himnos se limitaba a abrir una página externa y ocultaba la letra
salvo que `lyricsRights.status` fuese `licensed`, `public_domain` o
`permission_granted`. Los tres himnos documentados tienen letra completa en
`data/manual/himnos/` y los tres cuentan con un vídeo de YouTube, pero solo
«Voa» procede del canal oficial del club y solo ese medio está verificado.

El responsable del proyecto decidió que la app se comporte como un reproductor
musical: vídeo dentro de la ficha, portada, letra completa, créditos visuales y
atribución legal. No hay permiso expreso de reutilización de las letras, por lo
que `lyricsRights.status` sigue siendo `unknown`.

## Decisión

### Reproductor

- Se usa `react-native-webview@14.0.1`, la versión incluida en Expo SDK 58 /
  Expo Go. Se descarta `react-native-youtube-iframe` porque fija
  `youtube.com/iframe_api` y no permite `youtube-nocookie.com` sin un fork.
- Nada del reproductor se solicita antes de pulsar play: el WebView no se monta
  y el script de la IFrame API se inyecta dentro de él en ese momento. No hay
  autoplay al abrir la ficha.
- El iframe se sirve desde `https://www.youtube-nocookie.com/embed/<id>` y la
  página usa ese mismo host como `baseUrl`. Si el handshake `postMessage` se
  confirma estable en dispositivo, se valorará eliminar la petición al script.
- `?play=1` desde la lista es un gesto explícito de la persona: monta el
  reproductor y arranca la reproducción. La apertura directa de la ruta no
  arranca nada.
- Siempre hay un enlace «Abrir en YouTube» y un estado de error con reintento.
  Sin conexión no se monta el WebView y se explica que el vídeo necesita
  internet.
- La miniatura de portada es `https://i.ytimg.com/vi/<id>/hqdefault.jpg` con
  `expo-image`. El respaldo es un degradado estable por `id` desde tokens.
- La nota de privacidad de YouTube vive solo en «Acerca de». La ficha muestra
  el aviso operativo de que el reproductor se carga al pulsar reproducir.

### Medios y verificación

- «Voa»: `https://www.youtube.com/watch?v=mM8hILp6G8c`, canal Xoel López,
  `origin: club_official`, `status: verified`.
- «Fillos de Breogán»: `https://www.youtube.com/watch?v=75fs6Wh-mk0`, canal
  «Mar de Fondo (Jesús Suárez)», `origin: other`, `status: pending_verification`.
- «El Rock del Deportivo»: `https://www.youtube.com/watch?v=TDuYKsOZ-x4`, canal
  «videomusical», `origin: other`, `status: pending_verification`.
- Los dos vídeos no oficiales se etiquetan como «Vídeo no oficial» y se
  reproducen igualmente. La etiqueta no afirma titularidad ni permiso.

### Letra y derechos

- Las tres letras completas se muestran con independencia de
  `lyricsRights.status`, que se mantiene en `unknown`. La decisión es editorial
  y la asume el responsable del proyecto con fecha 2026-11-19.
- Cada ficha muestra la atribución de autoría, los titulares declarados en el
  contrato y una nota que deja claro que no se afirma permiso de reutilización.
- Se mantiene el contrato `AnthemCredit` (`role`/`names`/`text`). Los nombres se
  parsean solo por `:` y comas; si una línea no encaja, se muestra tal cual. No
  se inventan roles, instrumentos ni marcas de tiempo.

### Letra sincronizada

- `Anthem.lyricsTimed` es opcional y se publica desde un `.lrc` validado. El
  lector acepta `[mm:ss]`, `[mm:ss.xx]` y `[mm:ss:xx]`, varias marcas por línea,
  metadatos `[ar:]`/`[ti:]`/`[offset:]` y comentarios con `#`. Exige tiempos
  estrictamente crecientes y rechaza líneas de texto sin marca.
- Regla única de fallback: sin `lyricsTimed`, o con el reproductor no iniciado,
  fallido u offline, se muestra la letra editorial sin sincronizar. Con
  `lyricsTimed` y el vídeo iniciado se muestra el karaoke; al pausar se conserva
  la línea activa sin auto-scroll.
- No se inventan tiempos. Mientras no exista un `.lrc` comprobado contra el
  vídeo, los himnos publicados usan la letra sin sincronizar.

### Caché

- `club.json` queda fuera del `dataHash` deportivo, así que se sube el `buster`
  de `data-v9` a `data-v10`. Sin ese cambio, una caché anterior seguiría
  mostrando la ficha antigua sin vídeos ni `lyricsTimed`.

## Consecuencias

- La app incorpora una dependencia nativa que no estaba en el APK `preview`
  anterior. Expo Go SDK 58 la incluye; un build propio debe regenerarse.
- El vídeo se reproduce dentro de la app, con menos fricción y más control de la
  experiencia, a costa de una superficie de terceros embebida.
- La letra deja de estar oculta por un estado de derechos desconocido. El riesgo
  editorial queda explícito en la ficha y en la documentación.
- `club.json` gana un campo opcional compatible: los consumidores anteriores
  siguen validando sin `lyricsTimed`.

## Fuentes

- [Voa — Xoel López](https://www.youtube.com/watch?v=mM8hILp6G8c)
- [Fillos de Breogán — Mar de Fondo](https://www.youtube.com/watch?v=75fs6Wh-mk0)
- [El Rock del Deportivo — videomusical](https://www.youtube.com/watch?v=TDuYKsOZ-x4)
- [Presentación oficial de «Voa»](https://www.rcdeportivo.es/es/noticias/el-rc-deportivo-presenta-voa-su-himno-oficial-compuesto-por-xoel-lopez-un-simbolo-de-identidad)
