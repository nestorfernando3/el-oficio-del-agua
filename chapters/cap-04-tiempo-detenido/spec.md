# Spec · Capítulo 4 (`cap-04-tiempo-detenido`) — *El tiempo detenido y los talleres*

Contrato técnico y artístico de **Fase 1** para el cuarto episodio de la Crónica por Épocas de *Macondo · El oficio del agua*. Todos los agentes de **Fase 2** (escultura 3D, reparto, estampas ilustradas, banda sonora, narrativa, escena, mecánicas táctiles, encanto 3D y verificación E2E) trabajan en paralelo sobre este contrato con propiedad de archivos estrictamente disjunta. Código bajo licencia `GPL-3.0-or-later`; narrativa, reparto, escultura 3D, estampas ilustradas y música 100 % originales en homenaje literario caribeño bajo `CC BY-SA 4.0`.

---

## 1. Arco narrativo, atmósfera, iluminación y banda sonora

### 1.1 Arco dramático (Época IV · *La casa ampliada, la platería secreta y el reloj parado*)
Después del desvelo luminoso de la Época III, el pueblo se ensancha hacia el poniente y el sur con corredores de arcos, patios de ladrillo y cuartos cerrados donde los oficios repiten sus gestos como si el calendario hubiera encallado en una misma tarde de calor lento. En las esquinas reposan volantes mudos y cartas sin fecha; en la plazuela del poniente, la gran torre de péndulo guarda las manecillas inmóviles; junto al horno de carbón, **El Platero silencioso** funde y vuelve a cincelar peces diminutos de oro mientras **Soledad** ordena los pliegos olvidados bajo la sombra de los arcos.

El viajero recorre el barrio de los talleres en libertad, reanimando tres oficios dormidos —la forja de los peces de filigrana, el correo sin fecha y los engranajes del reloj— antes de entrar en **La Platería Secreta del Patio**, donde diecisiete peces dorados suspendidos aguardan el pulso armónico del crisol, el fuelle y el yunque. Solo entonces el agua vuelve a brotar en la **Fuente del Patio Quieto**, devolviendo al barrio la marcha serena de las horas sin borrar lo que el silencio enseñó.

### 1.2 Identidad visual, luz, niebla y postproceso (`escena.js`)
La Época IV contrasta de raíz con el sol abierto de la Época I, el crepúsculo índigo de la Época II y la bruma lunar de la Época III: habita una **tarde detenida en ámbar y sepia**, de luz baja, polvillo dorado inmóvil y sombras largas de barro cocido:
- **Paleta y cielo:** horizonte ocre-miel `#d99b52` ascendiendo hacia un cenit sepia-tostado `#5e4028` con velo cálido de calima; niebla atmosférica `FogExp2(0x7c5834, 0.0076)` que envuelve las fachadas en quietud de daguerrotipo tibio.
- **Iluminación:** sol rasante de media tarde detenida (`0xffbe73`, intensidad `1.24`, posición `[-52, 16, 26]`) proyectando sombras alargadas a través de los corredores de arcos; luz hemisférica ámbar-pergamino sobre tierra de sombra (`0xf2c98d` / `0x5a3d27`, intensidad `0.82`); luces puntuales cálidas en el brasero de la platería (`0xff8b2b`), el farol postal del corredor (`0xffc66d`) y el remate del reloj (`0xffd98a`, apagado hasta resolver la prueba).
- **Postproceso (`postfx.setMood`):** `{ bloom: 0.34, threshold: 0.94, exposure: 1.01, vignette: 0.36, warmth: 0.24 }` — al completarse los hitos y despertar la fuente, `warmth` se templa suavemente hacia `0.18` y la niebla se aclara (`0.0058`) para celebrar el regreso del tiempo vivo.
- **Partículas ambientales propias:**
  - `110` motas de polvo dorado casi suspendidas a media altura (deriva vertical mínima y vaivén lentísimo que refuerza la quietud de la tarde).
  - `28` sobres de papel y hojas secas planeando perezosamente junto al corredor de arcos y la banca del correo (se elevan en brisa luminosa al resolverse `cap4_cartas`).
  - Chispas ascendentes de fragua y vapor cristalino en la fuente que se activan progresivamente con las transformaciones del mundo.
- **Acento HUD (`body[data-chapter="cap-04-tiempo-detenido"]`):** la cabecera muestra `Época IV · El tiempo detenido y los talleres`; el cuaderno y el plano cartográfico presentan el mapa sepia `cap4_mapa_talleres`, los tres oficios de la época, el **Sello de la Filigrana** y las semblanzas de El Platero y Soledad.

### 1.3 Banda sonora original (`assets/audio/musica_talleres.mp3`)
- **Identificador de pista:** `musica_talleres` (`cloud_jobs/generate_music.py` → `assets/audio/musica_talleres.mp3`).
- **Especificación técnica:** MP3 estéreo válido, `32000 Hz`, duración de bucle limpio `16–22 s` (sin saltos ni silencios en el cruce), peso `<= 220 KB`, normalizado EBU R128.
- **Carácter musical:** percusión metálica contenida de péndulo y escape de reloj marcando un pulso hipnótico, dialogando con guitarra caribeña de cuerdas de nailon en tono melancólico y contrapunto cálido de flauta de madera; estrictamente instrumental.

---

## 2. Geografía exacta, aparición, estaciones y colisionadores

La Época IV abre y rediseña el **Barrio Artesano del Poniente y el Sur** dentro del recinto navegable `x ∈ [-58, 30]`, `z ∈ [-36, 52]` (al regresar a la Época I se restauran íntegramente los límites y la atmósfera base). El viajero aparece mirando hacia el norte, frente a la Fuente del Patio Quieto y la silueta del Reloj Detenido al fondo, con los corredores de arcos y talleres cerrando el flanco occidental.

| Hito / Estación | ID / Tipo | Coordenadas `(x, z)` | Orientación (`yaw`) | Radio / AABB de colisión `(cx, cz, w, d)` | Interacción (`E`) y personaje |
|---|---|---|---|---|---|
| **Aparición del viajero (Época IV)** | `CAP4_SPAWN` | `(-20, 12)` | `0` (mirando al norte) | Zona libre (`r >= 4 m`) | Vista directa hacia la fuente y los arcos |
| **Estación 1 · Taller de la Platería** | `cap4_peces` (`trial`) | `(-34, -18)` | `+0.42 rad` | `(-34, -18, 3.8, 2.6)` · punto de trato `(-31.2, -16.2)` | Prueba 1: *Los peces de filigrana* · **El Platero** (`coronel`) |
| **Estación 2 · Corredor de las Cartas** | `cap4_cartas` (`trial`) | `(-34, 18)` | `-0.35 rad` | `(-34, 18, 4.2, 2.4)` · punto de trato `(-31.0, 16.5)` | Prueba 2: *Las cartas sin fecha* · **Soledad** (`soledad`) |
| **Estación 3 · Torre del Reloj Detenido** | `cap4_reloj` (`trial`) | `(-20, -28)` | `0` | `(-20, -28, 3.4, 3.4)` · punto de trato `(-20, -24.4)` | Prueba 3: *El reloj de la plaza* (flanqueado por `prensa_imprenta_volantes` en `(-14.5, -26.5)`) |
| **Estación 4 · Patio de la Platería Secreta** | `cap4_encanto` (`encanto`) | `(-44, 0)` | `+π/2` (mira al este) | `(-44, 0, 5.6, 5.2)` · umbral abierto en `(-40.2, 0)` | Puerta luminosa ámbar-oro → **La Platería Secreta del Patio** |
| **Estación 5 · Fuente del Patio Quieto** | `cap4_cierre` (`epilogue`) | `(-20, -6)` | `0` | `(-20, -6, 3.4, 3.4)` · anillo libre de paso alrededor | Al completar las 3 pruebas + Encanto → Epílogo ilustrado de la Época IV |

### Composición escénica secundaria y aislamiento frente a la escena de Cap. 1
- **Aislamiento de la arquitectura de Cap. 1:** dado que la aldea base de la Época I ubica viviendas en `(-23, 13.8)` y `(-23, -6)` y el cauce del río en `z ∈ [16.45, 25.6]` (zonas ocupadas por `CAP4_SPAWN`, `cap4_cierre` y `cap4_cartas`), `mountCap4Scene(ctx)` oculta temporalmente los `scene.children` superpuestos de Cap. 1 (conservando `sun`, `hemi`, `player.root`, `contact` y las partículas de pulso de memoria) y los restaura íntegramente en `dispose()`. Asimismo, `cap-04/index.js` delega `free(x, z)` a los límites y colisionadores propios de Cap. 4 (`sceneHandle.free(x, z)`), sin consultar `ctx.walls` ni el cauce fluvial de Cap. 1.
- **Corredores de arcos (`corredor_arcos_solar`):** tres tramos coloniales en escuadra enmarcando el borde poniente y sur del patio (`(-46, -12)`, `(-46, 12)` y `(-26, 26)`), dejando pasillos francos de `>= 6 m` entre `(-20, 12)` y las cinco estaciones.
- **Vitrina de peces (`peces_oro_vitrina`):** dispuesta junto al taller en `(-37.2, -16.4)` y replicada dentro del santuario interior.
- **Prensa de volantes (`prensa_imprenta_volantes`):** instalada bajo toldillo en `(-14.5, -26.5)` como contrapunto narrativo de los bandos que nadie alcanza a leer.
- **Vecinos silenciosos del barrio:** tres caminantes pausados (oficios de patio) trazando rondas breves por fuera de los ejes de colisión.
- Todas las trayectorias directas desde `(-20, 12)` hacia `cap4_cierre`, `cap4_peces`, `cap4_cartas`, `cap4_reloj` y `cap4_encanto` permanecen 100 % transitables para navegación manual y pruebas deterministas en `tests/verify_cap_04.cjs`.

---

## 3. Inventario cerrado de modelos 3D (9 GLB nuevos)

Todos los modelos cumplen el contrato binario de `empaquetar.cjs`: origen en el suelo (`y = 0`), escala real en metros, malla limpia con `< 65.000` vértices (seguridad `uint16`), sin Draco ni `sparse`, AO horneado por trazado hemisférico en `COLOR_0` y clasificación de materiales (`materialKind`: `1/2/3` piedra/madera/tela-estuco, `6` bronce/oro metálico, `8` vidrio/brasa emisiva cálida). Presupuesto combinado de los 9 GLB empaquetados en JSON: `~2,2–2,8 MB` (límite de revisión `<= 3,2 MB`, muy por debajo del tope de `15 MB` por capítulo y manteniendo `Macondo.html <= 45 MB`).

### 3.1 Props y arquitectura (7 GLB · módulo `cap4_talleres.py`, total empaquetado `<= 1,15 MB`)
1. `reloj_plaza_detenido.glb` — Torre colonial de reloj de péndulo en mampostería encalada y cornisa de barro, esfera de bronce con manecillas detenidas y engranajes visibles (`materialKind=6`) y farol superior (`materialKind=8`). Silueta monumental `~2,4 × 2,4 × 5,6 m`.
2. `taller_plateria_yunque.glb` — Banco de madera de cedro con yunque de hierro forjado, brasero de carbón encendido (`kind=8`), martillos de cincelado, pinzas y rollos de hilo dorado (`kind=6`). `~2,6 × 1,3 × 1,5 m`.
3. `peces_oro_vitrina.glb` — Vitrina colonial de cedro tallado con frente acristalado y repisas interiores donde descansan hileras de diminutos peces de filigrana dorada (`kind=6`). `~1,8 × 0,9 × 2,1 m`.
4. `corredor_arcos_solar.glb` — Segmento de galería caribeña de doble arco en estuco cálido, basamento de ladrillo, vigas de madera vista y cubierta de tejas de barro cocido. `~6,4 × 2,6 × 4,1 m`.
5. `banca_cartas_correo.glb` — Banca de madera torneada de corredor colonial apilada con atados de cartas en cordel selladas con lacre carmesí y farol postal de bronce al costado (`kind=6/8`). `~2,3 × 1,1 × 1,6 m`.
6. `prensa_imprenta_volantes.glb` — Prensa tipográfica de palanca en hierro fundido y bastidor de madera, volante lateral de bronce (`kind=6`), platina y pilas de hojas sin repartir. `~1,9 × 1,3 × 1,9 m`.
7. `fuente_patio_quieto.glb` — Fuente octagonal de piedra tallada caribeña con brocal moldurado, cuatro caños de bronce (`kind=6`) y remate central en flor de loto. `~3,0 × 3,0 × 2,0 m`.

### 3.2 Nuevos habitantes articulados del reparto (2 GLB · `reparto_saga.py`, `650–880 KB` c/u, techo `<= 950 KB`)
Misma jerarquía articulada de 10 piezas (`{who}_{head,torso,armL,forearmL,armR,forearmR,thighL,shinL,thighR,shinR}`), altura total de cabeza `1,76–1,90 m` sin recorte en `retratos.cjs`, y malla `{who}_head` conservando `materialKind` `4` (ojos) y `5` (pestañas) con búfer decodificado `> 20.000` bytes:
8. `coronel.glb` — **El Platero silencioso:** figura austera de hombros anchos (registrado en la lista *broad-shoulder* de `modelos.js`), saco de dril marfil gastado, delantal de oficio en cuero oscuro, bigote plateado y mirada serena. Situado junto a `cap4_peces` `(-34, -18)`.
9. `soledad.glb` — **Soledad, tejedora del patio ampliado:** vestido largo en terracota y ocre con bordado discreto en el cuello, mantilla ligera sostenida con peineta de carey y manos dispuestas para la costura y el lacre. Situada junto a `cap4_cartas` `(-34, 18)`.

---

## 4. Seis estampas WebP originales (`assets/art/` + `art_manifest.json`)

Estética pictórica de aguada, gouache cálido y grabado caribeño adaptada a la paleta ámbar-sepia de la Época IV. **Regla estricta:** cero texto, cero letras, cero números, cero firmas ni marcas de agua dentro de ninguna lámina (incluidos sobres, relojes y el plano cartográfico).

| Clave (`artKey`) | Archivo | Dimensiones | Tope peso | Composición obligatoria |
|---|---|---|---|---|
| `cap4_plateria_peces` | `assets/art/cap4_plateria_peces.webp` | `640×400` | `<= 250 KB` | Yunque y mesa de platero bañados en resplandor de oro fundido con peces de filigrana diminutos, tenazas y brasero de carbón. |
| `cap4_reloj_detenido` | `assets/art/cap4_reloj_detenido.webp` | `640×400` | `<= 250 KB` | Torre colonial de reloj de péndulo inmóvil bajo sol sepia de patio, dejando ver sus engranajes de bronce trabados (sin dígitos escritos). |
| `cap4_cartas_sin_fecha` | `assets/art/cap4_cartas_sin_fecha.webp` | `640×400` | `<= 250 KB` | Banca de madera en corredor colonial cargada de sobres atados con cordel y lacre rojo sobre baldosas de terracota en sombra tibia. |
| `cap4_taller_secreto` | `assets/art/cap4_taller_secreto.webp` | `640×400` | `<= 250 KB` | Cuarto íntimo de adobe alumbrado con velas donde tres crisoles encendidos reflejan su luz sobre un anillo flotante de diecisiete peces de oro. |
| `cap4_final_tiempo` | `assets/art/cap4_final_tiempo.webp` | `960×540` | `<= 250 KB` | Panorámica de atardecer en el patio donde la fuente octagonal despierta en destellos de agua mientras la luz dorada recorre arcos y buganvillas. |
| `cap4_mapa_talleres` | `assets/art/cap4_mapa_talleres.webp` | `1200×1100` | `<= 320 KB` | Plano cartográfico pictórico cenital del barrio artesano en pergamino sepia-ocre con patios, arcos, fuente y borde del río (sin rótulos ni letras). |

---

## 5. Tres mecánicas jugables táctiles inéditas (`pruebas.js`)

Cada prueba se monta en `#trial` mediante `runCap4Trial({ id, area, art, tone, sfx, won })` devolviendo `{ tick(dt), key(k), dispose() }`. Requisitos transversales: diseño adaptable (`320 px`, `768 px`, `1440 px`, cero desbordamiento horizontal), controles accesibles con área mínima `>= 44×44 px`, soporte simultáneo de puntero/táctil y teclado, retroalimentación sonora Web Audio y botón de asistencia determinista para accesibilidad y verificación Playwright.

### 5.1 Prueba 1 (`cap4_peces`) — *Los peces de filigrana*
- **Escena táctil (canvas `440×280`):** mesa de platería con crisol de brasas vivas a la izquierda, banda térmica dorada central y silueta de filigrana sobre el yunque a la derecha, con un marcador de **4 peces por forjar**.
- **Mecánica:** el calor del crisol oscila de manera orgánica (avivándose al soplar el fuelle o manteniéndose en cadencia); un pulso de temple recorre la barra térmica. El jugador debe templar el metal y dar el golpe de martillo justo dentro de la **ventana dorada de calor** (`temperatura ∈ [0.62, 0.86]`) para labrar aletas, escamas y cola de cada pez sin enfriar ni sobrecalentar la pieza.
- **Controles:** clic/tap sobre el yunque o tecla `Espacio`/`Enter` para golpear; tecla `F` o botón *Avivar fuelle* para impulsar la brasa; control accesible determinista `[data-action="forge-strike"]` (`>= 44×44 px`) que ejecuta un golpe templado en ventana óptima.
- **Audio y victoria:** golpe metálico agudo y chisporroteo cálido (`sfx`/`tone`) en cada pez logrado; al completar los 4 peces, suena un arpegio áureo y se desbloquea la estampa `cap4_plateria_peces` más la transformación de la fragua en 3D.

### 5.2 Prueba 2 (`cap4_cartas`) — *Las cartas sin fecha*
- **Escena táctil (canvas `440×280`):** vista cenital de la banca del corredor con **4 sobres flotantes o apilados** sin fecha escrita, cada uno marcado únicamente por un **emblema visual en relieve** (gota de río, martillo de platero, huso de hilo, rueda de reloj) y un aroma poético breve en la tarjeta de inspección, frente a **4 casilleros de madera** correspondientes a los oficios del barrio.
- **Mecánica:** el jugador selecciona cada sobre, reconoce su emblema y presiona el casillero que le corresponde para estampar el **sello de lacre carmesí** y archivarlo en orden. Si el casillero no coincide, el sello rebota con un golpe sordo de madera sin penalizar de forma punitiva.
- **Controles:** clic/tap en sobre y casillero, o teclas `1`–`4` para sellar el sobre activo en el casillero elegido; control accesible determinista `[data-action="seal-next"]` (`>= 44×44 px`) que clasifica y sella la siguiente carta pendiente.
- **Audio y victoria:** crujido suave de papel y chasquido grave de lacre al sellar; al ordenar las 4 cartas, se enciende el farol del corredor en el mundo 3D y se registra `cap4_cartas_sin_fecha`.

### 5.3 Prueba 3 (`cap4_reloj`) — *El reloj de la plaza*
- **Escena táctil (canvas `440×280`):** maquinaria interior abierta del reloj colonial con **3 anillos concéntricos de engranajes de bronce** (anillo exterior de horas, anillo intermedio de minutos, anillo interior de escape) alrededor de un eje de péndulo inmóvil y un indicador lateral de **tensión del muelle real**.
- **Mecánica:** cada engranaje muestra una muesca dorada de engrane y gira en pasos discretos de `45°` (con acoplamiento suave que hace oscilar ligeramente la tensión del muelle si se fuerza fuera de fase). El jugador debe alinear las tres muescas en la línea vertical superior (`0°`) sin llevar la tensión del muelle al límite (incluye botón *Aflojar trinquete* si la tensión alcanza el tope).
- **Controles:** clic/tap sobre cada rueda dentada o botones dedicados / teclas `1`, `2`, `3`; control accesible determinista `[data-action="align-gear"]` (`>= 44×44 px`) que avanza el siguiente engranaje desalineado hacia su fase exacta.
- **Audio y victoria:** clic seco de trinquete metálico en cada giro; al engranar los tres anillos, el péndulo se libera con una campanada grave y acompasada, registrando `cap4_reloj_detenido` y poniendo en marcha la torre del reloj en la escena exterior.

---

## 6. Encanto 3D exclusivo (`encanto.js`) — *La Platería Secreta del Patio*

Sala interior 3D completamente original montada al cruzar el umbral luminoso del Patio de la Platería Secreta en `(-44, 0)` mediante `createPlateriaRoom(ctx)` (cero reutilización de bancos, tapetes o geometría de las salas de Cap. 1):
- **Arquitectura propia:** cámara cuadrada-ochavada de adobe cálido y zócalo de carbón vitrificado (`12 × 12 m`, altura `5,4 m`), vigas de cedro oscuro vistas, nichos con velas titilantes de cera cruda, suelo generado por `CanvasTexture` procedural de **baldosas hidráulicas con peces de bronce incrustados en círculo**, y mobiliario propio (`taller_plateria_yunque`, `peces_oro_vitrina`).
- **Pieza central escultórica:** sobre un crisol encendido en el centro de la sala flota en suspensión un **carrusel circular de 17 peces diminutos de oro**, girando lentamente a distintas alturas y reflejando destellos cálidos sobre las paredes de adobe.
- **Mecánica espacial 3D (3 pedestales caminables):**
  1. **Crisol del Oro** (flanco norte-oeste): enciende la templanza del metal al activarse con `E`.
  2. **Fuelle del Viento** (flanco norte-este): aviva el flujo ascendente de aire cálido al activarse con `E`.
  3. **Yunque de la Filigrana** (flanco sur): afina el compás del cincel al activarse con `E`.
- **Resolución volumétrica:** cada pedestal orientado proyecta un haz volumétrico dorado hacia el crisol central y acelera suavemente el brillo de los peces. Al converger los 3 pedestales simultáneamente, los **17 peces de oro** ascienden en espiral luminosa coronando la sala con un halo cálido y una lluvia fina de chispas de oro, suena un acorde metálico-flautado, se otorga el **Sello de la Filigrana** (guardado en `macondo-cronica-v1`) y se invoca `onSolved()`.
- **Interfaz del módulo:** `{ get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }` con salida limpia mediante `Esc` o el umbral luminoso y liberación integral de geometrías, materiales y texturas.

---

## 7. Cuatro transformaciones vivas del mundo 3D exterior (`escena.js`)

Cada logro del capítulo altera de forma permanente y visible el barrio de los talleres en la escena abierta (`update(t, dt, p, solvedTrials, encantoSolved)`):
1. **Al resolver `cap4_peces` (Fragua viva):** el brasero de `taller_plateria_yunque` aviva su resplandor de oro fundido con luz puntual pulsante, ascienden chispas cálidas sobre el yunque y los peces de `peces_oro_vitrina` recorren un destello rítmico de latón pulido.
2. **Al resolver `cap4_cartas` (Brisa de sobres):** el farol postal de `banca_cartas_correo` alcanza plena luminosidad ámbar y un grupo de sobres sellados se desprende suavemente en espiral baja a lo largo de `corredor_arcos_solar`, rompiendo la inmovilidad del portal.
3. **Al resolver `cap4_reloj` (Latido del reloj y la prensa):** la torre `reloj_plaza_detenido` despierta —el péndulo oscilante recupera su compás visible, las manecillas avanzan, el farol cimero se enciende y el volante de `prensa_imprenta_volantes` gira lentamente mientras se mecen los pliegos impresos.
4. **Al resolver `cap4_encanto` (Despertar de la Fuente del Patio Quieto):** la fuente octagonal `fuente_patio_quieto` en `(-20, -6)` brota con cuatro arcos translúcidos de agua iluminada, anillos concéntricos en el estanque y polvo áureo ascendente, mientras la calima sepia del barrio se aclara suavemente anunciando que el cierre espera en el centro del patio.

---

## 8. Epílogo, persistencia aislada y contratos JS

### 8.1 Epílogo de la Época IV (`cap4_cierre` · *Fuente del Patio Quieto*)
Cuando el viajero ha completado `cap4_peces`, `cap4_cartas`, `cap4_reloj` y `cap4_encanto`, interactuar (`E`) junto a la Fuente del Patio Quieto en `(-20, -6)` despliega el epílogo ilustrado con la lámina panorámica `cap4_final_tiempo.webp` (`960×540`), un pasaje original de despedida sobre el agua que retoma la cuenta de los días sin olvidar el oficio silencioso de los talleres, y el botón para continuar explorando o pasar a la Crónica. Al completarse, se desbloquea `cap-05-tren-amarillo` en `macondo-cronica-v1`.

### 8.2 Persistencia estrictamente aislada
- Todas las marcas de avance (`trials`, `encanto`, `completed`, `ending`) se persisten únicamente en `localStorage['macondo-cronica-v1']` bajo `chapters['cap-04-tiempo-detenido']`.
- **Invariante inviolable:** ningún archivo del Capítulo 4 lee con mutación ni escribe jamás `localStorage['macondo-campana-2']`, preservando intacta la campaña del Capítulo 1.

### 8.3 Contratos de módulos y propiedad de archivos

| Módulo / Propiedad | Ruta final en el repositorio | Exportaciones obligatorias |
|---|---|---|
| **Narrativa** | `chapters/cap-04-tiempo-detenido/narrativa.js` | `CAP4_META`, `CAP4_PRUEBAS`, `CAP4_ENCANTO`, `CAP4_FINAL`, `CAP4_ESTAMPAS`, `CAP4_REPARTO`, `CAP4_VECINOS`, `getCap4Prueba`, `saludoCap4Vecino`, `revisitaCap4Prueba`, `fraseCap4Pulso` (encabezado: `Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.`). |
| **Escena exterior 3D** | `chapters/cap-04-tiempo-detenido/escena.js` | `mountCap4Scene(ctx)` → `{ stations, colliders, free(x, z), update(t, dt, p, solvedTrials, encantoSolved), dispose() }` (oculta geometría superpuesta de Cap. 1 y la restaura íntegramente en `dispose()`). |
| **Pruebas táctiles** | `chapters/cap-04-tiempo-detenido/pruebas.js` | `runCap4Trial({ id, area, art, tone, sfx, won })` → `{ tick(dt), key(k), dispose() }` para `cap4_peces`, `cap4_cartas`, `cap4_reloj`. |
| **Encanto 3D** | `chapters/cap-04-tiempo-detenido/encanto.js` | `createPlateriaRoom(ctx)` → `{ get active(), enter(), leave(), free(x, z), update(t, dt, p, yaw), act(), isSolved(), setSolved(v), dispose() }`. |
| **Controlador** | `chapters/cap-04-tiempo-detenido/index.js` | `CAP4_SLUG = 'cap-04-tiempo-detenido'`, `CAP4_SPAWN = Object.freeze({ x: -20, y: 0, z: 12, yaw: 0 })`, `createCap4Chapter(ctx)` con API idéntica a `cap-02/index.js`. |
| **Suite E2E** | `tests/verify_cap_04.cjs` | Recorrido determinista completo sobre `dist/` + 6 capturas y aserciones de telemetría y persistencia. |

---

## 9. Lista de verificación QA y criterios de aceptación (`verify_cap_04.cjs`)

1. **Flujo E2E automatizado (`tests/verify_cap_04.cjs`):**
   - Abre la portada en `dist/`, entra a `#cronica`, selecciona **Época IV · El tiempo detenido y los talleres** y valida carga de `cap-04-tiempo-detenido.json` sin errores de consola, sin `pageerror` y sin errores de compilación WebGL.
   - Confirma aparición en `(-20, 12)` y captura **`Cap4_Talleres.png`** (encuadre del barrio sepia, arcos, fuente y reloj al fondo).
   - Camina a `cap4_peces` `(-34, -18)`, abre la prueba del yunque, captura **`Cap4_Peces.png`**, resuelve con `[data-action="forge-strike"]` y verifica transformación de fragua.
   - Camina a `cap4_cartas` `(-34, 18)`, abre las cartas sin fecha, captura **`Cap4_Cartas.png`**, resuelve con `[data-action="seal-next"]` y verifica brisa de sobres.
   - Camina a `cap4_reloj` `(-20, -28)`, abre los engranajes del reloj, captura **`Cap4_Reloj.png`**, resuelve con `[data-action="align-gear"]` y verifica marcha del péndulo.
   - Camina a `cap4_encanto` `(-44, 0)`, entra a **La Platería Secreta del Patio**, alinea los 3 pedestales (*Crisol del Oro*, *Fuelle del Viento*, *Yunque de la Filigrana*), captura **`Cap4_Plateria.png`** con los 17 peces dorados en vuelo luminoso y sale limpiamente al patio.
   - Camina a `cap4_cierre` `(-20, -6)`, activa el Epílogo de la Fuente del Patio Quieto, captura **`Cap4_Final.png`** y verifica el guardado de `completed: true` en `macondo-cronica-v1` + **cero mutación** en `macondo-campana-2`.
   - Regresa a la Época I y comprueba limpieza completa de escena (`dispose()`), límites restaurados y 0 errores.
2. **Presupuestos y regresión:**
   - Chunk `dist/chapters/cap-04-tiempo-detenido.json` `<= 15 MB` (objetivo `~2,2–2,8 MB`), núcleo `dist/` `< 2,00 MB`, `Macondo.html <= 45 MB`, delta de triángulos `< 200.000`.
   - Todas las suites previas de Cap. 1, Cap. 2, Cap. 3, `menus.cjs` (6 viewports, botones `>= 44×44 px`, 0 desbordamiento), `retratos.cjs` (incluyendo `coronel` y `soledad` sin recorte de cabeza ni sombrero) y `npm run audit:prepush` pasan con **0 hallazgos**.
