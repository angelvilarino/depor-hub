# Fuentes de datos (obligatorio antes de automatizar ingestas)

Regla general: solo datos públicos, con User-Agent identificable y contacto (`CONTACT_EMAIL`), respeto de `robots.txt`, ritmo entre peticiones, caché local en `data/raw/` y **ningún intento de saltar 403, 429, captchas o muros de pago**. Si una fuente bloquea, se documenta y se sigue sin ella.

> **Estado operativo (18-nov-2026).** GitHub Actions está reactivado y los crons publican y despliegan Pages con la cadencia de esta tabla. El estado vigente y las cifras medidas viven en `docs/ESTADO.md`.

## Fuentes en uso

| Fuente | Aporta | Términos / robots | Frecuencia | Estado |
|---|---|---|---|---|
| **football-data.org** (plan gratuito) | Clasificación, partidos, plantilla y entrenador (PD) | Pendiente de revisar términos y atribución | El cron despierta cada 10 min, pero `--if-due` solo llama a la red cada 10 min entre −30 min y +150 min del kickoff y cada 60 min fuera (ADR 0015). Escribe solo si cambia el contenido | En uso. Cobertura 2026-27 en «Sondeo» |
| **BDFutbol** (`bdfutbol.com`) | Trayectoria por club y temporada, totales, dorsal de la temporada actual, partidos con el Depor (minutos, goles, tarjetas, marcador), detalle de partidos terminados (alineaciones, entrenadores, goles, tarjetas y cambios) y, con `club titles --details`, finales, plantillas y goleadores de las temporadas con título | `robots.txt` permite `/es/`; HTML público. Solo se guardan hechos, no se redistribuye HTML, fotos ni escudos. **Riesgo alto asumido por el responsable el 05-nov-2026 para el detalle de partido; ver [informe legal](bdfutbol-legal-risk.md) y [ADR 0031](adr/0031-detalle-partido-bdfutbol.md)** | Manual / `enrich` / `match-details`; el club se regenera a mano; caché en `data/raw/enrich/`. Un 403/429, un calendario sin filas o un partido terminado sin emparejar pasada la ventana de 24 h dejan anotación y run rojo, sin bloquear la publicación (PIPE-04, PIPE-07). Una ficha recién jugada que aún no existe solo se aplaza | En uso. HTTP 200 en las pruebas del 05-nov-2026 |
| **Wikipedia ES/EN** (`es.wikipedia.org`, `en.wikipedia.org`) | Dorsal, contrato, procedencia, cesión, altura, peso y lugar de nacimiento; trayectoria del entrenador como jugador y como entrenador; ficha de la final de Copa para contrastar fecha, marcador, sede, árbitro y goleadores | CC BY-SA; se extraen hechos, no texto | Manual / `enrich` / `club titles --details` | En uso. Se recorren los sitelinks ES/GL/EN de Wikidata; la fecha de nacimiento desambigua |
| **Wikidata** (`www.wikidata.org`, API de entidades) | Lugar de nacimiento, altura, pie (`P8006`), dorsal con `P54=Q8760`, redes, alias, imagen (`P18`) y sitelinks; entrenador `Q602465` (`P569`, `P19`, `P27`) | CC0 | Manual / `enrich` | En uso |
| **Wikimedia Commons** (`commons.wikimedia.org`, API `imageinfo`) | Miniaturas de escudos de club a 96 px, retratos de jugadores del once de los títulos y metadatos de imágenes | CC BY-SA / CC0 / dominio público según la ficha; solo se enlaza, no se copia | Manual / `enrich` | En uso para escudos (ADR 0012) y para los retratos del once de los siete títulos oficiales (ADR 0049); la foto oficial del club sigue teniendo prioridad (ADR 0009) |
| **Web oficial del club** (`rcdeportivo.es/es/depor`, `/depor-fabril` y ficha del entrenador) | Altura, fecha de nacimiento, pie, foto, redes y ficha autoritativa; foto oficial del entrenador y cuerpo técnico | HTML público; solo se guardan hechos y URLs | Manual / `enrich` | En uso por defecto. `--no-official`, `--no-fabril` |
| **Web oficial del club** (`/es/sponsors`, `/es/consejo-de-administracion`) | Nombres, grupos, logotipos y enlaces de salida de los 19 patrocinadores; nombres, cargos, fotos y biografías profesionales de los 6 miembros del consejo | HTML público; solo se guardan hechos y URLs. **Logotipos y fotos enlazados en caliente, con crédito y sin licencia de reutilización; riesgo legal asumido por el responsable, ver [ADR 0038](adr/0038-patrocinadores-junta-web-oficial.md)** | Manual / `club official`; escribe solo `data/manual/club_official.proposed.yml`; caché en `data/raw/enrich/club-official/` | En uso. 19/19 patrocinadores y 6/6 consejeros comprobados el 22-nov-2026 |
| `data/manual/squad_overrides.yml` | Redes aportadas por el usuario, cesión de salida y contratos publicados en notas del club | Solo enlaces/handles públicos aportados; sin scrapeo de perfiles privados | Manual | En uso (12 jugadores) |
| `data/manual/club_crests.yml` | Escudos que no resuelven fixtures ni Wikidata | Solo URL y fuente reales; nunca se inventa ni se deduce un id | Manual | En uso (RB Leipzig, escudo apaisado) |
| `data/manual/coach.yml` | Salida generada de la ficha del entrenador y del cuerpo técnico | Se revisa antes de aplicar; no se inventan etapas ni miembros | Manual / `coach` | En uso (Antonio Hidalgo, 15 etapas, 21 miembros) |
| **RSS/Atom de medios y YouTube** | Titular, fuente, fecha, miniatura y resumen tal como los publica el feed; nunca el cuerpo del artículo | Solo lo que el feed entrega; User-Agent identificable, 1 s por dominio y `ETag`/`If-Modified-Since`. Los 403/406/429 se documentan y no se rodean | Cada 30 min; 14 días de ventana | En uso: 5 fuentes curadas y 0 errores en la calibración del 29-oct-2026 (tabla en «Noticias») |
| `data/manual/club.yml` | Identidad, himnos (metadatos y créditos), escudos, equipaciones, estadio y aforo, museo, ciudad deportiva, junta, patrocinadores, títulos, rivalidades, hechos y enlaces | Elaboración propia con fuente en cada bloque; el contrato público no expone procedencia | Manual / `club` | En uso (H7). 42 temporadas, 44 equipaciones, 14 escudos |
| `data/manual/himnos/*.txt` | Letras de los himnos tal como las publica el club; se conservan en el contrato, pero desde la ADR 0048 la app no las muestra | Texto público; los créditos se modelan en `club.yml`, no se mezclan con la letra | Manual / `club` | En uso en datos (H7). «Voa», «Fillos de Breogán» y «El Rock del Deportivo» |
| `data/manual/club_images.yml` | URLs y fuente de los 14 escudos históricos y de las 44 equipaciones | Solo para imágenes de consulta pública; se normalizan y se guardan en local con la ruta relativa | Manual / `club-images` | En uso (H7). 58 ficheros: 14 escudos y 44 equipaciones; los escudos PNG pesan 2,3 MB hasta el Lote 2 |

### Fuentes descartadas para el enriquecimiento (H4)

| Fuente | Motivo |
|---|---|
| **Transfermarkt** | Devuelve 202/bloqueo; no se intenta rodear |
| **FBref** | 403 de Cloudflare |
| **LaLiga** | `Crawl-delay: 30`; no se usa como dependencia |

## Noticias (ADR 0018)

Catálogo curado de cinco fuentes. La calibración del 29-oct-2026 midió cada feed con el filtro real; el detalle y las once fuentes descartadas viven en `data/manual/news_feeds.yml` y en el [ADR 0018](adr/0018-noticias-curacion-dedupe-filtros.md).

<!-- news-audit:start -->
Auditoría de referencia: **29-Oct-2026 10:00 UTC**. `Relevantes` aplica el filtro del Depor de ADR 0018; es una foto de calibración, no un refresco en vivo.

| Fuente | Grupo | Feed | Estado | Ítems | Relevantes | Más reciente | Imagen | Resumen | Nota |
|---|---|---|---|---:|---:|---|---:|---:|---|
| RC Deportivo (YouTube) | club | https://www.youtube.com/feeds/videos.xml?channel_id=UCY2s1XaPzO60Hu6M_YZCTgA | ok | 15 | 15 | 2026-10-28 09:18Z | 15/15 | 2/15 | Canal oficial. Excepción expresa al RSS de YouTube (ADR 0018). |
| Riazor.org | galicia | https://www.riazor.org/feed/ | ok | 25 | 14 | 2026-10-29 08:00Z | 5/25 | 25/25 | Medio independiente centrado en el Depor; `robots.txt` permite `/feed/$`. |
| DXT Campeón | galicia | https://dxtcampeon.elidealgallego.com/rss | ok | 33 | 13 | 2026-10-29 04:00Z | 33/33 | 33/33 | Sección deportiva del Ideal Gallego; el filtro descarta el deporte local no-Depor. |
| La Voz de Galicia | galicia | https://www.lavozdegalicia.es/temas/deportivo/index.xml | ok | 19 | 8 | 2026-10-29 04:00Z | 19/19 | 16/19 | Feed de tema Deportivo, no la portada de Deportes. |
| Marca | nacional | https://www.marca.com/rss/googlenews/futbol/deportivo.xml | ok | 50 | 14 | 2026-10-29 09:52Z | 48/50 | 50/50 | Único nacional con feed directo del Depor; mezcla otros equipos y no es `depor_specific`. |

Los feeds con error se deshabilitan en `data/manual/news_feeds.yml`. No se intenta saltar 403/429/captchas ni muros de pago.
<!-- news-audit:end -->

### Fuentes descartadas

| Fuente | Motivo | Respaldo |
|---|---|---|
| **Web oficial del club** | Sin RSS/Atom propio (`/feed`, `/rss` y `/rss.xml` dan 404); no se hace scraping HTML | Canal de YouTube |
| **Diario AS** | HTTP 403 para el User-Agent identificable | Ninguno: no se rodea |
| **Sport** | HTTP 406 (WAF) | Ninguno |
| **Cadena SER** | HTTP 403 para el User-Agent identificable | Ninguno |
| **COPE** | Feed de portada: 0/20 relevantes en la muestra de 7 días | Ninguno |
| **Galiciapress** | Feed general: 0/50 relevantes | Ninguno |
| **El Ideal Gallego (Deportes)** | Portada de deportes: 2/61 relevantes; DXT ya cubre la sección del Depor | DXT Campeón |
| **Diario de Ferrol** | Feed local: 1/38 relevantes | Ninguno |
| **Relevo** | El tag «deportivo» mezcla director deportivo, Betis Deportivo y otros usos | Ninguno |
| **Mundo Deportivo** | La sección del Depor devuelve 410; la portada está desactualizada y es generalista | Ninguno |
| **El Desmarque** | La sección del Depor devuelve 404; el feed general no aporta historias del club | Ninguno |

### Cómo se ingiere

`python -m depor_hub.cli news` lee los cinco feeds, normaliza cada entrada y publica solo lo que el feed entrega. No descarga el cuerpo del artículo ni intenta saltar muros de pago.

- **Ritmo:** al menos 1 s entre peticiones al mismo dominio, `ETag`/`If-Modified-Since` y caché de cuerpos en `data/raw/news/`.
- **Ventana y retención:** 14 días y un máximo de 150 historias. Si una fuente falla, sus historias anteriores se conservan; si fallan todas, el comando sale con código 1 y no publica.
- **Fechas:** si el feed no trae fecha se reutiliza la del mismo ítem y, si no existe, se usa el momento de captura. Nunca se inventa una hora.
- **Idempotencia:** si el contenido no cambia, no se escribe ni se despliega.

### Relevancia, etiquetas y clústeres

«Deportivo» a secas no cuenta: solo suman las señales del club de A Coruña, su entorno y su plantilla. Se excluyen otros «Deportivo» (Alavés, Cali, Saprissa, Tenerife, Betis Deportivo…), el `Riazor` de playa o sucesos y los apellidos comunes sueltos. Un titular que solo se apoya en el extracto se descarta como `solo_extracto`. El umbral es configurable con `--threshold` y `--report` muestra los descartes por motivo.

Las etiquetas son cerradas (`fichajes`, `cantera`, `lesiones`, `partido`, `afición`, `club`, `opinión`), máximo dos, nunca equipos ni jugadores. `lesiones` no se deriva de una muerte y `partido` exige contexto.

La deduplicación agrupa la misma historia entre medios (±48 h, similitud base 0,52, entidades 0,44), y comparte entidades de evento reconocibles entre títulos y extractos. Dos piezas distintas del mismo medio o del mismo jugador no se fusionan. La prueba con los titulares reales de Falas Dépor agrupa sus tres versiones; la prueba del titular de Alberto Molina verifica que el apellido no activa relevancia. El representante se elige por prioridad y antigüedad, el `id` se hereda cuando la historia ya existía y las demás versiones quedan en `alsoIn`.

### Contrato

`news.json` pasa a `{ updatedAt, sources, stories }`. Cada historia incluye `id`, `title`, `url`, `sourceId`, `publishedAt`, `kind`, `summary`, `thumbnailUrl`, `tags` y `alsoIn`. Las fuentes incluyen `iconUrl` opcional; el catálogo declara el favicon o `apple-touch-icon` oficial ya verificado, sin rastrear la portada (ADR 0029). Si el icono falta o falla, se genera un monograma con color estable. `sources.json` desaparece: las fuentes viajan dentro de `news.json` para resolver nombre, grupo y monograma. Pydantic genera el JSON Schema y el espejo Zod de la app.

`social.json` se retiró en el Lote 7: Noticias ya no lo mostraba y ninguna pantalla lo consumía. Los perfiles oficiales que enseña Club se curan en `data/manual/club.yml`.

### Cadencia

`news-refresh.yml` corre cada 30 minutos (`*/30 * * * *`) y también por `workflow_dispatch` con `force`. Tiene su propio grupo `news-publish` para no esperar a un refresco de datos lento, hace `rebase` antes de publicar con cinco reintentos y despliega Pages solo si hay cambios (los deploys se serializan en `pages-deploy`). Si ninguna fuente responde, el workflow falla y no pisa el `news.json` anterior.

### Límites

YouTube es la única fuente sin miniaturas propias en todos los ítems (solo algunos vídeos traen `media:thumbnail`); la app pinta un monograma cuando falta. Riazor.org apenas ofrece `enclosure` (5/25) y el resumen se toma del feed, nunca del artículo. Algunos medios cambian de WAF o de URL sin aviso: `news audit` lo detecta y actualiza la tabla y el catálogo. Todo el contenido enlaza al medio original; el proyecto no redistribuye el artículo.

## Cadencia de la ingesta

`python -m depor_hub.cli ingest --if-due` decide antes de tocar la red:

- **Ventana de partido:** desde 30 min antes del kickoff hasta 3 h después, para `TIMED`, `IN_PLAY` y `PAUSED`. Refresco cada 10 min.
- **Fuera de la ventana:** refresco cada 55 min (para que una pasada horaria siempre encuentre el estado vencido).
- **Sin fixtures o sin estado previo:** refresca.
- **Si no toca:** termina con `changed=false due=false` y no hace peticiones.

El último refresco se guarda en `data/raw/ingest_state.json` (no se deduce de `updatedAt`, que solo cambia cuando cambia el contenido). `Data refresh` hace **una pasada diaria** a las 06:00 UTC (`0 6 * * *`): el cron borra ese fichero para consultar la red aunque el contenido no cambie, mientras `write_if_changed` evita el commit si no hay diff. En días de partido, `data-matchday.yml` revisa cada 2 h si hay un kickoff a menos de 2,5 h y lanza `data-refresh.yml` cada 10 min dentro de [−30, +150] min. El límite de 10 peticiones/minuto se respeta porque cada ejecución hace una sola pasada. `workflow_dispatch` permite forzar con `force`.

## Etiqueta y límites aplicados

- User-Agent: `DeporHubBot/0.1 (+https://github.com/angelvilarino/depor-hub; contacto: …)`.
- Al menos 1 s entre peticiones al mismo host (`--interval`); por defecto en `enrich`.
- `robots.txt` se consulta antes de cada GET HTML.
- 403, 429, 202 (captcha) o `robots.txt` denegando ⇒ se aborta esa fuente con `SourceBlocked` y se registra el motivo.
- Un HTML que ya no se entiende (0 filas en el calendario, 0 alineaciones/eventos en una ficha o un balance con partidos pero sin cruces) ⇒ `SourceError`; el workflow lo convierte en run rojo con anotación en vez de publicar datos vacíos (PIPE-07). Un HTML cambiado debe romper un test, no producción.
- Reintentos solo para red y 5xx, con espera creciente. Nunca para bloqueos.
- Caché: `data/raw/enrich/` (ignorada por git). `--offline` solo lee caché.

## Emparejamiento

La clave es la **fecha de nacimiento** de football-data.org + nombre normalizado:

- BDFutbol: búsqueda por nombre y fecha exacta, también en la ficha; si la fecha no coincide no se cae al nombre. 0 o varias coincidencias ⇒ no se asigna.
- Wikipedia: fecha exacta; si no coincide, no se usa aunque el nombre sea único. Se prueban ES, GL y EN.
- Wikidata: búsqueda + fecha exacta; si hay varias, descripción de fútbol. Sin coincidencia única, no se usa.
- Web oficial: fecha exacta y, si hay varias fichas con la misma fecha, coincidencia de algún token del nombre. Se deduplica por `(fecha, foto)` porque el mismo jugador aparece en `/depor` y `/depor-fabril`.

## Contexto de temporada y rivales (H5.3)

| Dato | Fuente | Cómo se obtiene | Límite |
|---|---|---|---|
| Resumen, racha y evolución de la posición | football-data.org (`standings`, `matches`) | Cálculo propio por jornada con los partidos terminados; se marca `estimated` | La evolución es una reconstrucción, no una tabla publicada |
| Balance histórico y últimos 5 cruces | BDFutbol `https://www.bdfutbol.com/es/p/vs.php?e1=13&e2=<id>` | HTML público; se leen los totales (`valorpj`, `valorpg`, `valorpp`, `valorpe`, `valorgf`, `valorgc`) y las filas de partidos | Alcance `all_official_matches`; se cita fuente y enlace. `robots.txt` permite `/es/`. Si el balance dice que hubo partidos pero no se parsea ningún cruce, es `SourceError`, no un rival sin histórico (PIPE-07) |
| Entrenador del rival | football-data.org (`competitions/PD/teams`) | Campo `coach.name` | Si la API no lo da, `null` |
| Estadísticas individuales del rival | No se publican | No se verificó una fuente gratuita suficientemente fiable para la temporada 2026/27; no se llama a `/scorers` ni a API-Football | `keyPlayers` retirado del contrato en el Lote 7; sin fotografías rivales |

BDFutbol se usa para el historial oficial y los cruces Depor–rival, no como sustituto automático de datos actuales de plantilla: su cobertura para esta temporada no se considera comprobada para este uso. No se añadió `API_FOOTBALL_KEY`; no se requiere una clave para mostrar la ficha básica del rival. El mapa football-data → BDFutbol es manual y verificado en `data/manual/bdfutbol_teams.yml`. No se resuelve por búsqueda automática: un homónimo (filial, club histórico) produciría un balance equivocado. Depor = `13`. Los 19 rivales de la temporada tienen histórico; si una consulta falla, ese rival queda con `headToHead: null` y el resto se publica.

`rivals` se ejecuta a diario (`rivals-refresh.yml`) y no en `ingest`: BDFutbol es más lento y no debe bloquear la cadencia de datos. La caché vive en `data/raw/enrich/h2h/`.

## Tiempo en la sede (H5.2)

| Dato | Fuente | Cómo se obtiene | Límite |
|---|---|---|---|
| Temperatura, cielo, lluvia y viento | **Open-Meteo** (`api.open-meteo.com/v1/forecast`) | Previsión horaria por coordenadas del estadio, zona `Europe/Madrid` | Solo con hora confirmada, coordenadas verificadas y ≤ 16 días. Sin ubicación del usuario |

Solo Riazor tiene coordenadas verificadas (`43.3686, -8.4175`). Las demás sedes ocultan el tiempo hasta que exista una coordenada contrastada. Open-Meteo se usa bajo **CC BY 4.0** y la app muestra «Datos: Open-Meteo». Un fallo de la API no rompe la Home.

## Fotos y licencias

- Solo se usa **la foto que publica el club** en la ficha oficial del jugador (o en la noticia oficial de presentación si no tiene ficha). Es la foto de perfil y la única que se aplica.
- Se marca con `Uso editorial del club (sin licencia de reutilización)` y `© RC Deportivo de La Coruña`; no se relicencia.
- La app muestra siempre la atribución y un enlace a `sourceUrl`. Si la URL falla o el formato no se decodifica, se usa el avatar de iniciales.
- El CDN oficial sirve HEIF aunque la URL acabe en `.jpg`; `expo-image` lo soporta en iOS y Android modernos.
- Las imágenes **no** se guardan en el repositorio: solo la URL y sus metadatos.

## Escudos de clubes

Los escudos de la trayectoria (`CareerEntry.crestUrl`) y de los partidos (`PlayerMatch.opponentCrestUrl`) se resuelven en este orden:

1. **football-data.org**: equipos de `data/public/v1/fixtures.json` por nombre o nombre corto. Es la misma fuente que usa el calendario.
2. **Wikidata + Wikimedia Commons**: búsqueda en ES/EN, entidad inequívoca con `P31` de club/equipo de fútbol (`Q476028`, `Q15944511` o `Q103229495`), `P154` (logo) y miniatura de Commons a **96 px**. Se descartan entidades femeninas, de otros deportes, desaparecidas (`P576`) y filiales/reservas cuando se busca al primer equipo.
3. **`data/manual/club_crests.yml`**: overrides manuales, solo con URL y fuente reales. Se aplican después de `P154` y antes del respaldo de Wikipedia para corregir falsos positivos (por ejemplo, RB Leipzig, cuyo escudo es apaisado).
4. **Respaldo de Wikipedia**: si `P154` no da una imagen válida, se usa la imagen del infobox del artículo como señal principal; el respaldo puntuado por imágenes del artículo solo acepta candidatos con identidad de club y forma de escudo. Los ficheros locales no libres se enlazan con `Special:FilePath/<fichero>?width=96`.

Reglas conservadoras:

- Un club senior sin `P154` no hereda el escudo de una matriz; un filial/reserva sí puede heredarlo. Los patrones de filial están centralizados en `_RESERVE_PATTERNS`.
- Si `P154` existe pero Commons no da una URL legible, no se usa el escudo de la matriz.
- Se rechazan imágenes con relación de aspecto fuera de 0,4–1,4: `P154` puede contener por error una foto de partido o de aficionados. Es preferible un monograma.
- La caché `data/raw/enrich/crests.json` guarda también los `null` y se invalida por `mtime` de fixtures/overrides. Antes de una pasada online real hay que borrarla si se hicieron pasadas `--offline`.
- Los escudos son **marcas de sus clubes**. El usuario asume el riesgo de usarlos como ilustración editorial; no se usa el escudo del Depor como logo de la app. Si Wikimedia limita el hotlinking o cambia sus términos, se deja de usar esa vía y se avisa.
- No se guardan binarios: solo URLs externas y, si aplica, su atribución.

## Club (H7, ADR 0025)

La ficha del club se cura a mano en `data/manual/club.yml`; cada bloque lleva su fuente en comentarios y en esta tabla. La procedencia se publica solo donde la app la muestra: `Capacity` expone fuente, confianza y estado, y `MediaRef` conserva crédito, URL de origen y licencia cuando existen. Lo que no está documentado queda en `null`; no se completan fechas, dorsales, patrocinadores ni equipaciones por deducción.

| Bloque | Fuente | Límite |
|---|---|---|
| Identidad, fundación, colores, apodos, presidencia, sede y contacto | Web oficial del club y datos societarios publicados | Sin lema documentado: `motto: null`. El contacto es el publicado por el club |
| Himnos y créditos | Páginas oficiales del club y notas de estreno; créditos de «Voa» revisados en el YAML | La letra se lee de `data/manual/himnos/<id>.txt`; solo se publica el bloque posterior a `Letra`. Sin audio |
| Escudos históricos | 1000logos para 13 versiones y la web de identidad corporativa para el vigente (SVG) | Las 14 versiones enlazan su fuente en `MediaCredit`; la licencia de reutilización de 1000logos y la de la imagen oficial no están verificadas |
| Equipaciones | Recopilación de temporadas publicadas (fabricante, patrocinador y colores); Commons para fotos históricas identificadas explícitamente por temporada; tienda para la local 2026-27 | 42 temporadas y 44 equipaciones: 3 fotos con URL verificada y crédito visible (1987-88 y 1999-00, Wikimedia Commons, CC0; 2026-27, Deportienda, derechos reservados) y 41 ilustraciones SVG. No se asignan fotos por suposición |
| Estadio, gradas y servicios | [Página oficial del Estadio Abanca-Riazor](https://www.rcdeportivo.es/es/estadio-abanca-riazor) y notas oficiales de accesibilidad; capacidad contrastada con [Wikipedia](https://es.wikipedia.org/wiki/Estadio_de_Riazor) | **32.490 localidades sentadas**. Los 34.611 mencionados en notas anteriores no tienen fuente identificada y no se publican; las 8 gradas oficiales se listan sin aforo por zona y no se suman sectores. Servicios solo los publicados por el club. El plano es una ilustración esquemática propia, no un plano oficial. Galería: Commons CC0/CC BY/CC BY-SA y fotos oficiales con crédito, solo `verified` (ver [ADR 0039](adr/0039-escudo-estadio-plano-galeria.md)) |
| Museo, visitas y entradas | `ticketing.museo.rcdeportivo.es`, `rcdeportivo.es/es/museo-and-tour` y la [nota oficial de inauguración](https://www.rcdeportivo.es/es/noticias/inaugurado-el-depor-museo-and-tour-primer-museo-deportivo-de-galicia) | 250 piezas, salas Blanca, Dorada y Azul, servicios (`guided_tour`, `self_guided`, `free_entry`) y 7 trofeos derivados de `titles.json`. La descripción de cada sala se apoya en la nota oficial. Horarios no verificados: no se calcula estado Abierto/Cerrado. Fotos oficiales del museo con crédito; las salas Dorada y Azul no tienen foto propia verificada |
| Ciudad deportiva | [Dépor Training Center](https://www.rcdeportivo.es/es/depor-training-center), [nota de presentación](https://www.rcdeportivo.es/es/noticias/el-depor-presenta-el-depor-training-center-en-abegondo-un-lugar-donde-naceran-vidas-suenos-y-futuro), [Populous](https://populous.com/article/real-deportivo-de-la-coruna-unveils-new-populous-designed-training-center) y Wikimedia Commons | 140.000 m², 8 campos de tamaño Riazor, 3 de calentamiento, campo principal Arsenio Iglesias, edificio principal de 7.650 m², gimnasio y bienestar, edificio de cantera (2.055 m²) y del equipo femenino (2.105 m²), diseño Populous y sostenibilidad. Galería con 7 fotos oficiales y 1 de Commons (CC BY 2.0, Borja Vilas). Sin coordenadas ni plano oficial verificados: `coordinates: null`, `plan: null` |
| Junta y organigrama | Comunicaciones oficiales del club y `squad.json` | Organigrama presidencial → consejo publicado → dirección deportiva (solo si consta) → entrenador, con foto oficial o iniciales. El entrenador se lee de `squad.json` y enlaza a `/coach`. La ficha ampliada muestra la biografía profesional publicada (sin lugar ni año de nacimiento), fuente y fecha de verificación; las fechas no publicadas no se inventan (ver [ADR 0038](adr/0038-patrocinadores-junta-web-oficial.md)) |
| Patrocinadores | Web oficial y camisetas oficiales de la temporada | Rejilla de dos columnas con los 19 patrocinadores y su logotipo sobre plato oscuro neutro (monograma si falta o falla). Chips solo para principal y proveedor técnico; el resto se explica en la ficha. La cronología solo muestra tenencias con fecha y estado verificados: Nike desde 2026; ABANCA no tiene fecha de inicio verificada (ver [ADR 0038](adr/0038-patrocinadores-junta-web-oficial.md)) |
| Títulos y rivalidades | Palmarés y hechos publicados por el club y prensa | Se agrupan por competición y año; no se añaden títulos no documentados |
| Enlaces y redes | Canales oficiales verificados | WhatsApp y twitch solo si el club los publica; el resto queda `null` |

Reglas:

- `data/manual/club_images.yml` es la lista revisable de imágenes descargables; las atribuciones se publican en el `MediaRef` correspondiente. Las tres fotos responden HTTP 200 con `image/jpeg`; las fichas Commons indican CC0 y la de producto 2026-27 declara «Derechos reservados». No se añade ningún binario nuevo en este hito.
- `docs/kits_coverage.md` se regenera con `python -m depor_hub.cli club` y distingue foto verificada, ilustración SVG y falta de imagen. Cobertura actual: 3 fotos y 41 ilustraciones SVG (44/44 con soporte visual).
- El árbol ya versionado `data/public/v1/img/club/` contiene 58 ficheros, incluidos 14 PNG/JPEG rasterizados preexistentes. No se añadieron archivos de imagen; eliminar o sustituir esos ficheros requiere una migración separada porque las rutas del contrato y de la app los usan.
- `club.json` no entra en el `dataHash` deportivo; se valida como los demás ficheros y se escribe de forma idempotente (sin cambios, conserva `updatedAt`).
- Las licencias de terceros de la app se generan con `npm run licenses` desde `package-lock.json` (1.052 paquetes de producción en 16 grupos) y se muestran en Acerca de. No se publica un listado de fuentes de datos en la app.

## Entrenador y cuerpo técnico

La ficha `/coach` se alimenta de tres fuentes y cada dato conserva su procedencia:

1. **Wikidata `Q602465`** (Antonio Hidalgo): fecha de nacimiento (`P569`), lugar (`P19`) y nacionalidad (`P27`). La nacionalidad estructurada tiene prioridad; el lugar de Wikipedia manda sobre el de Wikidata porque la ficha oficial y la wikipedia local son más precisas.
2. **Wikipedia ES** (`Antonio Hidalgo Morilla`): datos del infobox y tablas de «Como jugador» y «Como entrenador». Cada etapa lleva `role` (`player`/`coach`), club, años, partidos y goles. Las filas contiguas del mismo club y rol se unifican al parsear y otra vez en la app (`mergeCareerPeriods`).
3. **Web oficial** (`https://www.rcdeportivo.es/es/depor` y la ficha del entrenador): foto oficial y cuerpo técnico. La foto sale de `og:image` y se le quita el recorte social (`?rect=…&w=…`). El staff solo se publica si aparece en la web oficial; las claves son estables (`head_coach`, `assistant_coach`, `goalkeeping_coach`, `fitness_coach`, `rehab_coach`, `physiotherapist`, `doctor`, `nutritionist`, `psychologist`, `podiatrist`, `analyst`, `delegate`, `kit_manager`).

Reglas:

- El nombre y la nacionalidad de football-data.org no se pisan.
- El balance del entrenador **no se guarda**: la app lo calcula con `coachRecord` desde `fixtures.json`, solo con partidos `FINISHED` y, si hay `since`, desde ese año. No se presenta como histórico completo.
- `data/manual/coach.yml` es la salida generada y revisable de `python -m depor_hub.cli coach`; `--apply` la lleva a `data/public/v1`, y `ingest`/`enrich --apply` la aplican con `--coach`.
- `apply_coach` rellena solo huecos y `reset_coach` retira solo lo que puso el enriquecimiento. La segunda pasada es idempotente (`changed=false`).
- Si la web oficial cambia el HTML, el parser devuelve una lista vacía y la app no muestra la sección: no se rellena con terceros.
- La foto es del club y se enlaza con atribución editorial, igual que las de los jugadores (ADR 0009). No se guardan binarios.

## Cobertura del enriquecimiento — 26-oct-2026

Ejecución `enrich --apply --offline` sobre 28 jugadores: **0 errores, 37 conflictos** (no aplicados o aplicados con la resolución visible en `data/manual/squad_enrich.proposed.yml`).

| Campo | Cobertura |
|---|---|
| Dorsal | 28/28 |
| Contrato | 28/28 (24 generadas + 4 overrides) |
| Altura | 28/28 |
| Peso | 25/28 |
| Lugar de nacimiento | 28/28 |
| Pie preferido | 28/28 (27 generadas + 1 override) |
| Fotos | 28/28 (solo la oficial del club) |
| Cesión (`loanFrom`) | 3/28 |
| Cesión de salida (`loanTo`) | 1/28 (Teun → Al Ain, nota oficial) |
| Carrera | 28/28 |
| Totales de carrera | 28/28 |
| Partidos con el Depor | 28/28 |
| Escudos de carrera | 156/156 entradas (75/75 clubes distintos) |
| Escudos de rivales | 1229/1262 partidos (76/82 rivales distintos; los 20 de LaLiga, al 100 %) |
| Entrenador | Ficha completa (nombre, nacimiento, lugar, nacionalidad, foto, `since`) |
| Trayectoria del entrenador | 15 etapas (jugador y entrenador) con escudo |
| Cuerpo técnico | 21 miembros publicados por la web oficial |
| Redes sociales | 27/28 (19 generadas + 8 aportadas por el usuario) |
| Valor de mercado | 0/28 (solo manual; siempre «Estimación») |

Los 6 rivales sin escudo son históricos de Segunda B (Covadonga, Linares, SD Logroñés, San Fernando CD, UD Logroñés y Zamora); se quedan en `null` y la app pinta un monograma. No se completan con una URL sin fuente. Los huecos no se rellenan sin fuente. Los conflictos se revisan a mano y se documentan en el YAML de propuesta. Los datos manuales que deben sobrevivir a una regeneración viven en `data/manual/squad_overrides.yml` (no en `squad_extras.yml`, que es salida generada).

La salida de `enrich` cuenta solo lo generado: los overrides se suman al aplicar (`--apply`). Por eso el comando muestra 24/28 contratos, 27/28 pies, 27/28 fotos y 19/28 redes, mientras el JSON final tiene 28/28 en los tres primeros campos y 27/28 redes (las 8 que faltaban vienen de overrides). La cesión de salida (`loanTo`) también es manual y no aparece en el recuento generado.

## Sondeo football-data.org — 20-oct-2026

- Plan gratuito con acceso a PD (LaLiga) 2026-27; **sin Copa del Rey (CDR)**.
- Depor: id 560, tla DEP. Plantilla 28 jugadores: posición, nacimiento y nacionalidad 28/28; dorsal y contrato 0/28 en la API.
- 38 partidos del Depor en la respuesta (9 terminados al ingerir), jornada actual 9. Fechas futuras pueden venir a las 00:00 UTC (hora sin confirmar).

## Sondeo football-data.org — 22-oct-2026

- Escudo 20/20 equipos; estadio 20/20 equipos; sede por partido 0/380 (se usa el estadio del local); árbitro 73/380 partidos.

## Club: títulos, rivalidades y medios (ADR 0032)

- **Palmarés**: `data/manual/club.yml` (lista breve) y `data/manual/titles.yml`
  (21 ediciones). Las Copas de 1995 y 2002 y la Liga 2000 quedan `verified` con
  goleadores, minuto, árbitro y entrenador contrastados; el resto conserva el
  palmarés curado con `pending_verification`. `club titles` compara con la tabla
  «Títulos» de BDFutbol (`https://www.bdfutbol.com/es/e/e13.html`) y escribe
  `data/raw/titles.proposed.yml`; nunca aplica cambios sola. La propuesta queda
  fuera de `main` y se revisa a mano.
- **Rivalidades**: `data/manual/rivalries.yml` con seis rivales. El balance se
  obtiene de `https://www.bdfutbol.com/es/p/vs.php?e1=13&e2=<id>` con
  `PoliteClient` (caché, robots.txt, 1 s/host) y se publica en
  `rivalries.json`. Ids verificados: Celta 11, Compostela 12, Oviedo 28,
  Sporting 34, Racing de Ferrol 48, Lugo 76. El Celta queda `verified`; el resto
  de narrativa conserva `pending_verification`.
- **Medios**: `club probe-media` recorre todas las URLs de imagen/vídeo de
  `club.yml`, `titles.yml`, `rivalries.yml` y las fuentes externas de
  `club_images.yml`, además de las rutas locales de `data/public/v1`. Hace HEAD
  (estado, MIME y tamaño) y un GET mínimo para las imágenes (dimensiones); nunca
  descarga binarios al repositorio. El informe `data/manual/club_media.proposed.yml`
  distingue `ok`/`local`/`broken`/`blocked`/`missing` con origen y contexto, y
  esta página registra las URLs rotas o bloqueadas. Una URL rota se queda en
  `null`: no se sustituye ni se inventa otra; solo se aplica a mano con licencia
  y crédito revisados.
- **Letras**: se mantienen las tres letras actuales con
  `lyricsRights.status = unknown`, titular, nota de uso editorial y fecha de
  comprobación. No se afirma permiso de reutilización.

### Rivalidades ampliadas (ADR 0045)

- **Fichero:** `data/manual/rivalries.yml`, seis rivales con `provenance` y
  `status` por bloque. `club rivalries` rellena `head_to_head` desde
  [BDFutbol `vs.php`](https://www.bdfutbol.com/es/p/vs.php?e1=13&e2=11) y
  publica `data/public/v1/rivalries.json`; no reescribe el YAML.
- **Agregados:** `byDecade`, mayor victoria y mayor derrota se calculan con las
  filas del HTML ya parseado y cacheado; no hay peticiones nuevas. Empate en el
  extremo: se publica la fecha más reciente (ADR 0045).
- **Escudos:** Celta desde
  [`crests.football-data.org/558.png`](https://crests.football-data.org/558.png);
  Compostela, Oviedo, Sporting, Racing de Ferrol y Lugo desde su ficha de
  Wikipedia EN. Todos se comprobaron con `club probe-media`; si faltan, la app
  dibuja un monograma.
- **Colores y estadio:** solo el Celta tiene colores con hex verificado
  ([Wikidata Q8749, P465](https://www.wikidata.org/wiki/Q8749)) y estadio
  ([Q1326578](https://www.wikidata.org/wiki/Q1326578)). El resto queda vacío y
  la app usa el degradado neutro; no se deduce del escudo.
- **Goleadores:** agregados por `player id` de las 398 fichas de partido ya
  cacheadas en `data/raw/enrich/club-rivalries`, sin una pasada nueva por
  BDFutbol.
- **Personas compartidas:** intersección real de `P54` (`haswbstatement`) entre
  Deportivo y rival; los años salen de los qualifiers `P580`/`P582`.
- **Fotos:** solo Wikimedia Commons, con autor, licencia, `license_url` y
  enlace a la ficha del archivo. No se copian binarios al repositorio.
- **Vídeos:** no se localizaron vídeos oficiales incrustables para los partidos
  míticos; `video` queda `null` y el bloque se oculta. Los candidatos se
  comprueban con oEmbed y `probe-media` antes de publicarse (ADR 0044).
- **Estado editorial:** el Celta queda `pending_verification` en la narrativa
  ampliada y el resto conserva el mismo estado; lo dudoso va a
  `data/manual/rivalries.proposed.yml`. La app muestra el badge de confianza.

### Fichas ricas de títulos (ADR 0041, 0042 y 0043)

- **Fuente editorial:** `data/manual/title-details.yml` (un bloque por edición
  con `slug` estable) y su salida pública en
  `data/public/v1/title-details/<slug>.json`. `titles.json` solo enlaza con
  `detailSlug`; no duplica el contenido.
- **Liga 1999-2000:** [temporada en Wikipedia EN](https://en.wikipedia.org/wiki/1999%E2%80%932000_Deportivo_de_La_Coru%C3%B1a_season),
  [ficha del partido en BDFutbol](https://www.bdfutbol.com/en/p/p.php?id=21972)
  y dorsales contrastados con la ficha de plantilla de BDFutbol. El partido del
  título (Riazor, 2-0 al Espanyol) se verificó con dos fuentes.
- **Copa 1995:** [final de 1995 en Wikipedia EN](https://en.wikipedia.org/wiki/1995_Copa_del_Rey_final)
  y [crónica de El País del 25-jun-1995](https://elpais.com/diario/1995/06/25/deportes/804031219_850215.html).
  Se publica un único `match` (24-jun, 2-1) con nota de la suspensión y
  reanudación del 27-jun; los dorsales de esa final no se publican porque las
  wikis discrepan. La alineación se apoya en Wikipedia EN/ES y no se inventan
  minutos de cambio.
- **Copa 2002:** [temporada 2001-02 en Wikipedia EN](https://en.wikipedia.org/wiki/2001%E2%80%9302_Deportivo_de_La_Coru%C3%B1a_season),
  [crónica de El País del 7-mar-2002](https://elpais.com/diario/2002/03/07/deportes/1015455601_850215.html)
  y [segunda crónica del mismo diario](https://elpais.com/diario/2002/03/07/deportes/1015455602_850215.html).
  El vídeo `RLWE2_mZbY8` se comprobó en el canal de RC Deportivo; la miniatura
  sigue en `i.ytimg.com`. La hemeroteca se enlaza, no se copia.
- **Pendientes:** las otras 18 ediciones no tienen ficha publicada. Muestran
  «Pendiente de verificación» y no abren una pantalla vacía.
- **Reglas:** imágenes nuevas solo por URL con crédito y licencia (o permiso
  explícito), sin binarios ni IA; prensa solo enlace externo y
  `SHOW_PRESS_IMAGES = false`; vídeo solo tras consentimiento revocable.

### Estadio: gradas, servicios y galería (ADR 0039)

- **Gradas**: la página oficial enumera Tribuna, Marathón, Pabellón y
  Preferencia, cada una superior e inferior. Se publican las 8 con `stand` y
  `tier`; no hay aforo por grada, así que `zones` no lleva asientos.
- **Servicios**: vestuarios, sauna, clínica, sala de recuperación, control
  antidopaje, oficinas, dos videomarcadores, ambigús y aseos, 96 puestos de
  medios, sala de prensa (50 profesionales y 4 protagonistas), Palco de Honor
  (141 plazas, Tribuna Superior), 38 palcos VIP (385 plazas, Preferencia), Área
  1906 (113 plazas, Tribuna Inferior) y Deportienda (300 m²). Cada ficha guarda
  su URL y fecha de comprobación.
- **Accesibilidad**: AsistiDÉ (acompañamiento gratuito con solicitud previa,
  Oficina de Atención al Deportivista) y LiveVoice (audio-descripción desde el
  móvil) salen de notas oficiales de 2025, no de la ficha del estadio.
- **Transporte y aparcamiento**: no se localizó una página oficial con detalle
  verificable; `transport`, `parking` y `accessDetails` quedan `null` y la app
  oculta esas filas. No se copian indicaciones de terceros.
- **Plano**: `planUrl` queda `null` porque no hay plano oficial descargable. La
  app dibuja un esquema SVG propio con las 8 gradas; no promete asientos ni
  aforo.
- **Galería**: 13 fotos verificadas (7 del club y 6 de Commons). Se comprobó la
  imagen una a una para descartar personas identificables en primer plano. Las
  del club usan `Uso editorial del club (sin licencia de reutilización)` y
  `© RC Deportivo de La Coruña`; las de Commons llevan autor, licencia, enlace
  al fichero y fecha. `club gallery --propose` busca candidatos en Commons y
  escribe `data/manual/club_gallery.proposed.yml`, que no se aplica solo.

### Himnos: vídeo, letra y sincronización (ADR 0037)

- **Vídeos confirmados** (comprobados por oEmbed el 19-nov-2026):

  | Himno | URL | Canal | Origen / estado |
  |---|---|---|---|
  | Voa | `https://www.youtube.com/watch?v=mM8hILp6G8c` | Xoel López | `club_official` / `verified` |
  | Fillos de Breogán | `https://www.youtube.com/watch?v=75fs6Wh-mk0` | Mar de Fondo (Jesús Suárez) | `other` / `pending_verification` |
  | El Rock del Deportivo | `https://www.youtube.com/watch?v=TDuYKsOZ-x4` | videomusical | `other` / `pending_verification` |

- **Reproductor**: `react-native-webview@14.0.1` (incluido en Expo SDK 58). El
  WebView y el script de la IFrame API solo se cargan tras pulsar play; sin
  autoplay. El iframe usa `youtube-nocookie.com`. Siempre hay salida «Abrir en
  YouTube».
- **Portada**: miniatura `https://i.ytimg.com/vi/<id>/hqdefault.jpg` con
  `expo-image`; si falla, degradado estable por `id` desde tokens.
- **Letras**: las tres se publican completas por decisión editorial del
  responsable (19-nov-2026), con atribución, titulares y nota de que no se
  afirma permiso de reutilización. `lyricsRights.status` sigue en `unknown`.
- **Sincronización**: `Anthem.lyricsTimed` se rellena solo desde un `.lrc`
  validado con tiempos crecientes. No hay `.lrc` para los himnos actuales y no
  se inventan marcas: mientras no exista uno comprobado contra el vídeo, la app
  usa la letra sin sincronizar. El formato y las reglas están en
  `data/manual/himnos/README.md`.

## Comandos

```bash
python -m depor_hub.cli enrich                       # propuesta, sin aplicar
python -m depor_hub.cli enrich --apply               # aplica y actualiza data/public/v1
python -m depor_hub.cli enrich --apply --offline     # repite desde data/raw/enrich
python -m depor_hub.cli enrich --no-photos           # sin ninguna foto
python -m depor_hub.cli enrich --no-official         # sin web oficial
python -m depor_hub.cli enrich --no-fabril           # sin la plantilla del filial
python -m depor_hub.cli enrich --overrides RUTA      # overrides manuales (por defecto data/manual/squad_overrides.yml)
python -m depor_hub.cli coach                        # regenera data/manual/coach.yml
python -m depor_hub.cli coach --apply                # aplica entrenador y staff
python -m depor_hub.cli enrich --apply --coach data/manual/coach.yml
python -m depor_hub.cli news audit                   # prueba los feeds y muestra la tabla
python -m depor_hub.cli news audit --write-docs      # además actualiza docs/sources.md y el catálogo
python -m depor_hub.cli news                         # publica news.json
python -m depor_hub.cli news --report                # informe de relevancia y clústeres
python -m depor_hub.cli news --offline               # repite desde data/raw/news sin red
python -m depor_hub.cli club                         # publica club.json y docs/kits_coverage.md
python -m depor_hub.cli club-images                  # descarga y normaliza las imágenes locales del club
python -m depor_hub.cli club-images --offline        # comprueba las imágenes presentes sin red
python -m depor_hub.cli club titles                  # publica titles.json y propone diferencias desde BDFutbol
python -m depor_hub.cli club titles --offline        # compara con la caché de BDFutbol, sin red
python -m depor_hub.cli club title-details           # publica las fichas ricas de data/manual/title-details.yml
python -m depor_hub.cli club rivalries               # publica rivalries.json con el balance de BDFutbol
python -m depor_hub.cli club probe-media             # sondea todos los medios y registra fallos en docs/sources.md
python -m depor_hub.cli club gallery --propose --limit 20  # propone fotos libres del estadio (solo YAML de revisión)
```

El workflow `News refresh` (`.github/workflows/news-refresh.yml`) ejecuta la ingesta cada 30 minutos. Data, News y Rivals comparten el grupo `main-write`, hacen rebase antes de empujar, reintentan cinco veces y despliegan Pages con el workflow reutilizable `publish.yml` solo cuando hay cambios; los deploys se serializan en `pages-deploy`. El club es estático: títulos, rivalidades, ficha e imágenes se regeneran a mano cuando cambian los YAML curados, sin workflow periódico.

El workflow `Enrich proposal` (`.github/workflows/enrich.yml`) es manual y solo sube el informe como artefacto. No hace commit.

## Previsualización local de la app

```bash
npm run mobile
```

Arranca Expo y un servidor estático de solo lectura sobre `data/public` (puerto 8000). La app deriva la URL del host de Metro; no hay IPs fijas. Para usar los datos publicados, define `EXPO_PUBLIC_DATA_BASE_URL` en `apps/mobile/.env`. Detalles en `docs/adr/0009-fotos-y-fuente-oficial.md`.

<!-- club-media:start -->
### Sondeo de medios del club — 2026-11-27T17:10:18Z

Generado por `python -m depor_hub.cli club probe-media`. No sustituye ninguna URL: las rotas quedan en `null` y se listan aquí.

OK: **87** · locales: **0** · rotas: **43** · bloqueadas: **0** · ausentes: **0**

| Estado | Contexto | URL o ruta | HTTP / MIME | Motivo |
|---|---|---|---|---|
| broken | kits[0].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1985-86-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1985-86-home.svg |
| broken | kits[1].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1986-87-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1986-87-home.svg |
| broken | kits[2].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1987-88-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1987-88-home.svg |
| broken | kits[3].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1988-89-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1988-89-home.svg |
| broken | kits[4].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1989-90-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1989-90-home.svg |
| broken | kits[5].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1990-91-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1990-91-home.svg |
| broken | kits[6].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1991-92-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1991-92-home.svg |
| broken | kits[7].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1992-93-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1992-93-home.svg |
| broken | kits[8].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1993-94-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1993-94-home.svg |
| broken | kits[9].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1994-95-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1994-95-home.svg |
| broken | kits[10].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1995-96-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1995-96-home.svg |
| broken | kits[11].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1996-97-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1996-97-home.svg |
| broken | kits[12].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1997-98-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1997-98-home.svg |
| broken | kits[13].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1998-99-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1998-99-home.svg |
| broken | kits[14].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/1999-00-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/1999-00-home.svg |
| broken | kits[15].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2000-01-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2000-01-home.svg |
| broken | kits[16].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2001-02-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2001-02-home.svg |
| broken | kits[17].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2002-03-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2002-03-home.svg |
| broken | kits[18].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2003-04-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2003-04-home.svg |
| broken | kits[19].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2004-05-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2004-05-home.svg |
| broken | kits[20].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2005-06-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2005-06-home.svg |
| broken | kits[21].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2006-07-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2006-07-home.svg |
| broken | kits[22].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2007-08-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2007-08-home.svg |
| broken | kits[23].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2008-09-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2008-09-home.svg |
| broken | kits[24].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2009-10-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2009-10-home.svg |
| broken | kits[25].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2010-11-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2010-11-home.svg |
| broken | kits[26].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2011-12-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2011-12-home.svg |
| broken | kits[27].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2012-13-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2012-13-home.svg |
| broken | kits[28].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2013-14-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2013-14-home.svg |
| broken | kits[29].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2014-15-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2014-15-home.svg |
| broken | kits[30].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2015-16-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2015-16-home.svg |
| broken | kits[31].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2016-17-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2016-17-home.svg |
| broken | kits[32].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2017-18-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2017-18-home.svg |
| broken | kits[33].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2018-19-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2018-19-home.svg |
| broken | kits[34].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2019-20-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2019-20-home.svg |
| broken | kits[35].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2020-21-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2020-21-home.svg |
| broken | kits[36].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2021-22-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2021-22-home.svg |
| broken | kits[37].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2022-23-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2022-23-home.svg |
| broken | kits[38].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2023-24-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2023-24-home.svg |
| broken | kits[39].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2024-25-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2024-25-home.svg |
| broken | kits[40].kits[0].image | https://scdn.ovixia.app/images/scn1tr4b/production/2025-26-home.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2025-26-home.svg |
| broken | kits[41].kits[1].image | https://scdn.ovixia.app/images/scn1tr4b/production/2026-27-away.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2026-27-away.svg |
| broken | kits[41].kits[2].image | https://scdn.ovixia.app/images/scn1tr4b/production/2026-27-third.svg | 404 | 404 en https://scdn.ovixia.app/images/scn1tr4b/production/2026-27-third.svg |
<!-- club-media:end -->

> **Nota (2026-11-27):** las 43 URLs rotas son las ilustraciones SVG de equipaciones
> bajo `scdn.ovixia.app`, preexistentes y ajenas a este cambio. El host devuelve 404
> también en su raíz mientras las fotos oficiales del club bajo
> `/images/scn1tr4b/production/*.jpg` responden 200, por lo que se interpreta como una
> caída externa del CDN. No se han sustituido ni eliminado esas URLs: la app ya usa el
> patrón de respaldo cuando falta la imagen.

## Fuentes dentro de la app

Desde la ADR 0047 la app no pinta créditos ni «Fuente: …» en cada ficha. Todo se
consulta en **Ajustes → Fuentes y créditos** (`/sources`), agrupado por partidos,
plantilla, noticias, club, historia, imágenes, tiempo y escudos. Cada grupo
declara fuente, licencia o condición y enlace.

La lista de imágenes no es manual: `apps/mobile/src/features/credits/logic.ts`
recorre los documentos ya descargados (`club`, `news`, `squad`, `titles` y
`rivalries`), recoge `credit`, `author`, `license`, `licenseUrl`, `sourceUrl` y
`caption`, ignora vídeos y deduplica por autor + ficha original. Los metadatos
siguen viviendo en los JSON; la pantalla solo los presenta. Las pantallas con
fotos de terceros muestran un icono «i» de 44 pt que abre esa sección filtrada.
