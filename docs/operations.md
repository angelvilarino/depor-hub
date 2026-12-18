# Operación del pipeline

> **Actions está activo (comprobado 05-dic-2026).** Los crons publican datos y `status.json`; si el repositorio vuelve a deshabilitarlo, los comandos de este documento siguen sirviendo para operar en local.

## Estado publicado

`health.yml` publica un único fichero una vez al día en la rama `status` (cuando Actions está activo):

```text
https://raw.githubusercontent.com/angelvilarino/depor-hub/status/status.json
```

No se sirve desde Pages a propósito: si el deploy falla, el diagnóstico sigue
disponible. Contrato y decisiones en
[`adr/0027-salud-pipeline-status.md`](adr/0027-salud-pipeline-status.md).

Lectura rápida:

```bash
curl -fsS https://raw.githubusercontent.com/angelvilarino/depor-hub/status/status.json | jq .
```

- `ok: false` → algún fichero requerido falta, un workflow terminó en
  `failure`/`timed_out` o su último éxito supera la ventana esperada. Health
  publica primero el estado y después pone su propio run en rojo si `ok=false`
  (PIPE-12); su run no se cuenta en su propio veredicto para no crear un bucle.
- `files[].ageMinutes` es informativo: un dato viejo puede ser normal si no hubo
  cambios.
- `workflows[]` incluye `lastSuccessAt`, `expectedWithinHours` y `stale`. Cada
  workflow tiene su ventana (Data refresh 6 h, Health 30 h); `CI` no caduca
  porque solo corre con pushes. Data refresh agrupa datos, noticias, rivales y
  stats; el club es estático y se publica a mano. Solo se juzgan runs de `main`:
  un CI rojo en una rama de Dependabot no describe lo publicado.
- Health no usa el filtro `status=completed` al pedir los runs: la API de
  GitHub puede omitir ejecuciones recién terminadas con ese filtro (ocurrió el
  08-dic-2026 con un `workflow_dispatch` correcto), y el semáforo se quedaba
  rojo por un run antiguo. Se piden los últimos 20 y el CLI descarta los que
  aún no tienen conclusión.
- `workflows[].url` enlaza a la ejecución concreta.

## Proxy en directo

`workers/live-proxy` es un Worker de solo lectura que devuelve
`/v1/fixtures.json` con el mismo contrato que la app. El token de
football-data.org es un secreto del Worker, nunca del bundle. Cachea 60 s en el
edge y la app refresca cada 60 s.

```bash
cd workers/live-proxy
npm install
npx wrangler login
npx wrangler secret put FOOTBALL_DATA_TOKEN
npx wrangler deploy
```

Comprobación:

```bash
curl -fsS https://<worker>.workers.dev/v1/fixtures.json | jq '.season, (.matches | length)'
```

Sin `EXPO_PUBLIC_LIVE_BASE_URL` la app no hace peticiones en directo y usa solo
los datos publicados. Si el Worker falla, la app conserva lo estático. Decisiones
en [`adr/0030-proxy-directo-worker.md`](adr/0030-proxy-directo-worker.md).

## Cadencia y publicación

- **`data-refresh.yml`** es el **único workflow periódico de datos** y agrupa
  toda la pasada automática: `ingest --if-due`, snapshots, `match-details`,
  noticias y portada, validación, commit, deploy con `publish.yml` y smoke.
  Corre **cada 2 h en horas impares UTC** (`0 1-23/2 * * *`) y los **lunes a las
  00:00 UTC** (`0 0 * * 1`) añade la pasada semanal: `rivals --interval 1` y
  `enrich --only-matches` (actualiza `deporMatches`, `careerTotals` y la
  temporada actual de `career`; conserva fotos, redes, dorsales y escudos y no
  vacía el historial si BDFutbol falla). El commit incluye `data/public` y
  `data/manual/squad_extras.yml`; si no hay diff no valida, no despliega y no
  lanza el smoke.
- **Día de partido**, `data-matchday.yml` revisa cada 2 h si hay un kickoff a
  menos de 2,5 h y, si lo hay, lanza `data-refresh.yml` **cada 10 minutos**
  dentro de [−30, +150] min del partido con `-f matchday=true`: ejecuta datos,
  snapshots y fichas de partido, pero omite noticias y la pasada semanal. El
  supervisor no recoge datos ni publica. En días sin partido los checkpoints
  terminan en segundos.
- **Health** una vez al día a las 07:00 UTC (`0 7 * * *`), y **CI** solo con
  pushes y pull requests. **Enrich proposal** es manual (`workflow_dispatch`).
- **Club** es estático: **no hay `club-refresh.yml`**. Sus documentos se publican
  a mano cuando cambian los YAML curados (ver [Club manual](#club-manual)).
- El grupo de concurrencia `main-write` serializa cualquier escritura en `main`.
  El workflow reutilizable [`publish.yml`](../.github/workflows/publish.yml)
  serializa Pages en `pages-deploy` y despliega una vez por commit (PIPE-06,
  PIPE-16). El smoke (`cli smoke` contra Pages, con reintentos) es un job del
  mismo `data-refresh.yml` que solo corre cuando hubo deploy.
- `snapshots`, `match-details`, la validación completa y el commit solo
  trabajan cuando `--if-due` hizo una pasada real (`refreshed=true`) o hay cambios
  (`dirty=true`). Un run vacío ya no instala, valida 3,9 MB ni despliega (PIPE-11).
- En desarrollo la app lee `data/public` local: si el repo local está desfasado
  de `origin/main`, la app no verá lo publicado. Sincroniza con
  `git pull --rebase origin main`.

## Reactivar Actions

La reactivación se hace solo cuando el propietario lo decida y con estos pasos exactos:

```bash
# 1. Comprobar que está deshabilitado y habilitarlo a nivel de repositorio.
gh api repos/angelvilarino/depor-hub/actions/permissions
gh api -X PUT repos/angelvilarino/depor-hub/actions/permissions \
  -f enabled=true -f allowed_actions=all

# 2. Lanzar una pasada manual de cada workflow y esperar a que termine.
gh workflow run data-refresh.yml --ref main -f force=true
gh workflow run data-refresh.yml --ref main -f weekly=true
gh workflow run health.yml --ref main
# `data-matchday.yml` solo dispara Data: no hace falta lanzarlo a mano.
# El club es estático: se publica con los comandos de «Club manual» si cambió.

# 3. Verificar los 11 documentos raíz del contrato (el smoke añade los detalles).
for f in meta standings fixtures squad season club news news-home rivals titles rivalries; do
  curl -o /dev/null -w "%{http_code} $f.json\n" \
    "https://angelvilarino.github.io/depor-hub/v1/$f.json"
done
python -m depor_hub.cli smoke --base-url https://angelvilarino.github.io/depor-hub
```

Si `ok=false`, revisar `status.json` antes de volver a lanzar nada: Health deja el
run en rojo a propósito y el diagnóstico ya está publicado en la rama `status`.

## Snapshots de partidos

`data-refresh.yml` ejecuta `python -m depor_hub.cli snapshots` después de la
ingesta, **solo si la ingesta ha hecho una pasada real**. Cada partido `FINISHED` o
`AWARDED` con marcador final deja un fichero inmutable en
`data/public/v1/snapshots/<season>/<matchId>.json` (ADR 0028). Si un resultado
publicado necesita corrección, se ejecuta manualmente:

```bash
python -m depor_hub.cli snapshots --force
```

El snapshot corregido se revisa y se commitea como cualquier otro dato. No se
borran snapshots automáticamente: son el archivo de la ficha de partido.

## Detalle de partido con BDFutbol

`data-refresh.yml` ejecuta `python -m depor_hub.cli match-details` después de los
snapshots, **solo si la ingesta ha hecho una pasada real**. El comando crea un
fichero por partido `FINISHED` o `AWARDED` en
`data/public/v1/match-details/<season>/<matchId>.json` (ADR 0031). Si el fichero
existe, se omite; no se pide de nuevo la ficha a BDFutbol.

```bash
python -m depor_hub.cli match-details            # crea solo los que falten
python -m depor_hub.cli match-details --offline  # repite desde data/raw/enrich/match-details
python -m depor_hub.cli match-details --force    # reescribe todos y revisa el diff
```

- Solo se publican alineaciones, entrenadores, goles, tarjetas y cambios. No hay
  fotos, escudos, textos ni estadísticas, y no se deducen eventos del marcador.
- Si BDFutbol no tiene la ficha o no se puede emparejar el partido, el comando
  imprime una anotación `::error::` y, con `--strict` (lo que usa el workflow),
  termina con código 2. El paso tiene `continue-on-error` y el job
  `source-alert` marca el run en rojo **después** de publicar fixtures y
  snapshots; un día sin partidos pendientes sigue en verde (PIPE-04).
  Excepción 1: durante las primeras 24 h desde el inicio del partido, una ficha
  que BDFutbol aún no ha publicado se aplaza con `::warning::` y se reintenta en
  la pasada siguiente, sin run rojo. Pasada esa ventana, la ausencia sí falla.
- **403/429 (`SourceBlocked`) no pone el run en rojo.** Es un bloqueo externo
  (por ejemplo, BDFutbol rechazando la IP de GitHub Actions), no una degradación
  de nuestros datos. Se emite `::warning::`, se conserva lo publicado y se
  reintenta en la próxima pasada. Los fallos reales de HTML, emparejamiento o
  marcador siguen entrando en `source-alert`. Así el semáforo diario no se
  queda rojo para siempre por una fuente que no nos deja leer.
  Tampoco se publica si el marcador de BDFutbol difiere del publicado.
- Corregir un detalle publicado requiere `--force`, revisar el diff y commitear.
- El riesgo legal asumido y sus límites están en
  [`bdfutbol-legal-risk.md`](bdfutbol-legal-risk.md) y
  [`adr/0031-detalle-partido-bdfutbol.md`](adr/0031-detalle-partido-bdfutbol.md).

## Estadísticas de jugador (partidos y totales)

`enrich --apply` completo sigue siendo una operación manual de revisión. Para el
día a día existe la pasada barata:

```bash
python -m depor_hub.cli enrich --only-matches --dry-run   # informe sin escribir
python -m depor_hub.cli enrich --only-matches             # aplica y publica
```

- Solo toca `career`, `careerTotals` y `deporMatches` de cada jugador. No vuelve
  a pedir altura, peso, fotos, redes ni contrato.
- Usa la misma resolución por fecha de nacimiento y el mismo cliente educado
  (1 s por host, caché en `data/raw/enrich/`). Reutiliza los escudos ya
  resueltos de partidos y carrera.
- Si BDFutbol falla para un jugador, conserva su historial anterior; no escribe
  listas vacías ni `null` inventados.
- Es idempotente: una segunda pasada sin cambios publica `changed=false`.
- La pasada semanal de `data-refresh.yml` (lunes 00:00 UTC o
  `workflow_dispatch` con `weekly=true`) ejecuta este comando y commitea
  `data/manual/squad_extras.yml` y `data/public`. No ejecutes el comando a mano
  sobre `main` mientras el workflow esté en cola: comparte el grupo `main-write`.

## Club manual

El club es estático: **no hay workflow periódico**. Sus documentos se regeneran en
local cuando cambia un YAML curado, se revisa el diff y se commitea. El orden
respeta las dependencias para que `club.json` derive de los documentos canónicos
(D1-09):

```bash
python -m depor_hub.cli club titles --proposal data/raw/titles.proposed.yml
python -m depor_hub.cli club title-details
python -m depor_hub.cli club rivalries
python -m depor_hub.cli club
python -m depor_hub.cli club-images
```

- La propuesta de títulos se escribe en `data/raw/titles.proposed.yml`, fuera de
  `main`: nunca se aplica automáticamente un cambio editorial.
- Títulos, rivalidades e imágenes pueden fallar por un 403/429, un HTML cambiado
  o una descarga rota; el comando lo anota y el resto de documentos se mantiene.
- `club` solo lee YAML curado. Se puede ejecutar sin red y es la vía para aplicar
  un cambio manual de `club.yml`.
- Si se cambia `club.yml`, `titles.yml`, `rivalries.yml` o `club_images.yml`,
  ejecutar los cuatro comandos y commitear solo los JSON que cambien.
- Para una ficha rica, editar `data/manual/title-details.yml`, ejecutar
  `club title-details` y revisar el JSON de `data/public/v1/title-details/`.
  El comando es idempotente (`updatedAt` solo cambia si cambia el contenido).
  Un `slug` renombrado rompe enlaces: se trata como cambio de contrato.
  El vídeo y la prensa se publican solo tras revisión humana (ADR 0041/0042);
  `YOUTUBE_API_KEY`, si existe, vive en `.env` local y nunca en el bundle.

## Disparo manual

No hay cron externo implementado ni se promete uno. GitHub Actions no garantiza
la puntualidad de `schedule`, así que la operación manual es explícita:

```bash
# Local (recomendado mientras Actions esté pausado)
python -m depor_hub.cli ingest --force
python -m depor_hub.cli news
python -m depor_hub.cli rivals
python -m depor_hub.cli club

# Remoto, con un token que ya tengas configurado para gh (no se guarda en el repo)
gh workflow run data-refresh.yml --ref main -f force=true
gh workflow run data-refresh.yml --ref main -f weekly=true
gh workflow run health.yml --ref main
```

`gh workflow run` requiere que Actions esté habilitado. No se guarda ningún
token en el repositorio, en `apps/mobile/.env` ni en la app.

## Diagnóstico manual

```bash
python -m depor_hub.cli status --data data/public/v1 --out /tmp/status.json
python -m depor_hub.cli status --data data/public/v1 --runs-dir /tmp/runs --commit "$(git rev-parse HEAD)"
```

`/tmp/runs` contiene un JSON por workflow, con la respuesta de:

```bash
curl -fsS -H "Authorization: Bearer $GITHUB_TOKEN" \
  "https://api.github.com/repos/angelvilarino/depor-hub/actions/workflows/data-refresh.yml/runs?per_page=20" \
  -o /tmp/runs/data-refresh.yml.json
```

El comando sale con 1 si el estado es rojo. `--soft` permite inspeccionarlo sin
romper una ejecución. `--now` fija el instante para probar umbrales sin esperar.

## Qué no hace

- No reinicia workflows ni despliega Pages.
- No inventa salud a partir de la edad de los datos.
- No sustituye a la pestaña Actions para ver el historial completo.
