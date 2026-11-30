# ADR 0041 — Vídeo de una ficha de título con consentimiento previo

## Estado

Aceptada — 2026-11-30. Reutiliza la política de privacidad de la ADR 0037 y
añade un permiso explícito y revocable. (Numerada como 0041 al estar ocupadas
0037–0040 en el repositorio).

## Contexto

La ficha rica de un título puede incluir un vídeo de YouTube (hoy solo la final
de Copa de 2002). Un `iframe` o un `WebView` que se monte al abrir la pantalla
contacta con YouTube antes de que la persona lo pida y deja cookies de terceros,
aunque se use el dominio `youtube-nocookie.com`. La app ya tenía un reproductor
perezoso para los himnos, pero inyecta la IFrame API para controlar la letra y
la reproducción: la ficha no necesita ese control y no debe añadir scripts.

## Decisión

### 1. Nada se carga antes del toque

- La tarjeta del vídeo muestra solo la miniatura (`expo-image`) y los metadatos
  publicados: título, canal y duración, si existen.
- No hay `iframe`, `WebView`, script ni petición a YouTube hasta que la persona
  pulsa el botón de reproducción (o el permiso ya está aceptado).
- La etiqueta accesible es «Reproducir vídeo: título, canal, duración», con los
  datos que realmente haya.

### 2. Consentimiento explícito y revocable

- `ConsentSheet` explica que se carga el reproductor sin cookies y que YouTube
  puede registrar datos técnicos y usar sus propias cookies.
- La aceptación se guarda en Zustand (`embedVideos`) y es **revocable** en
  Ajustes › Vídeos. Al revocarla, el siguiente toque vuelve a pedir permiso.
- El valor por defecto es `false`; no se hereda de versiones anteriores.

### 3. Reproductor mínimo

- `TitleVideoPlayer` monta un único `WebView` con
  `https://www.youtube-nocookie.com/embed/<id>?playsinline=1&rel=0&autoplay=1`.
- **Sin JavaScript inyectado**: no se envía ningún script propio; solo se
  habilita el JavaScript que el propio reproductor de YouTube necesita.
- `originWhitelist` y `onShouldStartLoadWithRequest` limitan la navegación al
  host `youtube-nocookie.com` (y `about:`/`data:` del propio reproductor). Los
  enlaces externos no se abren dentro del WebView.
- Al cambiar de pestaña, de vídeo o salir de la pantalla, el WebView se
  desmonta. Nunca hay dos reproductores montados a la vez.
- Siempre queda el enlace «Abrir en YouTube» como salida, aunque el permiso esté
  bloqueado o el vídeo falle.

## Consecuencias

- La ficha no amplía la superficie de terceros hasta que la persona lo decide.
- El permiso afecta a todos los vídeos embebidos de la app y se puede auditar en
  el store persistido.
- La reproducción depende de la red; sin conexión se mantiene el enlace externo
  y no se inventa un sustituto local.
- `YOUTUBE_API_KEY` no se usa en la app: los metadatos del vídeo viven en el JSON
  publicado y la clave, si se usa para descubrir candidatos, queda solo en el
  `.env` local y en los secretos del pipeline, nunca en el bundle.
