# ADR 0040 — Rediseño visual de Ciudad Deportiva y Museo

## Estado

Aceptada — 2026-11-25. Amplía de forma aditiva `TrainingCenter` y `Museum` sobre
los contratos de las ADRs 0026, 0032 y 0034. (Numerada como 0040 al estar
ocupadas 0037–0039 en el repositorio).

## Contexto

Las pantallas de **Ciudad deportiva** (`/club/training`) y **Museo**
(`/club/museo`) presentaban únicamente un hero genérico con icono y tarjetas de
texto plano. El objetivo es dotarlas de una presentación editorial acorde a
«Cartel + Prensa» con cifras animadas, rejilla de instalaciones/salas, chips de
servicios, carruseles con visor modal y enlace derivado a trofeos, sin inventar
ningún dato ni infringir la política de imágenes.

## Decisión

### 1. Contrato aditivo (`club.json`)

Todos los campos nuevos tienen valor por defecto (`null` o `[]`), de modo que
los JSON y cachés anteriores siguen validando sin incrementar `buster`:

- **`TrainingCenter`**:
  - `gallery: TrainingGalleryItem[]` (extiende `MediaRef` con `id?`, `caption?` y `category`: `pitches | buildings | aerial | facilities | other`).
  - `plan: MediaRef | null` para un plano oficial enlazado por URL con crédito (nunca un plano inventado).
  - `stats: VenueStat[]` (`key`, `value`, `unit?`, `label?`, `sourceUrl?`, `status`).
  - `facilityDetails: Facility[]` (`id`, `name`, `category`: `pitch | gym | medical | residence | office | sustainability | other`, `description?`, `media?`, `sourceUrl?`, `status`).
  - `highlights: string[]` y `sourceUrl: string | null`.
  - Se conserva `facilities: string[]` legado sin cambios.

- **`Museum`**:
  - `collectionCount: int | null`.
  - `rooms: MuseumRoom[]` (`id`, `name`, `accent`: `white | gold | blue`, `description?`, `media`, `sourceUrl?`, `status`).
  - `services: string[]` con claves estables (`guided_tour`, `free_entry`, `self_guided`, `families`, `groups`, etc.) que la app traduce con caída literal si llega una clave nueva.
  - `practical: MuseumPractical | null` que reutiliza `VenueSchedule` y `VenueAccess`, más `sourceUrl?` y `status`.
  - `pieces: MuseumPiece[]` (`id`, `title`, `category`: `jersey | ball | trophy | document | boot | photo | other`, `year?`, `description?`, `media?`, `sourceUrl?`, `status`).
  - `trophyEditions: MuseumTrophyRef[]` (`{ competition, year }`) como filtro opcional sobre `titles.json`, sin duplicar datos de títulos.
  - Se conservan `schedule`, `prices`, `links` y `media` legados sin cambios.

### 2. Reglas de veracidad y presentación

- Las fotos en carruseles/galerías y piezas solo se muestran si tienen `status: "verified"` y crédito visible (`MediaCredit`).
- No se infiere «Abierto/Cerrado» mientras `practical.schedule` no esté verificado.
- Si `titles.json` falta (404) o no valida, la galería de trofeos del museo se oculta sin error.
- `MapActions` solo se muestra cuando existen coordenadas verificadas en fuente oficial; en su defecto se muestra únicamente la ubicación textual.

## Consecuencias

- Pydantic, JSON Schema (`packages/schemas/club.schema.json`) y Zod (`apps/mobile/src/data/schemas.ts`) permanecen en paridad exacta.
- `python -m depor_hub.cli club` sigue siendo idempotente (`changed=false` en la segunda pasada).
- Los datos reales se curan progresivamente en `data/manual/club.yml` con `sourceUrl` y `status`.
