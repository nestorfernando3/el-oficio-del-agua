# Macondo · El oficio del agua (`v2.0.0` · Edición Completa de las 6 Épocas)

> **Juego narrativo 3D WebGL 2 de software libre** inspirado en el realismo mágico del Caribe colombiano. Explora a pie seis épocas completas de Macondo talladas en madera y acuarela cálida, reúne sonidos del agua, resuelve ocho encantos 3D, navega la ciénaga en canoa, colecciona 50 estampas descargables y captura postales en vivo.

### ▶ [Jugar ahora en el navegador (GitHub Pages)](https://nestorfernando3.github.io/el-oficio-del-agua/)

*También disponible para jugar 100% sin conexión descargando `Macondo.html` o el paquete ZIP desde [GitHub Releases](https://github.com/nestorfernando3/el-oficio-del-agua/releases).*

![Portada de Macondo · El oficio del agua](docs/capturas/Portada.png)

## Capturas del mundo

| Llegada por el puente | Pulso de la memoria | Galería 3D de habitantes |
|---|---|---|
| ![Puente](docs/capturas/Puente.png) | ![Pulso](docs/capturas/Plaza_Pulso.png) | ![Rostros](docs/capturas/Rostros.png) |

| Casa del río | La ciénaga en canoa | Crónica de épocas |
|---|---|---|
| ![Casa del río](docs/capturas/Rio.png) | ![La ciénaga](docs/capturas/Cienaga.png) | ![Crónica](docs/capturas/Cronica.png) |

| Época II · Feria de la caravana | Época II · Gabinete del Astrolabio | Época II · Mesa de los imanes |
|---|---|---|
| ![Feria de la caravana](docs/capturas/Cap2_Feria.png) | ![Gabinete del Astrolabio](docs/capturas/Cap2_Gabinete.png) | ![Mesa de los imanes](docs/capturas/Cap2_Iman.png) |

| Época III · Plaza de la Vigilia | Época III · Archivo de las Velas | Época III · Mesa de las etiquetas |
|---|---|---|
| ![Plaza de la Vigilia](docs/capturas/Cap3_Vigilia.png) | ![Archivo de las Velas](docs/capturas/Cap3_Archivo.png) | ![Mesa de las etiquetas](docs/capturas/Cap3_Etiquetas.png) |

| Época IV · Barrio de los talleres | Época IV · La Platería Secreta | Época IV · Forja de peces de oro |
|---|---|---|
| ![Barrio de los talleres](docs/capturas/Cap4_Talleres.png) | ![La Platería Secreta](docs/capturas/Cap4_Plateria.png) | ![Forja de peces de oro](docs/capturas/Cap4_Peces.png) |

| Época V · Estación del Tren Amarillo | Época V · Cabina del Cinematógrafo | Época V · Epílogo ferroviario |
|---|---|---|
| ![Estación del Tren Amarillo](docs/capturas/Cap5_Estacion.png) | ![Cabina del Cinematógrafo](docs/capturas/Cap5_Cabina.png) | ![Epílogo ferroviario](docs/capturas/Cap5_Final.png) |

| Época VI · Aldea bajo el diluvio | Época VI · Cuarto de los Pergaminos | Época VI · Gran Epílogo de la Saga |
|---|---|---|
| ![Aldea bajo el diluvio](docs/capturas/Cap6_Diluvio.png) | ![Cuarto de los Pergaminos](docs/capturas/Cap6_Cuarto.png) | ![Gran Epílogo de la Saga](docs/capturas/Cap6_Final.png) |

| Álbum de 50 Estampas (`v2.0.0`) | Modo Postal en vivo (`P`) | 18 Rostros 3D interactivos (`6×3`) |
|---|---|---|
| ![Álbum de Estampas](docs/capturas/Album_Estampas.png) | ![Modo Postal](docs/capturas/Modo_Postal.png) | ![Rostros de Macondo](docs/capturas/Rostros.png) |

## Características principales (`v2.0.0` · Ola Maestra)
- **Motor WebGL 2 optimizado con LOD espacial (`perf_lod.js`):** **99 modelos GLB** procedurales con oclusión ambiental en vértices (AO), **18 personajes 3D articulados** (galería interactiva `1 / 18`..`18 / 18` con carga perezosa por época), mapas PBR sin costuras, sombreado de viento en GPU, reflejos y cáusticas en el río, mapeo tonal ACES y resplandor selectivo (conmutable entre calidad **Alta** y **Estándar**). Reducción de **`-70 %` a `-76 %`** de triángulos en la aldea preservando el 100 % del detalle cercano.
- **Álbum de Estampas y Modo Postal (`P`):** colección filtrable de **50 ilustraciones WebP originales** con descarga en postal PNG `1200×800`, visor fotográfico **Modo Postal** con captura WebGL en vivo y transición poética de `1,2 s` entre épocas con continuidad directa en los epílogos.
- **Banda sonora y audio espacial:** **9 pistas caribeñas originales** en bucle con paisajes sonoros espaciales y **reverberación procedural `ConvolverNode`** que envuelve automáticamente los 8 encantos interiores y el Patio de las Mareas.
- **Accesibilidad y móvil:** controles táctiles adaptativos, objetivos `>= 44×44 px`, botón de cierre `#close` siempre visible (`sticky`), trampa de foco en diálogos, soporte para `prefers-reduced-motion` y verificación en 6 resoluciones (`320×568` hasta `1440×900`).
- **Build Dual:** versión modular ligera (`1,61 MB` inicial + 6 chunks de época `2,18–11,20 MB`) para GitHub Pages y archivo autónomo `Macondo.html` (`33,08 MB` con `gzip` integrado) para jugar 100 % sin conexión.

## Rendimiento WebGL 2 (`v1.5.0` → `v2.0.0`)
| Escena (`1280×800`, `dist/` modular) | `v1.5.0` | `v2.0.0` | Mejora |
|---|---:|---:|---:|
| Aldea / Puente (`Puente.png`) | 2.955.464 tris | **887.595 tris** | **-70,0 %** |
| Plaza · Pulso (`Plaza_Pulso.png`) | 2.630.346 tris | **724.874 tris** | **-72,4 %** |
| Orilla · Lavanderas (`Lavanderas.png`) | 1.933.942 tris | **456.921 tris** | **-76,4 %** |
| Mercado (`Mercado.png`) | 2.906.098 tris | **857.827 tris** | **-70,5 %** |

## Controles esenciales
| Acción | Control |
|---|---|
| Caminar y correr | `WASD` o flechas · `Mayús` para correr |
| Girar cámara y zoom | Arrastrar ratón o `Q` / `F` · Rueda · `R` al norte |
| Interactuar / Entrar | `E` o botón en pantalla |
| Llamar la memoria | `Espacio` o `V` |
| Modo Postal (captura PNG en vivo) | `P` (`Esc` para salir) |
| Cuaderno / Mapa / Rastro | `J` · `M` · `G` |
| Pausa / Salir | `Esc` |

Guía completa de juego en [Jugar.md](Jugar.md), dirección artística en [Direccion.md](Direccion.md) y reporte de calidad en [Auditoria.md](Auditoria.md).

## Hoja de ruta · Crónica por Épocas
Consulta [ROADMAP.md](ROADMAP.md) para el seguimiento detallado de la saga de 6 épocas:
1. **Época I — La aldea del agua** (`v1.0.0`, jugable)
2. **Época II — La caravana del hielo y el imán** (`v1.1.0`, jugable)
3. **Época III — La vigilia de los nombres** (`v1.2.0`, jugable)
4. **Época IV — El tiempo detenido y los talleres** (`v1.3.0`, jugable)
5. **Época V — El tren amarillo y el salitre** (`v1.4.0`, jugable)
6. **Época VI — El diluvio y los pergaminos** (`v1.5.0`, jugable · **Saga completa 6/6**)
7. **Ola Maestra — Edición Completa** (`v2.0.0`, publicada · LOD espacial `-70 %`, reverberación `ConvolverNode`, Álbum de 50 Estampas, Modo Postal `P` y 18 Rostros 3D interactivos)

## Compilar y verificar localmente
Requiere Node.js 20+.

```bash
npm ci
npm run build        # Genera dist/ (modular web) y Macondo.html (offline)
npm run build:pages  # Genera solo dist/ para despliegue estático
npm test             # Suites funcionales base en Playwright
npm run qa           # Batería completa en paralelo (offline + dist/ modular + telemetría)
```

## Licencias y créditos
- **Código fuente:** [GNU GPL-3.0-or-later](LICENSE).
- **Narrativa, modelos 3D, estampas WebP y música originales:** [CC BY-SA 4.0](LICENSE-ASSETS).
- **Atribuciones de terceros:** ver [CREDITS.md](CREDITS.md).
