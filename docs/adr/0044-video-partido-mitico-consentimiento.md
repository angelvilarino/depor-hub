# ADR 0044 — Vídeo de un partido mítico con consentimiento previo

## Estado

Aceptada — 2026-12-01. Reutiliza la política de privacidad de las ADR 0037 y
0041 y la extiende a la ficha de rivalidades.

## Contexto

La ficha de un partido mítico puede incluir un vídeo de YouTube. Un `iframe` o
un `WebView` montado al abrir la hoja de detalle contacta con YouTube antes de
que la persona lo pida y deja cookies de terceros, incluso usando
`youtube-nocookie.com`. Además, cargar la miniatura remota (`i.ytimg.com`) al
pintar la tarjeta ya es una petición a un tercero antes del gesto.

La app ya tiene un reproductor perezoso (`YouTubePlayer`) y un permiso
explícito y revocable (`embedVideos` en Zustand, con su interruptor en Ajustes ›
Vídeos y el `ConsentSheet` de la ADR 0041). La ficha de rivalidades no necesita
control de reproducción ni scripts propios: solo mostrar el vídeo si existe y
la persona lo acepta.

## Decisión

### 1. Nada de YouTube antes del toque

- La tarjeta del partido **no** pinta miniatura remota. `YouTubePlayer` gana
  `showThumbnail` (por defecto `true`) y la ficha de rivalidades lo pasa como
  `false`: hasta el gesto no hay ninguna petición a `i.ytimg.com` ni a
  `youtube.com`.
- La portada local del bloque de vídeo es un botón con título, aviso de
  privacidad y un icono de reproducción; no descarga nada.
- El bloque completo se oculta si el partido no tiene `video` verificado. No se
  rellena con un vídeo genérico ni con una búsqueda.

### 2. Consentimiento explícito y revocable

- Se reutiliza `embedVideos`: el mismo permiso de las ADR 0037 y 0041, sin un
  segundo interruptor.
- Si el permiso está aceptado, el toque monta el reproductor; si no, abre
  `ConsentSheet`. Aceptar guarda el permiso y reproduce; cerrar no deja rastro.
- El permiso es revocable en Ajustes › Vídeos. Al revocarlo, el siguiente toque
  vuelve a preguntar.
- El valor por defecto sigue siendo `false`.

### 3. Reproductor mínimo y salida siempre disponible

- `YouTubePlayer` usa `https://www.youtube-nocookie.com/embed/<id>`, sin
  JavaScript inyectado, con `originWhitelist` limitado al host del reproductor.
- Siempre queda «Abrir en YouTube» como alternativa, también sin conexión o si
  el vídeo falla.
- El `videoId` se extrae con `parseVideoId`, que solo acepta hosts y rutas de
  YouTube; una URL inválida se trata como ausencia de vídeo.
- Cada vídeo publicado se comprueba con oEmbed y `club probe-media` antes de
  entrar en el YAML. No se inventan IDs ni se copian vídeos al repositorio.

## Consecuencias

- La ficha no amplía la superficie de terceros hasta que la persona decide
  reproducir.
- Sin vídeos oficiales localizados, el bloque no aparece; es un estado válido y
  preferible a un enlace dudoso.
- El permiso sigue siendo global y auditable en el store persistido.
