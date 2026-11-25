# ADR 0039 — Escudo y estadio: comparador fuera, plano y galería verificada

## Estado

Aceptada — 2026-11-24. Sustituye la presentación de Escudo y Estadio de las
ADRs 0025, 0026 y 0034. El comparador de transiciones de escudo se retira por
completo.

## Contexto

Las pantallas de Club habían crecido por acumulación: Escudo mantenía un
comparador «antes/después» que no aportaba información nueva (las 14 versiones ya
se recorren en el carrusel) y Estadio era una ficha de texto con una galería
plana. El club publica, sin embargo, material visual y estructural suficiente:

- las **8 gradas** del estadio (Tribuna, Marathón, Pabellón y Preferencia, cada
  una superior e inferior) en `https://www.rcdeportivo.es/es/estadio-abanca-riazor`;
- **servicios e instalaciones** en la misma página: vestuarios, sauna, clínica,
  sala de recuperación, control antidopaje, oficinas, dos videomarcadores,
  ambigús y aseos en todas las gradas, 96 puestos de medios, sala de prensa,
  Palco de Honor (141), 38 palcos VIP (385 plazas), Área 1906 (113) y
  Deportienda (300 m²);
- **accesibilidad** en notas oficiales: AsistiDÉ (movilidad reducida) y
  LiveVoice (audio-descripción);
- una **galería de fotos** en el CDN del club y fotos históricas con licencia
  libre en Wikimedia Commons.

El aforo sigue siendo **32.490 localidades sentadas**. La web no publica aforo
por grada, así que no se reparte: sumar cifras inventadas rompería la regla de
«desconocido = `null`». Tampoco se localizó un plano oficial descargable, por lo
que el plano será una **ilustración esquemática propia** de las gradas, no una
copia de un plano del club.

### Riesgo legal asumido

Las fotos oficiales se sirven desde `scdn.ovixia.app`. Los términos de la web
del club prohíben la reproducción de gráficos sin autorización y no hay permiso
escrito. El responsable del proyecto autorizó su uso **editorial**, con crédito
y sin relicenciarlas, asumiendo el riesgo. Esta ADR deja constancia de que la
autorización es del proyecto, no del club. Las fotos de Commons se limitan a
CC0, CC BY y CC BY-SA, con autor y enlace al fichero original.

## Decisión

### 1. Contrato aditivo (`club.json`)

Se amplía `Stadium` sin romper JSON ni cachés anteriores. Todos los campos
nuevos tienen valor por defecto (`[]`/`null`) y la app los tolera ausentes:

| Campo      | Tipo                   | Regla                                                                                                                                          |
| ---------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `zones`    | `StadiumZone[]`        | `id`, `name`, `stand` (`tribuna`/`marathon`/`pabellon`/`preferencia`) y `tier` (`upper`/`lower`). Sin aforo por zona                           |
| `services` | `StadiumService[]`     | `id`, `name`, `icon` cerrado, `detail`, `note`, fuente y estado. Solo lo que publica el club                                                   |
| `gallery`  | `StadiumGalleryItem[]` | `MediaRef` + `id`, `caption`, `category`, `featured`. Solo `status=verified`, origen Commons o club, URL `https`, licencia y crédito no vacíos |
| `planUrl`  | `string \| null`       | Solo si aparece un plano oficial. Si es `null`, la app no pinta botón                                                                          |

`club gallery --propose` busca en Commons y escribe únicamente
`data/manual/club_gallery.proposed.yml`; nunca publica ni aplica. La curación
visual (descartar personas identificables en primer plano, recortar, poner pie y
categoría) es manual.

### 2. Escudo

- Se elimina el comparador «Comparar transición»: UI, estado, claves i18n y
  tests. No se conserva una variante oculta.
- El carrusel mantiene las 14 versiones con `snapToInterval`, miniaturas y
  `recyclingKey`.
- Un **eje temporal proporcional** (no equidistante) sincroniza la versión
  seleccionada y resalta su década.
- El detalle muestra años, descripción, crédito y fuente. Se retira la tarjeta
  de introducción: el contexto vive en el detalle y en el eje.
- El modal fullscreen conserva swipe, zoom, doble toque y cierre accesible
  (`accessibilityViewIsModal`, botón de 44 pt y `Escape` en web).

### 3. Estadio

- **Cabecera** con nombre, dirección, inauguración, dimensiones y aforo; las
  cifras se animan una vez y respetan `useReducedMotion`.
- **Ficha en baldosas** para los datos verificados. Las baldosas sin dato no se
  pintan.
- **Chips de anclaje** _sticky_ con scrollspy para Ficha, Gradas, Servicios,
  Historia y Galería. El chip activo se anuncia con `accessibilityState`.
- **Aforo 32.490** como cifra única. Los sectores no se suman.
- **Plano SVG** esquemático con las 8 gradas oficiales. Tocar una grada abre una
  hoja inferior con su nombre y su posición; no promete aforo ni asientos.
- **Servicios oficiales** en rejilla de dos columnas, con pictograma por `icon`
  y detalle cuando el club lo publica.
- **Historia** en `Timeline` (1944, 1982 y 1998) con las renovaciones ya
  documentadas; el cambio de nombre de 2017 se explica en la descripción.
- **Galería filtrable** por categoría y visor a pantalla completa. Solo se
  muestran elementos `verified`; una URL rota se oculta, no se sustituye.

### 4. Identidad, accesibilidad y rendimiento

- Se mantiene «Cartel + Prensa», modo claro/oscuro, contraste AA ≥ 4,5, rejilla
  de 4/8, un solo encabezado de sección y sin tarjetas anidadas.
- Todo control mide al menos 44 pt y declara `accessibilityRole`,
  `accessibilityLabel` y estado cuando aplica.
- Las animaciones usan Reanimated con `useReducedMotion`; el texto escala sin
  truncar datos críticos.
- Las listas usan `recyclingKey` y `expo-image` con
  `cachePolicy="memory-disk"`, miniaturas y carga perezosa. No se añaden
  dependencias nativas.
- i18n ES/EN con paridad exacta; GL cae a ES. Los nombres propios (gradas,
  Palco de Honor, Área 1906, Deportienda, AsistiDÉ, LiveVoice) no se traducen.

## Consecuencias

- `club.json` crece con datos oficiales y medios atribuidos; los consumidores
  antiguos siguen funcionando porque los campos nuevos son opcionales.
- El plano es una ilustración, no una fuente de aforo ni de accesibilidad real.
  La app lo dice en el texto de apoyo.
- Cualquier foto nueva exige revisión humana y fecha de verificación. Si el CDN
  del club cambia, la foto se oculta y se documenta en `docs/sources.md`.
- El comparador desaparece: menos estado, menos tests frágiles y una pantalla
  más rápida de leer.

## Alternativas descartadas

- **Repartir el aforo entre las 8 gradas**: no hay fuente y produciría cifras
  falsas.
- **Copiar un plano de terceros**: sin licencia clara y sin garantía de vigencia.
- **Mantener el comparador como modo avanzado**: duplicaba el carrusel y seguía
  sin aportar datos.
- **Publicar automáticamente la propuesta de Commons**: impediría descartar
  fotos con personas identificables o licencias dudosas.
