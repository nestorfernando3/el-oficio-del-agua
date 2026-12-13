# Spec · Capítulo 2 (`cap-02-caravana-del-hielo`) — *La caravana del hielo y el imán*

Contrato técnico y artístico de **Fase 1** para `workflows/expansion-narrativa.md`. Todos los agentes de **Fase 2** (3D, media, código y pruebas) trabajan en paralelo sobre este documento con propiedad de archivos estrictamente disjunta. Prosa, diálogos, reparto y arte 100% originales bajo `GPL-3.0` (código) y `CC BY-SA 4.0` (contenido original).

---

## 1. Identidad artística y atmósfera propia (cero reskin de Cap. 1)
Mientras la Época I transcurre en una tarde dorada solar de aldea ribereña, la **Época II** abre al **crepúsculo áureo-cobalto de marzo**, cuando la caravana de feria enciende sus faroles al norte de la plaza:
- **Paleta y cielo (`escena.js`):** horizonte azafrán-cobre `#e07b39` fundiéndose hacia un cenit índigo-cobalto `#1b2e52`; niebla crepuscular `FogExp2(0x2c415c, 0.0068)`; sol rasante cobrizo (`0xffa560`, intensidad `1.28`, posición `[-44, 18, -36]`) y luz hemisférica cobalto-ámbar (`0x6f94d4` / `0xc47b47`, intensidad `0.86`).
- **Postproceso (`postfx.setMood`):** `{ bloom: 0.42, threshold: 0.92, exposure: 1.04, vignette: 0.32, warmth: 0.14 }` para que faroles de feria, chispas de imán y el resplandor turquesa del bloque de hielo destaquen contra el crepúsculo azulado.
- **Partículas propias:** 90 luciérnagas ámbar-oro sobre la explanada de la feria + 48 motas plateadas-turquesa alrededor de la Carpa del Hielo + resplandor emisivo en los arcos de faroles.
- **Acento visual HUD (`body[data-chapter="cap-02-caravana-del-hielo"]`):** cabecera cambia subtítulo a `Época II · La caravana del hielo y el imán` y el cuaderno/mapa muestran el inventario y mapa crepuscular propios de la Época II.

---

## 2. Geografía, coordenadas exactas y colisionadores
La Época II transforma la **Explanada Norte** (ampliando el límite norte navegable solo mientras Cap. 2 está activo hasta `z ∈ [-76, 60]`, `x ∈ [-65, 65]`; al volver al Cap. 1 se restauran los límites exactos `z ∈ [-60, 60]`):

| Hito / Zona | Coordenadas `(x, z)` | Orientación | Colisionador AABB `(cx, cz, w, d)` | Interacción (`E`) |
|---|---|---|---|---|
| Aparición del viajero (Época II) | `(0, -24)` | Mirando al norte (`yaw = 0`) | Libre | Arco de bienvenida al frente |
| **Arco de faroles de la Feria** | `(0, -32)` | `0` | Pilares laterales `(-4.8, -32, 1.4, 1.4)` y `(4.8, -32, 1.4, 1.4)` | Paso central libre (`8 m`) |
| **Estación 1 · Carro de los Imanes** | `(16, -44)` | `-0.45 rad` | `(16, -44, 4.6, 3.0)` | Prueba 1: *El imán y los metales perdidos* (`Melchor`) |
| **Estación 2 · Pedestal de la Lupa Solar** | `(0, -54)` | `0` | `(0, -54, 3.2, 3.2)` | Prueba 2: *La lupa solar y el mapa del cielo* (`Candelaria`) |
| **Estación 3 · Carpa del Hielo** | `(-16, -46)` | `+0.40 rad` | Paredes laterales de carpa; frente abierto hacia `(-13, -43)` | Prueba 3: *El bloque de hielo* (`Candelaria` / cofre de hielo) |
| **Encanto · Pabellón del Alquimista** | `(24, -58)` | `-0.60 rad` | `(24, -58, 6.2, 4.8)` | Puerta luminosa cobalto-oro → *El Gabinete del Astrolabio* |
| **Hito de Cierre · Astrolabio de la Explanada** | `(0, -65)` | `0` | `(0, -65, 2.8, 2.8)` | Al reunir las 3 pruebas + Encanto → Epílogo ilustrado de Época II |

Todas las rutas desde `(0, -24)` a los 5 puntos son 100% libres de colisión y verificables por movimiento determinista en `tests/verify_cap_02.cjs`.

---

## 3. Inventario cerrado de modelos 3D nuevos (`blender_lib/` → `modelos/glb/`)
Todos los modelos respetan los contratos binarios de `empaquetar.cjs` (transformaciones aplicadas en origen, `|v| < 32 m`, `< 65.536` vértices, sin Draco, sin `byteStride`/`sparse`, AO horneado con piso `>= 0,145` en madera/mampostería, y materiales compatibles con `classifyMaterial` `0..8`).

### 3.1 Props y arquitectura (7 GLBs nuevos en `blender_lib/encantos_y_mundo/` vía módulo dedicado `cap2_caravana.py` o integrados en `build_encantos_y_mundo.py`)
1. `carpa_caravana_feria.glb` — Carpa rayada ocre-carmín e índigo con mástiles de cedro, faldón festoneado, banderines y farol interior (`madera`, `estuco`/tela, `metal`, `vidrio_farol`). `< 12.000` vértices, `6,8 × 4,8 × 4,6 m`.
2. `cofre_hielo_cristal.glb` — Arcón abierto de cedro oscuro con herrajes de hierro, caballete y gran monolito facetado de hielo turquesa-cristal emisivo (`madera`, `metal`, `vidrio_farol` hielo). `< 8.000` vértices, `2,2 × 1,5 × 1,7 m`.
3. `imanes_lingotes_carro.glb` — Carreta de madera con ruedas radiales, dos grandes imanes de herradura en hierro pavonado, pesas de latón y bobinas de cobre (`madera`, `metal`). `< 10.000` vértices, `3,2 × 1,9 × 1,8 m`.
4. `lupa_solar_pedestal.glb` — Mesa cartográfica de piedra/madera con bastidor articulado de bronce que sostiene una gran lente solar cristalina (`madera`, `piedra`, `metal`, `vidrio_farol`). `< 9.000` vértices, `2,1 × 2,1 × 2,6 m`.
5. `taller_alquimista_mesa.glb` — Banco de alquimista con alambiques de cobre, serpentín, mortero de barro, redomas y folio abierto (`madera`, `metal`, `barro`, `vidrio_farol`). `< 10.000` vértices, `2,6 × 1,1 × 1,7 m`.
6. `astrolabio_esfera_armilar.glb` — Monumental esfera armilar de anillos concéntricos de bronce dorado sobre pedestal de piedra tallada (`piedra`, `metal`, `vidrio_farol` núcleo). `< 11.000` vértices, `2,2 × 2,2 × 3,4 m`.
7. `farol_caravana_arco.glb` — Arco festivo de madera tallada con guirnalda de 5 faroles colgantes de vidrio ámbar-turquesa (`madera`, `metal`, `vidrio_farol`). `< 8.000` vértices, `8,4 × 1,2 × 4,5 m`.

### 3.2 Nuevos habitantes 3D del reparto (2 GLBs nuevos en `blender_lib/personas/`)
Misma anatomía articulada de 10 nodos (`{who}_{thighL,shinL,armL,forearmL,thighR,shinR,armR,forearmR,torso,head}`), `COLOR_0` en `*_head`, materiales `'Ojo'` (`4`) y `'Pestaña'` (`5`), `|v| < 2,04 m` en cabeza:
8. `melchor.glb` — **Melchor el caminante:** viajero mayor de barba plateada, sombrero de fieltro índigo oscuro, manto azul noche y tahalí de bronce.
9. `candelaria.glb` — **Candelaria la vidriera:** óptica costeña de pañuelo turquesa, gafas de latón apoyadas sobre la frente, blusa crema y morral de lentes.

---

## 4. Tres mecánicas jugables táctiles inéditas (`chapters/cap-02-caravana-del-hielo/pruebas.js`)
Cada prueba abre en `#trial` con su retrato cameo, soporte completo de ratón/táctil + teclado (accesible `>= 44×44 px`, `0` desbordamiento en 320px), feedback Web Audio y solución determinista verificable por Playwright:

1. **Prueba 1 (`cap2_iman`) — *El imán y los metales perdidos*:**
   - Canvas interactivo (`440×280`) representando el entablado polvoriento de la feria con **5 reliquias férricas** (llave de bronce, clavo de astillero, aguja de marear, dedal, moneda antigua), 3 tabiques de madera y 2 espirales de cobre repelentes.
   - El jugador mueve los lingotes imantados (arrastrando con puntero o `WASD`/flechas + botón de pulso magnético `Espacio`) con **física real de campo inverso-cuadrático** (`F = k / (d² + eps)`), líneas de flujo visibles y atracción progresiva hacia la bandeja colectora al borde izquierdo. Rescata las 5 piezas para ganar.
2. **Prueba 2 (`cap2_lupa`) — *La lupa solar y el mapa del cielo*:**
   - Pergamino oscuro interactivo con **3 constelaciones de tinta invisible** ocultas en coordenadas conocidas del mapa estelar.
   - El jugador posiciona la lente de latón (`X/Y` con puntero o `WASD`/flechas) y ajusta la **altura focal** (`Q/E`, rueda del ratón o deslizador accesible `input[type="range"]`) hasta enfocar el haz solar (`nitidez >= 0.90`), lo que enciende una chispa dorada de calor que revela progresivamente los trazos ocultos de cada constelación con crepitar suave de brasas. Revela las 3 para ganar.
3. **Prueba 3 (`cap2_hielo`) — *El bloque de hielo*:**
   - Vista del bloque de hielo facetado con un rayo cálido de farol que entra por la izquierda y **3 espejos prismáticos de latón** giratorios (`0°..315°` en pasos de `45°`, controlables haciendo clic/tap o con teclas `1`/`2`/`3`).
   - Un indicador de **vaho tibio** sube lentamente mientras el rayo no toca ninguna faceta; al orientar los 3 espejos para que el rayo atraviese el corazón del hielo e ilumine simultáneamente las **3 facetas de escarcha**, el cristal resuena con armónicos puros y desbloquea la estampa del hielo. (Incluye botón de apoyo *Desempañar cristal* si el vaho alcanza 100%, garantizando accesibilidad.)

---

## 5. Encanto 3D inolvidable (`chapters/cap-02-caravana-del-hielo/encanto.js`)
**El Gabinete del Astrolabio y el Alquimista** (sala interior 3D dedicada, montada al cruzar la puerta del Pabellón del Alquimista en `(24, -58)`):
- **Escenografía:** sala octagonal de piedra azulada y zócalo de baldosas hidráulicas, cúpula oscura tachonada de estrellas doradas, mesas de alquimia (`taller_alquimista_mesa`) y la monumental **esfera armilar giratoria** (`astrolabio_esfera_armilar`) en el centro proyectando anillos de constelaciones rotatorios sobre el suelo.
- **Mecánica espacial 3D:** el jugador camina libremente alrededor de la esfera entre **3 pedestales meridianos** (*Meridiano del Río*, *Meridiano del Solsticio*, *Meridiano del Imán*), cada uno con un haz de luz direccional. Al pulsar `E` junto a cada pedestal, su anillo concéntrico gira `45°` hasta apuntar al prisma central. Cuando los 3 meridianos convergen simultáneamente en el núcleo de la esfera armilar, se enciende una constelación holográfica dorada suspendida sobre toda la sala, suena un acorde celeste y se otorga el **Sello del Astrolabio** (persistido en `macondo-cronica-v1`).

---

## 6. Inventario multimedia (`workflows/media-nube.md`)
### 6.1 Seis estampas WebP originales (`image-generator` Nano Banana → `assets/art/` + `art_manifest.json`)
Paleta fija de `Direccion.md` adaptada al crepúsculo de la Época II (sin texto ni marcas de agua):
1. `cap2_carpa_hielo.webp` (`640×400`, `<= 250 KB`) — Interior de carpa rayada al crepúsculo con un bloque translúcido de hielo cristalino irradiando luz turquesa.
2. `cap2_iman_metales.webp` (`640×400`, `<= 250 KB`) — Carreta de feria con dos lingotes imantados atrayendo llaves, agujas y monedas sobre polvo dorado.
3. `cap2_lupa_solar.webp` (`640×400`, `<= 250 KB`) — Lente de latón suspendida sobre un mapa costero en pergamino donde un haz de luz revela estrellas ocultas.
4. `cap2_gabinete_alquimista.webp` (`640×400`, `<= 250 KB`) — Gabinete nocturno con alambiques de cobre y esfera armilar proyectando anillos dorados de luz.
5. `cap2_final_caravana.webp` (`960×540`, `<= 250 KB`) — Panorámica de la caravana partiendo al alba junto al río mientras el pueblo guarda sus nuevos mapas y brújulas.
6. `cap2_mapa_caravana.webp` (`1200×1100`, `<= 320 KB`) — Plano cartográfico sobre pergamino crepuscular de la aldea ampliada hacia la Explanada Norte de la Feria.

### 6.2 Banda sonora original (`cloud_jobs/generate_music.py` → `assets/audio/musica_caravana.mp3`)
- **ID:** `musica_caravana` (seed `4243`, duración `19,2 s`, bucle `2,5 s`, EBU R128, `64 kbps` stereo, `<= 220 KB`).
- **Prompt MusicGen (Kaggle GPU):** *"Atmospheric Colombian Caribbean twilight waltz with warm harp arpeggios, wooden marimba, subtle acoustic accordion and crystalline glass chimes, nostalgic magical realism caravan wonder, purely instrumental, no vocals"*.
- **Fallback DSP caribeño:** estilo `caravana` añadido en `generate_music.py` (arpa en modo dórico-mayor, marimba sincopada y campanas cristalinas) si la GPU en nube no estuviera disponible.

---

## 7. Contratos JS y propiedad disjunta de archivos para Fase 2

| Rama / Agente | Archivos de propiedad exclusiva | Interfaz exportada / Contrato |
|---|---|---|
| **3D · Props/Arq (7 modelos)** | `blender_lib/encantos_y_mundo/cap2_caravana.py` + soporte `--only` en `build_encantos_y_mundo.py` y `blender/kaggle_job/*` | Genera los 7 GLB con AO en `modelos/glb/` pasando `empaquetar.cjs`. |
| **3D · Personas (2 personajes)** | `blender_lib/personas/reparto.py` (añadir `melchor`, `candelaria`) + `blender_lib/personas/build_personas.py` | Genera `melchor.glb` y `candelaria.glb` con `COLOR_0` en `*_head`, `Ojo=4`, `Pestaña=5`. |
| **Media · 6 Estampas WebP** | `assets/art/cap2_*.webp` (6 archivos) + helper actualización `art_manifest.json` | 6 WebP con dimensiones exactas y peso dentro de presupuesto. |
| **Media · Música (`musica_caravana`)** | `cloud_jobs/generate_music.py` (soporte `--only` + pista `musica_caravana`) → `assets/audio/musica_caravana.mp3` | MP3 estéreo válido, bucle limpio, `<= 220 KB`. |
| **Código · Narrativa** | `chapters/cap-02-caravana-del-hielo/narrativa.js` | Exporta `CAP2_PRUEBAS`, `CAP2_ENCANTO`, `CAP2_FINAL`, `CAP2_ESTAMPAS`, `CAP2_REPARTO`, `CAP2_VECINOS`. |
| **Código · Escena 3D** | `chapters/cap-02-caravana-del-hielo/escena.js` | Exporta `mountCap2Scene({ scene, sun, hemi, sky, post, prop, hasModel, getTexture, inhabitant })` → `{ update(t, dt, p), colliders, stations, getMapNodes(), dispose() }`. |
| **Código · Pruebas táctiles** | `chapters/cap-02-caravana-del-hielo/pruebas.js` | Exporta `runCap2Trial({ id, area, art, tone, sfx, won })` → `{ tick(dt), key(k), dispose() }` para `cap2_iman`, `cap2_lupa`, `cap2_hielo`. |
| **Código · Encanto 3D** | `chapters/cap-02-caravana-del-hielo/encanto.js` | Exporta `createAstrolabeCabinet({ scene, cam, player, contact, sky, sun, post, prop, hasModel, getTexture, envMap, say, tone, sfx })` → `{ active, enter(), leave(), act(), free(x, z), update(t, dt), isSolved(), dispose() }`. |
| **Código · Controlador Cap. 2** | `chapters/cap-02-caravana-del-hielo/index.js` | Conecta escena, pruebas, encanto, progreso `macondo-cronica-v1` y retorno limpio al Cap. 1 sin filtrar estado a `macondo-campana-2`. |
| **Pruebas · Playwright Cap. 2** | `tests/verify_cap_02.cjs` | Recorre Cap. 2 de punta a punta en `dist/`: selector Crónica → entrada Época II → las 3 pruebas táctiles → Encanto Gabinete del Astrolabio → Epílogo → retorno a Época I, capturando `Cap2_Feria.png`, `Cap2_Iman.png`, `Cap2_Lupa.png`, `Cap2_Gabinete.png`, `Cap2_Final.png`, verificando `0` errores y telemetría. |

---

## 8. Criterios de aceptación de Hito 2 (`v1.1.0`)
1. `dist/chapters/cap-02-caravana-del-hielo.json` `<= 15 MB`; núcleo `dist/` `< 2 MB`; `Macondo.html` sigue `<= 36 MB` blando / `<= 45 MB` duro.
2. Las 8 suites Cap. 1 + `menus.cjs` (6/6 viewports) + `qa_visual.cjs` (offline + modular) + `tests/verify_cap_02.cjs` pasan **100% en verde (`0` errores)**.
3. Inspección visual directa de `Cap2_Feria.png`, `Cap2_Iman.png`, `Cap2_Lupa.png`, `Cap2_Gabinete.png`, `Cap2_Final.png` y `Rostros.png` confirmando personalidad crepuscular propia y `0` recortes.
4. `npm run audit:prepush` pasa con `0` hallazgos → push + tag `v1.1.0` + GitHub Pages LIVE HTTP 200 + Release `v1.1.0`.
