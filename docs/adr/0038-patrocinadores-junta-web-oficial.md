# ADR 0038 — Patrocinadores y junta desde la web oficial del club

## Estado

Aceptada — 2026-11-23. Sustituye la decisión de H7.2 que presentaba a los
patrocinadores como una lista tipográfica sin logotipos y a la junta solo con
iniciales.

## Contexto

La revisión editorial del Club dejó dos bloques por debajo de lo que el
responsable del proyecto quería:

- los **patrocinadores** se agrupaban por papel en listas de texto, sin logotipo
  ni ficha de detalle;
- la **junta** era un organigrama de iniciales, sin fotografía, sin fecha de
  incorporación y sin más información que el cargo.

El club publica en `https://www.rcdeportivo.es/es/sponsors` los 19
patrocinadores (2 principales, 1 proveedor técnico y 16 oficiales) con sus
logotipos, y en `https://www.rcdeportivo.es/es/consejo-de-administracion` la
composición del consejo con nombres, cargos, fotos y biografías profesionales.
Los 19 logotipos son blancos; las fotos de la junta son JPEG de 401 × 600 px.
Las biografías del consejo llevan el lugar y el año de nacimiento pegados al
inicio del texto.

Los términos de uso de la web del club (apartado 5.4) prohíben el enlace en
línea y la reproducción de gráficos sin autorización. No hay permiso escrito del
club. El responsable del proyecto autorizó expresamente el uso editorial de los
logotipos y las fotos, con atribución y sin relicenciarlos, asumiendo el riesgo
legal. Esta ADR deja constancia de que esa autorización es del proyecto, no del
club.

## Decisión

### 1. Contrato aditivo

Se amplía `club.json` sin romper consumidores anteriores:

| Bloque        | Campos nuevos                                                                              |
| ------------- | ------------------------------------------------------------------------------------------ |
| `MediaKind`   | `logo`                                                                                     |
| `Sponsor`     | `logo`, `source_url`, `verified_at`, `status`                                              |
| `BoardMember` | `photo`, `responsibilities`, `since`, `bio`, `note`, `source_url`, `verified_at`, `status` |
| `Board`       | `president_profile`                                                                        |

Todos los campos nuevos tienen `null`/`[]` por defecto. Pydantic sigue siendo el
origen; JSON Schema y el espejo Zod se regeneran y se comprueban sin diferencias.
Los validadores exigen que un medio de origen `club_official` sea HTTPS, tenga
crédito y `verified_at`; un medio sin verificar no se presenta como oficial.

Las listas heredadas (`principal`, `technical`, `official`, `collaborators`)
se conservan intactas. `Sponsors.details` es la fuente de la cuadrícula y cubre
los 19 patrocinadores; las listas antiguas siguen sirviendo de respaldo y de
compatibilidad con `club.json` anteriores.

### 2. Ingesta: propuesta, nunca aplicación automática

`python -m depor_hub.cli club official` lee las dos páginas oficiales con un
cliente educado (User-Agent identificable, robots.txt, 1 s por host, caché en
`data/raw/enrich/club-official/`) y escribe **solo**
`data/manual/club_official.proposed.yml`. No modifica `club.yml` ni `club.json`.

- El parser es tolerante a cambios de maquetación y falla cerrado: si no
  encuentra los bloques esperados, no publica una propuesta vacía.
- Los enlaces de salida pierden parámetros de seguimiento (`utm_*`, `gclid`,
  `gbraid`, `hsa_*`, `fbclid`, etc.).
- Las biografías se recortan para no publicar lugar ni año de nacimiento; solo
  se conserva la trayectoria profesional publicada por el club.
- Los roles se mapean así: ABANCA y Estrella Galicia → `principal`; Nike →
  `technical`; los otros 16 → `official`. El rol genérico de la página
  (`Consejo de administración`) se traduce al cargo ya curado
  (`Consejero`/`Consejera`).
- Las fechas que la web no publica no se inventan. Michelle Clemente Escotet
  (`2023`) y Massimo Adalberto Benassi (`2022`) proceden de la dirección del
  proyecto y viven en `data/manual/club_official.overrides.yml` con su nota de
  procedencia. En Benassi, `2022` es su incorporación al club, no la fecha de
  nombramiento en el consejo; la ficha lo aclara.
- La propuesta se revisa y se aplica a mano. No hay workflow periódico para
  esta fuente: el club es estático y sus datos cambian por decisión editorial.

### 3. Interfaz

#### Patrocinadores

- Una sola rejilla de dos columnas, con tarjetas 1:1, en lugar de listas por
  papel. A 2× de escala tipográfica o en pantallas de menos de 360 pt se usa una
  columna.
- Todos los logotipos van sobre un **plato oscuro y neutro** en ambos temas
  (`sponsorPlate`), porque los 19 son blancos. No se recolorea ninguna marca.
- Chips visibles solo para `Principal` y `Proveedor técnico`; el resto de roles
  se explica en la ficha.
- Sin logotipo, sin `SHOW_SPONSOR_LOGOS` o si la imagen falla, se muestra un
  monograma estable con las iniciales del patrocinador. El monograma también
  cubre los nombres que solo existen en las listas heredadas.
- La hoja de detalle (mismo patrón que el resto de la app) muestra nombre, rol,
  categoría, vigencia, nota, crédito del logotipo, fecha de verificación, enlace
  al sitio del patrocinador y enlace a la fuente. Los enlaces se abren en el
  navegador in-app y solo se aceptan `http(s)`.

#### Junta

- Jerarquía Presidencia → Consejo → Entrenador, con conectores visuales.
- Tarjetas con foto oficial (o iniciales si no hay foto, `SHOW_BOARD_PHOTOS`
  está desactivado o la imagen falla), cargo, `since` cuando está publicado y
  una acción explícita de «Más información».
- La ficha ampliada muestra la biografía profesional publicada (sin lugar ni año
  de nacimiento), responsabilidades si existen, nota, fuente y fecha de
  verificación. No se inventan trayectorias ni fechas.
- El entrenador sigue viniendo de `squad.json` y enlaza a `/coach`; no se
  duplica en `club.yml`.
- Los objetivos táctiles son de al menos 44 pt; las tarjetas exponen rol,
  etiqueta y estado `expanded`; la hoja tiene `accessibilityViewIsModal`, cierre
  por botón, fondo y botón atrás, y respeta Reducir movimiento.

#### Configuración

`SHOW_SPONSOR_LOGOS` y `SHOW_BOARD_PHOTOS` viven en `src/config.ts`. Al
desactivarlos, la interfaz cae a monogramas/iniciales sin tocar los datos ni el
contrato. No se añaden dependencias: se reutilizan `expo-image`,
`react-native-svg` y los tokens existentes.

### 4. Uso editorial y riesgo legal

- Los logotipos y las fotos se **enlazan en caliente** desde el CDN del club. No
  se copian binarios al repositorio ni se relicencian.
- Cada medio lleva crédito visible, `source_url`, `origin: club_official` y
  `verified_at`. La app no afirma permiso de reutilización.
- El riesgo lo asume el responsable del proyecto (autorización de 2026-11-23).
  Si el club pide la retirada, basta poner `SHOW_SPONSOR_LOGOS` /
  `SHOW_BOARD_PHOTOS` a `false` o vaciar los medios en `club.yml`; la interfaz
  sigue funcionando con monogramas e iniciales.
- No se añaden analíticas ni píxeles de terceros. Los enlaces de salida no
  llevan parámetros de seguimiento.
- Solo se publica información profesional publicada por el club. El lugar y el
  año de nacimiento se eliminan de las biografías antes de publicar.

## Consecuencias

- La pestaña Club gana una lectura visual y verificable de patrocinadores y
  junta, con fuente y crédito accesibles.
- La app depende del CDN del club para los medios. Si una URL cambia o bloquea
  la carga, la tarjeta cae al monograma o a las iniciales; no se rompe la
  pantalla.
- El contrato crece de forma aditiva y los `club.json` anteriores siguen
  validando. Las listas heredadas no se eliminan.
- La ingesta no se automatiza: una nueva composición del consejo o un cambio de
  patrocinador exige ejecutar `club official`, revisar la propuesta y aplicarla.
- El riesgo legal queda documentado y acotado a uso editorial con atribución.
  No se redistribuyen marcas ni retratos.

## Verificación

- Python: Ruff limpio, **299 pytest**, `club` idempotente, `schemas` sin
  diferencias y propuesta idempotente con `--now` fijo.
- Móvil: Node 22 `typecheck`, `lint` sin errores y **459 tests / 50 suites**.
- Pruebas específicas: compatibilidad de `club.json` antiguo, validadores de
  medios, parser y propuesta, `probe-media` de logos/fotos, integridad de los 19
  patrocinadores y 6 miembros publicados, fechas aportadas, ausencia de lugar y
  año al inicio de las biografías, rejilla a 2×, estados vacío/error/offline,
  paridad ES/EN, contraste AA del plato y accesibilidad de tarjetas y hojas.

## Fuentes

- [Patrocinadores — RC Deportivo](https://www.rcdeportivo.es/es/sponsors)
- [Consejo de administración — RC Deportivo](https://www.rcdeportivo.es/es/consejo-de-administracion)
- [Términos de uso de la web del club](https://www.rcdeportivo.es/es/aviso-legal)
- `data/manual/club_official.overrides.yml`
- `data/manual/club.yml` y `data/public/v1/club.json`
