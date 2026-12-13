# Spec · Capítulo 3 (`cap-03-vigilia-de-los-nombres`) — *La vigilia de los nombres*

Contrato técnico, espacial y literario para la **Época III** de *Macondo · El oficio del agua*. Define los acuerdos cerrados de atmósfera, geografía, modelos 3D, estampas ilustradas, banda sonora, pruebas táctiles, Encanto 3D, transformaciones del mundo y verificación automática para trabajo paralelo con propiedad disjunta de archivos. Código original bajo `GPL-3.0-or-later`; prosa, reparto, arte, escultura 3D y música 100% originales en homenaje cultural bajo `CC BY-SA 4.0` (cero pasajes tomados de obras de terceros).

---

## 1. Arco narrativo, identidad atmosférica y paleta propia (cero reskin de Cap. 1–2)

Si la Época I transcurre bajo el sol ribereño de la tarde y la Época II arde en el crepúsculo cobrizo de la feria, la **Época III** sumerge la plaza y sus callejones en una **madrugada lunar azul-índigo**: una vigilia quieta y luminosa en la que el sueño abandonó las casas y una bruma baja empieza a despegar los nombres de las cosas.

### 1.1 Arco dramático de la Época III
1. **La plaza despierta:** el viajero cruza hacia la plaza en vela desde `(0, 12)` bajo el arco de letreros colgantes. Los vecinos caminan sin fatiga, pero sus ojos buscan en las tablillas colgadas el nombre del agua, del pan y del techo que habitan.
2. **Sostener la palabra (`cap3_etiquetas`):** junto a su mesa de tintas al oriente de la plaza, **Mateo el escribano** reparte etiquetas recién escritas antes de que la bruma lunar desdibuje seis nombres esenciales.
3. **Destilar la memoria (`cap3_botica`):** al poniente, **Amparo la boticaria** regula su alambique de vidrio cobalto y latón para destilar una infusión tibia de hierba nocturna, agua de pozo y rocío lunar que serene la lucidez febril.
4. **Tejer el arrullo (`cap3_sonidos_dormidos`):** en el remate norte de la plaza, el bastidor de hilos y el reloj de arena esperan recuperar el compás del péndulo para devolver las olas de sueño a los aleros.
5. **El Archivo de las Velas (`cap3_encanto` → *La Sala de los Letreros Vivos*):** tras la puerta luminosa del costado nororiental se resguardan los nombres sueltos del caserío. Al alinear los tres atriles del salón, las cintas flotantes regresan a su centro y la neblina del insomnio cede.
6. **El alba sobre la Pizarra Mayor (`cap3_cierre`):** reunidas las tres pruebas y el **Sello de los Nombres**, la Pizarra Mayor de la Plaza se enciende con luz de amanecer y cierra la Época III devolviendo el reposo a los tejados.

### 1.2 Atmósfera, iluminación, niebla y postproceso (`escena.js`)
- **Cielo y horizonte:** bóveda nocturna de índigo profundo `#0c1630` en el cenit fundiéndose hacia un horizonte lunar azul-pizarra `#1f3354` con halo plateado suave `#6f8ec2` y estrellas nítidas.
- **Niebla de insomnio:** `FogExp2(0x162440, 0.0092)` al inicio del capítulo; al resolverse el Encanto, su densidad se aligera progresivamente hasta `0.0048` y su tinte vira hacia un azul-alba sereno `#284066`.
- **Iluminación direccional y ambiental:**
  - Luz lunar direccional azul-plata (`0xaec8f5`, intensidad `0.95`, posición `[36, 28, -32]`), dibujando sombras frescas y alargadas sobre la arena de la plaza.
  - Luz hemisférica índigo-malva (`0x5678b8` cielo / `0x3b2c44` suelo, intensidad `0.72`).
  - Acentos puntuales cálidos (`0xffc872` en faroles, mesa de tintas y Pizarra Mayor; `0x6fe3d4` en la botica nocturna y el bastidor) que crean un contraste legible entre el frío lunar y el abrigo del oficio humano.
- **Postproceso (`postfx.setMood`):**
  - Exterior en vigilia: `{ bloom: 0.46, threshold: 0.88, exposure: 1.02, vignette: 0.36, warmth: 0.04 }`.
  - Tras despejar la bruma (Encanto resuelto): `{ bloom: 0.38, threshold: 0.92, exposure: 1.08, vignette: 0.24, warmth: 0.12 }`.
- **Partículas y movimiento ambiental:** 84 polillas y luciérnagas lunares plateado-doradas alrededor de los faroles, capas suaves de bruma rasante sobre las esquinas de la plaza, y guirnaldas de letreros colgantes con balanceo orgánico en el viento nocturno.
- **Identidad HUD (`body[data-chapter="cap-03-vigilia-de-los-nombres"]`):** subtítulo `Época III · La vigilia de los nombres`, inventario propio de letreros/remedios/sellos y plano nocturno `cap3_mapa_vigilia`.

### 1.3 Banda sonora original (`musica_vigilia.mp3`)
- **Identificador de pista:** `musica_vigilia` → `assets/audio/musica_vigilia.mp3`.
- **Formato y presupuesto:** MP3 estéreo, `32 000 Hz`, duración en bucle limpio de `16–22 s` (objetivo `19,2 s` con fundido cruzado sin costuras), normalizado EBU R128, peso `<= 220 KB`.
- **Carácter musical:** vigilia caribeña serena y onírica construida mediante síntesis de modelado físico DSP: marimba nocturna de madera tibia en pulso ternario contenido, arpegios cristalinos de celesta, percusión suave de cajas chinas y un lecho sutil de grillos tropicales. Ninguna voz cantada ni estridencias.

---

## 2. Geografía, límites navegables, coordenadas y colisionadores

La Época III transcurre en la **plaza del caserío y sus callejones aledaños**, delimitando el recinto jugable en `x ∈ [-52, 52]`, `z ∈ [-35, 35]` (al regresar a la Época I se restauran intactos los límites y la atmósfera base). El viajero aparece en `(0, 12)` mirando hacia el norte (`yaw = 0`), con el **Arco de los Letreros** enmarcando la vista hacia el pozo central y la **Pizarra Mayor de la Plaza** al fondo.

| Hito / Estación | ID | Coordenadas `(x, z)` | Punto de interacción `(ix, iz)` | Orientación | Colisionador AABB `(cx, cz, w, d)` | Función / Interacción (`E`) |
|---|---|---:|---:|---|---|---|
| **Aparición del viajero** | `spawn` | `(0, 12)` | — | `yaw = 0` (norte) | Libre | Entrada a la plaza nocturna desde el sur |
| **Arco de los Letreros** | `arco` | `(0, 6)` | — | `0` | Pilares `(-3.8, 6, 1.1, 1.1)` y `(3.8, 6, 1.1, 1.1)` | Paso central libre (`6,5 m`) con letreros colgantes |
| **Estación 1 · Mesa de Tintas y Etiquetas** | `cap3_etiquetas` | `(14, -14)` | `(12.2, -12.4)` | `-0.45 rad` | `(14, -14, 3.2, 2.2)` | Prueba 1: *Los letreros de la vigilia* (**Mateo**) |
| **Estación 2 · Botica Nocturna** | `cap3_botica` | `(-14, -14)` | `(-12.2, -12.4)` | `+0.45 rad` | `(-14, -14, 4.0, 2.8)` | Prueba 2: *El brebaje de la botica nocturna* (**Amparo**) |
| **Estación 3 · Telar de los Sonidos Dormidos** | `cap3_sonidos_dormidos` | `(0, -28)` | `(0, -25.4)` | `0` | `(0, -28, 3.6, 2.4)` | Prueba 3: *El telar de los sonidos dormidos* (**Amparo** · Telar + Altar del reloj) |
| **Encanto · Archivo de las Velas** | `cap3_encanto` | `(24, -22)` | `(21.2, -19.6)` | `-0.65 rad` | `(24, -22, 4.6, 3.6)` | Puerta luminosa índigo-oro → **La Sala de los Letreros Vivos** |
| **Hito de Cierre · Pizarra Mayor de la Plaza** | `cap3_cierre` | `(0, -10)` | `(0, -7.8)` | `0` | `(0, -10, 3.0, 1.8)` | Al reunir las 3 pruebas + Encanto → Epílogo ilustrado de Época III |

**Notas de transitabilidad y colisiones:**
- El brocal del pozo central en `(0, 0)` se bordea limpiamente por cualquiera de sus dos flancos (`|x| >= 3,2`), dejando una calzada franca desde `(0, 12)` hasta `(0, -10)` y `(0, -28)`.
- Los faroles de callejón (`farol_luna_insomnio`) se sitúan al borde de las calzadas en `(-8, 4)`, `(8, 4)`, `(-10, -18)`, `(10, -18)`, `(-6, -26)` y `(6, -26)` con colisionadores compactos (`0,8 × 0,8 m`), guiando la lectura visual sin obstruir ninguna ruta determinista de `tests/verify_cap_03.cjs`.
- El `altar_olvido_reloj` acompaña al `telar_memoria_bastidor` junto al remate norte `(3.2, -28.6)` formando un conjunto legible para la Estación 3.
- Ninguna estación se superpone con los muros perimetrales de las viviendas de la plaza; cada punto `(ix, iz)` y su radio de interacción (`>= 4,4 m`) permanecen 100% libres y alcanzables a pie.

---

## 3. Inventario cerrado de modelos 3D nuevos (`modelos/glb/`)

Todos los modelos siguen el contrato de `empaquetar.cjs`: origen apoyado en `y = 0` (`z_up → y_up`), malla limpia sin Draco ni `byteStride`/`sparse`, índices `uint16` seguros (`<= 65 000` vértices), oclusión ambiental horneada en `COLOR_0` y atributo de material `materialKind` (`1/2/3` piedra/madera/tela, `4` Ojo, `5` Pestaña, `6` latón/oro metálico, `8` vidrio emisivo de farol/llama). Presupuesto combinado del capítulo (9 GLBs): `<= 3,2 MB` empaquetados (muy por debajo del tope de `15 MB` por bloque de capítulo y compatible con `Macondo.html <= 45 MB`).

### 3.1 Siete props y mobiliario de vigilia (`blender_lib/encantos_y_mundo/cap3_vigilia.py`)
Presupuesto conjunto de los 7 props empaquetados en JSON: `<= 1,15 MB` (objetivo `700–1000 KB`).

1. **`letrero_vigilia_arco.glb`** — Arco festivo de madera de cedro tallado con travesaño biselado, tablillas y papeletas colgantes sin texto sostenidas con cordeles, herrajes de latón (`materialKind = 6`) y farol colgante cálido (`materialKind = 8`). Escala aprox. `7,6 × 1,1 × 4,2 m`.
2. **`botica_nocturna_puesto.glb`** — Puesto techado de la botica nocturna en madera torneada con toldo de lona oscura, anaqueles escalonados, hileras de frascos de vidrio cobalto, alambique de cobre y latón (`materialKind = 6`) y lámpara de aceite encendida (`materialKind = 8`). Escala aprox. `3,8 × 2,4 × 3,2 m`.
3. **`pizarra_nombres_plaza.glb`** — Caballete monumental de la Pizarra Mayor en cedro oscuro con tablero de pizarra biselado (sin texto incrustado en geometría), esquineros y remaches de latón (`materialKind = 6`) y corona superior de farol doble (`materialKind = 8`). Escala aprox. `2,8 × 1,2 × 3,4 m`.
4. **`farol_luna_insomnio.glb`** — Poste esbelto de hierro forjado y anillos de latón (`materialKind = 6`) rematado por una jaula curva con globo de vidrio lunar emisivo (`materialKind = 8`). Escala aprox. `0,7 × 0,7 × 3,6 m`.
5. **`mesa_tintas_etiquetas.glb`** — Mesa de trabajo del escribano en madera cepillada con tinteros, plumillas, pilas de tarjetas en blanco, colgador vertical de etiquetas, pestillos de latón (`materialKind = 6`) y palmatoria encendida (`materialKind = 8`). Escala aprox. `2,6 × 1,5 × 1,9 m`.
6. **`telar_memoria_bastidor.glb`** — Bastidor vertical de madera labrada con travesaños mortajados, hilos tensados de urdimbre, lanzaderas talladas y una hilera superior de campanillas de latón (`materialKind = 6`). Escala aprox. `2,6 × 1,3 × 2,9 m`.
7. **`altar_olvido_reloj.glb`** — Pedestal nocturno escalonado de piedra y madera con gran reloj de arena enmarcado por aros de latón (`materialKind = 6`), campanillas laterales y núcleo luminoso de arena suspendida (`materialKind = 8`). Escala aprox. `1,4 × 1,4 × 2,5 m`.

### 3.2 Dos nuevos personajes articulados del reparto (`blender_lib/personas/`)
Anatomía articulada estándar de 10 piezas (`{who}_{head,torso,armL,forearmL,armR,forearmR,thighL,shinL,thighR,shinR}`), `COLOR_0` en `*_head`, `materialKind 4` (`Ojo`) y `5` (`Pestaña`) con búfer decodificado `> 20 000` bytes (exigido por `retratos.cjs`), altura de coronilla `1,76–1,90 m` sin recorte de tocado y peso empaquetado objetivo `650–880 KB` (tope duro `<= 950 KB` por personaje):

8. **`amparo.glb`** — **Amparo la boticaria:** mujer serena de piel tibia costeña, chal tejido en tonos índigo y verde esmeralda, morral de cuero con frascos de botica al costado y cabello oscuro recogido en un moño trenzado con hebras plateadas. Apostada junto a `botica_nocturna_puesto` en `(-14, -14)`.
9. **`mateo.glb`** — **Mateo el escribano:** hombre de complexión ancha (registrar `'mateo'` en la lista de hombros anchos de `modelos.js`), guayabera de lino marfil, chaleco oscuro con manchas sutiles de tinta, anteojos redondos de latón y gorra baja de tela. Apostado junto a `mesa_tintas_etiquetas` en `(14, -14)`.

---

## 4. Inventario multimedia de 6 estampas originales WebP (`assets/art/`)

Estilo pictórico coherente con `Direccion.md`: estampa caribeña de gouache, acuarela y grabado en madera adaptada a la paleta lunar índigo-plata-ámbar de la Época III. **Regla estricta:** cero letras, palabras, números, títulos, caligrafías, firmas ni marcas de agua en ninguna de las 6 imágenes (todos los letreros y cintas ilustradas permanecen en blanco luminoso).

| Clave (`art_manifest.json`) | Archivo | Dimensiones exactas | Presupuesto | Composición y función |
|---|---|---:|---:|---|
| `cap3_letreros_plaza` | `assets/art/cap3_letreros_plaza.webp` | `640×400` | `<= 250 KB` | Plaza caribeña bajo neblina lunar plateada con etiquetas en blanco luminoso mecidas por la brisa desde postes de madera y ramas del flamboyán. (Estampa de Prueba 1) |
| `cap3_botica_nocturna` | `assets/art/cap3_botica_nocturna.webp` | `640×400` | `<= 250 KB` | Puesto de madera de la botica nocturna iluminado por lámparas de aceite ámbar, alambiques de vidrio cobalto, hierbas secas y mortero de latón. (Estampa de Prueba 2) |
| `cap3_pizarra_memoria` | `assets/art/cap3_pizarra_memoria.webp` | `640×400` | `<= 250 KB` | Bastidor de cedro tallado y pizarra nocturna enmarcados por polillas luminosas, hilos tensados y campanillas de latón a la luz de las velas. (Estampa de Prueba 3) |
| `cap3_archivo_velas` | `assets/art/cap3_archivo_velas.webp` | `640×400` | `<= 250 KB` | Salón interior iluminado con velas donde cientos de cintas de papel en blanco orbitan alrededor de atriles de latón bajo una bóveda índigo. (Estampa del Encanto) |
| `cap3_final_vigilia` | `assets/art/cap3_final_vigilia.webp` | `960×540` | `<= 250 KB` | Panorámica del amanecer rompiendo sobre la plaza mientras la bruma del insomnio se disuelve en rocío dorado y los tejados descansan en paz. (Epílogo Época III) |
| `cap3_mapa_vigilia` | `assets/art/cap3_mapa_vigilia.webp` | `1200×1100` | `<= 320 KB` | Plano cartográfico pictórico cenital del caserío ribereño en paleta lunar índigo y oro, mostrando plaza, callejones, puentes y senderos de faroles, sin texto ni rótulos. (Mapa del cuaderno) |

---

## 5. Tres pruebas táctiles inéditas (`chapters/cap-03-vigilia-de-los-nombres/pruebas.js`)

Exporta `runCap3Trial({ id, area, art, tone, sfx, won }) → { tick(dt), key(k), dispose() }`. Cada prueba abre dentro de `#trial` con retrato cameo, lienzo HTML5 adaptable (`320px`, `768px`, `1440px`, cero desbordamiento horizontal), controles accesibles con área mínima `>= 44×44 px`, soporte completo de puntero/táctil y teclado, síntesis de retroalimentación Web Audio y botón de asistencia determinista para accesibilidad y verificación E2E.

### 5.1 Prueba 1 (`cap3_etiquetas`) — *Los letreros de la vigilia*
- **Estación y guía:** Mesa de Tintas y Etiquetas `(14, -14)` · **Mateo el escribano**.
- **Mecánica:** Sobre un lienzo nocturno (`440×280`) cubierto de volutas de bruma lunar se distinguen **6 siluetas cotidianas** de Macondo (*agua, río, pozo, pan, sombra, casa*) cuya nitidez mengua lentamente con la niebla. En la parte superior flotan etiquetas de papel luminoso en cordeles oscilantes. El jugador selecciona o arrastra cada etiqueta hacia la silueta correspondiente (o navega con teclado y confirma con `Enter`/`Espacio`) antes de que la niebla borre su contorno; cada acierto fija el nombre con tinta dorada y dispersa un halo de bruma local. Si una silueta se desvanece del todo, vuelve a asomarse al pasar un farol guía, evitando bloqueos frustrantes.
- **Accesibilidad y control determinista:** Botones de silueta `>= 44×44 px` en fila accesible + control determinista `[data-action="tag-next"]` (*Fijar siguiente letrero*) que enlaza la siguiente pareja pendiente con animación y sonido.
- **Audio y victoria:** Rasgueo breve de pluma y nota de celesta ascendente por cada nombre fijado (`C5→D5→E5→G5→A5→C6`); al fijar las 6 palabras suena acorde de arpa cálida y se desbloquea la estampa `cap3_letreros_plaza`.

### 5.2 Prueba 2 (`cap3_botica`) — *El brebaje de la botica nocturna*
- **Estación y guía:** Botica Nocturna `(-14, -14)` · **Amparo la boticaria**.
- **Mecánica:** Alambique interactivo de vidrio cobalto y tubos de latón alimentado por **3 válvulas de esencias luminosas**: *Hierba nocturna* (verde esmeralda), *Agua de pozo* (turquesa claro) y *Rocío lunar* (plata-ámbar). Cada válvula tiene una banda objetivo de resonancia armónica visible sobre columnas de burbujeo en tiempo real; subir una válvula altera suavemente la presión térmica del serpentín, invitando a equilibrar las tres columnas simultáneamente dentro de su zona dorada durante `1,2 s` (o destilando paso a paso) para llenar el matraz de la memoria.
- **Controles y accesibilidad:** Deslizadores `input[type="range"]` y botones `-/+` (`>= 44×44 px`), teclas `1`/`2`/`3` + flechas/WASD, y control determinista `[data-action="distill-step"]` (*Calibrar esencia*) que lleva la siguiente válvula desalineada a su banda óptima.
- **Audio y victoria:** Burbujeo cristalino modulado en frecuencia según cercanía a la banda armónica; cuando las tres esencias resuenan al unísono, el matraz destella en oro líquido con una tríada cálida y otorga la estampa `cap3_botica_nocturna`.

### 5.3 Prueba 3 (`cap3_sonidos_dormidos`) — *El telar de los sonidos dormidos*
- **Estación y guía:** Telar de los Sonidos Dormidos `(0, -28)` · **Amparo la boticaria**, junto al bastidor y el reloj de arena.
- **Mecánica:** Un bastidor de hilos tensados se extiende bajo un **péndulo plateado** de oscilación cadenciosa. Cuando el péndulo cruza la zona luminosa central del arco, el jugador libera un pulso de campanillas de agua (`Espacio`, clic en el lienzo o botón táctil) que teje una **ola de descanso** (onda sinusoidal dorada que recorre la urdimbre). Encadenar **4 olas de descanso** consolida el tapiz del arrullo; un pulso fuera de fase produce un eco apagado sin reiniciar el progreso acumulado, manteniendo el ritmo amable y meditativo.
- **Accesibilidad y control determinista:** Botón táctil principal amplio (`>= 48×48 px`), soporte `Espacio`/`Enter` y control determinista `[data-action="weave-pulse"]` (*Tejer pulso sereno*) que espera o ejecuta un pulso exacto en fase para accesibilidad motriz y QA.
- **Audio y victoria:** Campanillas pentatónicas suaves de marimba y celesta sincronizadas al paso del péndulo; al tejer las 4 olas, una cadencia descendente de arrullo cierra el compás y desbloquea la estampa `cap3_pizarra_memoria`.

---

## 6. Encanto 3D inolvidable: *La Sala de los Letreros Vivos* (`encanto.js`)

Exporta `createVigiliaHall(ctx) → { get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }`, siguiendo exactamente la interfaz del controlador multicapítulo. Se accede cruzando la puerta luminosa del **Archivo de las Velas** en `(24, -22)`.

- **Arquitectura 100% original (cero reutilización de salas de Cap. 1 ni Cap. 2):**
  - **Planta y bóveda:** cámara nocturna de planta elíptica-columnada (`radio libre caminable ~6,4 m`, altura de bóveda `6,4 m`) en madera oscura de cedro y muros azul-índigo profundos, rodeada por nichos altos de anaqueles y velas en palmatorias que proyectan luz temblorosa sobre arcos ojivales suaves.
  - **Suelo procedural (`CanvasTexture`):** **Libro mayor de la memoria** pintado en piedra azul-pizarra con renglones dorados concéntricos, foliación ornamental sin texto y una rosa mnemotécnica en el centro que guía la vista hacia la lámpara central.
  - **Centro escultórico:** una **lámpara-archivo suspendida** (araña de aros de latón y cristales cálidos) rodeada por **cientos de cintas y papeletas de papel luminoso** (`InstancedMesh`) que orbitan en espiral ascendente como hojas llevadas por una brisa tibia.
- **Mecánica espacial 3D (3 atriles caminables):**
  - Tres atriles de madera y latón dispuestos en triángulo alrededor del centro:
    1. **Atril del Agua** (`(-4.1, 2.1)`, acento turquesa-luna `#7de2e8`).
    2. **Atril de los Oficios** (`(0, -4.4)`, acento ámbar-vela `#ffd178`).
    3. **Atril del Sueño** (`(4.1, 2.1)`, acento violeta-plata `#b7b3ff`).
  - Al acercarse y pulsar `E`, el jugador gira la orientación del atril (`45°` por paso, con lectura visual clara de su ángulo y haz de luz) hasta apuntar su rayo directamente al núcleo de la lámpara central.
- **Clímax volumétrico y recompensa:**
  - Al converger los **3 haces dorados** sobre la lámpara-archivo, las cintas flotantes desaceleran y forman tres anillos armónicos iluminados en oro cálido, un haz volumétrico vertical recorre la bóveda desde el libro mayor del suelo hasta la cúpula, resuena un acorde de celesta y arpa y se concede el **Sello de los Nombres** (`onSolved()`, persistido en `macondo-cronica-v1`).
- **Iluminación y HUD interior:** `postfx.setMood({ bloom: 0.50, threshold: 0.84, exposure: 1.06, vignette: 0.30, warmth: 0.10 })`; `Esc` o el botón `#exit` devuelven al viajero limpiamente frente a `(21.2, -19.6)` restaurando el modo de audio `musica_vigilia`.

---

## 7. Cuatro transformaciones vivas del mundo 3D exterior (`escena.js`)

Cada hito completado transforma de manera inmediata, visible y permanente la escena nocturna exterior (tanto al regresar de una prueba/encanto como al recargar una partida guardada en `macondo-cronica-v1`):

1. **Al resolver `cap3_etiquetas` (Los letreros de la vigilia):** todas las guirnaldas de letreros colgantes del Arco de los Letreros (`letrero_vigilia_arco`), de la mesa de Mateo y de las esquinas de la plaza dejan de parpadear en azul pálido y se encienden con un brillo cálido ámbar-dorado estable, devolviendo lectura y calidez al caserío.
2. **Al resolver `cap3_botica` (El brebaje de la botica nocturna):** la bruma espesa alrededor de la botica se disuelve en partículas ascendentes de rocío iridiscente turquesa-ámbar, el alambique (`botica_nocturna_puesto`) pulsa con luz serena y los frascos cobalto reflejan destellos cálidos.
3. **Al resolver `cap3_sonidos_dormidos` (El telar de los sonidos dormidos):** el bastidor (`telar_memoria_bastidor`) y el reloj de arena (`altar_olvido_reloj`) proyectan anillos concéntricos de luz tibia sobre la plaza norte, la arena luminosa cae en un compás lento y los vecinos insomnes que vagaban inquietos por las calles reducen su paso hacia un paseo calmo.
4. **Al resolver `cap3_encanto` (*La Sala de los Letreros Vivos*):** la neblina de insomnio que velaba la aldea se levanta y aclara hacia un horizonte preludio del alba (`FogExp2` aligerada), la nube de polillas y luciérnagas converge en espiral sobre la **Pizarra Mayor** en `(0, -10)` y su farol superior arde con claridad dorada señalando el Epílogo.

---

## 8. Epílogo, persistencia aislada y contratos de código

### 8.1 Epílogo en la Pizarra Mayor de la Plaza (`cap3_cierre`, `(0, -10)`)
- Disponible al completar las **3 pruebas** (`cap3_etiquetas`, `cap3_botica`, `cap3_sonidos_dormidos`) y el **Encanto** (`Sello de los Nombres`). Si el jugador consulta la Pizarra antes de reunir los 4 hitos, recibe un apunte lírico indicando qué vigilias o atriles siguen despiertos.
- Al activar el cierre, se muestra la estampa panorámica `cap3_final_vigilia.webp` (`960×540`) acompañada de la prosa original del amanecer sobre los tejados dormidos, un acorde ascendente de celesta y arpa, y los accesos para seguir recorriendo la plaza en calma o abrir la **Crónica de épocas**.

### 8.2 Persistencia estrictamente aislada (`macondo-cronica-v1`)
- Todo el avance del Capítulo 3 se almacena únicamente bajo `localStorage['macondo-cronica-v1'].chapters['cap-03-vigilia-de-los-nombres']` con el esquema:
  ```json
  {
    "trials": ["cap3_etiquetas", "cap3_botica", "cap3_sonidos_dormidos"],
    "encanto": true,
    "completed": true,
    "ending": "vigilia"
  }
  ```
- Al marcar `completed: true`, `chronicle.markCompleted('cap-03-vigilia-de-los-nombres', 'vigilia')` desbloquea `cap-04-tiempo-detenido` en `unlocked`.
- **Invariante crítica:** ningún archivo de Cap. 3 lee ni escribe `macondo-campana-2` (guardado exclusivo de Cap. 1).

### 8.3 Contratos de módulos JS y propiedad disjunta de archivos

| Módulo / Rama | Archivo | Contrato exportado |
|---|---|---|
| **Narrativa** | `chapters/cap-03-vigilia-de-los-nombres/narrativa.js` | Exporta `CAP3_META`, `CAP3_PRUEBAS`, `CAP3_ENCANTO`, `CAP3_FINAL`, `CAP3_ESTAMPAS`, `CAP3_REPARTO`, `CAP3_VECINOS`, más helpers `getCap3Prueba`, `saludoCap3Vecino`, `revisitaCap3Prueba`, `fraseCap3Pulso`. Encabezado: `Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.` |
| **Escena 3D** | `chapters/cap-03-vigilia-de-los-nombres/escena.js` | Exporta `mountCap3Scene(ctx) → { stations, colliders, update(t, dt, p, solvedTrials, encantoSolved), dispose() }` con limpieza total de geometrías, materiales y texturas y `< 200k` triángulos añadidos. |
| **Encanto 3D** | `chapters/cap-03-vigilia-de-los-nombres/encanto.js` | Exporta `createVigiliaHall(ctx) → { get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }`. |
| **Pruebas táctiles** | `chapters/cap-03-vigilia-de-los-nombres/pruebas.js` | Exporta `runCap3Trial({ id, area, art, tone, sfx, won }) → { tick(dt), key(k), dispose() }` para `cap3_etiquetas`, `cap3_botica`, `cap3_sonidos_dormidos`. |
| **Controlador** | `chapters/cap-03-vigilia-de-los-nombres/index.js` | Exporta `CAP3_SLUG = 'cap-03-vigilia-de-los-nombres'`, `CAP3_SPAWN = Object.freeze({ x: 0, y: 0, z: 12, yaw: 0 })`, `createCap3Chapter(ctx)` con API completa (`enter`, `leave`, `leaveEncanto`, `free`, `update`, `act`, `drawMap`, `renderJournal`, `getState`, `getStations`, `active`, `inEncanto`, `indoor`). |
| **Props 3D** | `blender_lib/encantos_y_mundo/cap3_vigilia.py` | Genera los 7 prop GLBs con AO y `materialKind` listos para `empaquetar.cjs`. |
| **Reparto 3D** | `blender_lib/personas/reparto.py` | Registra `amparo` y `mateo` con 10 nodos articulados y `Ojo=4`, `Pestaña=5` (`> 20 000` bytes). |
| **Pruebas E2E** | `tests/verify_cap_03.cjs` | Recorrido completo en `dist/` con Playwright, 6 capturas y aserciones de integridad. |

---

## 9. Lista de verificación QA y criterios de aceptación (`tests/verify_cap_03.cjs`)

1. **Suite automatizada `tests/verify_cap_03.cjs` en verde (`0` errores):**
   - Abre la **Crónica de épocas** (`#cronica`), verifica que `cap-03-vigilia-de-los-nombres` aparece jugable y entra a la Época III.
   - Confirma `document.body.dataset.chapter === 'cap-03-vigilia-de-los-nombres'` y telemetría consistente en `window.__MACONDO_TELEMETRY__`.
   - Recorre y resuelve las 3 pruebas táctiles (`cap3_etiquetas`, `cap3_botica`, `cap3_sonidos_dormidos`) verificando controles responsivos `>= 44×44 px` y `0` desbordamiento horizontal.
   - Entra al **Archivo de las Velas** `(24, -22)`, alinea los 3 atriles en **La Sala de los Letreros Vivos** y confirma obtención del *Sello de los Nombres* y salida limpia.
   - Activa el Epílogo en la **Pizarra Mayor de la Plaza** `(0, -10)`, verifica `completed: true` en `macondo-cronica-v1` y **cero mutaciones** en `macondo-campana-2`.
   - Regresa a la Época I desde la Crónica sin fugas de atmósfera, niebla, colisionadores ni recursos WebGL (`0 pageerror`, `0 console.error`, `0` errores de shaders).
2. **Seis capturas de verificación obligatorias:**
   - `Cap3_Vigilia.png` — Vista de llegada a la plaza nocturna lunar con el Arco de los Letreros, faroles y bruma índigo.
   - `Cap3_Etiquetas.png` — Prueba 1 (*Los letreros de la vigilia*) activa y legible.
   - `Cap3_Botica.png` — Prueba 2 (*El brebaje de la botica nocturna*) con sus tres válvulas y alambique.
   - `Cap3_Sueno.png` — Prueba 3 (*El telar de los sonidos dormidos*) con el péndulo y las ondas en urdimbre.
   - `Cap3_Archivo.png` — Interior 3D de *La Sala de los Letreros Vivos* con cintas flotantes, suelo de libro mayor y haces dorados.
   - `Cap3_Final.png` — Modal de Epílogo ilustrado con `cap3_final_vigilia.webp` y tipografía limpia.
3. **Presupuestos e higiene de publicación:**
   - Bloque modular `dist/chapters/cap-03-vigilia-de-los-nombres.json <= 15 MB` (objetivo `<= 3,5 MB`); núcleo `dist/ < 2,00 MB`; `Macondo.html <= 45,00 MB`.
   - `retratos.cjs` incluye a **Amparo** y **Mateo** sin recortes y con `materialKind 4` y `5` `> 20 000` bytes.
   - `npm run audit:prepush` devuelve `0` hallazgos (cero rutas absolutas locales, cero citas textuales de terceros, cero archivos privados de `.local/`).
