# Spec · Capítulo 6 (`cap-06-diluvio-y-pergaminos`) — *El diluvio y los pergaminos*

Contrato técnico, espacial y literario de **Fase 1** para el cierre de la crónica *Macondo · El oficio del agua* (**Época VI — Gran Final de la Saga**). Todos los equipos de **Fase 2** (3D, reparto, arte ilustrado, banda sonora, mundo, mecánicas y pruebas E2E) trabajan en paralelo contra este documento con propiedad de archivos estrictamente disjunta. Código bajo `GPL-3.0-or-later`; prosa, reparto, arte, modelos 3D y música 100% originales en clave de homenaje cultural bajo `CC BY-SA 4.0`, sin pasajes textuales ajenos.

---

## 1. Arco narrativo, atmósfera propia y paleta dinámica
Si la Época I inauguró la ribera bajo un sol tibio de fundación y la Época V trajo el mediodía encendido del tren y las flores amarillas, la **Época VI** regresa a la aldea entera transformada por **cuatro años de diluvio caribeño**: los callejones corren como arroyos mansos, las casas se unen por pasarelas de tablones amarrados con cuerda y solo los faroles de bronce sostienen su brasa contra la cortina de agua.

El rasgo distintivo de esta última época es su **metamorfosis atmosférica progresiva**: a medida que el viajero despeja los diques, descifra las claves de los pergaminos, doma el remolino final y alinea los atriles del santuario, el aguacero plateado-turquesa se abre paso hacia una **tormenta de viento dorado e iridiscente** que despeja el cielo sobre el río y deja ver el círculo entero de las seis épocas.

### 1.1 Arco dramático en cinco movimientos
1. **Llegada por el puente anegado `(0, 32)`:** la lluvia oblicua golpea los tablones; **El Pregonero** aguarda más adelante junto a los diques para devolver el agua estancada al cauce del río.
2. **Desagüe del caserío (`cap6_diques`):** al encaminar las cuatro compuertas, la lluvia afloja su peso y los faroles de tormenta despiertan a lo largo de la pasarela.
3. **Lectura de las cinco épocas (`cap6_pergaminos`):** junto a **La Archivista**, los anillos de latón unen los signos del agua con los ecos del hielo, los nombres, el oro y el tren.
4. **Templanza del viento final (`cap6_viento`):** junto a la veleta de hierro, el viajero calma la espiral dorada para asentar cuatro pliegos sueltos sin rasgarlos y partir el cielo tormentoso.
5. **El cuarto fuera del aguacero y el círculo completo (`cap6_encanto` → `cap6_cierre`):** dentro de **El Cuarto de los Pergaminos**, los tres atriles cierran la memoria de la saga; al regresar a la plaza, el **Monolito del Círculo del Agua** eleva un halo de seis anillos y abre el **Gran Epílogo de la Saga**.

### 1.2 Iluminación, niebla, cielo y postproceso (`escena.js`)
- **Estado inicial — Diluvio plateado-turquesa (0/4 hitos):**
  - **Cielo y horizonte:** horizonte brumoso turquesa-pizarra `#3b6770` fundiéndose hacia un cenit plomizo `#14262e` con nubes bajas lentas.
  - **Niebla:** `FogExp2(0x23424a, 0.0115)` que envuelve el caserío sin ocultar las siluetas de los faroles ni las pasarelas.
  - **Iluminación:** luz direccional fría de cielo cubierto (`0x9ec9d4`, intensidad `0.78`, posición `[-28, 34, -22]`) combinada con hemisférica pizarra-musgo (`0x5f8c96` / `0x2a3b36`, intensidad `0.74`) y luces puntuales cálidas de acento en los faroles de bronce (`0xffad48`).
  - **Postproceso (`postfx.setMood`):** `{ bloom: 0.38, threshold: 0.88, exposure: 0.96, vignette: 0.36, warmth: -0.06 }`.
- **Estado transformado — Espiral de viento dorado e iridiscente (4/4 hitos):**
  - **Cielo y horizonte:** brecha dorada-ámbar `#f0b35a` con irisaciones aguamarina `#6ec6c2` hacia un cenit azul despejado `#24486b`.
  - **Niebla:** se aligera suavemente hasta `FogExp2(0x6e7b74, 0.0046)`.
  - **Iluminación:** sol rasante dorado de escampado (`0xffcf7a`, intensidad `1.36`, posición `[36, 24, -28]`) y hemisférica cielo-tierra tibia (`0x93c7e0` / `0x8c6d46`, intensidad `0.94`).
  - **Postproceso (`postfx.setMood`):** `{ bloom: 0.48, threshold: 0.86, exposure: 1.08, vignette: 0.24, warmth: 0.22 }`.
- **Partículas propias:**
  - Cortina instanciada de **360 trazos de lluvia oblicua plateada** (densidad e opacidad decrecen suavemente al resolver `cap6_diques` y `cap6_viento`).
  - **64 anillos concéntricos de gotas** sobre los espejos de agua de la plaza.
  - **96 hojas y partículas doradas en espiral ascendente** que despiertan con `cap6_pergaminos` y envuelven la plaza tras `cap6_viento`.
- **Acento visual HUD (`body[data-chapter="cap-06-diluvio-y-pergaminos"]`):** subtítulo `Época VI · El diluvio y los pergaminos`, acento plata-turquesa que se templa a oro viejo conforme avanza el escampado, y mapa/cuaderno propios de la Época VI con resumen integrador de la crónica.

### 1.3 Banda sonora original (`assets/audio/musica_diluvio.mp3`)
- **ID:** `musica_diluvio` (`32000 Hz`, estéreo, duración `16–22 s`, bucle sin costura, `<= 220 KB`).
- **Carácter musical:** preludio envolvente de lluvia fina y campanas de agua en modo menor sereno que florece en una **reprise cíclica y luminosa del motivo del río de Macondo** (arpa caribeña, marimba de madera húmeda y cuerdas cálidas que cierran el arco iniciado en la Época I).
- **Producción:** sintetizada por modelado físico DSP en lote reproducible (preparada en `generate_saga_music.py` e integrada en `cloud_jobs/generate_music.py`), verificada con `ffprobe` (formato `mp3`, `32000 Hz`, estéreo, RMS no silencioso, sin clics de bucle).

---

## 2. Geografía, coordenadas exactas y colisionadores
La Época VI ocupa la plaza central, el puente anegado del sur y el eje ceremonial hacia el santuario del norte dentro de límites navegables **`x ∈ [-58, 58]`, `z ∈ [-58, 58]`** (al abandonar la Época VI y regresar a la Época I se restauran intactos los límites y colisionadores base).

El eje central norte-sur (`x = 0`) respeta con holgura el colisionador del pozo central de la plaza en `(0, 0)`: el **Monolito del Círculo del Agua** se emplaza limpiamente desplazado en **`(0, -6)`**, dejando paso despejado alrededor de toda la rotonda.

| Hito / Zona | Coordenadas `(x, z)` | Orientación | Colisionador AABB `(cx, cz, w, d)` | Interacción (`E`) / Función |
|---|---|---|---|---|
| **Aparición del viajero (Época VI)** | `(0, 32)` | Mirando al norte (`yaw = 0`) | Libre | Acceso al puente de tablas bajo el aguacero |
| **Pasarela de tablas y faroles del puente** | `(0, 22)` | `0` | Barandillas laterales `(-3.6, 22, 0.8, 12.0)` y `(3.6, 22, 0.8, 12.0)` | Corredor central transitable (`6,4 m`) con barca refugio amarrada al borde `(-8, 22)` |
| **Estación 1 (`cap6_diques`) · Pasarela de los Diques** | `(0, 12)` | `0` | `(0, 12, 3.8, 2.6)` | Prueba 1: *Los diques del diluvio* (**El Pregonero**, `pregonero`) |
| **Estación 2 (`cap6_pergaminos`) · Mesa de los Pergaminos** | `(16, -12)` | `-0.48 rad` | `(16, -12, 3.6, 3.0)` | Prueba 2: *La cifra de los pergaminos* (**La Archivista**, `archivista`) |
| **Estación 3 (`cap6_viento`) · Veleta del Viento Final** | `(-16, -12)` | `+0.48 rad` | `(-16, -12, 3.0, 3.0)` | Prueba 3: *La rosa del viento final* (**El Pregonero** / veleta) |
| **Encanto (`cap6_encanto`) · Santuario de los Manuscritos** | `(0, -30)` | `0` | `(0, -30, 6.4, 4.6)` (umbral libre al sur en `(0, -26.8)`) | Puerta luminosa ámbar-turquesa → interior 3D **El Cuarto de los Pergaminos** |
| **Hito de Cierre (`cap6_cierre`) · Monolito del Círculo del Agua** | `(0, -6)` | `0` | `(0, -6, 2.8, 2.8)` (desplazado 6 m al norte del pozo `(0, 0)`) | Al completar las 3 pruebas + Encanto → **Gran Epílogo de la Saga** |

Todas las rutas desde `(0, 32)` hacia `(0, 12)`, `(16, -12)`, `(-16, -12)`, `(0, -30)` y `(0, -6)` son 100% transitables, rodean limpiamente el pozo `(0, 0)` y permiten navegación determinista en `tests/verify_cap_06.cjs`.

---

## 3. Inventario cerrado de modelos 3D nuevos (`blender_lib/` → `modelos/glb/`)
Todos los modelos cumplen el contrato binario de `empaquetar.cjs`: origen al suelo (`y = 0` tras conversión `z_up → y_up`), transformaciones aplicadas, `|v| < 32 m`, **`<= 65.000` vértices** (seguridad `uint16`), sin Draco ni `byteStride`/`sparse`, AO horneado en colores de vértice y atributo `materialKind` coherente (`6` = latón/bronce/oro metálico, `8` = vidrio de farol o resplandor emisivo cálido, `1/2/3` = piedra/madera/tela).

### 3.1 Props y arquitectura (7 GLBs nuevos · script `cap6_diluvio.py`)
Presupuesto empaquetado combinado de los 7 props: **`<= 1,15 MB`** (objetivo `700–1000 KB`).
1. `pasarela_lluvia_tablas.glb` — Pasarela elevada de tablones curtidos por la lluvia sobre pilotes amarrados con cuerda gruesa y abrazaderas de hierro forjado (`madera`, `metal`). `< 10.000` vértices.
2. `mesa_pergaminos_luz.glb` — Mesa-atril tallada en caoba con pliegos desenrollados que irradian tinta cálida (`materialKind = 8`) y anillo concéntrico de cifrado en latón (`materialKind = 6`). `< 11.000` vértices.
3. `estanteria_manuscritos.glb` — Alta estantería colonial en arco de cedro colmada de tubos de pergamino enrollados, códices de cuero y apliques de bronce encendidos (`materialKind = 6/8`). `< 12.000` vértices.
4. `veleta_viento_final.glb` — Aguja escultórica de veleta cardinal en hierro forjado y bronce dorado (`materialKind = 6`) alzada sobre zócalo de mampostería labrada. `< 9.000` vértices.
5. `barca_refugio_diluvio.glb` — Barca ribereña de madera amarrada al borde del agua con cuadernas curvas, cajas de resguardo, cabo enrollado y farol de tormenta en proa (`materialKind = 8`). `< 10.000` vértices.
6. `farol_tormenta_bronce.glb` — Pesado brasero-farol de tormenta en trípode de bronce (`materialKind = 6`) con jaula vidriada encapuchada y núcleo de llama ámbar intensa (`materialKind = 8`). `< 8.000` vértices.
7. `monolito_circulo_agua.glb` — Monumento circular escalonado de piedra tallada con incrustaciones de bronce de las seis épocas (`materialKind = 6`) y emblema central radiante de cristal de agua (`materialKind = 8`). `< 11.000` vértices.

### 3.2 Nuevos habitantes 3D del reparto (2 GLBs nuevos · `reparto_saga.py`)
Anatomía articulada estándar de 10 nodos (`{who}_{thighL,shinL,armL,forearmL,thighR,shinR,armR,forearmR,torso,head}`), `COLOR_0` en `*_head`, presencia garantizada de `materialKind = 4` (`Ojo`) y `materialKind = 5` (`Pestaña`) con buffer decodificado **`> 20.000` bytes**, altura de cabeza `1,76–1,90 m` sin recortes en `retratos.cjs`, y peso JSON empaquetado ligero (**`650–880 KB`**, tope duro `<= 950 KB` cada uno; los 9 GLBs del capítulo suman **`<= 3,2 MB`**, muy por debajo del tope de `15 MB` por bloque):
8. `archivista.glb` — **La Archivista (guardiana de los pergaminos):** capa impermeable encapuchada en azul petróleo-índigo con ribete dorado en el cuello y anteojos de montura plateada; ubicada junto a la Mesa de los Pergaminos en `(16, -12)`.
9. `pregonero.glb` — **El Pregonero (el último vigía del viento):** complexión de hombros anchos, poncho encerado de tormenta, sombrero costeño de ala amplia y corneta/hebillas de bronce; ubicado junto a la Pasarela de los Diques en `(0, 12)`.

---

## 4. Seis estampas ilustradas WebP originales (`assets/art/` + `art_manifest.json`)
Estética pictórica común de la saga (gouache y acuarela caribeña con trazo de grabado cálido) bajo la paleta plateado-turquesa que se abre al oro iridiscente de la Época VI. **Regla absoluta:** cero letras, números, rótulos, firmas ni marcas de agua en ninguna lámina (incluidos pergaminos y mapa).

| Clave (`artKey`) | Archivo | Dimensiones | Peso máx. | Composición pictórica |
|---|---|---|---|---|
| `cap6_diluvio_aldea` | `assets/art/cap6_diluvio_aldea.webp` | `640×400` | `<= 250 KB` | Aldea ribereña bajo aguacero plateado-turquesa con pasarelas de tablones sobre charcos brillantes y faroles de tormenta en bronce. |
| `cap6_cuarto_pergaminos` | `assets/art/cap6_cuarto_pergaminos.webp` | `640×400` | `<= 250 KB` | Recinto santuario repleto de pergaminos enrollados, anillos concéntricos de cifrado en latón, polvo de reloj de arena y luz ámbar tibia. |
| `cap6_viento_final` | `assets/art/cap6_viento_final.webp` | `640×400` | `<= 250 KB` | Veleta de hierro forjado sobre tejado colonial envuelta por un remolino espiral dorado que eleva hojas en blanco hacia un cielo que despeja. |
| `cap6_lectura_manuscrito` | `assets/art/cap6_lectura_manuscrito.webp` | `640×400` | `<= 250 KB` | Primer plano interior de tres atriles iluminados en latón que hacen converger rayos de oro iridiscente sobre un manuscrito antiguo abierto. |
| `cap6_final_circulo` | `assets/art/cap6_final_circulo.webp` | `960×540` | `<= 250 KB` | Panorámica del Gran Epílogo: las nubes oscuras se abren en una espiral dorada sobre el pueblo, el río y las cumbres lejanas de la Sierra Nevada. |
| `cap6_mapa_diluvio` | `assets/art/cap6_mapa_diluvio.webp` | `1200×1100` | `<= 320 KB` | Plano cartográfico ilustrado cenital del caserío bajo lluvia, puente central del río, pasarelas de madera y santuario radiante en paleta plata-turquesa y oro (sin texto ni leyendas). |

---

## 5. Tres pruebas táctiles inéditas (`chapters/cap-06-diluvio-y-pergaminos/pruebas.js`)
Cada prueba se monta dentro de `#trial` mediante `runCap6Trial({ id, area, art, tone, sfx, won })`, devolviendo `{ tick(dt), key(k), dispose() }`. Todas son responsivas en `320px / 768px / 1440px` (`0` desbordamiento horizontal), mantienen todos los botones interactivos **`>= 44×44 px`**, admiten puntero/táctil + teclado + botón de asistencia determinista para accesibilidad y pruebas automatizadas, y sintetizan respuesta sonora Web Audio propia.

1. **Prueba 1 (`cap6_diques`) — *Los diques del diluvio* (Compuertas de desagüe):**
   - **Mecánica:** tablero cenital en lienzo (`canvas`) de la aldea anegada con una red de acequias, **4 compuertas giratorias de cedro** y la boca del río al extremo derecho. El agua plateada-turquesa fluye en tiempo real desde los manantiales altos y muestra visualmente qué tramos quedan estancados o encauzados.
   - **Controles y accesibilidad:** clic/toque directo sobre cada compuerta, teclas `1`–`4` para rotar cada compuerta `90°`, y botón accesible `[data-action="route-sluice"]` que alinea de forma determinista la siguiente compuerta pendiente.
   - **Victoria y audio:** cuando el cauce continuo enlaza las 4 compuertas hasta la desembocadura, el nivel de agua baja con un destello turquesa limpio, suena un arpegio de corriente liberada + golpe seco de madera encajada (`tone`/`sfx`) y se registra `cap6_diques`.

2. **Prueba 2 (`cap6_pergaminos`) — *La cifra de los pergaminos* (Cifrado concéntrico de las épocas):**
   - **Mecánica:** astrolabio-cifrador en lienzo con **3 anillos concéntricos giratorios de latón** grabados con glifos icónicos (sin texto en el metal) que emparejan antiguos signos del río con los cinco ecos de las épocas precedentes: **agua** (I), **hielo** (II), **nombres** (III), **oro** (IV) y **tren** (V). Un eje dorado superior marca la línea de lectura.
   - **Controles y accesibilidad:** clic/toque en cada anillo para girarlo un paso, teclas `1`–`3` (o flechas `←`/`→` sobre el anillo activo), y botón accesible `[data-action="decipher-ring"]` que encaja el siguiente anillo pendiente en su muesca de resonancia.
   - **Victoria y audio:** al quedar los 3 anillos concéntricos en fase con el eje superior, las ranuras encienden tinta áurea continua, suena un acorde cristalino de campanillas y chasquido metálico suave, y se registra `cap6_pergaminos`.

3. **Prueba 3 (`cap6_viento`) — *La rosa del viento final* (Vórtice de pliegos sobre el atril):**
   - **Mecánica:** lienzo panorámico del cielo tormentoso sobre un atril de lectura iluminado en el centro inferior. **4 pliegos de manuscrito** flotan impulsados por corrientes espirales doradas; el jugador orienta una brújula de viento (campo de empuje suave) para guiar cada hoja hasta posarse sobre el atril sin estrellarla contra las ráfagas extremas del borde.
   - **Controles y accesibilidad:** arrastre/movimiento del puntero o táctil para inclinar el vector de brisa, teclas de flecha / `WASD`, y botón accesible `[data-action="settle-page"]` que templa la corriente para asentar suavemente el siguiente pliego sobre el atril.
   - **Victoria y audio:** al posarse el cuarto pliego, la espiral se abre en rayos cálidos de atardecer, resuena un acorde de arpa de viento con roce delicado de papel asentado y se registra `cap6_viento`.

---

## 6. Encanto 3D exclusivo (`chapters/cap-06-diluvio-y-pergaminos/encanto.js`)
**El Cuarto de los Pergaminos** (`createScrollSanctuary(ctx)`), accesible al interactuar en el *Santuario de los Manuscritos* `(0, -30)`. Arquitectura completamente original —**cero reutilización de salas, bancos ni alfombras del Capítulo 1**.

- **Arquitectura y escenografía:** recinto circular de mampostería cálida y costillas de cedro oscuro bajo una bóveda silenciosa donde no entra la lluvia. El suelo luce un **mandala procedimental de las seis épocas** (`CanvasTexture`: sol central, cauce circular del río y seis sectores simbólicos). Alrededor del perímetro se levantan estanterías (`estanteria_manuscritos`), una mesa central radiante (`mesa_pergaminos_luz`), **pergaminos iluminados en órbita lenta** y polvo suspendido de reloj de arena dorado.
- **Mecánica espacial 3D:** el jugador recorre libremente la sala entre **3 atriles de lectura en latón**:
  1. **Atril del Origen** — evoca el agua fundacional, las piedras del río y las voces del pozo.
  2. **Atril de los Prodigios** — enlaza el hielo, los letreros contra el olvido, los peces de oro y el silbato del tren.
  3. **Atril del Retorno** — consagra el diluvio, la brisa del escampado y el tiempo circular que vuelve a empezar.
- **Clímax volumétrico:** al pulsar `E` frente a cada atril, su haz direccional se alinea hacia el manuscrito central y enciende su sector del mandala en el suelo. Al quedar alineados los 3 atriles simultáneamente, una **espiral volumétrica de oro iridiscente** asciende desde la mesa central hasta la bóveda, los pergaminos en órbita trazan un halo completo, suena la cadencia celeste del cierre, se otorga el **Sello de los Pergaminos** y se dispara `onSolved()`.
- **Interfaz de controlador:** idéntica a `cap-02/encanto.js`: `{ get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }`, con tecla `Esc` para regresar limpiamente al exterior.

---

## 7. Cuatro transformaciones vivas del mundo exterior 3D (`escena.js`)
Cada avance de la Época VI transforma de manera inmediata y visible la escena exterior 3D (evaluado en `update(t, dt, p, solvedTrials, encantoSolved)`):
1. **Tras `cap6_diques` (Desagüe abierto):** la densidad de la cortina de lluvia cae a la mitad, los charcos se vuelven espejos quietos y los faroles de tormenta (`farol_tormenta_bronce`) elevan su halo ámbar iluminando toda la pasarela de tablones.
2. **Tras `cap6_pergaminos` (Cifra revelada):** pliegos luminosos flotan suavemente sobre la plaza oriental y la Mesa de los Pergaminos proyecta anillos dorados rotatorios sobre el suelo húmedo.
3. **Tras `cap6_viento` (Cielo partido):** desde la `veleta_viento_final` brota una espiral dorada ascendente que parte las nubes del aguacero; la niebla, el cielo y la luz solar transitan hacia un **atardecer iridiscente tibio** y la lluvia se convierte en garúa fina dorada.
4. **Tras `cap6_encanto` (*El Cuarto de los Pergaminos* resuelto):** el **Monolito del Círculo del Agua** en `(0, -6)` despierta y **levita un halo áureo de seis anillos concéntricos** —uno por cada época de la crónica— convocando al viajero para el Gran Epílogo de la Saga.

---

## 8. Gran Epílogo de la Saga y persistencia aislada (`index.js`)
- **Activación:** al completar `cap6_diques`, `cap6_pergaminos`, `cap6_viento` y `cap6_encanto`, interactuar con el **Monolito del Círculo del Agua** en `(0, -6)` despliega `CAP6_FINAL` (**Gran Epílogo de la Saga**) ilustrado con `cap6_final_circulo.webp` (`960×540`).
- **Contenido del Gran Epílogo:** prosa literaria original en dos movimientos que reúne el viaje entero por las seis épocas (*La aldea del agua*, *La caravana del hielo y el imán*, *La vigilia de los nombres*, *El tiempo detenido y los talleres*, *El tren amarillo y el salitre*, *El diluvio y los pergaminos*), recuerda el estado de la crónica y ofrece seguir paseando bajo el cielo despejado o regresar a cualquier época desde la Crónica.
- **Persistencia estrictamente aislada:**
  - Lee y escribe **únicamente** en `localStorage['macondo-cronica-v1']` bajo `chapters['cap-06-diluvio-y-pergaminos']` (`{ trials, encanto, completed, ending }`).
  - **Prohibición absoluta:** jamás lee ni muta `macondo-campana-2` (guardado exclusivo de la Época I).
  - Al salir (`leave()`), libera toda geometría, material, textura y partícula creada por la Época VI (`dispose()`) y restaura el cielo, sol, niebla, postproceso y audio del runtime principal.

---

## 9. Contratos JS y propiedad disjunta de archivos

| Módulo / Rama | Archivo | Exportaciones y contrato obligatorio |
|---|---|---|
| **3D · Props (7 GLBs)** | `blender_lib/encantos_y_mundo/cap6_diluvio.py` → `modelos/glb/*.glb` | Genera los 7 props enumerados en §3.1 (`<= 65.000` verts c/u, AO + `materialKind`, total empaquetado `<= 1,15 MB`). |
| **3D · Reparto (2 GLBs)** | `reparto_saga.py` → `modelos/glb/{archivista,pregonero}.glb` | Genera `archivista.glb` y `pregonero.glb` articulados (10 nodos, `Ojo=4`, `Pestaña=5`, buffer `> 20.000 B`, `<= 950 KB` c/u). |
| **Media · 6 WebPs** | `assets/art/cap6_*.webp` + `art_manifest.json` | 6 láminas exactas de §4 sin texto ni marcas de agua. |
| **Media · Audio** | `cloud_jobs/generate_music.py` → `assets/audio/musica_diluvio.mp3` | MP3 `32000 Hz` estéreo, bucle limpio `16–22 s`, `<= 220 KB`. |
| **Código · Narrativa** | `chapters/cap-06-diluvio-y-pergaminos/narrativa.js` | Encabezado `Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.`; prosa en segunda persona con comillas angulares `«…»` (sin paráfrasis de cierres ajenos). Exporta `CAP6_META`, `CAP6_PRUEBAS`, `CAP6_ENCANTO`, `CAP6_FINAL`, `CAP6_ESTAMPAS`, `CAP6_REPARTO`, `CAP6_VECINOS`, más los ayudantes `getCap6Prueba`, `saludoCap6Vecino`, `revisitaCap6Prueba`, `fraseCap6Pulso`. |
| **Código · Escena 3D** | `chapters/cap-06-diluvio-y-pergaminos/escena.js` | Exporta `mountCap6Scene(ctx)` → `{ stations, colliders, update(t, dt, p, solvedTrials, encantoSolved), dispose() }`. |
| **Código · Pruebas** | `chapters/cap-06-diluvio-y-pergaminos/pruebas.js` | Exporta `runCap6Trial({ id, area, art, tone, sfx, won })` → `{ tick(dt), key(k), dispose() }` para `cap6_diques`, `cap6_pergaminos`, `cap6_viento`. |
| **Código · Encanto 3D** | `chapters/cap-06-diluvio-y-pergaminos/encanto.js` | Exporta `createScrollSanctuary(ctx)` → `{ get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }`. |
| **Código · Controlador** | `chapters/cap-06-diluvio-y-pergaminos/index.js` | Exporta `CAP6_SLUG = 'cap-06-diluvio-y-pergaminos'`, `CAP6_SPAWN = Object.freeze({ x: 0, y: 0, z: 32, yaw: 0 })`, `createCap6Chapter(ctx)`. |
| **Pruebas · E2E** | `tests/verify_cap_06.cjs` | Suite Playwright punta a punta sobre `dist/` verificando las 6 capturas, persistencia aislada, retorno limpio a Época I y `0` errores. |

---

## 10. Lista de verificación QA y criterios de aceptación
1. **Sintaxis y contratos:** `node --check` en verde para todos los módulos JS/CJS; correspondencia exacta de nombres de archivos GLB, claves `cap6_*`, pista `musica_diluvio` y coordenadas bloqueadas.
2. **Presupuestos de empaquetado:**
   - Núcleo `dist/` `< 2,00 MB`.
   - Bloque modular `dist/chapters/cap-06-diluvio-y-pergaminos.json` `<= 15 MB` (objetivo `<= 3,2 MB`).
   - Compilación offline `Macondo.html` con las 6 épocas `<= 45 MB` duro.
3. **Suite E2E `tests/verify_cap_06.cjs` (100% PASS):**
   - Selección de Época VI desde `#cronica`, carga de chunk y captura exterior inicial **`Cap6_Diluvio.png`**.
   - Recorrido y resolución de las 3 pruebas táctiles con capturas **`Cap6_Diques.png`**, **`Cap6_Pergaminos.png`** y **`Cap6_Viento.png`**.
   - Entrada y resolución de *El Cuarto de los Pergaminos* con captura **`Cap6_Cuarto.png`**.
   - Disparo del *Gran Epílogo de la Saga* en `(0, -6)` con captura **`Cap6_Final.png`**.
   - Verificación de `macondo-cronica-v1` marcado completado, **cero mutación** de `macondo-campana-2`, retorno limpio a Época I y **`0` `pageerror`, `0` `console.error`, `0` errores de shader WebGL**.
4. **Inspección visual y cumplimiento editorial:**
   - Revisión visual de las 6 capturas `Cap6_*.png`, `Cronica.png` y `Rostros.png` confirmando contraste legible, transformación cielo-tormenta → oro y `0` recortes o desbordamientos.
   - `npm run audit:prepush` con `0` hallazgos: cero rutas locales privadas, cero citas literales ajenas y licencias `GPL-3.0-or-later` / `CC BY-SA 4.0` vigentes.
