# Estado del proyecto — 10-dic-2026

H0 (andamiaje), H1 (contratos + ingesta + Pages), H2 (capa de datos), H3 (calendario), **H4 (plantilla + ficha enriquecida, rediseño, escudos, entrenador y cuerpo técnico)**, **H5 (inicio + identidad Cartel/Prensa, iteración 3)**, **H6 (noticias, vídeos y redes curadas)** y **H7 (club, ajustes y acerca de)** implementados; H4, H5, H6 y H7 pendientes de verificación final en dispositivo (ver «Verificación H4», «Verificación H5», «Verificación H6» y «Verificación H7»). Fase 2 en curso: H0.1 (sincronización con `main`), H0.2 (salud del pipeline + `status.json`), el Hito 1 visible (ficha de partido con ciclo de vida y degradación honesta), H3.5 (snapshots congelados), H2 (iconos de fuentes), el detalle de partido con BDFutbol (ADR 0031), el proxy en directo (Worker + fusión en la app) y **H7.1 (club ampliado, ADR 0032)** hechos. Pendiente para cerrar el Hito 4: desplegar el Worker y definir `EXPO_PUBLIC_LIVE_BASE_URL`.

> **Estado operativo (17-nov-2026).** GitHub Actions está **reactivado** y los crons vuelven a publicar y desplegar Pages. **Lote 1 aplicado:** hash normalizado a cualquier profundidad, pasos de Data condicionales, `publish.yml` reutilizable, `main-write` compartido, Health con run rojo si `ok=false` y detección de 0 filas en BDFutbol. **Cadencia mínima (18-dic-2026):** un único `data-refresh.yml` cada 2 h en horas impares UTC agrupa datos, snapshots/fichas de partido, noticias, validación, commit, deploy y smoke; los lunes a las 00:00 UTC añade rivales y estadísticas de jugador. `data-matchday.yml` lo lanza cada 10 min solo en la ventana de partido, Health corre diario a las 07:00 UTC y Club es manual (sin `club-refresh.yml`). El gallego real medido es **212/713 claves (29,7 %)**, no 162/454; sigue pendiente decidir si se completa o se retira. **Lote 2 aplicado:** `squad.json` es un resumen de 30,2 KB (3,3 KB gzip) con 28 detalles en `players/`; Inicio usa `news-home.json` (4,3 KB) y miniaturas WebP; los escudos tienen miniatura WebP de ≤20 KB (la sección baja de 2,3 MB a 210 KB); la cuadrícula de Equipo pide retratos `-small`; y la caché persistida guarda una clave por consulta. **Lote 3 aplicado (16-nov-2026):** `eas.json` con perfiles `preview` (APK) y `production` y versión 1.0.0 (build `8df81fb4-6a02-48aa-adca-55735f3df414`, `preview`/Android **terminado**, `versionCode 1`); la app es offline-first (timeout 8 s, un reintento, splash hasta hidratar la caché); rutas desconocidas y errores de render tienen recuperación; Zod tolera campos nuevos; los recordatorios se serializan y piden alarmas exactas en Android 12+; el refresco de Inicio cubre las seis consultas y «Borrar caché» limpia también la memoria. El arranque está instrumentado con cinco marcas y el protocolo p50/p95 está en `docs/auditoria/ARRANQUE.md`, pendiente de la tanda en un dispositivo real. **Lote 4 aplicado (17-nov-2026):** el botón atrás ya no muestra `(tabs)`, el cartel y el papel oscuro tienen contraste corregido, la tipografía usa una escala única de 8 pasos sin `fontSize` literales, el color y las familias viven en tokens y toda superficie tocable tiene estado `pressed` con entradas de Reanimated. El encabezado de sección es único en toda la app, la rejilla de Club ya no anida tarjetas y el espaciado sale solo de la rejilla 4/8. Queda la auditoría de accesibilidad en dispositivo. **Lote 5 aplicado (17-nov-2026):** la ficha de partido pasa a marcador cartel, alineaciones en dos columnas y una sola línea temporal de goles, tarjetas y cambios; la de jugador es un cromo con dorsal, stats de número grande y un único segmentado; el calendario muestra competición y jornada y destaca el próximo partido; Equipo abre con un cartel de plantilla que integra al entrenador; y Noticias deja un solo truncado con todos los filtros en la hoja. **Lote 6 aplicado (17-nov-2026):** Club deja de ser una rejilla de cajas: las baldosas separan icono y contador, la cronología despliega sus filtros a demanda, los patrocinadores se leen como lista con enlace, el himno oficial abre como cartel y el resto como índice, cada red usa su marca y su color, el museo se presenta como visitante guiado con la cifra de piezas y la ciudad deportiva destaca los 140.000 m² y sus campos. El gallego sigue parcial con caída a ES. Queda la revisión visual con capturas en dispositivo y la decisión de completar o retirar GL. **Lote 7 aplicado (18-nov-2026):** el contrato deja de publicar `social.json`, `keyPlayers` y `marketValueEur` (0 referencias en Pydantic, JSON Schema, Zod y datos); las acciones de las workflows van fijadas por SHA y Dependabot cubre npm, el Worker y `pip`; CI ejecuta los tests del Worker, el smoke del contrato y una auditoría bloqueante con allowlist fechada; `requirements.lock` fija Python con hashes; `squad_enrich.proposed.yml` sale del repositorio; un test ata JSON Schema y Zod y otro verifica que lo publicado no tenga conflictos sin resolver. `provenance` se conserva como traza de fuente por campo.

## Datos reales (sondeo football-data.org, plan gratuito)

- Acceso a PD (LaLiga) 2026-27; sin Copa del Rey. Depor: id 560, tla DEP.
- Plantilla: posición, nacimiento y nacionalidad 28/28.
- Tras el enriquecimiento (26-oct-2026): dorsal 28/28, contrato 28/28, altura 28/28, peso 25/28, lugar de nacimiento 28/28, pie 28/28, cesión de entrada 3/28, cesión de salida 1/28 (Teun → Al Ain), carrera 28/28, totales 28/28, partidos con el Depor 28/28, redes 27/28 y **fotos 28/28**. Valor de mercado 0/28 (solo manual, siempre «Estimación»). Escudos: **156/156** entradas de carrera (**75/75** clubes) y **1229/1262** partidos (**76/82** rivales distintos; los 20 de LaLiga, al 100 %). Los 6 rivales sin escudo son históricos de Segunda B y quedan en monograma. Entrenador: ficha completa de Antonio Hidalgo con 15 etapas y **21** miembros de cuerpo técnico.
- Fuente del enriquecimiento: BDFutbol (carrera, temporadas, totales, dorsal actual, peso y partidos), Wikipedia ES/GL/EN (contrato, cesión, altura y contraste), Wikidata (lugar, altura, pie, dorsal, redes, alias y sitelinks), ficha oficial del club (altura, pie, foto y redes; autoritativa cuando existe) y overrides manuales para redes y cesión de salida. Los conflictos entre fuentes quedan en `data/manual/squad_enrich.proposed.yml`, que ya no se versiona: se descarga como artefacto del workflow `enrich`, lleva `applied` + `resolution` cuando se aplica y lo publicado nunca conserva `confidence: conflict` (`scripts/tests/test_completion.py`).
- Dos fichas de Wikipedia con fecha de nacimiento distinta a la API (Lucas Noubi y Dani Barcia) se descartaron por identidad; su dorsal se recuperó de BDFutbol. No se empareja por nombre si hay fecha y no coincide.
- Estados de partido: TIMED = hora confirmada; SCHEDULED = hora NO fijada (00:00:00Z). Solo fecha en SCHEDULED; hora en Europe/Madrid solo en TIMED. No inventar horas.
- URL de datos: https://angelvilarino.github.io/depor-hub/v1 (meta, standings, fixtures, squad, news y social; los dos últimos opcionales). Contrato v1 en packages/schemas (Pydantic origen, Zod espejo).
- Diagnóstico operativo: `https://raw.githubusercontent.com/angelvilarino/depor-hub/status/status.json` (rama `status`, ADR 0027). La app no depende de él.

## H0.1 — Sincronización con `main` (hecho)

- La copia local estaba 38 commits por delante y 263 por detrás. Se creó la rama de respaldo `backup/local-main-2026-11-04` y se integró solo el trabajo único de H7 (himnos, contrato de club y UI) sobre `origin/main`.
- Se resolvieron conflictos en `README.md`, `docs/ESTADO.md` y `docs/sources.md`; la cadencia real de noticias es **30 min**. El ADR de club se renumeró a **0026** para no chocar con el 0025 de publicación.
- Se restauró `rivals.json` con **19/19** históricos de BDFutbol y se añadió una guarda: una pasada con 0 históricos no sobrescribe la publicación anterior.
- Se corrigió Home para no mostrar como resultado un `FINISHED` con hora futura.
- Verificación: `ruff`, **185 pytest**, `typecheck`, `lint`, **268 tests / 31 suites** y esquemas sin diferencias.

## H0.2 — Salud del pipeline y `status.json` (hecho, ADR 0027)

- `health.yml` lee los últimos runs de `main` de Data/Health/CI (un PR de Dependabot no apaga el semáforo), resume los JSON publicados y publica `status.json` en la rama `status` una vez al día. No usa Pages: el diagnóstico sobrevive a un deploy roto. Publica el estado y **después** pone su run en rojo si `ok=false`; su propio run no cuenta para `ok` para evitar un bucle (PIPE-12). El run en curso pasa `--current-workflow health.yml`: tras una parada larga no puede observar su propia ejecución, así que su frescura no depende de runs anteriores y el primer Health puede recuperar el verde.
- `status.json` distingue presencia de ficheros y conclusión de workflows; cada workflow tiene su ventana de frescura (Data 6 h, Health 30 h) y `CI` no caduca. El club es estático y no tiene workflow. `cmd_status` sale con código 1 si el estado es rojo y `--soft` permite publicarlo igualmente.
- Data comparte el grupo `main-write` y el workflow reutilizable `publish.yml`; Pages se serializa en `pages-deploy` y hay un deploy por commit (PIPE-06, PIPE-16). El push reintenta 5 veces con `git rebase --abort` ante conflictos transitorios.
- No hay cron externo implementado ni se promete uno; la operación manual está en [`docs/operations.md`](operations.md).

## Hito 1 — Ficha de partido y ciclo de vida (hecho, ADR 0028)

- La ficha `/match/[id]` distingue **próximo**, **en juego**, **terminado** y
  **pendiente de actualizar** con `matchPhase`. Solo los partidos futuros ofrecen
  recordatorio y calendario; un `TIMED` ya pasado no se presenta como futuro ni
  como resultado.
- Un partido terminado muestra marcador, descanso, sede, árbitro y jornada, pero
  **no inventa** eventos, alineaciones ni estadísticas: una tarjeta explica que
  la fuente actual solo publica marcador y estado, y atribuye los datos a
  football-data.org. En directo se actualizan marcador y estado, nada más.
- Calendario e Inicio usan el mismo `now` para no mostrar como resultado un
  `FINISHED` con hora futura.

## H3.5 — Snapshots congelados (hecho)

- `python -m depor_hub.cli snapshots` escribe un JSON por partido `FINISHED` o
  `AWARDED` con marcador final en `data/public/v1/snapshots/<season>/<matchId>.json`.
  `data-refresh.yml` lo ejecuta tras la ingesta, antes de validar y publicar.
- El contrato `MatchSnapshot` (Pydantic → JSON Schema → Zod) solo contiene lo que
  publica la fuente: equipos, marcador, fecha, jornada, fase, sede, árbitro y
  `deporIsHome`. Los campos desconocidos quedan en `null`.
- Los snapshots son **inmutables**: una segunda pasada los omite y solo `--force`
  los reescribe. Si el partido ya no está en `fixtures.json`, la app lee el
  snapshot; si el snapshot no existe (404) o no valida, muestra el vacío de
  siempre. La app nunca depende de que el snapshot exista.
- Generados **11 snapshots** de la temporada 2026-27 en la primera pasada.
- Pruebas nuevas: congelación, idempotencia, `--force`, validación del ejemplo,
  snapshots publicados y fallback de la ficha sin partido en `fixtures.json`.
- Verificación: `ruff`, **188 pytest**, `typecheck`, `lint`, **281 tests / 34
  suites** y esquemas regenerados sin diferencias.
- Decisiones en [`docs/adr/0028-snapshots-partidos-terminados.md`](adr/0028-snapshots-partidos-terminados.md).

## Detalle de partido con BDFutbol (hecho, ADR 0031)

- `python -m depor_hub.cli match-details` publica un JSON por partido terminado
  en `data/public/v1/match-details/<season>/<matchId>.json`, con el `id` de
  football-data.org como clave. `data-refresh.yml` lo ejecuta tras los snapshots.
- Incluye alineaciones (titulares, suplentes y entrenador), goles (con penalti,
  propia puerta y marcador posterior), tarjetas y cambios. **No** incluye fotos,
  escudos, textos, estadísticas ni eventos deducidos. Lo desconocido es `null`.
- El emparejamiento con BDFutbol exige los dos equipos y una fecha a menos de
  tres días; si hay empate entre candidatos no se publica detalle. Si el
  marcador de BDFutbol no coincide con el publicado en `fixtures.json`, tampoco
  se publica. Una sustitución solo se empareja cuando hay exactamente un jugador
  que sale y otro que entra en el mismo minuto; si no, se publican las dos
  mitades por separado.
- Escritura única: una segunda pasada omite los ficheros existentes; solo
  `--force` los reescribe. Si BDFutbol no tiene la ficha, el comando avisa pero
  **no bloquea** la publicación de fixtures, snapshots o club.
- La app lee el detalle con `useMatchDetail` y lo pinta solo en partidos
  terminados. Un 404 o un JSON inválido vuelven al aviso honesto de siempre; el
  directo sigue mostrando únicamente marcador y estado.
- Riesgo legal: el responsable asumió el riesgo el 05-nov-2026 (opción C del
  [informe](bdfutbol-legal-risk.md)); se publican solo hechos y se atribuye la
  fuente.
- Generados **11 detalles** de 2026-27. Pruebas en
  `scripts/tests/test_match_details.py` y `matchDetail.test.tsx`.

## H2 — Iconos de las fuentes de noticias (hecho)

- Las cinco fuentes activas declaran en `data/manual/news_feeds.yml` un
  `iconUrl` oficial verificado (favicon o `apple-touch-icon` del propio medio).
  `build_news` lo copia a `news.json`; el contrato no cambia.
- La tarjeta de Noticias y la portada cargan el icono con caché de imagen y
  caen al monograma estable si falta, falla o el medio lo retira. No se rastrean
  portadas ni se descargan logos al repositorio.
- Una prueba exige icono https en las cinco fuentes activas y comprueba que el
  pipeline lo publica. Decisiones en
  [`docs/adr/0029-iconos-fuentes-noticias.md`](adr/0029-iconos-fuentes-noticias.md).

## Hito 4 — Directo (implementado, pendiente de desplegar)

- `workers/live-proxy` es un Cloudflare Worker de solo lectura con una única
  ruta `GET /v1/fixtures.json` que devuelve el mismo contrato que la app, solo
  con los partidos del Depor. El token de football-data.org vive como secreto del
  Worker y nunca en el bundle. Cachea 60 s en el edge; la app refresca cada 60 s.
- La transformación publica equipos, marcador final y de descanso, estado,
  jornada, fase, sede, árbitro y `deporIsHome`. **No publica ni deduce eventos,
  alineaciones o estadísticas.**
- `mergeFixtures` superpone por `id` los partidos del proxy sobre la publicación
  estática. Un fallo, una URL ausente o un proxy más antiguo que la publicación
  se ignoran: la app conserva lo estático y nunca retrocede un resultado.
- Sin `EXPO_PUBLIC_LIVE_BASE_URL` no hay ninguna petición en directo. El modo
  terminado sigue funcionando con snapshots (ADR 0028).
- Pruebas: 4 del Worker (filtro, orden, marcador ausente, árbitro y temporada) y
  4 de fusión en la app. Decisiones en
  [`docs/adr/0030-proxy-directo-worker.md`](adr/0030-proxy-directo-worker.md).
- **Pendiente:** desplegar con `wrangler` y definir la variable en el entorno de
  build. No hay cuenta/token de Cloudflare en esta sesión.

## H3 — Calendario (hecho)

Ver `docs/adr/0005-calendario-y-recordatorios.md` y `0006-escudos-sede-arbitro.md`.

## H4 — Equipo, ficha y entrenador (implementado, ADR 0007 + 0008 + 0009 + 0011 + 0012 + 0014)

- **Pestaña Equipo v2 (ADR 0014):** sin edad media; buscador por nombre o dorsal con botón de borrar y teclado que se oculta al hacer scroll; chips Todos/POR/DEF/MED/DEL en una fila con contador; conmutador **cuadrícula/lista** solo con iconos (`grid-outline`/`list-outline`), 44 pt y preferencia persistida en Zustand. Cabecera de lista `# / Jugador / Edad` sin truncar, tarjetas compactas y etiqueta **Cedido** cuando hay `loanTo`. La tarjeta del entrenador muestra foto, nombre y nacionalidad y navega a `/coach`. El banner de frescura solo aparece si los datos tienen más de 12 h o si hay error/sin conexión. Se usa `FlatList`, no FlashList: 28 jugadores no justifican una dependencia nativa extra.
- **Ficha de jugador v2 (ADR 0014):** hero compacto con retrato de 96 pt y modal con atribución/licencia/enlace, dorsal grande y fila de identidad con escudo del Depor, bandera, nacionalidad, posición y edad. Selector **«Depor 26-27 | Carrera»** para la franja **PJ · G · min · TA · TR** (sin asistencias) y tres pestañas **Resumen/Partidos/Carrera**: bio, redes y pendientes; partidos con escudo, Local/Visitante, marcador, chip G/E/P y enlace a `/match/[id]`; timeline con escudos y periodos unificados. Las filas no se truncan. El botón de volver dice **«Equipo»** y ajustes es un icono neutro de al menos 44 pt.
- **Entrenador y cuerpo técnico (ADR 0014):** ficha `/coach` con foto oficial, datos personales, balance calculado desde `fixtures.json` (`coachRecord`, solo `FINISHED` y desde `since`), selector jugador/entrenador y cuerpo técnico agrupado por rol. Fuentes: Wikidata `Q602465` para datos personales, Wikipedia ES para trayectoria y web oficial para foto y staff. `data/manual/coach.yml` es salida generada (`python -m depor_hub.cli coach`); `ingest` y `enrich --apply` aceptan `--coach`. No se publica un miembro del staff que la web oficial no publique.
- **Accesibilidad:** controles de 44 pt, etiquetas y estados (`selected`/`expanded`), escalado de texto y `useReducedMotion` para desactivar el fundido del modal cuando el sistema lo pide. `win`/`draw`/`loss` tienen contraste AA ≥ 4,5 en claro y oscuro.
- **Fotos:** **solo la foto oficial del club** (ficha del jugador o noticia de presentación), enlazada con crédito editorial y siempre como foto de perfil. No se guardan binarios en el repo. Si no hay foto o falla la carga, se usa el avatar de iniciales.
- **Escudos (ADR 0012):** `CareerEntry.crestUrl` y `PlayerMatch.opponentCrestUrl`, aditivos y con `default(null)`. Prioridad football-data.org (fixtures) → Wikidata `P154` + Commons a 96 px → overrides `data/manual/club_crests.yml`. Filiales/reservas pueden heredar la matriz; un club senior sin `P154` no. Ambigüedad, `P154` ilegible o imagen apaisada ⇒ `null` (monograma). Caché en `data/raw/enrich/crests.json`, invalidada por `mtime` de fixtures/overrides.
- La ficha oficial del club (`/depor` y `/depor-fabril`) es autoritativa para altura, pie y foto cuando existe; los conflictos se registran con el valor aplicado y la resolución.
- Contrato ampliado de forma aditiva: `Player.birthPlace`, `preferredFoot`, `loanFrom`, `loanTo`, `weightKg`, `social`, `photos`, `career`, `careerTotals`, `deporMatches`, `provenance`; `CareerEntry.crestUrl` y `CareerEntry.role`; `PlayerMatch.opponentCrestUrl`; `Coach` gana `birthDate`, `birthPlace`, `photoUrl`, `since`, `contractUntil`, `career`, `staff` y `provenance`; nuevo `StaffMember`. Los esquemas JSON y el espejo Zod se regeneraron con `default(null)`/`default([])`/`default('player')` para tolerar JSON y caché anteriores.
- Cada campo enriquecido lleva `source`, `confidence` (`verified`, `cross_checked`, `single_source`, `estimated`) y `capturedAt`. Los conflictos no se ocultan: los aplicados dejan `applied` y `resolution`; los no aplicados se quedan en `null`.
- `data/manual/squad_extras.yml` es **salida generada**; los datos manuales viven en `data/manual/squad_overrides.yml` (se cargan con `--overrides`). Así una regeneración no pisa correcciones ni fotos puntuales.
- `npm run mobile` sirve `data/public` en local además de arrancar Expo; la URL se deriva del host de Metro (sin IPs fijas). `.env.example` documenta las variables.
- La app está en **Expo SDK 58** (React Native 0.88, React 19.3). `npx expo install --check` valida las dependencias contra el mapa local de SDK 58; en esta sesión la red estuvo deshabilitada. RNGH quedó en `~3.3.0`, la versión que recomienda ese mapa.
- Fuentes y límites detallados en `docs/sources.md`; decisiones en `docs/adr/0008-enriquecimiento-fuentes-libres.md`, `0009-fotos-y-fuente-oficial.md`, `0011-rediseno-equipo-y-ficha.md`, `0012-escudos-de-clubes.md` y `0014-entrenador-y-cuerpo-tecnico.md`.

### Comandos de enriquecimiento

```bash
python -m depor_hub.cli enrich                       # propuesta, no toca datos públicos
python -m depor_hub.cli enrich --min-confidence cross_checked --apply
python -m depor_hub.cli enrich --apply --offline     # repite desde data/raw/enrich
python -m depor_hub.cli enrich --no-photos           # sin ninguna foto
python -m depor_hub.cli enrich --no-crests            # sin resolver escudos
python -m depor_hub.cli enrich --fixtures data/public/v1/fixtures.json
python -m depor_hub.cli enrich --club-crests data/manual/club_crests.yml
python -m depor_hub.cli enrich --overrides data/manual/squad_overrides.yml
python -m depor_hub.cli enrich --export-template data/manual/squad.csv
python -m depor_hub.cli enrich --import-csv data/manual/squad.csv
python -m depor_hub.cli coach                        # regenera data/manual/coach.yml
python -m depor_hub.cli coach --apply                # aplica entrenador y staff a data/public/v1
python -m depor_hub.cli enrich --apply --coach data/manual/coach.yml
```

Antes de una resolución online real de escudos, borra `data/raw/enrich/crests.json` si hiciste una pasada `--offline`: la caché guarda también los `null` y los reutilizaría.
El workflow `Enrich proposal` es manual (`workflow_dispatch`), sube el YAML propuesto como artefacto y **no hace commit**.

### Verificación H4

```bash
source .venv/bin/activate && pip install -e "scripts[dev]"
ruff check scripts && pytest scripts
python -m depor_hub.cli schemas && git diff --exit-code packages/schemas
npm run lint && npm run typecheck && npm test
# idempotencia del enriquecimiento y del entrenador
python -m depor_hub.cli enrich --apply --offline   # segunda pasada: changed=false
python -m depor_hub.cli coach --apply --offline    # segunda pasada: changed=false
```

Probar en iPhone: `npm run mobile` (sirve `data/public` en local), pestaña Equipo (cuadrícula/lista solo con iconos, buscador con borrar, chips en una fila, cabecera `# / Jugador / Edad`, etiqueta «Cedido» y tarjeta del entrenador), tocar un jugador (hero con dorsal grande, selector «Depor 26-27 | Carrera», tres pestañas, partidos con escudo/enlace, trayectoria con escudos y pendientes), abrir la ficha del entrenador (foto, datos personales, balance, selector jugador/entrenador y staff), abrir una red social y la ficha de la foto, activar «Reducir movimiento» en el sistema y comprobar que el modal no anima, cambiar idioma ES/EN/GL, modo oscuro y modo avión (la plantilla sigue visible con el banner solo si procede).

## H5 — Inicio e identidad «Cartel + Prensa» (iteración 3; ADR 0015, 0017, 0019–0024)

- **Orden de Inicio:** marca no oficial → (resultado final si tiene menos de 24 h) → próximo partido → rival → temporada → titulares. El aviso de partido aplazado vive dentro del cartel del próximo partido para no intercalar otra tarjeta.
- **Sistema visual:** `PosterCard` para partido, rival y resultado; `PaperCard` para temporada, tabla y prensa. Tokens de color, tipografía por rol, radios y movimiento en `src/theme/tokens.ts`. Barlow Condensed, Source Serif 4 e Inter se cargan localmente bajo OFL; los tres archivos suman **776.496 bytes**. El splash espera a las fuentes y la app conserva fallback de sistema; el arranque <2,5 s no se ha medido todavía en un móvil de gama media.
- **Marca:** `BrandMark` usa el escudo remoto dentro de Inicio (`SHOW_CLUB_CREST_AS_BRAND=true`) y muestra el aviso de proyecto no oficial. Icono, splash y ficha de tienda conservan el monograma DH. `SHOW_RIVAL_PHOTOS=false`; no se descargan ni muestran fotos de técnicos o jugadores rivales.
- **Próximo partido:** cartel simétrico, casillas de cuenta atrás con segundos en componente aislado, estados en juego/pendiente/final y acciones de recordatorio/calendario. El tiempo previsto se presenta como talón horario con icono SVG, temperatura, barra de lluvia, viento y detalle ±3 h cuando existe; atribución Open-Meteo, datos cacheados con antigüedad y límites de coordenadas/horizonte.
- **Rival:** resumen tocable y ficha `/rival/[teamId]`; enseña entrenador de football-data.org, forma, BDFutbol H2H total con barra G/E/P, confianza y fuente enlazada, y hasta cinco cruces con escudos. `keyPlayers` se retiró del contrato en el Lote 7: viajaba vacío en los 19 rivales y ninguna pantalla lo leía. Se decidió omitir estadísticas y fotos individuales de la plantilla rival porque no se eligió una fuente gratuita fiable que cubra 2026/27.
- **Temporada:** cabecera con temporada/jornada; resumen compacto sin repetir posición y puntos de la mini-tabla; cinco cromos con escudo del rival, resultado en letra y selección por defecto del más reciente. El detalle y punto del gráfico se sincronizan; el gráfico SVG permite arrastrar y ofrece acciones accesibles de jornada anterior/siguiente. La mini-tabla vive en una segunda tarjeta para acortar el bloque. Sin datos opcionales, se ocultan detalle y gráfico y se conserva el resumen derivado de clasificación/fixtures.
- **Noticias en Inicio:** una destacada con miniatura del feed o monograma, cuatro filas, fuente y hora relativa; `alsoIn` se despliega y enlaza a los otros medios. No se scrapean páginas: `iconUrl` usa el favicon oficial verificado (ADR 0029) y cae al monograma si falla. El algoritmo agrupa nombres de eventos compartidos en títulos/extractos dentro de 48 h; las tres entradas reales de Falas Dépor se publican como una sola historia. El test de Alberto Molina confirma que «Deportivo» y el apellido/homonimia no bastan: se rechaza como irrelevante.
- **Contrato y privacidad:** se retira `whatIsAtStake` del modelo, esquema y datos nuevos; Zod y Pydantic ignoran esa clave al leer cachés H5.2 antiguos. No se añadió `API_FOOTBALL_KEY` ni se incorporó una clave al bundle.
- **Pruebas H5:** cobertura añadida de contraste AA por parada de degradado/monograma, selección pura de puntos del gráfico, interacción de racha y marcador, fecha relativa, compatibilidad del contrato, Home y ficha de rival sin estadísticas individuales.

### Verificación H5.3

```bash
source .venv/bin/activate && ruff check scripts && pytest scripts
python -m depor_hub.cli schemas && git diff --exit-code packages/schemas
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm run lint
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm run typecheck
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm test
```

Para revisar en iPhone: claro/oscuro, texto grande, reducir movimiento, resultado final, próximo partido `TIMED`/`SCHEDULED`, error/offline de Open-Meteo, recordatorio/calendario, ficha del rival y gesto del gráfico. La prueba de inicio <2,5 s requiere un móvil de gama media y queda pendiente; las fuentes ocupan 776.496 bytes en el repo. El icono y splash DH se mantienen sin cambios.

## H6 — Noticias curadas, historias y filtros (implementado, ADR 0018)

- **Catálogo:** `data/manual/news_feeds.yml` tiene **5 fuentes activas** (RC Deportivo YouTube, Riazor.org, DXT Campeón, La Voz de Galicia y Marca) y **11 descartadas** con su motivo. Se eliminaron los agregadores de Google News y los feeds generalistas que no aportaban señal real. Detalle y auditoría en `docs/sources.md`.
- **Pipeline:** `scripts/depor_hub/news/` (`fetch`, `normalize`, `relevance`, `tags`, `cluster`, `build`, `ingest`, `audit`, `parse`) con `httpx`, `xml.etree`, User-Agent identificable, 1 s por dominio, `ETag`/`If-Modified-Since` y caché en `data/raw/news/`. Sin dependencias nuevas más allá de las ya presentes.
- **Relevancia:** «Deportivo» a secas no cuenta. Solo suman club, `Dépor`, Fabril, Abegondo, Riazor con contexto, plantilla, entrenador y rivales con contexto. Se excluyen otros «Deportivo», el Riazor de playa/sucesos y los apellidos comunes. Un titular cuyo único apoyo está en el extracto se descarta como `solo_extracto`. Umbral configurable y motivos de descarte en `--report`.
- **Etiquetas:** taxonomía cerrada (`fichajes`, `cantera`, `lesiones`, `partido`, `afición`, `club`, `opinión`), máximo dos, nunca equipos ni jugadores. `lesiones` no se deriva de una muerte; `partido` exige contexto.
- **Clústeres:** misma URL = mismo ítem; ventana ±48 h; similitud base 0,52, entidades 0,44 y solapamiento de palabras ≥ 0,55. Dos piezas distintas del mismo medio o del mismo jugador no se fusionan. Representante por prioridad y antigüedad; `id` estable heredado; resto en `alsoIn`. Calibración real en los tests (pares 0,548 y 0,474 fusionados; mismo jugador ≈0,20 no).
- **Retención y fallos:** 14 días y máximo 150 historias. Si una fuente falla, sus historias anteriores se conservan; si fallan todas, `AllFeedsFailed` hace que el CLI salga con código 1 y no se publica. La escritura es idempotente por hash y por texto exacto.
- **Contrato:** se rompe `/v1/` de forma autorizada. `news.json` pasa a `{ updatedAt, sources, stories }`; `sources.json` desaparece. Pydantic → JSON Schema → Zod con `default`. `social.json` se retiró en el Lote 7: Noticias ya no lo mostraba y ninguna pantalla lo consumía.
- **CLI:** `python -m depor_hub.cli news [--dry-run] [--offline] [--report] [--force] [--threshold N]`; `news audit` y el alias `news ingest` se mantienen.
- **Workflow:** la ingesta vive hoy en la pasada única de `data-refresh.yml` (cada 2 h), con `workflow_dispatch` y `force`, caché `data/raw/news`, `concurrency.group: main-write` y `cancel-in-progress: false`. Commit solo con cambios, `rebase` antes de publicar y deploy con el reusable `publish.yml` solo si cambió algo. Si no responde ninguna fuente, se conserva `news.json` y el resto de datos se publica igualmente; `source-alert` deja el run en rojo.
- **App:** `SectionList` por día en `Europe/Madrid`; cabecera que scrollea con recuento, no leídas y «Marcar leídas»; barra sticky con búsqueda expandible, Todo/Artículos/Vídeos, chips de grupo y filtros; hoja inferior de fuentes y etiquetas; tarjeta con monograma, título a 3 líneas, extracto a 2, miniatura de 72 px, dos etiquetas pulsables y `+N medios` desplegable. Leídos en Zustand con poda, confirmación y deshacer; contador <100 o `99+`; búsqueda con debounce sobre título/medio/etiquetas. Filtros no persistentes.
- **Home:** cinco titulares, resueltos con `sources`, y «Ver todas».
- **i18n:** ES y EN con paridad exacta; GL 212/713 (29,7 %) con caída a ES. Las claves nuevas del Lote 6 también caen a ES; completar o retirar GL sigue siendo una decisión abierta.
- **Pruebas:** **154 pytest** y **204 tests / 26 suites** en la app, incluidos contrato compartido, relevancia, etiquetas, clústeres reales, retención, fallo parcial/total, estados de la pestaña, búsqueda, grupos, hoja de filtros, `alsoIn`, leídos con deshacer y apertura externa.

### Verificación H6

```bash
source .venv/bin/activate && ruff check scripts && pytest scripts
python -m depor_hub.cli schemas && git diff --exit-code packages/schemas
npm run lint && npm run typecheck && npm test
python -m depor_hub.cli news audit --write-docs
python -m depor_hub.cli news --interval 1 --report
python -m depor_hub.cli news --offline
```

Probar en iPhone: pestaña Noticias con historias agrupadas por día, búsqueda expandible, segmento Todo/Artículos/Vídeos, chips de grupo, hoja de fuentes y etiquetas, «Limpiar (n)», tarjeta con monograma/miniatura, despliegue de `+N medios`, abrir artículo y vídeo, marcar leídas con confirmación y deshacer, y Home con cinco titulares. Repetir con modo avión (caché visible con banner), con `news.json` ausente y con filtros que no dejen resultados.

## H7 — Club, ajustes y acerca de (implementado, ADR 0026)

- **Contrato `club.json`:** nuevo objeto raíz `{ updatedAt, identity, anthems, crests, kits, stadium, tickets, museum, trainingCenter, board, sponsors, titles, rivalries, facts, links }` (32 KB). Pydantic → JSON Schema → Zod con `default(null)`/`default([])`. Lo desconocido queda en `null`; el aforo publica fuente, confianza y estado, y el museo incluye una galería opcional. `club.json` se valida como el resto de ficheros, pero se excluye del `dataHash` deportivo (`SPORTS_FILES`): un cambio editorial no invalida la caché de clasificación/plantilla/partidos.
- **Aforo coherente:** `Capacity.total` se valida contra la suma de `breakdown` en Pydantic y en la app. Se publica **32.490 localidades sentadas**, según la web oficial y con contraste independiente; las cifras de palco/VIP/Área 1906/medios no se agregan sin confirmar que sean asientos adicionales. El valor alternativo 34.611 sigue fuera por falta de fuente identificada.
- **Imágenes locales:** 58 originales + 13 miniaturas WebP en `data/public/v1/img/club/` (14 escudos + 44 equipaciones: 43 vectoriales SVG y la local 2026-27 en JPEG). El contrato guarda rutas relativas (`img/club/escudos/1906.png`, `img/club/escudos/1906-thumb.webp`, `img/club/equipaciones/1999-00-home.svg`); `clubImageUrl` las resuelve contra la base de datos y `ClubImage` encadena medio verificado → miniatura → original (o un marcador si todo falla). La línea de tiempo de Escudo usa la miniatura; el modal conserva el PNG de 512 px. `docs/kits_coverage.md` registra la cobertura real: 42 temporadas, 44 equipaciones, 44 con imagen.
- **Himnos:** «Voa» (oficial, 2026, Xoel López y créditos), «Fillos de Breogán» (no oficial, 2020, Jesús Suárez / Mar de Fondo) y «El Rock del Deportivo» (popular/histórico, 1987, Gandy Cacahué). Las letras viven en `data/manual/himnos/<id>.txt` y se mostraron completas por decisión editorial con `lyricsRights.status = unknown` (ADR 0037); desde H7.13/ADR 0048 la app ya no pinta ni comparte letras. Los tres vídeos se reproducen dentro de la app con un WebView perezoso; el de «Voa» es oficial y los otros dos se etiquetan «Vídeo no oficial». Véase H7.5 y H7.13.
- **Pantallas:** pestaña Club con identidad, datos y accesos; ruta dinámica `/club/[section]` para himnos, escudo (carrusel de 14 versiones, eje temporal proporcional y visor modal), equipaciones (SectionList por década con selector rápido, imagen o marcador, tipo, fabricante y patrocinadores), estadio (cabecera, ficha en baldosas, plano esquemático de las 8 gradas, servicios oficiales, historia y galería filtrable), museo, ciudad deportiva, junta (entrenador desde `squad.json`, sin duplicarlo), patrocinadores, títulos (contador de siete oficiales, carrusel de héroes, barra de categorías y «Otros títulos» plegado), rivalidades (carrusel de escudos con los derbis primero, cartel con parallax, contadores, barra G/E/P, barras por década, partidos míticos con hoja de detalle, últimos cinco cruces, goleadores, personas compartidas, curiosidades, galería y pie de fuentes) y redes/contacto; ruta propia `/club/titulo/[slug]` para las fichas ricas de las siete ediciones oficiales (ADR 0043 y 0049). Todas cubren carga, vacío, error con reintento y offline con `FreshnessBanner`.
- **Ajustes:** «Borrar caché de datos» elimina solo la caché persistida de TanStack Query (`persister.removeClient()`), con confirmación, sin tocar ajustes ni recordatorios. La caché vive en una clave por consulta (`deporhub-query:<hash>`), no en un único documento. Muestra versión de la app, `meta.dataHash`, `updatedAt` y enlace a Acerca de.
- **Acerca de:** nombre y versión, aviso de proyecto no oficial, contacto (incidencias del proyecto) y licencias de terceros agrupadas. `npm run licenses` genera de forma determinista `apps/mobile/src/data/licenses.json` desde `package-lock.json`: **729 paquetes de producción en 15 grupos** (~68 KB, sin fecha). No se listan fuentes de datos.
- **i18n:** ES/EN con paridad exacta; GL 212/713 sin claves extra y con caída a ES. Letras y nombres propios no se traducen. Las claves nuevas del Lote 6 se añaden a ES/EN y caen a ES en GL; las 501 claves restantes siguen pendientes de decisión.
- **Pruebas:** **272 pytest** y **350 tests / 45 suites** en la app. Cubren suma de aforo, agrupación por década, orden de temporadas, `clubImageUrl`, validación del `club.yml` y las letras reales, contrato compartido, idempotencia, fuentes de imagen y renders de Club, Himnos con y sin letra, Escudo, Equipaciones con imagen/marcador, Estadio, Museo, Ciudad deportiva y Redes.

### H7.1 — Club ampliado: títulos, rivalidades y medios (hecho, ADR 0032)

- **Contrato aditivo:** `Anthem.media`, `Anthem.lyricsRights`, `CrestVersion.media`, `Kit.media`, `Stadium.schedule/accessDetails/capacityAlternatives/tenants/media`, `Sponsors.details` y `Club.media`. `DataStatus` (`verified`/`pending_verification`) y los campos de detalle `coach`, `referee`, `goalScorers`, `tier` y `media` completan títulos y rivalidades. Los campos legados (`image`, `lyrics`, `official`...) no cambian. Pydantic → JSON Schema → Zod con `default(null)`/`default([])`.
- **Derechos de las letras:** las tres letras se mantienen con `lyricsRights.status = unknown`, titular, licencia de uso editorial, nota y `verifiedAt`. No se afirma permiso de reutilización.
- **Ficheros opcionales:** `titles.json` (21 ediciones; detalles de finales, entrenadores y plantillas estacionales cuando están documentados) y `rivalries.json` (6 rivalidades con balance de BDFutbol: Celta 133 partidos, Compostela 11, Oviedo 99, Sporting 96, Racing de Ferrol 41, Lugo 18; Celta `derbi`/`verified`). `validate` los acepta ausentes (404 = sin datos); `useTitles`/`useRivalries` los leen de forma opcional.
- **Pipelines:** `club titles` compara con la tabla «Títulos» de BDFutbol y escribe `data/raw/titles.proposed.yml` sin aplicar. `club titles --details` (manual) enriquece esa propuesta con finales, goleadores y plantillas estacionales de BDFutbol (`temporada → competición → Final → ficha`), contrasta las finales de Copa con Wikipedia y marca `match`/`match_with_unresolved`/`conflict`/`single_source`; `--max-editions` y `--no-wikipedia` acotan la pasada. Los minutos discrepantes quedan en `null`; el enriquecimiento nunca cambia automáticamente `titles.yml`. Las finales a doble partido se listan como `final_matches` y no se comparan como final única. `club rivalries` rellena `headToHead` con `PoliteClient` y conserva el JSON anterior si no hay ningún balance; `club probe-media` recorre los medios de `club.yml`, `titles.yml`, `rivalries.yml` y `club_images.yml` (HEAD + GET mínimo para dimensiones), comprueba las rutas locales y escribe `club_media.proposed.yml` y la sección de fallos de `docs/sources.md` sin copiar binarios ni sustituir URLs. El club es estático: no hay workflow periódico y sus documentos se regeneran a mano cuando cambian los YAML curados (PIPE-08).
- **Ids verificados de BDFutbol:** Compostela `e12`, Oviedo `e28`, Sporting `e34`, Racing de Ferrol `e48`, Lugo `e76`; Celta `e11`. Documentados en `data/manual/bdfutbol_teams.yml`.
- **Pruebas:** pruebas de club para títulos, propuesta, rivalidades, idempotencia, recolección de medios, HEAD/GET, estados `ok`/`local`/`broken`/`blocked`/`missing`, caché offline y actualización idempotente de `docs/sources.md` con `httpx.MockTransport`. H4 añade HTML sintético para enlaces de competición, fila `Final`, ficha de partido, plantilla (porteros sin goles encajados), wikitext de Wikipedia y un `build_title_details` completo que verifica `match`/`conflict` sin modificar `titles.yml`; H5 audita y prueba `club rivalries` con caché offline, campos manuales vacíos (`iconicMatches`, `facts`, `media`), validación de `tier` y justificación de exclusión de Racing de Santander; H6 completa la compatibilidad hacia atrás en Zod para `Titles` y `Rivalries` y verifica la estabilidad del buster `data-v7`; `pytest` completo (225) y `npm test` (290 / 34 suites) en verde. `club` sigue siendo idempotente (`changed=false` en la segunda pasada).

### H7.2 — Revisión editorial inicial del Club (implementado parcialmente, ADR 0033)

- **Base compartida:** nuevos `HeroHeader`, `StatCounter` compatible con Reducir movimiento, `Timeline` filtrable/expandible, `PhotoGallery` con modal, `MediaCredit`, `ConfidenceBadge` y `MapActions`. La portada ahora presenta cabecera editorial, cifras, identidad jerarquizada y mosaico de secciones; incluye siempre el aviso no oficial.
- **Escudo:** 14 versiones con años/contexto, comparación seleccionable antes/después entre versiones adyacentes y visor modal a pantalla completa. Cada versión muestra `MediaCredit`; las 13 fuentes de 1000logos quedan marcadas con licencia no verificada (no se afirma permiso de reutilización). **Superado por H7.7 (ADR 0039):** el comparador se retira y el eje pasa a ser proporcional.
- **Equipaciones:** filtro por tipo y SectionList por década; las ilustraciones existentes se etiquetan explícitamente «Ilustración». Cobertura regenerada: **3 fotos verificadas** (1987-88 y 1999-00, Wikimedia Commons, CC0; 2026-27, Deportienda, derechos reservados), todas con fuente y crédito visibles; las tres URL responden HTTP 200 `image/jpeg`. Las otras **41 equipaciones** conservan ilustración SVG. No se reasignaron fotos por suposición. **Superado por H7.16 (ADR 0051):** 39 fotos verificadas, 5 ilustraciones y sin créditos visibles en pantalla.
- **Himnos:** «Voa» tiene una acción de reproducción externa a su publicación oficial; se verifica `origin=club_official` y `status=verified`. No se carga WebView. La app oculta letras sin un estado de derechos autorizado.
- **Estadio y museo:** aforo animado con fuente/confianza; capacidad oficial corregida a 32.490, cronología de inauguración/reforma y acceso nativo a mapas. El museo ofrece mapas y galería modal solo para fotos verificadas con crédito; no hay fotos u horarios verificados, así que se ocultan la galería vacía y el estado Abierto/Cerrado.
- **Junta y patrocinadores:** organigrama visual con iniciales, consejo publicado y entrenador enlazado desde `squad.json`; dirección deportiva ausente oculta. Patrocinadores agrupados por papel como lista tipográfica con nota y enlace (sin monogramas ni cajas por marca). La cronología solo incluye acuerdos con fechas verificadas (Nike desde 2026); no se inventa la antigüedad de ABANCA. **Superado por H7.6 (ADR 0038):** fotos y fichas ampliadas en la junta y rejilla de logotipos en patrocinadores.
- **Cronología transversal:** filtros por escudo, estadio, títulos, patrocinadores y junta; usa años explícitos de los datos publicados. Los acuerdos sin tenencia verificada quedan fuera. Los filtros se despliegan a demanda bajo un único control de 44 pt.
- **Validación del rediseño Club:** Node 22 `typecheck`, `lint` y suite móvil (34 suites, 300 pruebas); claves ES/EN en paridad (712/712). El hito de cronología no cambia el contrato.
- **Validación del hito de equipaciones:** `.venv/bin/ruff check scripts` y `.venv/bin/pytest scripts/tests` (230 passed); Node 22 `typecheck`, `lint` y `npm test -w apps/mobile -- --ci` (35 suites, 302 passed). La prueba de render comprueba crédito visible y fallback desde foto remota a SVG local.
- **Validación del escudo:** render de comparación, años y créditos; visor modal; Node 22 `typecheck`, `lint`, tests (34 suites / 294 passed) y 17 pruebas Python del publicador.
- **Pendiente para los siguientes hitos:** fotos históricas fiables, fotos verificadas del museo, completar atributos/galerías de venues y probar visualmente ajustes y el conjunto en iPhone. H7.4 no cierra toda la especificación editorial.

### H7.3 — Procedencia y conflictos en títulos (hecho, ADR 0035)

- BDFutbol publica 24 integrantes de la plantilla de temporada 1994-95 y 31 de
  2001-02; se presentan como plantillas estacionales, no como alineaciones de las
  finales. Entrenadores y plantillas muestran fuente y confianza por campo.
- La final de 1995 figura con fecha de inicio 24-jun-1995 y nota de reanudación
  el 27. Minutos discrepantes de Manjarín, Mijatović, Alfredo y Tristán quedan
  en `null`; el generador diferencia conflicto de goleador/minuto y no aplica
  propuestas.
- Contrato aditivo: `coachProvenance` y `squadProvenance`, `null` por defecto.
  Se regeneró `titles.schema.json` y `titles.json`; la compatibilidad con
  payloads anteriores está cubierta en Python y Zod.
- Verificación: Ruff, **229 pytest**, Node 22 `typecheck`, `lint` y
  **300 tests / 34 suites** pasan. `python -m depor_hub.cli schemas` se repite
  sin cambios adicionales; ES/EN conservan las mismas claves.

### H7.4 — Rivalidades y acción de Ajustes (implementado)

- Las seis rivalidades publicadas incluyen al Celta y el balance enlazado a
  BDFutbol; cada una muestra una cronología con sus cinco cruces más recientes.
  `iconicMatches` y `facts` no tienen contenido en el YAML manual, por lo que
  no se muestran bloques vacíos ni se inventan curiosidades.
- La acción de Ajustes del encabezado dejó de usar `Link` como wrapper: ahora es
  un `Pressable` explícito, transparente, de 44 × 44 pt, con icono neutro de
  22 pt y separación derecha para evitar recorte/solape. Un test verifica el
  tamaño, el rol y la etiqueta accesible; falta comprobar la apariencia en un
  iPhone físico.
- Verificación actual: Node 22 `typecheck`, `lint` y **302 tests / 35 suites**
  pasan; la suite Python no tuvo cambios desde los **229 pytest** verdes de H7.3.

### H7.5 — Himnos como reproductor: vídeo, letra y créditos (hecho, ADR 0037)

- **Contrato:** `Anthem.lyricsTimed` opcional (`TimedLyric[{ timeMs, text }]`,
  `null` por defecto). El publicador lee un `.lrc` opcional con
  `read_timed_lyrics`: `[mm:ss]`, `[mm:ss.xx]`, `[mm:ss:xx]`, varias marcas por
  línea, metadatos `[ar:]`/`[ti:]`/`[offset:]` y comentarios `#`. Exige tiempos
  estrictamente crecientes y rechaza líneas sin marca; las pausas sin texto se
  omiten. Sin `.txt`, la letra plana se deriva de las líneas del `.lrc`. No hay
  `.lrc` publicados: no se inventan tiempos.
- **Medios:** «Voa» pasa al vídeo de Xoel López (`mM8hILp6G8c`, oficial y
  verificado); «Fillos de Breogán» (`75fs6Wh-mk0`) y «El Rock del Deportivo»
  (`TDuYKsOZ-x4`) quedan `other` / `pending_verification` y se etiquetan «Vídeo
  no oficial». Los tres se reproducen.
- **Reproductor:** `react-native-webview@14.0.1`, montado solo tras pulsar play;
  el script de la IFrame API se inyecta en ese momento, sin autoplay. Iframe y
  `baseUrl` en `youtube-nocookie.com`; estados de carga, error con reintento,
  offline y salida «Abrir en YouTube». `?play=1` desde la lista arranca el vídeo
  como gesto de usuario; la ruta directa no.
- **Portada y lista:** miniatura `i.ytimg.com/vi/<id>/hqdefault.jpg` con
  `expo-image`, degradado estable por `id` desde tokens como respaldo y
  tarjetas con vídeo/letra. La nota de privacidad de YouTube vive en «Acerca
  de».
- **Letras y créditos:** las tres letras se muestran completas con atribución,
  titulares declarados y aviso de riesgo editorial (19-nov-2026), sin usar
  `lyricsRights.status` para ocultarlas. Con `.lrc` y vídeo iniciado, karaoke
  con auto-scroll solo mientras reproduce y salto al tocar una línea; al pausar
  se conserva la línea activa. Sin sincronía, letra editorial en Source Serif 4,
  seleccionable y con «Compartir letra». Los créditos conservan
  `role`/`names`/`text`: chips de rol con icono, avatar de iniciales y mini-chips
  de instrumentos solo cuando la línea sigue `Persona: instrumento, ...`; el
  resto se muestra literal.
- **Caché:** `club.json` no entra en el `dataHash` deportivo; el `buster` sube a
  `data-v10` para no reutilizar la ficha antigua.
- **Documentación:** ADR 0037, nota de superado parcial en ADR 0033,
  `docs/sources.md`, `docs/licenses.md`, `data/manual/himnos/README.md` y
  `npm run licenses` (731 paquetes en 15 licencias).
- **Dependencia nativa:** `react-native-webview@14.0.1` está incluido en Expo
  SDK 58 / Expo Go, pero el APK `preview` anterior no lo contiene: hay que
  regenerar el build para probarlo fuera de Expo Go.
- **Verificación:** Ruff y **276 pytest**; Node 22 `typecheck`, `lint`,
  **444 tests / 48 suites**, `format:check` y `audit` (3 altas en toolchain
  aceptada, 26 avisos) en verde. `python -m depor_hub.cli schemas` no deja diff
  en `packages/schemas`.

### H7.6 — Patrocinadores y junta desde la web oficial (hecho, ADR 0038)

- **Contrato aditivo:** `MediaKind` admite `logo`; `Sponsor` gana `logo`,
  `sourceUrl`, `verifiedAt` y `status`; `BoardMember` gana `photo`,
  `responsibilities`, `since`, `bio`, `note`, `sourceUrl`, `verifiedAt` y
  `status`; `Board` gana `presidentProfile`. Todo con `null`/`[]` por defecto.
  Las listas heredadas (`principal`, `technical`, `official`, `collaborators`)
  se conservan y `Sponsors.details` cubre los 19 patrocinadores.
- **Ingesta:** `python -m depor_hub.cli club official` lee las páginas oficiales
  con `PoliteClient` y escribe **solo**
  `data/manual/club_official.proposed.yml`; nunca aplica a `club.yml`/`club.json`.
  Elimina parámetros de seguimiento y recorta las biografías para no publicar
  lugar ni año de nacimiento. `club probe-media` valida logos y fotos.
- **Datos aplicados:** 19 patrocinadores (ABANCA y Estrella Galicia
  `principal`, Nike `technical`, 16 `official`) y 6 miembros del consejo, con
  foto, crédito, fuente y fecha de verificación. `since` solo cuando está
  publicado o lo aporta la dirección del proyecto (`2024` Escotet, `2023-07-17`
  Ballesta, `2024-10-11` Couceiro, `2024-10` Marta, `2023` Michelle, `2022`
  Benassi como incorporación al club, con nota aclaratoria).
- **Interfaz:** rejilla única de patrocinadores a dos columnas, tarjetas 1:1,
  plato oscuro `sponsorPlate`, chips Principal/Proveedor técnico, monograma de
  respaldo y hoja de detalle con crédito, web y fuente. Junta en jerarquía
  Presidencia → Consejo → Entrenador, con foto o iniciales, `since`, ficha con
  biografía profesional y fuente; el entrenador sigue viniendo de `squad.json`.
  `SHOW_SPONSOR_LOGOS` y `SHOW_BOARD_PHOTOS` permiten desactivar los medios sin
  tocar los datos. Una columna a 2× de escala o menos de 360 pt.
- **Accesibilidad:** objetivos de 44 pt, etiqueta y rol en cada tarjeta, estado
  `expanded`, hoja modal con cierre por botón/fondo/atrás y respeto a Reducir
  movimiento. Paridad ES/EN y contraste AA del plato.
- **Riesgo legal:** logotipos y fotos enlazados en caliente desde el CDN del
  club, con crédito y sin relicenciar; la autorización es del responsable del
  proyecto (2026-11-23), no del club, y queda registrada en ADR 0038.
- **Verificación:** Ruff limpio y **299 pytest**; Node 22 `typecheck`, `lint`
  sin errores y **459 tests / 50 suites**. `club` idempotente, `schemas` sin
  diferencias y propuesta estable con `--now` fijo.

### H7.7 — Escudo y estadio rediseñados (hecho, ADR 0039)

- **Contrato aditivo:** `Stadium.zones` (8 gradas oficiales, sin aforo por
  zona), `Stadium.services` (16 instalaciones con icono cerrado, fuente y
  estado), `Stadium.gallery` (`MediaRef` + `id`, `caption`, `category` y
  `featured`) y `Stadium.planUrl` (`null` mientras no exista un plano oficial).
  Todo con `null`/`[]` por defecto. `club gallery --propose` busca en Wikimedia
  Commons y escribe solo `data/manual/club_gallery.proposed.yml`; la curación
  visual es manual.
- **Escudo:** se elimina por completo el comparador «antes/después» (UI,
  estado, i18n y tests). El carrusel de 14 versiones usa `snapToInterval`; el eje
  temporal reparte el ancho según los años de cada versión y resalta la década
  de la seleccionada. El detalle muestra años, descripción, crédito y fuente, y
  el visor modal conserva swipe, pellizco, doble toque y cierre accesible.
- **Estadio:** cabecera con cifras animadas, ficha en baldosas, chips de anclaje
  sticky con scrollspy, aforo único de **32.490** sin sumar sectores, plano SVG
  esquemático de las 8 gradas con hoja inferior, servicios oficiales en rejilla,
  historia en `Timeline` y galería filtrable por categoría con visor. El plano
  es una ilustración propia: no promete asientos ni aforo por zona.
- **Galería:** 13 fotos verificadas (7 del CDN del club y 6 de Commons con
  CC0/CC BY/CC BY-SA), revisadas para descartar personas identificables en
  primer plano. Una URL rota se oculta; no se sustituye por otra imagen.
- **Riesgo legal:** las fotos del club se enlazan en caliente con crédito y sin
  relicenciar; la autorización es del responsable del proyecto, no del club, y
  queda registrada en ADR 0039.
- **Verificación:** Ruff limpio y **302 pytest**; Node 22 `typecheck`, `lint`
  sin errores y **461 tests / 50 suites**. `club` idempotente (`changed=false`
  en la segunda pasada) y `schemas` sin diferencias. El arranque en dispositivo
  real sigue pendiente de medición.

### H7.8 — Ciudad deportiva y Museo visuales (hecho, ADR 0040)

- **Contrato aditivo:** `TrainingCenter` gana `gallery`, `plan`, `stats`,
  `facilityDetails`, `highlights` y `sourceUrl`; `Museum` gana `collectionCount`,
  `rooms`, `services`, `practical`, `pieces` y `trophyEditions`. Todo con
  `null`/`[]` por defecto sin romper JSON ni cachés anteriores.
- **Componentes compartidos:** `ImageCarousel` (carrusel horizontal virtualizado
  con paginación y contador `n/N`), `PhotoViewerModal` reutilizable con
  `onAccessibilityEscape` y cierre de 44 pt, `InfoCard`, `ServiceChip` y
  `StatCounter` con icono y estado.
- **Ciudad deportiva:** hero visual con foto verificada de Abegondo, cifras animadas
  con icono (140.000 m², 8 campos Riazor, 3 de calentamiento y edificio principal
  de 7.650 m²), rejilla de instalaciones documentadas con Populous (gimnasio y
  bienestar, cantera y equipo femenino), galería de 8 fotos filtrable con visor y
  créditos, y ubicación textual (`coordinates: null` al no haber coordenadas
  oficiales verificadas).
- **Museo:** hero con cifra de 250 piezas, salas Blanca, Dorada y Azul con
  acentos AA verificados en claro y oscuro, fotos oficiales con crédito, chips de
  servicios con caída literal, datos prácticos escaneables sin Abierto/Cerrado
  inventado, galería de trofeos derivada de `titles.json` (oculta si 404) y
  soporte para piezas destacadas y galería general verificada.
- **Ajustes en cabecera:** `SettingsHeaderAction` verificado como `Pressable`
  transparente de 44 × 44 pt con separación derecha, cubierto por test.

### H7.9 — Ficha rica de títulos (hecho, ADR 0041, 0042 y 0043)

- **Lista:** el palmarés deja de duplicar el detalle. Las tres ediciones
  verificadas (Liga 2000, Copa 1995 y Copa 2002) enlazan con
  `/club/titulo/[slug]` mediante `TitleEdition.detailSlug`; las 18 pendientes
  conservan una tarjeta compacta con «Pendiente de verificación». Cabecera en
  columna, estantería de trofeos y un único botón «Filtros» de 44 pt.
- **Contrato:** `data/manual/title-details.yml` → `title-details/<slug>.json`,
  con `slug` explícito. Modelos Pydantic, esquema JSON y espejo Zod aditivos
  (`extra=forbid`, `default(null)`/`default([])`); `titles.json` gana
  `detailSlug` y el buster sube a `data-v13`. `MediaRef` gana `caption`
  opcional. `club title-details` es idempotente.
- **Pantalla:** hero colapsable, `SegmentedControl` pegajoso (Resumen ·
  Partido · Temporada · Multimedia), montaje perezoso, secciones vacías ocultas
  y control oculto con una sola sección. Con más de dos secciones el control se
  desplaza para no truncar a 2×. La barra compacta se desactiva con «Reducir
  movimiento».
- **Contenido:** partido con marcador, goleadores, alineaciones y nota (la final
  de 1995, suspendida y reanudada); temporada con clasificación, totales y
  plantilla; multimedia con vídeo, fotos y hemeroteca. Nada ausente se inventa:
  los dorsales de 1995 quedan en `null` y las fotos sin verificar se ocultan.
- **Vídeo:** sin `iframe` ni `WebView` hasta aceptar el consentimiento
  revocable de Ajustes. `TitleVideoPlayer` usa `youtube-nocookie.com`,
  `playsinline=1`, `rel=0`, `originWhitelist` y
  `onShouldStartLoadWithRequest`, sin scripts inyectados; un único reproductor y
  se desmonta al cambiar de pestaña o salir. Siempre queda «Abrir en YouTube».
- **Imágenes y prensa:** `expo-image`, etiqueta = pie + crédito, `MediaCredit`
  visible y marcador del mismo tamaño si la URL falla. `SHOW_PRESS_IMAGES =
false`: la hemeroteca solo enlaza al medio (ADR 0042).
- **Verificación:** 308 pytest, 519 tests / 57 suites, `ruff`, `tsc`,
  Prettier, `club schemas` sin diff, `validate` (11 JSON + 27 fichas/detalles),
  `licenses` sin cambios y `npm run audit` con el mismo resultado conocido.

### H7.10 — Rivalidades como cartel estadístico (hecho, ADR 0044 y 0045)

- **Contrato:** `RivalryDetail` gana `team` (nombre, escudo, colores y estadio),
  `headToHead.byDecade`, mayor victoria/derrota, `iconicMatches[].video`,
  `topScorers`, `sharedPeople`, `facts` y `media`, todo aditivo con
  `default(null)`/`default([])`. El espejo Zod, el JSON Schema y `buster:
data-v14` se actualizan juntos. `byDecade` y los extremos se calculan con las
  filas de `vs.php` ya parseadas, sin peticiones nuevas; un empate publica la
  fecha más reciente (ADR 0045).
- **Contenido:** `data/manual/rivalries.yml` cubre los 6 rivales con 4–5
  partidos míticos, mayor victoria y derrota contrastadas, top 5 de goleadores,
  5 personas que vistieron ambos escudos, 4 curiosidades y 2 fotos de Commons
  por rival, con autor, licencia y procedencia. Los goleadores salen de las 398
  fichas cacheadas y las personas de la intersección real de `P54` en Wikidata.
  El Celta aporta color (`#60A7FF`/`#FFFFFF`); el resto cae al degradado neutro.
  Todo lo de una sola fuente se publica con `pending_verification` y badge.
- **Pantalla propia:** `rivalidades` deja de renderizarse dentro de `Screen`.
  Ahora tiene carrusel pegajoso de escudos (derbis primero), cartel con
  parallax, contadores animados, barra G/E/P, barras por década, mayor
  victoria/derrota, carrusel de partidos con hoja de detalle, últimos cinco
  cruces, goleadores, personas compartidas, curiosidades, galería y pie con
  fuentes, fecha y aviso no oficial. La línea de tiempo vertical desaparece.
- **Identidad y AA:** el color del rival se oscurece hasta que el texto blanco
  supera 4,5 en claro y oscuro, incluso para el blanco; los escudos van sobre
  plato blanco y caen a monograma. Un test recorre blanco, amarillo, azul claro,
  rojo y verde. Sin color verificado no se deduce del escudo.
- **Movimiento:** «Reducir movimiento» desactiva parallax, crossfade,
  deslizamiento y reanimación de contadores. El carrusel marca
  `accessibilityState.selected`; la hoja de detalle cierra con 44 pt y
  `onAccessibilityEscape`.
- **Vídeo:** ningún vídeo oficial localizado para los partidos míticos, así que
  el bloque no se pinta. Si se añade uno, `RivalryVideo` reutiliza el permiso
  revocable de Ajustes › Vídeos, no pide miniatura remota antes del gesto
  (`showThumbnail={false}`), usa `youtube-nocookie.com` y mantiene «Abrir en
  YouTube» (ADR 0044).
- **Verificación:** `ruff`, 312 pytest, `schemas` sin diff, `validate` y `smoke`
  en verde; `tsc`, ESLint sin errores, Prettier y **528 tests / 58 suites**.
  La prueba manual en dispositivo sigue pendiente.
- **Fiabilidad corregida:** el pie de fuentes deduplica la ficha de BDFutbol
  (claves repetidas que rompían la pantalla), `unstable_settings` usa `anchor`,
  `PositionChart` ya no pasa dependencias a `useAnimatedStyle` y los workflows
  aplazan 24 h una ficha de BDFutbol recién jugada y reintentan el despliegue de
  Pages cuando el artefacto aún no es visible. `Health` solo evalúa runs de
  `main`. Verificado el 01-dic-2026: `Data refresh`, `Rivals refresh` y `Health`
  en verde y `status.json` con `ok=true`.

### H7.11 — Portada del Club: hero, cifras y ajustes único (hecho, ADR 0046)

- **Hero:** bloque único con el degradado azul de `poster.stops`, radio de cartel
  y margen estándar. Escudo vigente centrado (112 pt, `ClubImage` con cadena
  medio verificado → miniatura → original → marcador), «RC Deportivo» en Barlow
  Condensed, «Fundado en 1906 · A Coruña» y aviso no oficial dentro del hero.
  Se retiran emblema absoluto, escudo fantasma y chips de apodos. El fallback es
  el monograma DH y respeta `SHOW_CLUB_CREST_AS_BRAND`.
- **Cifras 2×2:** Fundación (sin separador), Años de historia (`nowMs()`),
  Títulos (`titles.json` o suma de `club.titles`) y Aforo (`Intl`). Cada tarjeta
  se oculta si falta el dato, es accesible como unidad y mide 96 pt. Los años no
  se animan; títulos y aforo respetan Reducir movimiento.
- **Cronología fuera:** la portada deja de construir y pintar la cronología con
  filtros. `Timeline` se conserva para Estadio y Patrocinadores. Los accesos a
  Escudo, Estadio, Títulos, Patrocinadores y Junta siguen en la rejilla.
- **Ajustes único:** `headerLeft: () => null`; el engranaje transparente de
  44 × 44 pt queda como única acción a la derecha. Un test verifica que no se
  monta ninguna acción a la izquierda.
- **Apodos:** pasan de los chips del hero a «Identidad del club» como chips
  compactos. Se corrigen el año «1.906» con separador, el aviso legal fuera del
  hero y la cifra «Temporadas», sustituida por «Años de historia».
- **AA y tokens:** el texto del hero (`poster.text`/`poster.muted`) y el acento
  del icono superan 4,5 sobre las tres paradas del degradado en claro y oscuro.
  Sin literales nuevos de color, fuente ni espaciado; `expo-image` conserva
  caché `memory-disk`.
- **Verificación:** Node 22 `lint`, `typecheck`, `format:check` y **546 tests /
  58 suites** en verde. Queda la revisión visual en iPhone (claro/oscuro, texto
  grande, Reducir movimiento, iPhone SE, modo avión con caché, escudo bloqueado
  y engranaje sin solape).

### H7.12 — Rediseño Sofascore, fuentes centralizadas y stats al día (hecho, ADR 0047)

- **Sistema visual:** nuevo `src/components/ui` con `HeroCard`, `MediaCard`,
  `StatPill`, `SectionHeader`, `HorizontalCarousel`, `FilterBar` y `PhotoImage`.
  Imagen a sangre con degradado, superficies oscuras con borde hairline y
  movimiento corto (fundido/escala) que se desactiva con `useReducedMotion`.
  Reutiliza `expo-image`, `expo-linear-gradient` y Reanimated, sin dependencias
  nuevas.
- **FilterBar:** una fila con «Todo» fijo, chips desplazables y «Limpiar»;
  el chip activo se puede volver a pulsar para desactivarlo. Equipaciones lo usa
  y corrige el filtro que antes no se podía quitar.
- **Créditos fuera de las fichas:** `MediaCredit`, `ConfidenceBadge` y
  `ProvenanceLine` ya no pintan nada, y se retiran de la ficha de jugador la
  autoría/licencia/enlace de la foto y del rival el texto de confianza y el
  subtítulo «Fuente: …». La procedencia, la confianza y el crédito siguen
  intactos en los JSON.
- **Ajustes → Fuentes y créditos:** pantalla `/sources` agrupada en partidos,
  plantilla, noticias, club, historia, imágenes, tiempo y escudos; cada grupo
  declara fuente, licencia o condición y enlace. La lista de imágenes se genera
  en ejecución desde `club`, `news`, `squad`, `titles` y `rivalries`
  (`src/features/credits/logic.ts`): recorre `credit`, `author`, `license`,
  `licenseUrl` y `sourceUrl` y deduplica por autor + ficha original.
- **Icono «i»:** `SourcesHeaderAction` de 44 pt abre la sección de imágenes
  desde Inicio, Equipo, Club, jugador, entrenador, rival e himnos y títulos. El
  engranaje de Ajustes conserva su sitio y el aviso de proyecto no oficial sigue
  en Inicio y Acerca de.
- **Stats de jugador:** `python -m depor_hub.cli enrich --only-matches` actualiza
  solo `career`, `careerTotals` y `deporMatches`; conserva escudos, fotos y
  redes, es idempotente (`changed=false` en la segunda pasada) y mantiene el
  historial si BDFutbol falla. La pasada semanal de `data-refresh.yml` lo
  ejecuta los lunes a las 00:00 UTC o con `workflow_dispatch -f weekly=true`.
- **Frescura en la app:** `fixtures.json` caduca a los 60 s y se comprueba al
  volver a primer plano y al recuperar conexión; Inicio y Calendario mantienen
  el pull-to-refresh. La caché persistida sigue sirviendo para arrancar sin red.
- **Verificación:** `pytest scripts/tests/test_enrich.py` (31 pruebas, incluye
  idempotencia, actualización de un partido nuevo y fallo de BDFutbol),
  `ruff check scripts`, `npm run lint`, `npm run typecheck` y `npm test`
  (**551 tests / 60 suites**). Pasada real ejecutada el **05-dic-2026**:
  `enrich --only-matches` actualizó los 28 jugadores; el último partido pasó a
  `2026-12-02` y, por ejemplo, `114100` quedó en 58 partidos, 17 goles y 2.673
  minutos. La segunda pasada devolvió `changed=false`. `validate` y `smoke`
  quedaron en verde. Capturas reales del simulador iPhone 17 Pro en
  [`docs/capturas/`](capturas/): Inicio, Club, Equipaciones, Ajustes, Fuentes y la
  ficha de `114100` con la temporada 26-27 ya actualizada (6 PJ, 2 goles, 148 min).
  La revisión se hizo con tema oscuro del sistema. El círculo azul que aparecía
  sobre el engranaje en capturas previas era el botón flotante del menú de
  desarrollo de Expo Go (`EXDevMenuShowFloatingActionButton`), no el botón de la
  app: al ocultarlo, el engranaje se ve transparente de 44 pt como está
  implementado. En las pantallas empujadas (por ejemplo Equipaciones) iOS 26
  dibuja su propio cristal de barra en los botones de navegación; no es un
  relleno de la app.

### H7.13 — Himnos como reproductor sin letra (hecho, ADR 0048)

- **`VideoPlayer` reutilizable:** nuevo `src/components/VideoPlayer.tsx` con caja
  16:9, miniatura `i.ytimg.com` (`maxresdefault` → `hqdefault`), play centrado,
  WebView montado solo tras el toque, iframe en `youtube-nocookie.com` con
  `baseUrl` y `origin` de `https://www.youtube.com`, `userAgent` móvil,
  reproducción inline, pantalla completa y estados de carga, error y sin
  conexión. «Abrir en YouTube» siempre está disponible y el movimiento respeta
  Reducir movimiento.
- **Himnos:** la lista deja de ser un índice con letra. El himno oficial abre un
  héroe a sangre con el reproductor; los otros dos aparecen como tarjetas
  grandes con miniatura, año y autoría. Un toque en una tarjeta abre el vídeo en
  un modal a pantalla completa. La ficha individual conserva título, tipo, año,
  autoría, descripción, créditos y el chip «Vídeo oficial» / «Vídeo no oficial».
- **Sin letra:** se eliminan «Leer la letra», la vista de letra, «Compartir
  letra», las insignias «Letra», el karaoke, la sincronización y cualquier
  lectura de `lyricsRights`. `lyrics`, `lyricsTimed` y `lyricsRights` siguen en
  el contrato por compatibilidad, pero no se pintan ni se publican en Himnos.
- **Consumidores:** `TitleVideoPlayer` y `RivalryVideo` delegan en `VideoPlayer`
  y conservan el consentimiento previo de las ADR 0041 y 0044. Rivalidades pasa
  `showThumbnail={false}` para no pedir nada a YouTube antes del gesto. Se
  eliminan el antiguo `YouTubePlayer` y `KaraokeLyrics`.
- **Datos:** `data/manual/club.yml` declara `youtube_id` para los tres himnos
  (`mM8hILp6G8c`, `75fs6Wh-mk0`, `TDuYKsOZ-x4`); `club.json` regenerado los
  publica y Zod los sigue leyendo como campo aditivo.
- **Verificación:** `npm run lint`, `npm run typecheck`, `npm test` (**555 tests /
  61 suites**), `ruff check scripts`, `pytest scripts/tests` (**319 passed**) y
  `python -m depor_hub.cli schemas` sin diferencias. Pruebas nuevas de
  `VideoPlayer` (play sin red, nocookie + base URL, respaldo de miniatura, error
  con salida externa) y de Himnos (lista como reproductor, modal, ausencia total
  de letra y ficha con créditos). Queda la revisión en iPhone y Android reales.

### H7.14 — Títulos oficiales y fotos de jugador (hecho, ADR 0049)

- **Contrato aditivo:** `TitleEdition` gana `slug` estable, `official`,
  `headline`, `highlights_video_id`, `lineup` y `media`; `TitleSquadMember`
  gana dorsal y foto; `FinalMatch.aggregate` cubre las finales a doble partido y
  `MediaKind` añade `newspaper`. Pydantic es la fuente y Zod se regenera con
  `schemas`.
- **Siete oficiales:** Liga 1999-00, Copa 1995 y 2002, Supercopa 1995, 2000 y
  2002 y Concurso España 1912. La pestaña abre con «7 títulos oficiales» y un
  carrusel de héroes; una única `FilterBar` (`Todos · Liga · Copa · Supercopa ·
Concurso España`) filtra el carrusel y el resto queda en «Otros títulos»,
  colapsado.
- **Ficha rica:** siete fichas publicadas. El hero usa la foto del club o del
  trofeo, el marcador va en chips y la ficha reúne partido, sede, árbitro,
  entrenador, goles, resumen de YouTube con consentimiento, galería horizontal
  y once con retrato, dorsal y nombre.
- **Retratos:** 29 jugadores del once, de los que 20 tienen foto externa de
  Wikimedia Commons con autor, licencia y enlace al fichero; el resto cae a
  iniciales. No se inventa ningún retrato. Los créditos no aparecen en la ficha:
  se recogen en Ajustes › Fuentes y créditos.
- **Datos:** resultados y fotos contrastados con la página oficial de trofeos
  del club; los marcadores globales y los minutos documentados se conservan, y
  los minutos en conflicto siguen en `null` (ADR 0035).
- **Pruebas:** render de los siete héroes, marcador global, filtro por
  categoría, resto colapsado, galería y caída a iniciales; contrato compartido
  Pydantic/Zod; `club titles` idempotente y siete fichas publicadas.

### H7.15 — Museo: sala de trofeos y galería (hecho, ADR 0050)

- **Sala de trofeos:** las siete ediciones oficiales se presentan en un carrusel
  de `HeroCard` grandes (foto a sangre, año, competición y titular) y cada una
  abre su ficha en `/club/titulo/[slug]` mediante `detailSlug`. Si una edición
  no tiene foto, se pinta una ilustración neutra de trofeo; nunca un hueco.
- **Sin duplicar el palmarés:** Museo sigue leyendo `titles.json` y el filtro
  existente `Museum.trophyEditions`; no se copian fotos ni metadatos a
  `club.json`. Los enlaces sin ficha conservan la ruta anterior a
  `/club/titulos` con competición y año.
- **Concurso España 1912:** la edición de `titles.json` y su ficha rica usan una
  foto de la RFEF con los siete trofeos durante la entrega del Concurso España
  (`© RFEF`, uso editorial sin reutilización, enlace a la noticia) y documentan
  la entrega del **8 de abril de 2023**. Antes se mostraba una foto de equipo
  que no enseñaba el trofeo. La foto no se copia a `club.json`: el museo sigue
  leyendo el palmarés de `titles.json` sin duplicar datos de títulos.
- **Galería:** pasa justo debajo de la sala de trofeos, con `ImageCarousel`,
  modal a pantalla completa, swipe, contador `n/N` y cierre de 44 pt. El orden
  del museo queda: portada → colección y servicios → trofeos → galería → salas
  → piezas → datos prácticos → visitas y enlaces.
- **Créditos discretos:** se retira de Museo el chrome de confianza
  (`ConfidenceBadge`, `MediaCredit`) que ya no pinta nada. La ficha de una pieza
  conserva un único enlace «Ver fuente oficial» cuando hay `sourceUrl`. La
  procedencia sigue en los JSON y se consulta en **Ajustes → Fuentes y
  créditos**, que recoge la foto de la RFEF automáticamente.
- **Contrato:** sin campos nuevos. `Museum.media`, `Museum.trophyEditions`,
  `TitleEdition.media` y `detailSlug` ya existían; Pydantic, JSON Schema y Zod
  no cambian. Sin binarios nuevos: solo URLs externas con crédito y licencia.
- **Verificación:** `ruff check scripts` y **31 pruebas de Club**; `validate`
  (11 JSON + 36 fichas/detalles), `schemas` sin diferencias; `npm run lint`,
  `npm run typecheck` y **60 suites / 551 pruebas**. Pruebas nuevas de los siete
  trofeos, navegación a la ficha y caída a ilustración neutra.
- **Capturas:** simulador iPhone 17 Pro (iOS 26.5, tema oscuro) en
  [`docs/capturas/`](capturas/):
  [`inicio-2026-12-10.png`](capturas/inicio-2026-12-10.png),
  [`club-2026-12-10.png`](capturas/club-2026-12-10.png),
  [`ajustes-2026-12-10.png`](capturas/ajustes-2026-12-10.png) y
  [`museo-sala-trofeos-2026-12-10.png`](capturas/museo-sala-trofeos-2026-12-10.png),
  con la portada del museo y las tarjetas grandes de la sala de trofeos.

### H7.16 — Equipaciones: fotos reales y filtros por tipo y década (hecho, ADR 0051)

- **Cobertura real:** de las 44 equipaciones, **39 tienen foto verificada** y
  **5 conservan ilustración SVG** etiquetada (1986-87, 1988-89, 1989-90,
  1990-91 y 1991-92). No se asignó ninguna foto dudosa por suposición.
- **Fuentes:** 29 fotos de OldFootballShirts.com, 5 de Footy Headlines, 2 de
  Classic Football Shirts, 2 de Wikimedia Commons (CC0) y 1 de Deportienda
  (club oficial). Todas se enlazan en caliente, sin binarios nuevos, con autor,
  licencia, enlace original y dimensiones en `Kit.media`.
- **Trazabilidad:** `data/manual/kits_photos.yml` guarda las 44 candidatas.
  `club probe-media --kits-photos` hace HEAD + GET mínimo, exige MIME de imagen
  y proporciones razonables; solo las que pasan se aplican a `club.yml`. Un test
  comprueba que cada foto publicada tiene su entrada `verified` y que las cinco
  sin foto están como `missing`.
- **Sondeo limpio:** `club_images.yml` separa 15 fuentes descargables (14
  escudos y la foto 2026-27) de 43 ilustraciones SVG generadas, que ya no se
  sondean como URL remota. Las 19 fotos del once de los títulos usan URL directa
  de `thumb.wikimedia.org` o `upload.wikimedia.org`. Resultado de
  `club probe-media`: 202 medios, 159 OK, 43 locales, 0 rotos, 0 bloqueados y 0
  ausentes.
- **Interfaz:** tarjetas grandes con foto sobre fondo limpio y `contain`,
  encabezados de década fijos, dos `FilterBar` (tipo y década) con «Todo»,
  apagado del chip activo, «Limpiar» y degradado de borde, objetivos de 44 pt y
  visor modal de foto. Si una combinación no devuelve nada, el estado vacío
  conserva las barras para deshacer el filtro. Las ilustraciones no abren el
  visor y no se pinta ningún crédito por tarjeta; todo sigue en Ajustes ›
  Fuentes y créditos.
- **Contrato:** sin cambios. `Kit.media` ya existía; Pydantic, JSON Schema y Zod
  no cambian. `docs/kits_coverage.md` pasa a distinguir «Fotos verificadas» de
  «Ilustraciones de respaldo SVG».
- **Verificación:** `ruff check scripts` y `pytest scripts/tests` (**322 passed**);
  `npm run lint`, `npm run typecheck` y la suite móvil (**60 suites / 551
  pruebas**); `club` idempotente (`changed=false`), `validate` (11 JSON + 36
  snapshots/fichas + 28 jugadores) y `schemas` sin diferencias. Pruebas nuevas
  de filtro por tipo y década, alternancia del chip, visor de foto y fallback al
  SVG.
- **Capturas:** simulador iPhone 17 Pro (iOS 26.5, tema oscuro) en
  [`docs/capturas/`](capturas/):
  [`inicio-2026-12-12.png`](capturas/inicio-2026-12-12.png),
  [`club-2026-12-12.png`](capturas/club-2026-12-12.png),
  [`ajustes-2026-12-12.png`](capturas/ajustes-2026-12-12.png),
  [`equipaciones-2026-12-12.png`](capturas/equipaciones-2026-12-12.png),
  [`fuentes-2026-12-12.png`](capturas/fuentes-2026-12-12.png) y
  [`fuentes-imagenes-2026-12-12.png`](capturas/fuentes-imagenes-2026-12-12.png).

### H7.17 — Estadio: plano oficial, galería y cronología (hecho, ADR 0052)

- **Plano:** se retira la ilustración SVG de gradas, sus chips y la hoja por
  grada. En su lugar se enlaza en caliente el plano oficial de sectores del
  club, con la leyenda incluida, a ancho completo y con zoom por pellizco,
  doble toque y desplazamiento a dos dedos. Si la imagen falla se muestra un
  marcador honesto. Los ocho nombres de grada siguen como texto accesible.
- **Contrato:** `Stadium.plan` es un `MediaRef` opcional y aditivo
  (`default null`) con crédito, licencia y enlace original; `plan_url` se
  mantiene como alias heredado. Pydantic, JSON Schema y Zod quedan alineados.
- **Portada y mapa:** `HeroCard` con la foto destacada, aforo e inauguración, y
  dos botones nativos: «Abrir en el mapa» y «Cómo llegar» (`directionsUrl` con
  caída a la ruta web).
- **Galería:** `ImageCarousel` de 240 pt con las 13 fotos verificadas, contador,
  puntos y visor modal con flechas y deslizamiento. El filtro por categoría
  mantiene «Todas» y permite apagar el chip activo.
- **Cronología:** 1944, 1982 y 1998 con detalle y miniatura cuando la foto es
  inequívoca: placa conmemorativa para 1944 y monumento del Mundial para 1982;
  1998 se queda sin foto antes que reutilizar una que no le corresponde.
- **Sin créditos en pantalla:** la procedencia del plano y de las fotos vive en
  el JSON y en Ajustes › Fuentes y créditos.
- **Verificación:** `pytest scripts/tests` (**322 passed**); `npm run lint`,
  `npm run typecheck` y la suite móvil (**60 suites / 552 pruebas**) en verde,
  con pruebas de plano y fallback, filtro de galería, visor, fotos de la
  cronología y URL de ruta.
- **Capturas:** Inicio ([`inicio-2026-12-13.png`](capturas/inicio-2026-12-13.png)),
  Club ([`club-2026-12-13.png`](capturas/club-2026-12-13.png)), Ajustes
  ([`ajustes-2026-12-13.png`](capturas/ajustes-2026-12-13.png)), plano oficial
  ([`estadio-plano-2026-12-13.png`](capturas/estadio-plano-2026-12-13.png)),
  galería ([`estadio-galeria-2026-12-13.png`](capturas/estadio-galeria-2026-12-13.png))
  y el plano dentro de Fuentes › Imágenes enlazadas
  ([`fuentes-imagenes-2026-12-13.png`](capturas/fuentes-imagenes-2026-12-13.png)).

### H7.18 — Rivalidades: cabecera, protagonistas y momentos (hecho)

- **Contrato:** `RivalryDetail` gana `heroImage` (`MediaRef`), `players`
  (`RivalryPlayer`: nombre, retrato, club, época y nota) y `moments`
  (`RivalryMoment`: `MediaRef` + pie, estado y procedencia). Todo es aditivo,
  con `default(null)`/`default([])`; Pydantic, JSON Schema y Zod quedan
  alineados y `buster` sube a `data-v15`.
- **Contenido:** el YAML cubre los 6 rivales con foto de cabecera, 4–7
  protagonistas y 2–4 momentos (fotos, entrada de 1995 como documento y
  gradas). Solo se publican sujetos y medios verificados en Commons/Wikidata,
  con autor, licencia y enlace; lo dudoso se descarta antes que inventarlo.
- **Pantalla:** el cartel usa `heroImage` (con caída a la primera foto
  verificada), el balance pasa a `StatPill` con G/E/P y etiquetas accesibles,
  «Protagonistas» usa `HorizontalCarousel` + `PhotoImage` con iniciales como
  respaldo, y «Momentos de derbi» mezcla foto, documento y vídeo con su pie.
  Los cinco últimos cruces conservan ambos escudos.
- **Privacidad de créditos:** como en el resto del club, los créditos no se
  pintan sobre la foto; viven en Ajustes › Fuentes y créditos.
- **Verificación:** `pytest scripts/tests` (**322 passed**), `validate`,
  `ruff`, `tsc`, ESLint sin errores y **554 pruebas / 60 suites** en verde,
  incluidas las de render y las de respaldo de foto (sin URL y error de red).

### Salud de workflows (08-dic-2026)

Diagnóstico de los runs rojos y correcciones para que no se repitan:

- **`Data refresh` (06:17 UTC del 07 y 08-dic).** El paso `match-details` recibía
  un 403 de BDFutbol al pedir el calendario y `--strict` devolvía 2; el job
  `source-alert` convertía ese bloqueo externo en run rojo todos los días.
  Ahora `SourceBlocked` (403/429) se trata como warning y se conserva lo
  publicado; solo un HTML roto, un partido sin emparejar pasado el margen o un
  marcador distinto siguen marcando el run en rojo. Pruebas nuevas en
  `scripts/tests/test_match_details.py`.
- **`Smoke Pages` (04 y 07-dic).** Fallos intermitentes por propagación del CDN:
  el smoke se lanzaba justo después del deploy. Ahora reintenta 4 veces con
  espera creciente antes de fallar.
- **`News refresh` y `Rivals refresh` (30-nov).** El deploy no encontraba el
  artefacto `github-pages` por la carrera entre `upload-pages-artifact` y
  `deploy-pages`. `publish.yml` ya reintentaba una vez desde el 01-dic; se añade
  un segundo reintento tras 45 s.
- **CI de Dependabot (08-dic, PRs 25 y 27).** El check de licencias comparaba el
  fichero byte a byte y cualquier subida de versión lo cambiaba. Ahora
  `npm run licenses:check` compara la cobertura (paquetes y licencias) e ignora
  las versiones; solo falla si aparece/desaparece un paquete o cambia su
  licencia, que sí exige `npm run licenses`.
- **`Health`.** Estaba rojo por arrastre del `Data refresh` fallido, no por un
  problema propio: su último éxito quedaba fuera de la ventana de 30 h. Al
  publicar un `Data refresh` verde debería recuperar `ok=true`, pero el primer
  intento siguió viendo el fallo: la API de GitHub omitía el run manual recién
  terminado al filtrar por `status=completed`. Health ya no usa ese filtro;
  pide los últimos 20 runs y descarta en Python los que no tienen conclusión.

### Verificación H7

```bash
source .venv/bin/activate && ruff check scripts && pytest scripts
python -m depor_hub.cli schemas && git diff --exit-code packages/schemas
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm run lint
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm run typecheck
PATH=/opt/homebrew/opt/node@22/bin:$PATH npm test -- --ci
python -m depor_hub.cli club                # segunda pasada: changed=false
python -m depor_hub.cli club-images --offline
npm run licenses                            # segunda pasada: sin cambios
```

Probar en iPhone: Club y todas sus secciones en modo claro y oscuro; texto grande y Reducir movimiento; selector de década y crédito de foto en Equipaciones; carrusel, eje y modal del escudo; plano, servicios y galería del estadio; cómo llegar; museo con horarios ausentes; junta y patrocinadores; títulos y rivalidades; ajustes sin solape; Acerca de; modo avión, datos ausentes e imágenes bloqueadas. Comprobar contraste AA sobre fotos, etiquetas y objetivos táctiles de al menos 44 pt.

## Reglas de trabajo que han evitado errores

- Node 22 (nvm use 22) y venv Python 3.12 (.venv). Aplicar zips con `unzip -o X.zip -d .`, NUNCA reemplazando carpetas en Finder. Commit antes y después de cada hito.
- Instalar dependencias de la app con `npm install -w apps/mobile <pkg>`; módulos nativos con `(cd apps/mobile && npx expo install <pkg>)`. Nunca `npx expo install -- -w ...`.
- Secretos: FOOTBALL_DATA_TOKEN solo en GitHub Secrets y en .env local (ignorado). CONTACT_EMAIL es una variable de Actions. Nada de valores en .env.example.
- tsconfig de la app declara types ["jest","node"]; ESLint con import/no-unresolved desactivado.
- Jest necesita el alias de React en `apps/mobile/package.json` para deduplicar React 19.2.3 (app) y 19.3.x (raíz).
- Datos desconocidos = null. Escudos y fotos solo por URL externa con atribución (ADR 0006, 0009 y 0012); sin binarios de imágenes en el repo. Los hechos de fuentes externas no se inventan ni se completan por deducción. En escudos, una imagen apaisada de `P154` se descarta: es preferible un monograma a una foto pintada como escudo.
- El árbol de imágenes del club ya estaba versionado y contiene 14 PNG/JPEG rasterizados; este hito no añadió binarios. Su sustitución por fuentes externas necesita una migración específica para no romper las rutas de publicación existentes.

## Pendiente

H8 pulido (reevaluar FlashList si la lista crece, revisión de los 37 conflictos, más tests de render y ampliar overrides de escudos con fuente real) y H9 distribución; H7 queda pendiente de la verificación manual en dispositivo descrita arriba. Pendiente técnico de la fase actual: decidir el gallego (completar **212/713 → 713/713** o retirarlo), plegado ICS por octetos y permiso de calendario; instalar el APK de `preview` y medir en un Android real el arranque (p50/p95) y el modo avión; revisar `status.json` cuando `ok=false`. No hay cron externo implementado: `docs/operations.md` ya no promete uno. Huecos honestos que no se rellenan sin fuente fiable: peso de Ede Bright, Teun Gijselhart y Jonathan Asp-Jensen; redes de Teun Gijselhart (cedido al Al Ain, sin redes públicas aportadas); pie y peso de Teun ya resueltos con override contrastado. Escudos: los 6 rivales históricos de Segunda B (Covadonga, Linares, SD Logroñés, San Fernando CD, UD Logroñés y Zamora) siguen en `null`; no se rellenan sin URL y fuente verificables. El balance del entrenador solo cubre la temporada publicada y el staff depende del HTML oficial; el balance del próximo rival solo cubre la temporada publicada. Noticias: Riazor.org apenas ofrece miniatura en el feed y algunos medios pueden cambiar de WAF; `news audit` lo detecta. Los perfiles de redes que se muestran se curan en `data/manual/club.yml`; no se publica un feed social aparte. Decisiones abiertas: contactar al club por el uso editorial de las fotos, los escudos y los titulares, nombre definitivo, identificadores com.deporhub.app provisionales y revisión de términos de BDFutbol y de los medios antes de una publicación a gran escala. **BDFutbol:** informe de riesgo en [`docs/bdfutbol-legal-risk.md`](bdfutbol-legal-risk.md); no se implementan eventos, alineaciones ni estadísticas por scraping sin autorización escrita o licencia. El enriquecimiento actual queda señalado como uso de riesgo medio-alto pendiente de respuesta.
