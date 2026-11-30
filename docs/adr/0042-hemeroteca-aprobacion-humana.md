# ADR 0042 — Hemeroteca y multimedia: aprobación humana y derechos

## Estado

Aceptada — 2026-11-30. Desarrolla la política de fuentes de las ADRs 0006,
0012 y 0035 para las fichas ricas de títulos.

## Contexto

Una ficha de título gana valor con la crónica del día siguiente, una foto de la
celebración o un vídeo de la final. A la vez, el proyecto prohíbe copiar
binarios, inventar imágenes y publicar material sin atribución. Las imágenes de
prensa tienen derechos de terceros y no se pueden tratar como las fotos de
Wikimedia Commons.

## Decisión

### 1. La hemeroteca se enlaza, no se copia

- `TitlePressItem` guarda `outlet`, `date`, `headline`, `url` y, si el medio lo
  publica, `excerpt` y `credit`. No se descarga el cuerpo del artículo, ni el
  HTML, ni la foto.
- La ficha muestra el titular con su medio, fecha y enlace a la fuente original.
  La nota «Solo enlace externo» deja claro que no se aloja una copia.
- `SHOW_PRESS_IMAGES = false` por defecto: una imagen de prensa no se carga en
  la app. Si en el futuro se habilita, exige crédito visible, licencia revisada
  y `sourceUrl`; el hueco actual explica que hay que consultar la fuente.

### 2. Aprobación humana antes de publicar

- Ningún descubrimiento automático escribe en `data/manual/title-details.yml`.
  Los candidatos (vídeos, crónicas, fotos) se revisan a mano y se incorporan al
  YAML con su URL, crédito y estado.
- Un vídeo solo entra como `verified` si se comprobó el identificador y el canal
  (oEmbed o ficha pública). Si no se puede comprobar, no se publica.
- Una foto solo entra como `verified` si tiene licencia o permiso explícito,
  autor/crédito y `sourceUrl`. Las imágenes generadas por IA o de stock sin
  licencia quedan prohibidas.
- Si dos fuentes discrepan en un dorsal, un minuto o un goleador, prevalece la
  regla de la ADR 0035: el dato dudoso queda en `null` y, cuando el bloque sigue
  siendo útil, se marca `single_source` o `conflict` con su procedencia.

### 3. Sin binarios nuevos

- Las fichas publican únicamente URL y metadatos (`width`, `height`, `caption`,
  `credit`, `author`, `license`, `licenseUrl`, `sourceUrl`, `origin`,
  `verifiedAt`, `status`).
- El repositorio no gana imágenes ni vídeos. `club probe-media` puede comprobar
  que una URL sigue viva, pero no la descarga al proyecto.

## Consecuencias

- La app puede citar la hemeroteca sin convertirse en un archivo de prensa.
- Las tres fichas actuales (Liga 2000, Copa 1995 y Copa 2002) no tienen fotos
  verificadas; la sección de fotos se oculta y solo se muestran los enlaces de
  prensa y el vídeo comprobado de 2002.
- Cualquier ampliación futura de multimedia exige una revisión editorial nueva y
  no se puede justificar solo porque la URL responda 200.
