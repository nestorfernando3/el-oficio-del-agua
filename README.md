# Macondo · El oficio del agua

> **Juego narrativo 3D WebGL 2 de software libre** inspirado en el realismo mágico del Caribe colombiano. Explora a pie una aldea ribereña tallada en madera y acuarela cálida, reúne cinco sonidos del agua, resuelve casas encantadas, navega la ciénaga en canoa y recorre la **Crónica por Épocas**.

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

## Características principales
- **Motor WebGL 2 en Three.js** con **99 modelos GLB** procedurales con oclusión ambiental en vértices (AO), **18 personajes 3D articulados**, mapas PBR sin costuras, sombreado de viento en GPU, reflejos y cáusticas en el río, mapeo tonal ACES y resplandor selectivo (conmutable entre calidad **Alta** y **Estándar**).
- **Suite ilustrada y banda sonora original:** **50 ilustraciones WebP**, mapas cartográficos interactivos para cada una de las 6 épocas y **9 pistas caribeñas** en bucle con paisaje sonoro espacial.
- **Accesibilidad y móvil:** controles táctiles adaptativos, objetivos `>= 44×44 px`, trampa de foco en diálogos, soporte para `prefers-reduced-motion` y verificación en 6 resoluciones (`320×568` hasta `1440×900`).
- **Build Dual:** versión modular ligera (`< 2 MB` inicial + carga por capítulo) para web y archivo autónomo `Macondo.html` para uso sin conexión.

## Controles esenciales
| Acción | Control |
|---|---|
| Caminar y correr | `WASD` o flechas · `Mayús` para correr |
| Girar cámara y zoom | Arrastrar ratón o `Q` / `F` · Rueda · `R` al norte |
| Interactuar / Entrar | `E` o botón en pantalla |
| Llamar la memoria | `Espacio` o `V` |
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
