# ADR 0046 — Portada del Club: hero, cifras y ajustes único

## Estado

Aceptada — 2026-12-01. Sustituye la portada descrita en la ADR 0026 y convive
con el sistema Cartel de la ADR 0019. La petición original citaba la ADR 0037,
pero ese número ya está asignado a «Himnos: reproductor, letra sincronizada y
atribución»; para no sobrescribir historia se usa el siguiente libre, 0046.

## Contexto

La portada del Club acumulaba piezas que competían entre sí: un hero con escudo
fantasma, emblema absoluto, chips de apodos y aviso legal fuera del bloque; una
fila de contadores con formato de miles aplicado también a los años; y una
cronología transversal con filtros que duplicaba accesos ya presentes en la
rejilla de secciones. Además, el encabezado podía mostrar una acción a la
izquierda además del engranaje de Ajustes, percibida como un círculo azul
duplicado.

El contrato de datos, los esquemas Pydantic/Zod/JSON Schema y el pipeline no
cambian con esta decisión.

## Decisión

### 1. Hero editorial mínimo

- Bloque único con degradado azul de `poster.stops`, radio `radius.poster`,
  margen estándar de `Screen` y elevación de cartel.
- Composición vertical centrada: escudo vigente de `club.crests`
  (`yearTo === null`, hoy `img/club/escudos/2026.svg`), nombre corto en Barlow
  Condensed, «Fundado en 1906 · A Coruña» en Source Serif 4 y aviso de proyecto
  no oficial dentro del hero.
- El escudo usa `ClubImage` con la cadena medio verificado → miniatura →
  original → marcador y reserva un hueco fijo de 112 pt. Respeta
  `SHOW_CLUB_CREST_AS_BRAND`; si se desactiva o falla la imagen, cae al
  monograma DH.
- Se retiran el emblema absoluto, el escudo fantasma y los chips de apodos del
  hero. Los apodos pasan a «Identidad del club» como chips compactos.

### 2. Cifras 2×2

Cuatro tarjetas, ocultando cada una si falta su dato:

1. **Fundación:** `identity.foundedYear`, sin separador de miles.
2. **Años de historia:** año actual de `nowMs()` menos `foundedYear`.
3. **Títulos:** número de ediciones de `titles.json`; si no hay, suma de años de
   `club.titles`.
4. **Aforo:** `stadium.capacity.total` con `Intl.NumberFormat`.

Cada tarjeta es una unidad accesible con etiqueta «Concepto: valor», icono
Ionicons de 22 pt, cifra en la fuente display y etiqueta en cuerpo
`textMuted`. Mínimo táctil de 44 pt (la tarjeta mide 96 pt) y feedback de escala
con Reanimated. El conteo animado solo se aplica a títulos y aforo, nunca a los
años, y se desactiva con Reducir movimiento.

### 3. Fuera la cronología de la portada

Se elimina el bloque de cronología, su estado de filtros y los datos que solo
construía `club.tsx`. `Timeline` se conserva porque Estadio y Patrocinadores lo
siguen usando, pero pierde los filtros que eran exclusivos de la portada. Los
accesos a Escudo, Estadio, Títulos, Patrocinadores y Junta permanecen en la
rejilla de secciones.

### 4. Un único control de Ajustes

El layout de pestañas fija `headerLeft: () => null`; el engranaje transparente
de 44 × 44 pt en `headerRight` es el único acceso. Un test comprueba que no se
monta ninguna acción a la izquierda y que la derecha contiene un solo botón.

### 5. Tokens, contraste y accesibilidad

- Sin literales nuevos de color, tamaño de fuente ni espaciado: se usan los
  tokens de tema, la rejilla de 4/8 y la escala tipográfica de 8 pasos.
- El texto del hero (`poster.text` y `poster.muted`) y el acento del icono
  (`poster.accent`) superan AA ≥ 4,5 sobre cada parada del degradado. La prueba
  recorre las tres paradas en claro y oscuro.
- El texto escala sin alturas fijas; las tarjetas crecen con el contenido y el
  hero permite varias líneas.
- `expo-image` mantiene caché `memory-disk`; no se añaden dependencias.

### 6. Estados y traducciones

Se conservan carga, vacío, error con reintento y aviso de datos obsoletos o sin
conexión con `FreshnessBanner` a través de `ClubGate`. ES y EN mantienen paridad
exacta y se retiran las claves de cronología y filtros sin uso.

## Incoherencias visuales corregidas

- El año de fundación se mostraba como «1.906» por el formateador de miles.
- La cifra «Temporadas» competía con la información histórica pedida; se
  sustituye por «Años de historia».
- El aviso no oficial flotaba fuera del hero, sin garantía de contraste.
- El emblema absoluto y el escudo del hero podían leerse como dos escudos.
- La acción izquierda del encabezado se percibía como un segundo botón azul.

## Consecuencias

- La portada se lee de arriba abajo: identidad visual, cifras clave, identidad
  del club y accesos.
- La cronología deja de ser una segunda navegación y vive en las secciones que
  tienen datos propios.
- El contrato y el pipeline quedan intactos; solo cambia la presentación.
- Queda pendiente la verificación visual en iPhone: claro/oscuro, texto grande,
  Reducir movimiento, iPhone SE, modo avión con caché, escudo bloqueado y
  engranaje sin solape.
