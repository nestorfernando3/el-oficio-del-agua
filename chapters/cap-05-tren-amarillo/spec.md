# Spec · Capítulo 5 (`cap-05-tren-amarillo`) — *El tren amarillo y el salitre*

Contrato técnico, artístico y narrativo de **Fase 1** para la **Época V** de *Macondo · El oficio del agua*. Todos los equipos de producción (3D, arte ilustrado, música, escena, mecánicas, encanto y QA) construyen sobre este documento con propiedad disjunta de archivos. El código se publica bajo `GPL-3.0-or-later` y toda la prosa, diálogos, reparto, modelos, estampas y música son creación 100 % original en homenaje cultural bajo `CC BY-SA 4.0`.

---

## 1. Arco narrativo, identidad visual y paisaje sonoro

### 1.1 Arco narrativo de la Época V
Si la Época IV detuvo el reloj bajo los corredores en sepia, la **Época V** irrumpe con un silbato de bronce que rasga el mediodía caribeño sobre la planicie oriental. Al tenderse los rieles sobre la tierra seca y la brisa de salitre, llegan de golpe tres novedades que sacuden el pulso del caserío: una locomotora pintada de amarillo vivo, una carpa de cinematógrafo que hace regresar los rostros en haces de luz y una lluvia mansa de flores amarillas suspendidas contra el cielo azul.

El viajero aparece al borde occidental del llano ferroviario mirando hacia el oriente y recorre cuatro hitos antes de despedir la jornada en el andén:
1. **Abrir vía al tren amarillo (`cap5_senales`):** junto a **El Maquinista**, despeja las agujas y regula el vapor de la caldera para que la locomotora avance con pulso firme.
2. **Templar la ilusión del cinematógrafo (`cap5_cine`):** junto a **La Proyeccionista**, acompasa la manivela y el enfoque del proyector hasta que la pantalla devuelva imágenes nítidas de la memoria ribereña.
3. **Tejer la lluvia de flores amarillas (`cap5_flores`):** junto al quiosco de madera, recoge en el aire los pétalos dorados para armar cuatro guirnaldas festivas que reconcilien la aldea con su estación.
4. **Encender el montaje en *La Cabina del Cinematógrafo* (`cap5_encanto`):** dentro de la sala interior de madera y terciopelo, alinea tres pedestales ópticos (*Lente del Río*, *Carrete de las Flores* y *Obturador del Tren*) hasta proyectar el retrato luminoso de toda la época.
5. **Epílogo en el *Andén del Tren Amarillo* (`cap5_cierre`):** con la vía verde, la carpa encendida, las guirnaldas tendidas y el faro de la locomotora barriendo las tablas, el viajero sella la Época V y abre paso hacia la Época VI.

### 1.2 Atmósfera, luz, niebla y postproceso (cero reskin de Épocas I–IV)
La Época V posee firma diurna inconfundible: **mediodía tropical encendido + lluvia flotante de flores amarillas + brisa blanca de salitre**.
- **Cielo y paleta (`escena.js`):** cúpula diurna de cenit azul cerúleo `#1f79b8`, franja media turquesa salitre `#7dc9d4` y horizonte dorado-crema `#f6d88b`, contrastando con el amarillo esmalte de la locomotora `#f2b918`, el carmesí ferial `#a8242e` de la carpa y la madera lavada por el sol `#c69252`.
- **Niebla atmosférica:** `FogExp2(0xd8e5dc, 0.0046)` que sugiere vapor marino y calima luminosa sin restar legibilidad a lo largo de la recta ferroviaria.
- **Iluminación:** sol cenital oblicuo de mediodía (`0xfff1c4`, intensidad `1.52`, posición `[36, 48, -18]`) y luz hemisférica cielo-tierra (`0x8ed4f0` / `0xd49a52`, intensidad `0.94`), generando sombras definidas bajo los aleros del andén, las palmas y el depósito de agua.
- **Postproceso (`postfx.setMood`):** `{ bloom: 0.36, threshold: 0.90, exposure: 1.06, vignette: 0.22, warmth: 0.12 }` para que los herrajes de latón, los pétalos iluminados, los bombillos de la carpa y el faro de la locomotora destellen sin quemar las luces altas.
- **Partículas y vida ambiental:** ~160 pétalos amarillos instanciados descendiendo en espiral tibia por todo el llano, penachos ascendentes de vapor blanco sobre la chimenea de la locomotora, motas claras de salitre a ras de riel y banderines feriales animados por viento en GPU.
- **Acento visual HUD (`body[data-chapter="cap-05-tren-amarillo"]`):** la cabecera muestra `Época V · El tren amarillo y el salitre` y el cuaderno/mapa adopta el pergamino solar oro-turquesa (`cap5_mapa_estacion`).

### 1.3 Banda sonora y ambiente espacial (`musica_tren`)
- **Archivo:** `assets/audio/musica_tren.mp3` (ID `musica_tren`).
- **Especificación técnica:** MP3 estéreo, `32000 Hz`, bucle sin costura de `16–22 s`, peso `<= 220 KB`, normalizado y no silencioso (RMS verificado).
- **Carácter musical:** pulso sincopado de banda de vientos tropicales y cumbia caribeña con escobillas rítmicas que evocan el traqueteo del vapor sobre los rieles y un vals festivo de acordeón. Generada por síntesis de modelado físico DSP (prototipada en `generate_saga_music.py` e integrada en `cloud_jobs/generate_music.py`).
- **Ambiente y efectos Web Audio:** murmullo metálico sutil cerca de la vía `x = 60`, resoplido breve de vapor, chasquido de agujas ferroviarias, trinquete de manivela óptica y tintineo suave de brisa entre flores amarillas.

---

## 2. Geografía, aparición, estaciones y colisionadores

Mientras la Época V está activa, el área navegable se desplaza a la **Planicie Ferroviaria Oriental** dentro de los límites estrictos **`x ∈ [20, 74]`, `z ∈ [-56, 36]`** (al volver a la Época I o cambiar de capítulo se restauran íntegros los límites y atmósfera originales).

Un tendido ferroviario completo —durmientes de madera oscura y rieles paralelos de hierro— cruza el llano de norte a sur siguiendo el eje **`x = 60`** (`z ∈ [-56, 36]`), vertebrando el paisaje entre el poblado y la estación.

| Hito / Zona | ID / Clave | Coordenadas `(x, z)` | Orientación | Colisionador AABB `(cx, cz, w, d)` | Interacción (`E`) / Función |
|---|---|---|---|---|---|
| **Aparición del viajero (Época V)** | `CAP5_SPAWN` | `(22, 0)` | Mirando al este (`yaw = -Math.PI / 2`) | Libre | Vista frontal al quiosco, la carpa y el tren amarillo |
| **Estación 1 · Semáforo de la Vía y Torre de Agua** | `cap5_senales` | `(44, -24)` | `-0.30 rad` | `(44, -24, 2.6, 2.6)` | Prueba 1: *Las señales de la vía y el vapor* (**El Maquinista**) |
| **Estación 2 · Carpa del Cinematógrafo** | `cap5_cine` | `(38, 12)` | `+0.35 rad` | `(38, 12, 5.4, 4.4)` (frente abierto al noroeste) | Prueba 2: *La manivela del cinematógrafo* (**La Proyeccionista**) |
| **Estación 3 · Quiosco de las Flores Amarillas** | `cap5_flores` | `(56, -4)` | `0` | `(56, -4, 3.4, 3.4)` | Prueba 3: *La cosecha de flores amarillas* |
| **Encanto · Cabina del Proyector** | `cap5_encanto` | `(54, 18)` | `-0.50 rad` | `(54, 18, 4.8, 3.8)` | Puerta luminosa carmesí-oro → **La Cabina del Cinematógrafo** |
| **Hito de Cierre · Andén del Tren Amarillo** | `cap5_cierre` | `(58, -20)` | `-Math.PI / 2` | Plataforma transitable; pilar norte `(58, -24.5, 2.2, 2.2)` | Al reunir las 3 pruebas + Encanto → Epílogo ilustrado de Época V |
| **Locomotora del Tren Amarillo** (hito escénico sobre vía) | `locomotora_tren_amarillo` | `(62, -14)` | `0` (eje N–S) | `(62, -14, 3.8, 11.4)` | Protagonista monumental junto al andén; responde a payoffs 1 y 4 |
| **Torre de Agua Ferroviaria** (hito escénico) | `torre_agua_ferrocarril` | `(67, -32)` | `0` | `(67, -32, 4.2, 4.2)` | Silueta vertical de madera y aros de hierro al noreste |

Todas las rutas peatonales desde `(22, 0)` hacia los cinco puntos interactivos (`(44, -24)`, `(38, 12)`, `(56, -4)`, `(54, 18)` y `(58, -20)`) quedan despejadas y libres de bloqueos para navegación manual y verificación determinista en `tests/verify_cap_05.cjs`.

---

## 3. Inventario cerrado de modelos 3D nuevos (7 Props + 2 Reparto)

Todos los GLB cumplen los contratos binarios de `empaquetar.cjs`: transformaciones aplicadas al origen con base apoyada en `y = 0`, `<= 65.000` vértices por malla (seguridad `uint16`), sin Draco ni `byteStride`/`sparse`, oclusión ambiental (AO) horneada en `COLOR_0`, y clasificación de materiales `materialKind` `0..8` (`1/2/3` piedra/madera/tela, `6` latón y metales pulidos, `8` vidrio/bombillas emisivas cálidas). Presupuesto empaquetado objetivo: **7 props `<= 1,15 MB`** (~700–1000 KB), **cada personaje `650–880 KB`** (tope duro `<= 950 KB`), **paquete total de 9 GLB del capítulo `<= 3,2 MB`**.

### 3.1 Props y arquitectura ferroviaria (7 GLB nuevos · `cap5_tren.py`)
1. `locomotora_tren_amarillo.glb` — Locomotora clásica de vapor pintada en amarillo tropical brillante, caldera cilíndrica con cinchos de latón (`materialKind=6`), campana, farol frontal emisivo (`materialKind=8`), chimenea acampanada, botavacas frontal y ruedas de radios en hierro oscuro.
2. `estacion_anden_madera.glb` — Pabellón caribeño de andén en madera machihembrada con cubierta a dos aguas de lámina acanalada, banca de espera colonial, celosías laterales y reloj colgante de latón (`materialKind=6`).
3. `carpa_cinematografo.glb` — Carpa ferial rayada en carmesí y crema con frontón festoneado, cortinajes de terciopelo en el acceso y marquesina coronada por bombillas cálidas emisivas (`materialKind=8`).
4. `proyector_manivela_cine.glb` — Proyector cinematográfico antiguo sobre trípode de madera y hierro, cuerpo y manivela de latón (`materialKind=6`), doble bobina de carrete y cono óptico luminoso (`materialKind=8`).
5. `torre_agua_ferrocarril.glb` — Depósito cilíndrico elevado de madera sobre caballete de vigas cruzadas, zunchos metálicos de refuerzo, techo cónico y conducto basculante de latón (`materialKind=6`).
6. `semaforo_via_ferrea.glb` — Poste alto de hierro ferroviario con escalerilla lateral, brazo semafórico pintado en ángulo de señalización y doble farol ferroviario emisivo (`materialKind=8`).
7. `quiosco_flores_amarillas.glb` — Quiosco octogonal abierto de carpintería caribeña cubierto de racimos esculpidos de flores amarillas y faroles colgantes de latón (`materialKind=6` y `8`).

### 3.2 Nuevos habitantes 3D articulados (2 GLB nuevos · `reparto_saga.py`)
Jerarquía articulada de 10 piezas (`{who}_{head,torso,armL,forearmL,armR,forearmR,thighL,shinL,thighR,shinR}`), vértices de cabeza con `COLOR_0`, materiales `'Ojo'` (`4`) y `'Pestaña'` (`5`) con búfer decodificado `> 20.000` bytes y altura de coronilla `~1,76–1,90 m` para encuadre sin recortes en `retratos.cjs`:
8. `maquinista.glb` — **El Maquinista:** conductor del tren amarillo, hombros anchos, gorra ferroviaria azul marino con visera y galón dorado, casaca azul oscuro de botones de latón y pañuelo rojo anudado al cuello. Ubicado en `(44, -24)` junto a las agujas.
9. `proyeccionista.glb` — **La Proyeccionista:** operadora del cinematógrafo ferial, chaleco carmesí con ribetes dorados, blusa de mangas remangadas y boina ladeada con cinta. Ubicada en `(38, 12)` frente a la carpa.

---

## 4. Tres pruebas táctiles inéditas (`chapters/cap-05-tren-amarillo/pruebas.js`)

Interfaz `runCap5Trial({ id, area, art, tone, sfx, won })` → `{ tick(dt), key(k), dispose() }`. Cada prueba abre dentro de `#trial` con retrato cameo, trazado responsive en `320 px / 768 px / 1440 px`, cero desbordamiento horizontal, botones `>= 44×44 px`, control completo por puntero/táctil + teclado + botón de asistencia determinista (`data-action`), y realimentación sonora Web Audio:

1. **Prueba 1 (`cap5_senales`) — *Las señales de la vía y el vapor*:**
   - **Mecánica:** tablero interactivo de maniobra ferroviaria con **3 agujas/semáforos de vía** y un **manómetro de presión de caldera** con aguja viva. El jugador conmuta las tres señales para abrir un recorrido continuo hacia el andén y purga el exceso de vapor para estabilizar la aguja dentro de la franja verde segura.
   - **Controles y accesibilidad:** clic/toque sobre palancas y válvula de purga; teclado `1`/`2`/`3` (agujas) y `Espacio` (purgar vapor); botón accesible determinista `[data-action="align-track"]`.
   - **Victoria y audio:** golpe seco de herraje al encajar cada vía, silbato cálido de locomotora en acorde mayor al completarse, destello verde esmeralda en el tablero y desbloqueo de la estampa `cap5_tren_amarillo`.

2. **Prueba 2 (`cap5_cine`) — *La manivela del cinematógrafo*:**
   - **Mecánica:** visor del proyector antiguo mostrando **3 carretes parpadeantes** con siluetas doradas de la memoria de Macondo (el río, las casas y el tren). El jugador acompasa la **cadencia de la manivela** y ajusta la **rueda de enfoque del obturador** hasta llevar cada carrete a nitidez estable (`enfoque >= 0,90`) y fijar la escena.
   - **Controles y accesibilidad:** arrastre/deslizadores accesibles (`input[type="range"]`), teclado `A/D` o `←/→` (ritmo de manivela) y `Q/E` o `↑/↓` (enfoque); botón accesible determinista `[data-action="sync-reel"]`.
   - **Victoria y audio:** clic rítmico de obturador de madera y latón que evoluciona a un arpegio cálido de acordeón y arpa cuando los tres carretes quedan enfocados; desbloquea la estampa `cap5_cinematografo`.

3. **Prueba 3 (`cap5_flores`) — *La cosecha de flores amarillas*:**
   - **Mecánica:** lienzo luminoso de mediodía donde caen corrientes inclinadas de **pétalos amarillos** empujados por la brisa costera. El jugador guía una **canasta tejida con cinta de viento** a lo ancho del cielo para atrapar racimos dorados y trenzar **4 guirnaldas festivas** antes de que el viento disperse los pétalos.
   - **Controles y accesibilidad:** arrastre/movimiento con puntero o dedo, teclado `WASD`/flechas izquierda-derecha; botón accesible determinista `[data-action="gather-garland"]`.
   - **Victoria y audio:** campanilla caribeña ascendente por cada guirnalda tejida, lluvia final de confeti dorado en el lienzo y desbloqueo de la estampa `cap5_flores_amarillas`.

---

## 5. Encanto 3D inédito (`chapters/cap-05-tren-amarillo/encanto.js`)

**La Cabina del Cinematógrafo** (`createCinemaBooth`), sala interior 3D dedicada a la que se accede al pulsar `E` frente a la **Cabina del Proyector** en `(54, 18)`. Arquitectura 100 % propia —**cero reutilización de salas, bancas ni tapetes del Cap. 1**:

- **Escenografía y materiales:** recinto rectangular de madera barnizada y cortinajes plisados de terciopelo carmesí, piso procedural art-déco de duela de madera con incrustaciones de latón (`CanvasTexture`), una gran pantalla plateada enmarcada al fondo norte, y el proyector `proyector_manivela_cine` al sur proyectando un cono volumétrico plateado cargado de motas luminosas en suspensión.
- **Tres pedestales ópticos caminables:**
  1. **Lente del Río** (prisma óptico cristalino que recoge el reflejo plateado del agua),
  2. **Carrete de las Flores** (bobina ámbar que tiñe el haz con destellos de pétalos dorados),
  3. **Obturador del Tren** (disco ranurado de latón que sincroniza el pulso luminoso hacia la pantalla).
- **Mecánica espacial y recompensa volumétrica:** el viajero camina libremente entre los tres pedestales y pulsa `E` junto a cada uno para girar su espejo-carrete hacia el eje del cono de proyección. Cuando los tres haces se alinean simultáneamente sobre la pantalla plateada, se despliega un **montaje volumétrico dorado** (anillos de luz, siluetas del tren y lluvia de pétalos proyectados en toda la sala), suena un acorde envolvente de vals cinematográfico, se dispara `onSolved()` y se otorga el **Sello del Cinematógrafo** en `macondo-cronica-v1`.

---

## 6. Cuatro transformaciones vivas del mundo 3D exterior (`escena.js`)

Al regresar al llano ferroviario tras cada logro, el jugador percibe de inmediato cambios permanentes en la escena 3D exterior (evaluados en `update(t, dt, p, solvedTrials, encantoSolved)`):

1. **Vía abierta (`cap5_senales` resuelta):** el brazo de `semaforo_via_ferrea` pivota a posición de paso libre, sus dos faroles cambian de ámbar de espera a **verde ferroviario luminoso** y la chimenea de `locomotora_tren_amarillo` intensifica sus penachos rítmicos de vapor blanco hacia el cielo.
2. **Marquesina encendida (`cap5_cine` resuelta):** la hilera de bombillas de `carpa_cinematografo` cobra plena intensidad emisiva dorada y proyecta un resplandor cálido en el pórtico de terciopelo, atrayendo a los vecinos de feria.
3. **Guirnaldas de lluvia dorada (`cap5_flores` resuelta):** las flores amarillas suspendidas sobre el llano redoblan su fulgor dorado y aparecen **guirnaldas festivas luminosas** tendidas desde `quiosco_flores_amarillas` hacia el andén de madera.
4. **Faro del Tren Amarillo (`cap5_encanto` resuelto):** el farol frontal de `locomotora_tren_amarillo` enciende un **haz volumétrico dorado** que barre serenamente el andén (`cap5_cierre` en `(58, -20)`), anunciando que la Época V está lista para su epílogo.

---

## 7. Inventario multimedia (6 Estampas WebP + 1 Banda sonora)

### 7.1 Seis estampas WebP originales (`assets/art/` + `art_manifest.json`)
Estilo pictórico caribeño de gouache, acuarela cálida y xilografía de `Direccion.md`, calibrado al mediodía solar, amarillo ferroviario y turquesa de salitre. **Regla estricta:** cero texto, letras, números, rótulos, firmas ni marcas de agua dentro de las ilustraciones.

| Clave | Archivo WebP | Dimensiones | Presupuesto | Escena ilustrada |
|---|---|---|---|---|
| `cap5_tren_amarillo` | `assets/art/cap5_tren_amarillo.webp` | `640×400` | `<= 320 KB` | Locomotora de vapor amarilla reluciente entrando al andén caribeño de madera entre palmas y vapor blanco al mediodía. |
| `cap5_cinematografo` | `assets/art/cap5_cinematografo.webp` | `640×400` | `<= 320 KB` | Carpa ferial rayada carmesí y crema con proyector antiguo de latón lanzando un haz dorado de luz. |
| `cap5_flores_amarillas` | `assets/art/cap5_flores_amarillas.webp` | `640×400` | `<= 320 KB` | Quiosco caribeño de madera envuelto en una cascada arremolinada de flores amarillas luminosas contra un cielo azul intenso. |
| `cap5_sala_proyeccion` | `assets/art/cap5_sala_proyeccion.webp` | `640×400` | `<= 320 KB` | Cabina mágica de madera y terciopelo donde un rayo plateado rebota entre tres espejos ópticos de latón hacia la pantalla encendida. |
| `cap5_final_tren` | `assets/art/cap5_final_tren.webp` | `960×540` | `<= 320 KB` | Panorámica cinematográfica del tren amarillo reluciendo junto a la vía bordeada de palmas mientras una lluvia dorada de pétalos cruza el pueblo. |
| `cap5_mapa_estacion` | `assets/art/cap5_mapa_estacion.webp` | `1200×1100` | `<= 320 KB` | Plano cartográfico cenital ilustrado de la planicie oriental, los rieles, el andén de madera, la carpa del cine y el río en paleta oro-turquesa (sin rótulos ni letras). |

### 7.2 Banda sonora original
- `assets/audio/musica_tren.mp3` — ID `musica_tren`, `32000 Hz`, estéreo, `16–22 s` en bucle limpio, `<= 220 KB`.

---

## 8. Epílogo, persistencia aislada y contratos JS

### 8.1 Epílogo y aislamiento de guardado (`macondo-cronica-v1`)
- Al interactuar con **Andén del Tren Amarillo** (`cap5_cierre`, `(58, -20)`) con las tres pruebas y *La Cabina del Cinematógrafo* completadas, se despliega el relato final ilustrado con `cap5_final_tren.webp`: el tren amarillo deja su silbato suspendido sobre el salitre, las flores cubren los durmientes y el pueblo —ya enlazado con el resto del mundo— conserva en el río el eco de sus nombres.
- El progreso se guarda **exclusivamente** en `localStorage['macondo-cronica-v1']` bajo `chapters['cap-05-tren-amarillo']` (`completed`, `trials`, `encanto`, `ending`), desbloqueando la Época VI (`cap-06-diluvio-y-pergaminos`). **Prohibición absoluta:** ninguna ruta de Cap. 5 puede leer o escribir `macondo-campana-2`.
- Al concluir el epílogo, el viajero puede seguir recorriendo el llano ferroviario o regresar limpiamente a la Época I con `dispose()` completo de geometrías, materiales, texturas y listeners.

### 8.2 Propiedad disjunta de archivos y firmas exportadas

| Rama | Archivos de propiedad exclusiva | Contrato / Exportaciones |
|---|---|---|
| **3D · Props (7 GLB)** | `blender/cap5_tren.py` → `glb/{locomotora_tren_amarillo,estacion_anden_madera,carpa_cinematografo,proyector_manivela_cine,torre_agua_ferrocarril,semaforo_via_ferrea,quiosco_flores_amarillas}.glb` | 7 GLB con AO y `materialKind` `<= 1,15 MB` empaquetados, `uint16`-safe. |
| **3D · Reparto (2 GLB)** | `reparto_saga.py` → `glb/{maquinista,proyeccionista}.glb` | 10 nodos articulados, `head` con `Ojo=4`, `Pestaña=5` (`> 20.000` bytes), `<= 950 KB` c/u. |
| **Arte · 6 WebP** | `art/cap5_*.webp` (6) + `manifest_entries.json` | Dimensiones exactas (`640×400` ×4, `960×540` ×1, `1200×1100` ×1), cero texto, `<= 320 KB` c/u. |
| **Audio · Música** | `audio/musica_tren.mp3` | MP3 `32000 Hz` estéreo, bucle `16–22 s`, `<= 220 KB`. |
| **Código · Narrativa** | `chapters/cap-05-tren-amarillo/narrativa.js` | Exporta `CAP5_META`, `CAP5_PRUEBAS`, `CAP5_ENCANTO`, `CAP5_FINAL`, `CAP5_ESTAMPAS`, `CAP5_REPARTO`, `CAP5_VECINOS`, `getCap5Prueba`, `saludoCap5Vecino`, `revisitaCap5Prueba`, `fraseCap5Pulso`. |
| **Código · Escena 3D** | `chapters/cap-05-tren-amarillo/escena.js` | Exporta `mountCap5Scene(ctx)` → `{ stations, colliders, update(t, dt, p, solvedTrials, encantoSolved), dispose() }`. |
| **Código · Encanto 3D** | `chapters/cap-05-tren-amarillo/encanto.js` | Exporta `createCinemaBooth(ctx)` → `{ get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }`. |
| **Código · Pruebas** | `chapters/cap-05-tren-amarillo/pruebas.js` | Exporta `runCap5Trial({ id, area, art, tone, sfx, won })` → `{ tick(dt), key(k), dispose() }`. |
| **Código · Controlador** | `chapters/cap-05-tren-amarillo/index.js` | Exporta `CAP5_SLUG = 'cap-05-tren-amarillo'`, `CAP5_SPAWN = Object.freeze({ x: 22, y: 0, z: 0, yaw: -Math.PI / 2 })`, `createCap5Chapter(ctx)`. |
| **Pruebas · E2E** | `tests/verify_cap_05.cjs` | Recorrido Playwright completo de Época V + 6 capturas + validación de aislamiento de guardado. |

---

## 9. Verificación QA y criterios de aceptación (`verify_cap_05.cjs`)

1. **Recorrido determinista E2E (`tests/verify_cap_05.cjs`):**
   - Abre el juego desde `dist/`, selecciona Época V en `#cronica` y valida carga dinámica del chunk `cap-05-tren-amarillo.json`.
   - Verifica aparición en `(22, 0)` mirando al este y captura **`Cap5_Estacion.png`**.
   - Camina a `cap5_senales` `(44, -24)`, resuelve la prueba de agujas y vapor, captura **`Cap5_Senales.png`** y verifica el cambio visual del semáforo.
   - Camina a `cap5_cine` `(38, 12)`, resuelve el proyector de manivela, captura **`Cap5_Cine.png`** y verifica encendido de la marquesina.
   - Camina a `cap5_flores` `(56, -4)`, teje las cuatro guirnaldas de lluvia amarilla y captura **`Cap5_Flores.png`**.
   - Entra a `cap5_encanto` `(54, 18)` (*La Cabina del Cinematógrafo*), alinea los tres pedestales ópticos (*Lente del Río*, *Carrete de las Flores*, *Obturador del Tren*), captura **`Cap5_Cabina.png`** y sale al llano comprobando el haz del faro frontal.
   - Activa `cap5_cierre` `(58, -20)` (*Andén del Tren Amarillo*), captura el epílogo **`Cap5_Final.png`**, comprueba la persistencia en `macondo-cronica-v1`, confirma **cero mutación** en `macondo-campana-2` y retorna limpiamente a la Época I.
2. **Puertas técnicas y presupuestos:**
   - `0` `pageerror`, `0` `console.error`, `0` errores de shaders WebGL, delta de triángulos `< 200.000`.
   - `dist/` núcleo `< 2,00 MB`, `dist/chapters/cap-05-tren-amarillo.json` `<= 15,00 MB`, `Macondo.html` `<= 45,00 MB`.
   - `retratos.cjs` valida rostros y sombreros sin recorte para `maquinista` y `proyeccionista`.
   - `npm run audit:prepush` concluye con `0` hallazgos (cero rutas absolutas locales, cero citas textuales de la novela, cero archivos de `.local/` rastreados).
