# Hoja de ruta · Crónica por Épocas (`Macondo · El oficio del agua`)

Saga acumulativa de 6 épocas en homenaje de software libre al realismo mágico caribeño. Cada capítulo se integra manteniendo 100% jugables y compatibles las épocas anteriores.

| Orden | `slug` | Título | Eje temático de homenaje | Estado | Tag | Peso chunk | Último QA |
|---|---|---|---|---|---|---|---|
| 1 | `cap-01-aldea-del-agua` | La aldea del agua | Las veinte casas, 5 sonidos, 3 encantos, 4 afueras, ciénaga y Patio de las mareas | `done` | `v1.0.0` (`36dd14b`) | `11,20 MB` | `2026-12-12` |
| 2 | `cap-02-caravana-del-hielo` | La caravana del hielo y el imán | Feria de viajeros, taller alquímico, imanes, lupa solar y astrolabio | `done` | `v1.1.0` | `3,07 MB` | `2026-12-12` |
| 3 | `cap-03-vigilia-de-los-nombres` | La vigilia de los nombres | La peste del insomnio y los letreros colgantes para no olvidar el nombre de las cosas | `done` | `v1.2.0` | `2,18 MB` | `2026-12-12` |
| 4 | `cap-04-tiempo-detenido` | El tiempo detenido y los talleres | Ecos de guerras civiles, casa ampliada, platería secreta y reloj parado | `done` | `v1.3.0` | `2,46 MB` | `2026-12-12` |
| 5 | `cap-05-tren-amarillo` | El tren amarillo y el salitre | Estación periférica, lluvia de flores amarillas, feria/cine y choque de mundos | `done` | `v1.4.0` | `2,28 MB` | `2026-12-12` |
| 6 | `cap-06-diluvio-y-pergaminos` | El diluvio y los pergaminos | Cuatro años de lluvia, viento final y lectura del manuscrito que cierra el círculo | `done` | `v1.5.0` | `2,37 MB` | `2026-12-12` |

## Hito de cierre · Ola Maestra (`v2.0.0` · `done` · `2026-12-13`)
- **Rendimiento 3D (`perf_lod.js`, `habitantes.js`):** particionado espacial `InstancedMesh` + LOD de transeúntes lejanos (`-70,0 %` a `-76,4 %` de triángulos en la aldea; `Puente.png` `2,95M -> 887k` tris).
- **Audio espacial (`audio.js`):** reverberación procedural `ConvolverNode` automática en los 8 encantos interiores (`0,36`) y el Patio de las Mareas (`0,22`).
- **Colección y experiencia (`album_postal.js`, `modelos.js`, `menus.css`):** **Álbum de Estampas** (50 láminas + descarga PNG `1200×800`), **Modo Postal (`P`)**, telón poético `1,2 s` + continuidad directa entre épocas I–VI y galería interactiva de los **18 Rostros de Macondo** con carga diferida por capítulo (`16/16` suites QA en verde).
