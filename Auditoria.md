# Macondo · Auditoría integral de calidad, arte e interfaz

13 de diciembre de 2026 · El oficio del agua (`v2.0.0` · Ola Maestra — Edición Completa de las 6 Épocas) · Revisión visual, funcional, de accesibilidad, rendimiento 3D, audio espacial, build dual y telemetría WebGL 2

**Resultado favorable (`16/16` suites en verde, `0` errores, `0` hallazgos pre-push en `393` archivos).** El proyecto compila en **Build Dual** desde `node build.cjs`:
- **Build modular web (`dist/` para GitHub Pages):** núcleo inicial de **`1,61 MB`** (`< 2,00 MB`), chunks `cap-01` **`11,20 MB`**, `cap-02` **`3,07 MB`**, `cap-03` **`2,18 MB`**, `cap-04` **`2,46 MB`**, `cap-05` **`2,28 MB`**, `cap-06` **`2,37 MB`** (todos `<= 15,00 MB`), `domContentLoaded` `41 ms`, primer frame WebGL `768 ms`.
- **Build autónomo offline (`Macondo.html`):** **`33,08 MB`** sin conexión con compresión `gzip` integrada de `MODELOS` (`14,38 MB` b64 vs `23,56 MB` raw; por debajo del límite blando `36 MB` y duro `45 MB`), integrando **99 modelos GLB** con AO horneado (incluidos **18 personajes 3D articulados**), 25 texturas base y PBR, **50 ilustraciones originales WebP** y **9 pistas MP3** con audio espacial y reverberación procedural.

## Resumen de verificación técnica (`npm run qa`)

| Comprobación | Comando | Resultado | Alcance verificado |
|---|---|---|---|
| Empaquetado dual | `node build.cjs` | **OK** (`1,61 MB` core · `11,20` / `3,07` / `2,18` / `2,46` / `2,28` / `2,37 MB` chunks · `33,08 MB` offline gzip) | 99 GLB · 25 ASSETS (base + 2 texturas + 16 PBR) · 50 ART WebP · 9 AUDIO MP3. |
| Campaña completa (Época I) | `node verify.cjs` | **OK** (`0` errores) | 5 sonidos, 4 afueras, cruces laterales del mapa (`#111d29`), 3 encantos, 3 tramos de canoa (`8/8`), Acto III, 3 finales y reinicio. |
| Campaña Época II | `node tests/verify_cap_02.cjs` | **OK** (`0` errores) | Feria crepuscular, 3 pruebas táctiles, **El Gabinete del Astrolabio**, Epílogo con continuidad a Época III, aislamiento `macondo-cronica-v1` y retorno a Época I. |
| Campaña Época III | `node tests/verify_cap_03.cjs` | **OK** (`0` errores) | Aldea nocturna de la vigilia, 3 pruebas táctiles, **El Archivo de las Velas**, Epílogo con continuidad a Época IV, aislamiento `macondo-cronica-v1` y retorno a Época I. |
| Campaña Época IV | `node tests/verify_cap_04.cjs` | **OK** (`0` errores) | Barrio artesanal ámbar-sepia con claustro porticado, 3 pruebas táctiles, **La Platería Secreta del Patio** (17 peces), Epílogo con continuidad a Época V, aislamiento `macondo-cronica-v1` y retorno a Época I. |
| Campaña Época V | `node tests/verify_cap_05.cjs` | **OK** (`0` errores) | Estación del Tren Amarillo al oriente, lluvia de flores amarillas, 3 pruebas táctiles (incl. letrero `MACONDO` despejado en `Cap5_Senales`), **La Cabina del Cinematógrafo**, Epílogo con continuidad a Época VI y retorno a Época I. |
| Campaña Época VI (Gran Final) | `node tests/verify_cap_06.cjs` | **OK** (`0` errores) | Aldea bajo el diluvio, 3 pruebas táctiles, **El Cuarto de los Pergaminos** (mandala de las 6 épocas), **Gran Epílogo de la Saga**, aislamiento `macondo-cronica-v1` (cero mutación de `macondo-campana-2`) y retorno limpio a Época I. |
| Suite Ola Maestra `v2.0.0` | `node tests/verify_v2_features.cjs` | **OK** (`0` errores) | **Álbum de Estampas** (50/50 láminas + filtro Época VI + postal PNG `> 20 KB`), LOD 3D `< 900k` tris, **Modo Postal (`P`/`Esc`)** con captura WebGL viva, reverberación `ConvolverNode` (`0,00 -> 0,36 -> 0,00`), telón poético `epochCurtain` y continuidad `getNextEpoch`. |
| Interiores mágicos | `node interiores.cjs` | **OK** (`0` errores) | Casa del río, Casa de las horas y Casa de la primavera + persistencia `macondo-magic`. |
| Práctica, derrota y móvil | `node test.cjs` / `node live.cjs` | **OK** (`0` errores) | Pausa congelada, derrota, fácil, práctica sin alterar campaña y recorrido táctil. |
| Galería y retratos 3D | `node reparto.cjs` / `node retratos.cjs` | **OK** (`0` errores) | **18 personajes intactos** en cuadrícula `6×3` y galería interactiva `1 / 18`..`18 / 18` con carga diferida por capítulo (`materialKind` 4 `Ojo` y 5 `Pestaña`) en `docs/capturas/Rostros.png`. |
| Menús y accesibilidad | `node menus.cjs` | **OK** (`6/6` pantallas) | `1440×900`, `1024×768`, `768×1024`, `844×390`, `390×844` y `320×568` (incluyendo **Crónica de Macondo**, **Álbum de Estampas** y `#close` pegajoso): `0` desbordamientos, botones `>= 44×44 px`, trampa de foco y `aria-pressed`. |
| Inspección visual offline | `OUT_DIR=.qa_out/offline node qa_visual.cjs` | **OK** (`22/22` capturas) | `0` `pageerror`, `0` `console.error`, `0` errores WebGL, 9 MP3 válidos, `#111d29`, pulso `Espacio`, calidad Alta/Estándar y Crónica completa de 6 épocas. |
| Inspección visual modular (`dist/`) | `TARGET_URL=... node qa_visual.cjs` | **OK** (`22/22` capturas) | Carga HTTP modular sin pantallazo blanco, presupuestos `< 2 MB` núcleo / `<= 15 MB` capítulo, telemetría real de `drawCalls` y `triangles`. |

## Auditoría Maestra y Hallazgos Técnicos `v2.0.0` (Ola Maestra)

### 1. Revolución de rendimiento 3D y LOD espacial (`perf_lod.js`, `habitantes.js`, `game.js`)
Se reemplazaron los lotes globales `InstancedMesh` de la aldea por particionado espacial XZ (`buildSpatialInstancedBatches`, `tileSize = 26`, `frustumCulled = true` con `SpatialTileLOD` conservando el sombreado de viento y sombras horneadas) y proxies articulados ligeros (`createVillagerProxy`, `257–319` triángulos) para transeúntes a distancia media (`15,5 m < d <= 40 m`), **preservando el 100 % de la escultura completa de Blender** en el viajero, en todo habitante a `<= 15,5 m`, en cameos y en **Rostros de Macondo**:

| Escena (`dist/` modular `1280×800`) | Triángulos `v1.5.0` | Triángulos `v2.0.0` | Reducción |
|---|---:|---:|---:|
| `Puente.png` (aldea completa) | 2.955.464 | **887.595** | **-70,0 %** |
| `Plaza_Pulso.png` | 2.630.346 | **724.874** | **-72,4 %** |
| `Lavanderas.png` | 1.933.942 | **456.921** | **-76,4 %** |
| `Mercado.png` | 2.906.098 | **857.827** | **-70,5 %** |
| `Fin_Lluvia` / `Fin_Rio` / `Fin_Memoria` | ~2.773.000 | **931.983–941.421** | **-66,3 %** |

### 2. Audio espacial `ConvolverNode` y hallazgo transparente de GPU Kaggle (`audio.js`, `cloud_jobs/generate_musicgen_gpu.py`)
- **Reverberación espacial procedural (`audio.js`):** respuesta al impulso estéreo de sala colonial de cedro y piedra (`1,9 s`, reflexiones tempranas `12,4–66,9 ms`, filtro paso bajo de aire `6800 Hz -> 900 Hz`), con envío paralelo protegido para navegadores sin `createConvolver`. Se activa suavemente (`setTargetAtTime`, `0,25 s`) al entrar en cualquiera de los **8 Encantos** (`0,00 -> 0,36 -> 0,00`) y con ambiente sutil (`0,22`) en *El Patio de las Mareas*.
- **Hallazgo técnico transparente sobre MusicGen en Kaggle GPU:** el modelo oficial de Meta **`metaresearch/musicgen/pyTorch/small/1`** (`3,44 GB`, checkpoint Hugging Face completo) monta correctamente sin internet (`--no-internet`) junto con `ffmpeg` en Kaggle, y el script reproducible `cloud_jobs/generate_musicgen_gpu.py` (descubrimiento offline, cruce `1,8 s` de potencia igual y masterización EBU R128 `-16 LUFS` en MP3 `32 kHz` estéreo `64 kbps`) queda listo para ejecución en un comando. Sin embargo, al solicitar `enable_gpu=True` (`NvidiaTeslaT4`), la cuenta de Kaggle aprovisionó silenciosamente un entorno solo CPU (`torch==2.11.0+cpu`, `gpu_count=0`, `30,00 h` de cuota GPU intactas) por verificación pendiente de aceleradores a nivel de cuenta. El ensayo fue cancelado y limpiado sin bloquear `v2.0.0`, manteniendo la banda sonora verificada de **9 pistas originales de estudio por modelado físico DSP** (`32000 Hz` estéreo, `64 kbps`, `19,2–20,0 s`, `150,8–157,0 KB`, media `-18,3` a `-19,8 dB`).

### 3. Nuevas funciones para el jugador y pulido fino (`album_postal.js`, `chapters/cap-02..05/`)
- **Álbum de Estampas (`Album_Estampas.png`):** galería completa de las **50 láminas WebP originales** con filtros accesibles por época (`Todas (50)` + `Época I–VI`), visor ampliado y compositor de postales descargables **`1200×800` PNG** en papel cálido con marco filigrana.
- **Modo Postal (`P` / `Esc`, `Modo_Postal.png`):** oculta el HUD, despliega un visor minimalista dorado y captura fotogramas WebGL en vivo convertidos en postal PNG sin requerir `preserveDrawingBuffer`.
- **Telón poético y continuidad entre épocas:** transición de `1,2 s` (`epochCurtain`, respetuosa de `prefers-reduced-motion`) al cambiar de capítulo + botón primario **«Continuar a Época X →»** en los epílogos de Épocas I–V.
- **Pulido de `Cap5_Senales.png`:** ajuste de separación de los 3 semáforos y la caseta ferroviaria dejando el letrero `MACONDO` 100 % despejado y legible.

### 4. Cuatro hallazgos UX de prueba en navegador resueltos (`modelos.js`, `game.js`, `menus.css`)

| Prioridad | Área y módulo | Hallazgo de prueba en vivo | Corrección verificada |
|---|---|---|---|
| Alta | Galería 3D · `modelos.js`, `game.js` | **Rostros de Macondo** solo permitía recorrer los 8 personajes de la Época I. | Galería ampliada a los **18 personajes** (`1 / 18`..`18 / 18`) accesible desde Portada y Cuaderno, con carga perezosa `ensureChapterModels` por capítulo en modo modular `dist/`. |
| Media | Modales largos · `menus.css` | Al desplazar modales extensos (**Crónica**, **Álbum**), el botón de cierre `×` salía de pantalla. | `#close` con `position: sticky` dentro del encabezado del modal, manteniéndose primer elemento enfocable y `>= 44×44 px` en los 6 viewports (`menus.cjs`). |
| Media-Baja | Menú Pausa · `game.js`, `menus.css` | Cuadrícula de 2 columnas con botón huérfano de medio ancho en Pausa. | Botón **Álbum de Estampas** emparejado con **Crónica de épocas** + regla `:last-child:nth-child(odd)` para simetría permanente. |
| Media-Baja | Cuaderno Épocas II–VI · `menus.css` | La cuadrícula `.stamps-grid` de 5 estampas generaba una segunda fila que recortaba en `1280×800`. | Cuadrícula compacta de 5 columnas (`repeat(5, minmax(0, 1fr))`) en escritorio (`>= 720 px`), encajando el Cuaderno completo sobre el pliegue. |

## Hallazgos resueltos en lanzamiento `v1.5.0` (Dirección Creativa · Época VI Gran Final)

| Prioridad | Área y módulo | Hallazgo detectado | Corrección verificada |
|---|---|---|---|
| Media-Alta | Gran Epílogo · `chapters/cap-06-diluvio-y-pergaminos/index.js` | Los botones finales quedaban bajo el pliegue en `Cap6_Final.png` a `1280×800` por la altura de la lista de 6 épocas. | Estilos compactos `#panel:has(.cap6-epilogue)` + cinta horizontal `.cap6-saga-line` de las 6 épocas: título, lámina, epígrafe, 3 párrafos, cinta del círculo y ambos botones (`Seguir en Macondo`, `Crónica de épocas`) 100 % visibles sin desplazamiento. |
| Media | Lluvia en primer plano · `chapters/cap-06-diluvio-y-pergaminos/escena.js` | Trazos gruesos de lluvia cruzaban muy cerca del lente de la cámara en `Cap6_Diluvio.png`. | Geometría afinada (`0,024 × 1,65`, opacidad `0,40`) y zona de exclusión alrededor de la cámara (`< 5,2 m`), el jugador (`< 3,0 m`) y el corredor frontal cámara-jugador: lluvia monzónica sedosa con puente, faroles de tormenta y barcas totalmente despejados. |

## Hallazgos resueltos en lanzamiento `v1.4.0` (Dirección Creativa · Época V + pulido Época IV)

| Prioridad | Área y módulo | Hallazgo detectado | Corrección verificada |
|---|---|---|---|
| Alta | Modales de pruebas · `chapters/cap-05-tren-amarillo/pruebas.js` | El botón inferior de `cap5_cine` sobrepasaba el viewport (`846 px > 800 px`) a `1280×800`. | Ritmo vertical compacto `#panel:has(.cap5-stage)` / `#trial:has(.cap5-stage)`, lienzo `max-height: 196 px` y cuadrícula de controles en 2 columnas (`>= 420 px`): `Cap5_Senales.png`, `Cap5_Cine.png` y `Cap5_Flores.png` 100 % sobre el pliegue con botones `>= 44×44 px`. |
| Media | Arco de entrada · `chapters/cap-05-tren-amarillo/escena.js` | Un cartel rectangular amarillo opaco bloqueaba la parte superior del cielo tropical en `Cap5_Estacion.png`. | Reemplazado por arco aéreo curvo de hierro y latón sobre pilares de cedro con faroles de estación: cielo de mediodía, tren amarillo y lluvia de flores 100 % despejados. |
| Pulido | Claustro de talleres · `chapters/cap-04-tiempo-detenido/escena.js` | Mejora escenográfica solicitada por Dirección Creativa en `Cap4_Talleres.png`. | Claustro colonial porticado con palmas, maceteros de terracota con trinitarias y bancas alrededor del patio de la fuente y el reloj. |
| Pulido | Peso offline · `build.cjs` | Mantener `Macondo.html` bajo el presupuesto blando de `36 MB` al sumar 5 épocas (90 GLB). | Empaquetado `gzip` + descompresión síncrona en navegador para `MODELOS`: `Macondo.html` baja a **`30,28 MB`** con 0 errores. |

## Hallazgos resueltos en lanzamiento `v1.2.0` (Auditoría de Dirección Creativa · Época III)

| Prioridad | Área y módulo | Hallazgo detectado | Corrección verificada |
|---|---|---|---|
| Alta | Letreros colgantes · `chapters/cap-03-vigilia-de-los-nombres/escena.js` | Los planos simples con `DoubleSide` reflejaban el texto en espejo al verse por el reverso en `Cap3_Etiquetas.png`. | Caras dobles `FrontSide` espalda con espalda (`±0,008 m`, reverso rotado `π` en Y con el mismo shader de viento): `PAN`, `CASA`, `POZO`, `AGUA`, `RÍO` y `SOMBRA` se leen al derecho por ambos lados. |
| Media-Alta | Composición central y horizonte · `chapters/cap-03-vigilia-de-los-nombres/escena.js` | El pozo central obstruía parcialmente la línea de vista hacia la Pizarra Mayor y el plano exterior marcaba un borde recto contra la niebla nocturna. | Medallón lunar tallado a ras del suelo (`<= 0,072 m`) con espejo de agua sin obstrucción visual + horizonte índigo nocturno unificado (`FogExp2` `#18263d`, suelo `240×240`, doble silueta de Sierra Nevada y 17 palmeras perimetrales), verificado en `Cap3_Vigilia.png`. |

## Hallazgos resueltos en lanzamiento `v1.1.0` (Auditoría de Dirección Creativa · Época II)

| Prioridad | Área y módulo | Hallazgo detectado | Corrección verificada |
|---|---|---|---|
| Media-Alta | Interior 3D Cap. 2 · `chapters/cap-02-caravana-del-hielo/encanto.js` | Una cornisa circular cerrada cruzaba el borde superior frente a la cámara en `Cap2_Gabinete.png`, tapando parcialmente los vitrales estrellados. | Se reemplazó el anillo completo por un arco abierto de 5 tramos (`5π/4`, despejando el hemisferio sur de cámara): bóveda estrellada, 3 ventanales ojivales y esfera armilar despejados al 100 % en `Cap2_Gabinete.png`. |
| Media | Modales de pruebas · `chapters/cap-02-caravana-del-hielo/pruebas.js` | En `1280×800`, los botones inferiores y la línea de estado quedaban recortados en `Cap2_Iman.png` y `Cap2_Hielo.png`. | Se compactó el ritmo vertical de `#panel:has(.cap2-stage)` / `#trial:has(.cap2-stage)` y la altura del lienzo (`~232–249 px`), manteniendo botones `>= 44×44 px` y `0` desbordamiento: las 3 pruebas (`Cap2_Iman.png`, `Cap2_Lupa.png`, `Cap2_Hielo.png`) caben íntegramente sobre el pliegue. |

## Telemetría WebGL 2 de referencia (`dist/` modular · `v1.0.0` / `v1.1.0`)

| Escena | `drawCalls` | `triangles` | Geometrías | Texturas |
|---|---:|---:|---:|---:|
| `Portada.png` (`1280×800`) | 73 | 1.249.654 | 25 | 6 |
| `Puente.png` (aldea completa) | 442 | 2.955.464 | 151 | 27 |
| `Plaza_Pulso.png` | 369 | 2.630.346 | 153 | 27 |
| `Mercado.png` | 350 | 2.906.098 | 155 | 27 |
| `Rio.png` (interior mágico) | 355 | 166.514 | 170 | 34 |
| `Horas.png` (interior mágico) | 362 | 145.366 | 184 | 34 |
| `Primavera.png` (interior mágico) | 475 | 219.042 | 196 | 34 |

## Hallazgos resueltos en lanzamiento `v1.0.0` (Auditoría Ciclo 4)

| Prioridad | Área y módulo | Hallazgo detectado | Corrección verificada |
|---|---|---|---|
| Alta | Modal Crónica · `game.js`, `menus.css` | Las tarjetas `<article class="epoch-card">` heredaban la regla `#panel article { width: min(61rem, 95vw) }`, provocando solapamiento y desbordamiento lateral. | Cambio a `<div class="epoch-card">` + selector estricto `#panel > article` y `min-width: 0`; verificado en `Cronica.png` y los 6 viewports de `menus.cjs`. |
| Alta | Retratos 3D · `retratos.cjs`, `modelos.js` | El frustum fijo recortaba el sombrero de *El remero*; el primer encuadre abierto sin tope lo encogía respecto al resto del reparto. | Lente ortográfico base homogéneo (`halfH = 0,256`) con techo acotado (`<= 0,312`) para sombreros anchos y ajuste vertical por `Box3`: los 8 rostros comparten escala y línea de ojos sin recortes. |
| Media | Telemetría WebGL · `postfx.js`, `qa_visual.cjs` | Leer `gl.info.render` tras `EffectComposer` reportaba `1` draw call y `2` triángulos del quad final de postproceso. | `postfx.js` captura `getLastSceneStats()` inmediatamente tras el `gl.render(scene, cam)` de escena 3D; `telemetry.json` registra ahora métricas reales. |
| Media | Higiene pública · `qa_visual.cjs`, `scripts/prepush_audit.mjs` | `qa_visual.cjs` contenía una ruta local de estación de trabajo y faltaba compuerta pre-push automática. | Ruta relativa `.qa_out` por defecto + `scripts/prepush_audit.mjs` con allowlist genérica de correos, validación de licencias y aislamiento del `.git` raíz. |

## Histórico de pulido artístico (Ciclos 1 → 3)
Se conservan intactas las mejoras de los ciclos previos: calibración HDR/bloom y silueta limpia de la Sierra Nevada (`game.js`, `postfx.js`), onda dorada concéntrica de **Llamar la memoria** (`Plaza_Pulso.png`), halos celestes y estela orgánica en canoa (`rio.js`), urnas de begonias íntegras con brote por `materialKind` (`encantos.js`), piso mínimo de luminosidad AO `>= 0,145` y separación madera/hierro en bancas (`modelos.js`), encaje vertical sin recorte en los tres finales (`menus.css`) y fusión del pergamino `#atlas` con `mix-blend-mode: multiply`.

## Galería de comprobación (`docs/capturas/`)

[Portada](docs/capturas/Portada.png) · [Móvil](docs/capturas/Portada-movil.png) · [Crónica](docs/capturas/Cronica.png) · [Puente](docs/capturas/Puente.png) · [Pulso](docs/capturas/Plaza_Pulso.png) · [Mercado](docs/capturas/Mercado.png) · [Lavanderas](docs/capturas/Lavanderas.png) · [Cuaderno](docs/capturas/Cuaderno.png) · [Mapa](docs/capturas/Mapa.png) · [Pausa](docs/capturas/Pausa.png) · [Casa del río](docs/capturas/Rio.png) · [Casa de las horas](docs/capturas/Horas.png) · [Casa de la primavera](docs/capturas/Primavera.png) · [La ciénaga](docs/capturas/Cienaga.png) · [Los relojes](docs/capturas/Relojes.png) · [El cielo sumergido](docs/capturas/Cielo_Sumergido.png) · [Patio](docs/capturas/Patio.png) · [Fin · Lluvia](docs/capturas/Fin_Lluvia.png) · [Fin · Río](docs/capturas/Fin_Rio.png) · [Fin · Memoria](docs/capturas/Fin_Memoria.png) · [Viajero](docs/capturas/Viajero.png) · [Elena](docs/capturas/Elena.png) · [Rostros](docs/capturas/Rostros.png) · [Época II · Feria](docs/capturas/Cap2_Feria.png) · [Época II · Imán](docs/capturas/Cap2_Iman.png) · [Época II · Lupa](docs/capturas/Cap2_Lupa.png) · [Época II · Hielo](docs/capturas/Cap2_Hielo.png) · [Época II · Gabinete](docs/capturas/Cap2_Gabinete.png) · [Época II · Final](docs/capturas/Cap2_Final.png) · [Época III · Vigilia](docs/capturas/Cap3_Vigilia.png) · [Época III · Etiquetas](docs/capturas/Cap3_Etiquetas.png) · [Época III · Botica](docs/capturas/Cap3_Botica.png) · [Época III · Sueño](docs/capturas/Cap3_Sueno.png) · [Época III · Archivo](docs/capturas/Cap3_Archivo.png) · [Época III · Final](docs/capturas/Cap3_Final.png) · [Época IV · Talleres](docs/capturas/Cap4_Talleres.png) · [Época IV · Peces](docs/capturas/Cap4_Peces.png) · [Época IV · Cartas](docs/capturas/Cap4_Cartas.png) · [Época IV · Reloj](docs/capturas/Cap4_Reloj.png) · [Época IV · Platería](docs/capturas/Cap4_Plateria.png) · [Época IV · Final](docs/capturas/Cap4_Final.png) · [Época V · Estación](docs/capturas/Cap5_Estacion.png) · [Época V · Señales](docs/capturas/Cap5_Senales.png) · [Época V · Cine](docs/capturas/Cap5_Cine.png) · [Época V · Flores](docs/capturas/Cap5_Flores.png) · [Época V · Cabina](docs/capturas/Cap5_Cabina.png) · [Época V · Final](docs/capturas/Cap5_Final.png) · [Época VI · Diluvio](docs/capturas/Cap6_Diluvio.png) · [Época VI · Diques](docs/capturas/Cap6_Diques.png) · [Época VI · Pergaminos](docs/capturas/Cap6_Pergaminos.png) · [Época VI · Viento](docs/capturas/Cap6_Viento.png) · [Época VI · Cuarto](docs/capturas/Cap6_Cuarto.png) · [Época VI · Gran Final](docs/capturas/Cap6_Final.png) · [Álbum de Estampas](docs/capturas/Album_Estampas.png) · [Modo Postal](docs/capturas/Modo_Postal.png)
