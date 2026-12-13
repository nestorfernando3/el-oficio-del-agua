# Macondo · Auditoría integral de calidad, arte e interfaz

12 de diciembre de 2026 · El oficio del agua (`v1.3.0` · Épocas I–IV) · Revisión visual, funcional, de accesibilidad, build dual y telemetría WebGL 2

**Resultado favorable (`13/13` suites en verde, `0` errores).** El proyecto compila en **Build Dual** desde `node build.cjs`:
- **Build modular web (`dist/` para GitHub Pages):** núcleo inicial de **`1,29 MB`** (`< 2,00 MB`), chunks `cap-01` **`11,20 MB`**, `cap-02` **`3,07 MB`**, `cap-03` **`2,18 MB`**, `cap-04` **`2,46 MB`** (todos `<= 15,00 MB`), `domContentLoaded` `69 ms`, primer frame WebGL `1087 ms`.
- **Build autónomo offline (`Macondo.html`):** **`34,88 MB`** sin conexión (límite blando `36 MB` / duro `45 MB`), integrando **81 modelos GLB** con AO horneado (incluidos 14 personajes 3D articulados), 25 texturas base y PBR, **38 ilustraciones originales WebP** y **7 pistas MP3** con audio espacial.

## Resumen de verificación técnica (`npm run qa`)

| Comprobación | Comando | Resultado | Alcance verificado |
|---|---|---|---|
| Empaquetado dual | `node build.cjs` | **OK** (`1,29 MB` core · `11,20` / `3,07` / `2,18` / `2,46 MB` chunks · `34,88 MB` offline) | 81 GLB · 25 ASSETS (base + 2 texturas + 16 PBR) · 38 ART WebP · 7 AUDIO MP3. |
| Campaña completa (Época I) | `node verify.cjs` | **OK** (`0` errores) | 5 sonidos, 4 afueras, cruces laterales del mapa (`#111d29`), 3 encantos, 3 tramos de canoa (`8/8`), Acto III, 3 finales y reinicio. |
| Campaña Época II | `node tests/verify_cap_02.cjs` | **OK** (`0` errores) | Feria crepuscular, 3 pruebas táctiles, **El Gabinete del Astrolabio**, Epílogo, aislamiento `macondo-cronica-v1` y retorno a Época I. |
| Campaña Época III | `node tests/verify_cap_03.cjs` | **OK** (`0` errores) | Aldea nocturna de la vigilia, 3 pruebas táctiles, **El Archivo de las Velas**, Epílogo, aislamiento `macondo-cronica-v1` y retorno a Época I. |
| Campaña Época IV | `node tests/verify_cap_04.cjs` | **OK** (`0` errores) | Barrio artesanal ámbar-sepia, 3 pruebas táctiles (Forja de peces de oro, Cartas sin fecha, Reloj detenido), **La Platería Secreta del Patio** (17 peces en órbita), Epílogo, aislamiento `macondo-cronica-v1` (cero mutación de `macondo-campana-2`) y retorno a Época I. |
| Interiores mágicos | `node interiores.cjs` | **OK** (`0` errores) | Casa del río, Casa de las horas y Casa de la primavera + persistencia `macondo-magic`. |
| Práctica, derrota y móvil | `node test.cjs` / `node live.cjs` | **OK** (`0` errores) | Pausa congelada, derrota, fácil, práctica sin alterar campaña y recorrido táctil. |
| Galería y retratos 3D | `node reparto.cjs` / `node retratos.cjs` | **OK** (`0` errores) | 14 personajes intactos en cuadrícula `7×2` (Épocas I–IV, incluidos `coronel` y `soledad`, `materialKind` 4 `Ojo` y 5 `Pestaña`) y encuadre dinámico armónico en `docs/capturas/Rostros.png`. |
| Menús y accesibilidad | `node menus.cjs` | **OK** (`6/6` pantallas) | `1440×900`, `1024×768`, `768×1024`, `844×390`, `390×844` y `320×568` (incluyendo modal **Crónica de Macondo**): `0` desbordamientos, botones `>= 44×44 px`, trampa de foco y `aria-pressed`. |
| Inspección visual offline | `OUT_DIR=.qa_out/offline node qa_visual.cjs` | **OK** (`22/22` capturas) | `0` `pageerror`, `0` `console.error`, `0` errores WebGL, 7 MP3 válidos, `#111d29`, pulso `Espacio`, calidad Alta/Estándar y Crónica de 6 épocas. |
| Inspección visual modular (`dist/`) | `TARGET_URL=... node qa_visual.cjs` | **OK** (`22/22` capturas) | Carga HTTP modular sin pantallazo blanco, presupuestos `< 2 MB` núcleo / `<= 15 MB` capítulo, telemetría real de `drawCalls` y `triangles`. |

## Auditoría de lanzamiento `v1.3.0` (Dirección Creativa · Época IV)
- **Reglas preventivas A, B y C aprobadas al primer pase (`0` defectos Alta/Media):** cámara interior 3D 100 % despejada en **La Platería Secreta del Patio** (`Cap4_Plateria.png`), las 3 pruebas táctiles (`Cap4_Peces.png`, `Cap4_Cartas.png`, `Cap4_Reloj.png`) encajadas sobre el pliegue en `1280×800` con botones `>= 44×44 px`, cero texto invertido en escena y fusión continua de niebla ámbar-sepia hacia la Sierra (`Cap4_Talleres.png`).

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

[Portada](docs/capturas/Portada.png) · [Móvil](docs/capturas/Portada-movil.png) · [Crónica](docs/capturas/Cronica.png) · [Puente](docs/capturas/Puente.png) · [Pulso](docs/capturas/Plaza_Pulso.png) · [Mercado](docs/capturas/Mercado.png) · [Lavanderas](docs/capturas/Lavanderas.png) · [Cuaderno](docs/capturas/Cuaderno.png) · [Mapa](docs/capturas/Mapa.png) · [Pausa](docs/capturas/Pausa.png) · [Casa del río](docs/capturas/Rio.png) · [Casa de las horas](docs/capturas/Horas.png) · [Casa de la primavera](docs/capturas/Primavera.png) · [La ciénaga](docs/capturas/Cienaga.png) · [Los relojes](docs/capturas/Relojes.png) · [El cielo sumergido](docs/capturas/Cielo_Sumergido.png) · [Patio](docs/capturas/Patio.png) · [Fin · Lluvia](docs/capturas/Fin_Lluvia.png) · [Fin · Río](docs/capturas/Fin_Rio.png) · [Fin · Memoria](docs/capturas/Fin_Memoria.png) · [Viajero](docs/capturas/Viajero.png) · [Elena](docs/capturas/Elena.png) · [Rostros](docs/capturas/Rostros.png) · [Época II · Feria](docs/capturas/Cap2_Feria.png) · [Época II · Imán](docs/capturas/Cap2_Iman.png) · [Época II · Lupa](docs/capturas/Cap2_Lupa.png) · [Época II · Hielo](docs/capturas/Cap2_Hielo.png) · [Época II · Gabinete](docs/capturas/Cap2_Gabinete.png) · [Época II · Final](docs/capturas/Cap2_Final.png) · [Época III · Vigilia](docs/capturas/Cap3_Vigilia.png) · [Época III · Etiquetas](docs/capturas/Cap3_Etiquetas.png) · [Época III · Botica](docs/capturas/Cap3_Botica.png) · [Época III · Sueño](docs/capturas/Cap3_Sueno.png) · [Época III · Archivo](docs/capturas/Cap3_Archivo.png) · [Época III · Final](docs/capturas/Cap3_Final.png) · [Época IV · Talleres](docs/capturas/Cap4_Talleres.png) · [Época IV · Peces](docs/capturas/Cap4_Peces.png) · [Época IV · Cartas](docs/capturas/Cap4_Cartas.png) · [Época IV · Reloj](docs/capturas/Cap4_Reloj.png) · [Época IV · Platería](docs/capturas/Cap4_Plateria.png) · [Época IV · Final](docs/capturas/Cap4_Final.png)
