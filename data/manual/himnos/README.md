# Letras de los himnos

Cada himno se publica desde dos ficheros opcionales:

- `<id>.txt`: letra plana. Es la fuente del modo editorial sin sincronizar y de
  «Compartir». Si el fichero contiene una línea que sea exactamente `Letra`, se
  publica solo el bloque posterior.
- `<id>.lrc`: letra sincronizada con el vídeo. Es opcional.

## Formato LRC

```text
[ar:Artista]
[ti:Título]
[00:12.00] Primera línea
[00:16.40] Segunda línea
```

Reglas del lector (`scripts/depor_hub/club.py`):

- Se aceptan `[mm:ss]`, `[mm:ss.xx]` y `[mm:ss:xx]`.
- Se pueden encadenar varias marcas en una línea: `[00:10.00][00:20.00] texto`.
- Las etiquetas de metadatos (`[ar:]`, `[ti:]`, `[offset:]`) y los comentarios
  que empiezan por `#` se ignoran.
- Los tiempos deben ser estrictamente crecientes. Un fichero desordenado o una
  línea de texto sin marca se rechaza y no se publica.
- Las líneas con marca pero sin texto (pausas instrumentales) se omiten.

No se inventan marcas de tiempo. Un `.lrc` solo se añade cuando se ha comprobado
que coincide con el vídeo que se reproduce en la ficha. Sin `.lrc`, la app usa
la letra plana y no muestra la sincronización.
