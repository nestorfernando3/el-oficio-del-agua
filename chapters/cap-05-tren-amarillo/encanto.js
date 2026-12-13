// Encanto 3D · Capítulo 5 (Época V): La Cabina del Cinematógrafo.
// Sala interior de madera torneada y terciopelo carmesí (cero reutilización del Cap. 1):
// suelo procedural Art-Déco de taracea de madera y latón, cortinajes carmesí plisados,
// pantalla plateada con montaje dorado animado, cono de proyección volumétrico y
// 3 pedestales ópticos caminables (Lente del Río, Carrete de las Flores, Obturador del Tren).
// Código original bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

import * as T from 'three'
import { bloom } from '../../encantos.js'

const { sin, cos, atan2, hypot, max, min, abs, PI: pi } = Math

const HALF_W = 6.9
const HALF_D = 6.1
const WALK_W = 6.15
const WALK_D = 5.35
const WALL_H = 8.4
const SCREEN_TARGET = new T.Vector3(0, 2.35, -5.72)

const PEDESTAL_SPECS = [
  {
    id: 'rio',
    name: 'Lente del Río',
    x: -3.7,
    z: 1.5,
    initStep: 6,
    accent: 0x6ce8f5,
  },
  {
    id: 'flores',
    name: 'Carrete de las Flores',
    x: 0.0,
    z: -1.4,
    initStep: 5,
    accent: 0xffd94a,
  },
  {
    id: 'tren',
    name: 'Obturador del Tren',
    x: 3.7,
    z: 1.5,
    initStep: 7,
    accent: 0xff9a44,
  },
]

const INTERIOR_MOOD = {
  bloom: 0.46,
  threshold: 0.86,
  exposure: 1.05,
  vignette: 0.3,
  warmth: 0.14,
}

const CAP5_EXTERIOR_MOOD = {
  bloom: 0.3,
  threshold: 0.98,
  exposure: 1.03,
  vignette: 0.14,
  warmth: 0.12,
}

// Textura procedural Art-Déco de parqué en espiga de cedro y caoba con incrustaciones de latón dorado.
function createArtDecoFloorTextures(roomW, roomD) {
  const size = 1024
  const colorCv = document.createElement('canvas')
  colorCv.width = colorCv.height = size
  const c = colorCv.getContext('2d')

  const roughSize = 512
  const roughCv = document.createElement('canvas')
  roughCv.width = roughCv.height = roughSize
  const rc = roughCv.getContext('2d')

  // Base de caoba cálida encerada
  const baseGrad = c.createRadialGradient(size / 2, size * 0.42, 40, size / 2, size / 2, size * 0.68)
  baseGrad.addColorStop(0, '#5a311e')
  baseGrad.addColorStop(0.58, '#412115')
  baseGrad.addColorStop(1, '#27130c')
  c.fillStyle = baseGrad
  c.fillRect(0, 0, size, size)

  rc.fillStyle = '#9e9e9e'
  rc.fillRect(0, 0, roughSize, roughSize)

  // Duelas en espiga (herringbone parquet)
  const plankW = 32
  const plankH = 96
  for (let row = -2; row < size / plankW + 2; row++) {
    for (let col = -2; col < size / plankW + 2; col++) {
      const px = col * plankW
      const py = row * plankW
      const diag = (row + col) % 2 === 0
      const tone = ((row * 29 + col * 17) % 15) - 7
      c.save()
      c.translate(px, py)
      c.rotate(diag ? pi / 4 : -pi / 4)
      c.fillStyle = `rgb(${78 + tone}, ${42 + Math.floor(tone * 0.6)}, ${25 + Math.floor(tone * 0.4)})`
      c.fillRect(-plankW / 2, -plankH / 2, plankW - 2, plankH - 2)
      c.strokeStyle = 'rgba(20, 9, 5, 0.35)'
      c.lineWidth = 1.2
      c.strokeRect(-plankW / 2, -plankH / 2, plankW - 2, plankH - 2)
      c.restore()
    }
  }

  // Ayudantes para incrustación de latón (color + baja rugosidad especular)
  const strokeBrass = (fn, w, col = '#e3b04b') => {
    c.save()
    c.strokeStyle = col
    c.lineWidth = w
    fn(c, 1)
    c.stroke()
    c.restore()

    rc.save()
    rc.strokeStyle = '#323232'
    rc.lineWidth = max(1.5, w * 0.6)
    fn(rc, 0.5)
    rc.stroke()
    rc.restore()
  }

  const fillBrass = (fn, col = '#e9bc58') => {
    c.save()
    c.fillStyle = col
    fn(c, 1)
    c.fill()
    c.restore()

    rc.save()
    rc.fillStyle = '#2d2d2d'
    fn(rc, 0.5)
    rc.fill()
    rc.restore()
  }

  // Marco perimetral Art-Déco en latón doble con esquinas escalonadas
  strokeBrass((ctx, sc) => ctx.strokeRect(46 * sc, 46 * sc, (size - 92) * sc, (size - 92) * sc), 7, '#edc05e')
  strokeBrass((ctx, sc) => ctx.strokeRect(66 * sc, 66 * sc, (size - 132) * sc, (size - 132) * sc), 3.5, '#c98f32')

  // Abanicos Art-Déco dorados en las cuatro esquinas
  const corners = [
    [66, 66, 0],
    [size - 66, 66, pi / 2],
    [size - 66, size - 66, pi],
    [66, size - 66, -pi / 2],
  ]
  for (const [cx, cy, rot] of corners) {
    for (let k = 1; k <= 4; k++) {
      strokeBrass(
        (ctx, sc) => {
          ctx.beginPath()
          ctx.arc(cx * sc, cy * sc, k * 24 * sc, rot, rot + pi / 2)
        },
        2.6,
        k % 2 === 0 ? '#f4cd72' : '#c99034',
      )
    }
    for (let r = 1; r <= 5; r++) {
      const a = rot + (r / 6) * (pi / 2)
      strokeBrass(
        (ctx, sc) => {
          ctx.beginPath()
          ctx.moveTo(cx * sc, cy * sc)
          ctx.lineTo((cx + cos(a) * 102) * sc, (cy + sin(a) * 102) * sc)
        },
        2.0,
        '#d9a23f',
      )
    }
  }

  // Alfombra central de terciopelo carmesí guiando hacia la pantalla plateada
  const carpetX = size * 0.34
  const carpetW = size * 0.32
  c.fillStyle = '#68141c'
  c.fillRect(carpetX, 72, carpetW, size - 144)
  strokeBrass(
    (ctx, sc) => ctx.strokeRect(carpetX * sc, 72 * sc, carpetW * sc, (size - 144) * sc),
    5.5,
    '#f2c866',
  )
  strokeBrass(
    (ctx, sc) => ctx.strokeRect((carpetX + 14) * sc, 86 * sc, (carpetW - 28) * sc, (size - 172) * sc),
    2.5,
    '#c68c2e',
  )

  // Líneas ópticas incrustadas en latón desde cada pedestal hacia el centro de la pantalla
  const mapX = (wx) => ((wx / roomW) + 0.5) * size
  const mapZ = (wz) => ((wz / roomD) + 0.5) * size
  const sx = mapX(0)
  const sy = mapZ(-5.45)

  for (const spec of PEDESTAL_SPECS) {
    const px = mapX(spec.x)
    const py = mapZ(spec.z)
    strokeBrass(
      (ctx, sc) => {
        ctx.beginPath()
        ctx.moveTo(px * sc, py * sc)
        ctx.lineTo(sx * sc, sy * sc)
      },
      5,
      '#f5cf74',
    )
    // Medallón y 8 marcas de 45° bajo cada pedestal óptico
    c.fillStyle = '#29120e'
    c.beginPath()
    c.arc(px, py, 44, 0, pi * 2)
    c.fill()
    strokeBrass(
      (ctx, sc) => {
        ctx.beginPath()
        ctx.arc(px * sc, py * sc, 48 * sc, 0, pi * 2)
      },
      4.5,
      '#f2c868',
    )
    for (let s = 0; s < 8; s++) {
      const ta = (s * pi) / 4
      fillBrass(
        (ctx, sc) => {
          ctx.beginPath()
          ctx.arc((px + cos(ta) * 38) * sc, (py + sin(ta) * 38) * sc, 3.6 * sc, 0, pi * 2)
        },
        '#ffe08a',
      )
    }
  }

  const colorTex = new T.CanvasTexture(colorCv)
  colorTex.colorSpace = T.SRGBColorSpace
  colorTex.anisotropy = 4
  const roughTex = new T.CanvasTexture(roughCv)
  roughTex.anisotropy = 4
  return { colorTex, roughTex }
}

// Textura procedural de zócalo de cedro torneado + paneles Art-Déco de terciopelo carmesí.
function createCinemaWallTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')

  // Parte superior: terciopelo carmesí profundo con pliegues verticales
  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#3a0a10')
  g.addColorStop(0.55, '#591119')
  g.addColorStop(0.74, '#470d14')
  g.addColorStop(1, '#26120c')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)

  for (let x = 0; x < 512; x += 16) {
    const shade = sin((x / 512) * pi * 16) * 14
    c.fillStyle = `rgba(${95 + shade}, ${16 + Math.floor(shade * 0.2)}, ${24 + Math.floor(shade * 0.25)}, 0.45)`
    c.fillRect(x, 42, 10, 326)
  }

  // Friso superior Art-Déco en latón dorado
  c.fillStyle = '#d9a441'
  c.fillRect(0, 18, 512, 6)
  c.fillRect(0, 44, 512, 4)
  for (let x = 32; x < 512; x += 64) {
    c.strokeStyle = '#f5d07a'
    c.lineWidth = 2.4
    c.beginPath()
    c.arc(x, 44, 18, pi, pi * 2)
    c.stroke()
  }

  // Zócalo inferior de madera de cedro panelado
  const dadoY = 368
  c.fillStyle = '#d8a23d'
  c.fillRect(0, dadoY - 6, 512, 6)
  c.fillStyle = '#3d2014'
  c.fillRect(0, dadoY, 512, 512 - dadoY)
  for (let x = 16; x < 512; x += 128) {
    c.strokeStyle = '#6e3d24'
    c.lineWidth = 4
    c.strokeRect(x, dadoY + 14, 96, 112)
    c.strokeStyle = '#c48d34'
    c.lineWidth = 1.6
    c.strokeRect(x + 8, dadoY + 22, 80, 96)
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

// Shader de pantalla plateada: pasa de cuadro sepia parpadeante a montaje dorado luminoso al resolver.
function createSilverScreenShader() {
  return new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAligned: { value: 0 },
      uSolved: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uAligned;
      uniform float uSolved;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec2 uv = vUv;
        vec2 p = (uv - 0.5) * vec2(2.0, 1.15);
        float r = length(p);

        // Parpadeo clásico de cine mudo de manivela + grano fino
        float flicker = 0.90 + 0.10 * sin(uTime * 19.0) * cos(uTime * 7.3);
        float grain = (hash(floor(uv * 240.0) + floor(uTime * 14.0)) - 0.5) * 0.08;
        float scratch = smoothstep(0.992, 0.999, hash(vec2(floor(uv.x * 180.0), floor(uTime * 8.0)))) * 0.25;

        // Fondo base plateado-sepia antes de alinear
        vec3 silverBase = mix(vec3(0.42, 0.37, 0.30), vec3(0.76, 0.68, 0.54), smoothstep(1.2, 0.1, r));

        // 3 capas de montaje que despiertan con cada pedestal alineado:
        // 1) Ondas turquesa del río de Macondo
        float river = 0.5 + 0.5 * sin(uv.x * 16.0 - uTime * 2.1 + sin(uv.y * 9.0) * 1.3);
        float riverBand = smoothstep(0.52, 0.16, uv.y) * smoothstep(0.0, 0.18, uv.y);

        // 2) Ruedas y horizonte dorado del tren amarillo
        float horizon = smoothstep(0.025, 0.0, abs(uv.y - 0.44)) * 0.9;
        float sunGlow = exp(-pow(length(uv - vec2(0.5, 0.62)) * 3.6, 2.0));

        // 3) Pétalos amarillos flotando en diagonal sobre el cuadro
        vec2 fGrid = uv * vec2(14.0, 8.0) + vec2(uTime * 0.45, uTime * 0.85);
        vec2 fCell = fract(fGrid) - 0.5;
        float fSeed = hash(floor(fGrid));
        float petal = smoothstep(0.24, 0.06, length(fCell)) * step(0.62, fSeed);

        // Marco de película con perforaciones laterales sutiles al resolver
        float sprocket = step(0.93, abs(uv.x - 0.5) * 2.0) * step(0.5, fract(uv.y * 10.0 + uTime * 1.4));

        float energy = clamp(uAligned / 3.0, 0.0, 1.0);
        vec3 montage = mix(vec3(0.14, 0.44, 0.54), vec3(1.0, 0.80, 0.30), smoothstep(0.28, 0.72, uv.y));
        montage += vec3(0.32, 0.88, 0.95) * river * riverBand * 0.45;
        montage += vec3(1.0, 0.92, 0.62) * (sunGlow * 0.85 + horizon * 0.65);
        montage += vec3(1.0, 0.90, 0.32) * petal * (0.55 + uSolved * 0.65);

        // Círculo óptico central de enfoque Art-Déco
        float focusRing = exp(-pow((r - (0.52 - energy * 0.12)) * 22.0, 2.0)) * (0.42 + uSolved * 0.35);

        vec3 col = mix(silverBase, montage, 0.22 + energy * 0.52 + uSolved * 0.26);
        col += vec3(1.0, 0.88, 0.50) * focusRing;
        col = mix(col, vec3(0.08, 0.04, 0.03), sprocket * 0.75);
        col = col * flicker + grain + scratch * (1.0 - uSolved * 0.65);

        // Viñeta cálida de lente cinematográfica
        float vig = smoothstep(1.38, 0.35, r);
        col *= (0.58 + 0.42 * vig);
        col *= (0.78 + energy * 0.28 + uSolved * 0.32);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
}

// Shader de haz óptico volumétrico emitido por cada pedestal hacia la pantalla plateada.
function createOpticalBeamShader(accentHex) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uAligned: { value: 0 },
      uBaseColor: { value: new T.Color(accentHex) },
      uLockColor: { value: new T.Color(0xffe680) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uAligned;
      uniform vec3 uBaseColor;
      uniform vec3 uLockColor;

      void main() {
        float fresnel = pow(abs(dot(vNormalV, vViewDir)), 1.2);
        float nearFade = smoothstep(0.0, 0.08, vUv.y);
        float farFade = mix(smoothstep(1.0, 0.16, vUv.y), smoothstep(1.0, 0.85, vUv.y) * 0.55 + 0.45, uAligned);
        float travel = 0.80 + 0.20 * sin(vUv.y * 24.0 - uTime * (4.5 + uAligned * 3.5));
        float flick = 0.90 + 0.10 * sin(uTime * 16.0);

        vec3 col = mix(uBaseColor, uLockColor, uAligned * 0.72);
        float alpha = fresnel * nearFade * farFade * travel * flick * mix(0.26, 0.52, uAligned);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * (1.15 + uAligned * 0.42), alpha);
      }
    `,
  })
}

function createShockwaveRingShader(colorHex) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uProgress: { value: 1 },
      uColor: { value: new T.Color(colorHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uProgress;
      uniform vec3 uColor;
      void main() {
        float r = length(vUv * 2.0 - 1.0);
        float ring = exp(-pow((r - uProgress) * 14.0, 2.0)) * smoothstep(1.0, 0.72, r);
        float fade = (1.0 - uProgress) * (1.0 - uProgress);
        float a = ring * fade * 0.85;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * 1.35, a);
      }
    `,
  })
}

export function createCinemaBooth({
  scene,
  cam,
  player,
  contact,
  post,
  prop,
  hasModel,
  envMap,
  say,
  tone,
  sfx,
  onSolved,
} = {}) {
  const ownedGeos = new Set()
  const ownedMats = new Set()
  const ownedTexs = new Set()

  const trackGeo = (g) => {
    if (g) ownedGeos.add(g)
    return g
  }
  const trackMat = (m) => {
    if (m) ownedMats.add(m)
    return m
  }
  const trackTex = (tx) => {
    if (tx) ownedTexs.add(tx)
    return tx
  }

  const addHalo = (parent, x, y, z, colorHex, size, opacity = 0.58) => {
    const mat = trackMat(
      new T.SpriteMaterial({
        map: bloom,
        color: colorHex,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity,
      }),
    )
    const sp = new T.Sprite(mat)
    sp.position.set(x, y, z)
    sp.scale.setScalar(size)
    parent.add(sp)
    return sp
  }

  const roomScene = new T.Scene()
  roomScene.background = new T.Color(0x16090c)
  roomScene.fog = new T.FogExp2(0x1a0b0e, 0.022)
  if (envMap || scene?.environment) {
    roomScene.environment = envMap || scene.environment
  }

  // Luces teatrales calibradas para terciopelo carmesí, madera cálida y latón
  const roomHemi = new T.HemisphereLight(0xffd49e, 0x301418, 0.74)
  const keyLight = new T.DirectionalLight(0xffcf88, 1.05)
  keyLight.position.set(-4.2, 8.2, 4.6)
  const screenLight = new T.PointLight(0xffd67a, 2.2, 16, 1.5)
  screenLight.position.set(0, 2.5, -4.4)
  const boothLight = new T.PointLight(0xffb552, 1.6, 14, 1.6)
  boothLight.position.set(0, 4.1, 4.2)
  roomScene.add(roomHemi, keyLight, screenLight, boothLight)

  // Materiales PBR compartidos de la sala
  const cedarMat = trackMat(new T.MeshStandardMaterial({ color: 0x5c2e1c, roughness: 0.72, metalness: 0.06 }))
  const darkWoodMat = trackMat(new T.MeshStandardMaterial({ color: 0x2f160e, roughness: 0.78, metalness: 0.08 }))
  const velvetMat = trackMat(
    new T.MeshStandardMaterial({ color: 0x7c141d, roughness: 0.9, metalness: 0.04, side: T.DoubleSide }),
  )
  const deepVelvetMat = trackMat(
    new T.MeshStandardMaterial({ color: 0x540c13, roughness: 0.92, metalness: 0.03 }),
  )
  const brassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xe6b249,
      metalness: 0.88,
      roughness: 0.22,
      emissive: 0x422706,
      emissiveIntensity: 0.24,
    }),
  )
  const ironMat = trackMat(new T.MeshStandardMaterial({ color: 0x262930, metalness: 0.82, roughness: 0.36 }))
  const mirrorGlassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xeef8ff,
      metalness: 0.95,
      roughness: 0.06,
      emissive: 0xffe49e,
      emissiveIntensity: 0.35,
    }),
  )
  const sconceGlowMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffb845,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
  )

  // --- 1. Suelo Art-Déco de parqué y latón + paredes de madera y terciopelo + techo artesonado ---
  const { colorTex: floorColorTex, roughTex: floorRoughTex } = createArtDecoFloorTextures(
    HALF_W * 2,
    HALF_D * 2,
  )
  trackTex(floorColorTex)
  trackTex(floorRoughTex)

  const floorMesh = new T.Mesh(
    trackGeo(new T.PlaneGeometry(HALF_W * 2, HALF_D * 2)),
    trackMat(
      new T.MeshStandardMaterial({
        map: floorColorTex,
        roughnessMap: floorRoughTex,
        roughness: 0.62,
        metalness: 0.22,
      }),
    ),
  )
  floorMesh.rotation.x = -pi / 2
  floorMesh.receiveShadow = true
  roomScene.add(floorMesh)

  const wallTex = trackTex(createCinemaWallTexture())
  const wallMat = trackMat(
    new T.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.84,
      metalness: 0.06,
    }),
  )

  // 4 paredes perimetrales de la sala rectangular
  const northWall = new T.Mesh(trackGeo(new T.PlaneGeometry(HALF_W * 2, WALL_H)), wallMat)
  northWall.position.set(0, WALL_H / 2, -HALF_D)
  const southWall = new T.Mesh(trackGeo(new T.PlaneGeometry(HALF_W * 2, WALL_H)), wallMat)
  southWall.rotation.y = pi
  southWall.position.set(0, WALL_H / 2, HALF_D)
  const westWall = new T.Mesh(trackGeo(new T.PlaneGeometry(HALF_D * 2, WALL_H)), wallMat)
  westWall.rotation.y = pi / 2
  westWall.position.set(-HALF_W, WALL_H / 2, 0)
  const eastWall = new T.Mesh(trackGeo(new T.PlaneGeometry(HALF_D * 2, WALL_H)), wallMat)
  eastWall.rotation.y = -pi / 2
  eastWall.position.set(HALF_W, WALL_H / 2, 0)
  roomScene.add(northWall, southWall, westWall, eastWall)

  // Techo artesonado en cedro oscuro con vigas de latón
  const ceiling = new T.Mesh(trackGeo(new T.PlaneGeometry(HALF_W * 2, HALF_D * 2)), darkWoodMat)
  ceiling.rotation.x = pi / 2
  ceiling.position.y = WALL_H
  roomScene.add(ceiling)

  for (const bz of [-4.4, -1.8, 0.8]) {
    const beam = new T.Mesh(trackGeo(new T.BoxGeometry(HALF_W * 2, 0.24, 0.26)), cedarMat)
    beam.position.set(0, WALL_H - 0.12, bz)
    const strip = new T.Mesh(trackGeo(new T.BoxGeometry(HALF_W * 2, 0.045, 0.28)), brassMat)
    strip.position.set(0, WALL_H - 0.25, bz)
    roomScene.add(beam, strip)
  }

  // Pilastras de madera y apliques luminosos Art-Déco en las paredes laterales
  const sconceHalos = []
  for (const sx of [-HALF_W + 0.14, HALF_W - 0.14]) {
    const sign = sx < 0 ? 1 : -1
    for (const sz of [-3.6, 0.0, 3.6]) {
      const pilaster = new T.Mesh(trackGeo(new T.BoxGeometry(0.28, WALL_H, 0.42)), cedarMat)
      pilaster.position.set(sx, WALL_H / 2, sz)
      const cap = new T.Mesh(trackGeo(new T.BoxGeometry(0.36, 0.18, 0.5)), brassMat)
      cap.position.set(sx, WALL_H - 0.36, sz)
      const lamp = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.08, 0.38, 10)), sconceGlowMat)
      lamp.position.set(sx + sign * 0.22, 2.85, sz)
      roomScene.add(pilaster, cap, lamp)
      sconceHalos.push(addHalo(roomScene, sx + sign * 0.28, 2.85, sz, 0xffcc6b, 1.55, 0.52))
    }
  }

  // --- 2. Escenario del proscenio, cortinajes carmesí plisados y Pantalla Plateada ---
  const stageDeck = new T.Mesh(trackGeo(new T.BoxGeometry(10.6, 0.36, 1.6)), darkWoodMat)
  stageDeck.position.set(0, 0.18, -5.25)
  const stageTrim = new T.Mesh(trackGeo(new T.BoxGeometry(10.7, 0.08, 1.66)), brassMat)
  stageTrim.position.set(0, 0.37, -5.25)
  roomScene.add(stageDeck, stageTrim)

  // Pantalla plateada con marco dorado Art-Déco
  const screenFrame = new T.Mesh(trackGeo(new T.BoxGeometry(7.72, 3.88, 0.18)), brassMat)
  screenFrame.position.set(0, 2.38, -5.84)
  roomScene.add(screenFrame)

  const screenMat = trackMat(createSilverScreenShader())
  const silverScreen = new T.Mesh(trackGeo(new T.PlaneGeometry(7.32, 3.5)), screenMat)
  silverScreen.position.set(0, 2.38, -5.73)
  roomScene.add(silverScreen)

  // Cortinas de terciopelo carmesí plisadas a ambos lados de la pantalla y cenefa superior
  const pleatGeo = trackGeo(new T.CylinderGeometry(0.24, 0.28, 4.95, 10))
  const leftCurtain = new T.Group()
  const rightCurtain = new T.Group()
  for (let i = 0; i < 6; i++) {
    const pL = new T.Mesh(pleatGeo, i % 2 === 0 ? velvetMat : deepVelvetMat)
    pL.position.set(-4.05 - i * 0.44, 2.65, -5.58 + sin(i * 0.8) * 0.08)
    leftCurtain.add(pL)

    const pR = new T.Mesh(pleatGeo, i % 2 === 0 ? velvetMat : deepVelvetMat)
    pR.position.set(4.05 + i * 0.44, 2.65, -5.58 + sin(i * 0.8) * 0.08)
    rightCurtain.add(pR)
  }
  const valance = new T.Mesh(trackGeo(new T.BoxGeometry(12.2, 0.78, 0.45)), velvetMat)
  valance.position.set(0, 4.78, -5.48)
  const valanceTrim = new T.Mesh(trackGeo(new T.BoxGeometry(12.3, 0.1, 0.48)), brassMat)
  valanceTrim.position.set(0, 4.38, -5.46)
  roomScene.add(leftCurtain, rightCurtain, valance, valanceTrim)

  // --- 3. Mesa del Proyector de Manivela en el lateral oeste + Cono de Proyección Volumétrico ---
  const projTable = new T.Mesh(trackGeo(new T.BoxGeometry(1.15, 0.92, 1.35)), cedarMat)
  projTable.position.set(-5.45, 0.46, -2.4)
  const projTableTrim = new T.Mesh(trackGeo(new T.BoxGeometry(1.22, 0.08, 1.42)), brassMat)
  projTableTrim.position.set(-5.45, 0.94, -2.4)
  roomScene.add(projTable, projTableTrim)

  // Montar proyector_manivela_cine visible en la mesa lateral (sin obstruir jamás la cámara)
  let usedProjectorGlb = false
  if (typeof prop === 'function' && typeof hasModel === 'function') {
    try {
      if (hasModel('proyector_manivela_cine')) {
        prop(roomScene, 'proyector_manivela_cine', -5.45, 0.98, -2.4, 0.85, 0.95)
        usedProjectorGlb = true
      }
    } catch {}
  }
  const reelTop = new T.Mesh(trackGeo(new T.TorusGeometry(0.24, 0.04, 8, 20)), brassMat)
  reelTop.rotation.y = 0.95
  reelTop.position.set(-5.32, 2.02, -2.5)
  const reelBot = new T.Mesh(trackGeo(new T.TorusGeometry(0.2, 0.036, 8, 18)), brassMat)
  reelBot.rotation.y = 0.95
  reelBot.position.set(-5.58, 1.88, -2.3)
  roomScene.add(reelTop, reelBot)
  if (!usedProjectorGlb) {
    const pBody = new T.Mesh(trackGeo(new T.BoxGeometry(0.46, 0.42, 0.58)), ironMat)
    pBody.rotation.y = 0.95
    pBody.position.set(-5.45, 1.48, -2.4)
    const pLens = new T.Mesh(trackGeo(new T.CylinderGeometry(0.1, 0.13, 0.36, 14)), brassMat)
    pLens.rotation.z = pi / 2
    pLens.rotation.y = -0.62
    pLens.position.set(-5.06, 1.5, -2.65)
    roomScene.add(pBody, pLens)
  }

  const projectorHalo = addHalo(roomScene, -4.92, 1.52, -2.74, 0xffe494, 1.65, 0.56)

  // Cono volumétrico luminoso descendiendo desde la ventanilla superior hacia la pantalla plateada
  const coneUniforms = { uTime: { value: 0 }, uPower: { value: 0.42 } }
  const projConeMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: coneUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        uniform float uTime;
        uniform float uPower;
        void main() {
          float fres = pow(abs(dot(vNormalV, vViewDir)), 1.35);
          float flick = 0.88 + 0.12 * sin(uTime * 17.0 + vUv.y * 8.0);
          float dust = 0.78 + 0.22 * sin(vUv.y * 28.0 - uTime * 2.4 + vUv.x * 18.84);
          float fade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
          vec3 col = mix(vec3(1.0, 0.82, 0.38), vec3(1.0, 0.96, 0.82), vUv.y);
          float a = fres * flick * dust * fade * uPower * 0.26;
          if (a < 0.003) discard;
          gl_FragColor = vec4(col, a);
        }
      `,
    }),
  )
  const coneLen = hypot(4.8 - -5.65, 4.75 - 2.38)
  const projConeGeo = trackGeo(new T.CylinderGeometry(0.16, 2.35, coneLen, 28, 1, true))
  projConeGeo.rotateX(pi / 2)
  const projCone = new T.Mesh(projConeGeo, projConeMat)
  projCone.position.set(0, (4.75 + 2.38) / 2, (4.8 - 5.65) / 2)
  projCone.lookAt(SCREEN_TARGET)
  roomScene.add(projCone)

  // Umbral luminoso de salida al sur en el suelo con postes bajos de latón (despejado para la cámara)
  for (const sx of [-1.45, 1.45]) {
    const stanchion = new T.Mesh(trackGeo(new T.CylinderGeometry(0.055, 0.09, 0.98, 10)), brassMat)
    stanchion.position.set(sx, 0.49, HALF_D - 0.55)
    const finial = new T.Mesh(trackGeo(new T.SphereGeometry(0.09, 10, 8)), brassMat)
    finial.position.set(sx, 1.02, HALF_D - 0.55)
    roomScene.add(stanchion, finial)
  }
  const exitGlowMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffd578,
      transparent: true,
      opacity: 0.48,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  const exitGlow = new T.Mesh(trackGeo(new T.PlaneGeometry(2.4, 0.85)), exitGlowMat)
  exitGlow.rotation.x = -pi / 2
  exitGlow.position.set(0, 0.032, HALF_D - 0.58)
  roomScene.add(exitGlow)

  // --- 4. Tres Pedestales Ópticos de Carrete y Espejo (Lente del Río, Carrete de las Flores, Obturador del Tren) ---
  const pedBaseGeo = trackGeo(new T.CylinderGeometry(0.42, 0.56, 0.28, 12))
  const pedColGeo = trackGeo(new T.CylinderGeometry(0.19, 0.24, 0.96, 12))
  const pedCollarGeo = trackGeo(new T.CylinderGeometry(0.32, 0.28, 0.14, 14))
  const mirrorFrameGeo = trackGeo(new T.TorusGeometry(0.34, 0.045, 8, 22))
  const mirrorDiscGeo = trackGeo(new T.CircleGeometry(0.31, 20))
  const reelSpoolGeo = trackGeo(new T.TorusGeometry(0.24, 0.032, 8, 18))
  const unitBeamGeo = trackGeo(new T.CylinderGeometry(0.08, 0.26, 1, 18, 1, true))
  unitBeamGeo.rotateX(pi / 2)
  unitBeamGeo.translate(0, 0, 0.5)

  const pedestals = PEDESTAL_SPECS.map((spec) => {
    const group = new T.Group()
    group.position.set(spec.x, 0, spec.z)
    roomScene.add(group)

    const base = new T.Mesh(pedBaseGeo, darkWoodMat)
    base.position.y = 0.14
    const col = new T.Mesh(pedColGeo, cedarMat)
    col.position.y = 0.74
    const collar = new T.Mesh(pedCollarGeo, brassMat)
    collar.position.y = 1.26
    group.add(base, col, collar)

    const turret = new T.Group()
    turret.position.y = 1.62
    group.add(turret)

    // Yugo de latón, carrete lateral y espejo óptico orientable
    const yokeL = new T.Mesh(trackGeo(new T.BoxGeometry(0.06, 0.44, 0.06)), brassMat)
    yokeL.position.set(-0.36, -0.08, 0)
    const yokeR = yokeL.clone()
    yokeR.position.x = 0.36
    const frame = new T.Mesh(mirrorFrameGeo, brassMat)
    const mirror = new T.Mesh(mirrorDiscGeo, mirrorGlassMat)
    mirror.position.z = 0.01
    const mirrorBack = new T.Mesh(mirrorDiscGeo, darkWoodMat)
    mirrorBack.rotation.y = pi
    mirrorBack.position.z = -0.02
    const sideReel = new T.Mesh(reelSpoolGeo, brassMat)
    sideReel.rotation.y = pi / 2
    sideReel.position.set(0.42, 0.08, 0)

    const emitterMat = trackMat(
      new T.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 0.95,
        roughness: 0.18,
      }),
    )
    const emitter = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.11, 0)), emitterMat)
    emitter.position.set(0, 0, 0.12)
    const emitterHalo = addHalo(turret, 0, 0, 0.18, spec.accent, 1.3, 0.56)

    // Haz óptico volumétrico desde la lente del pedestal hacia la pantalla
    const dx = SCREEN_TARGET.x - spec.x
    const dy = SCREEN_TARGET.y - 1.62
    const dz = SCREEN_TARGET.z - spec.z
    const beamLen = Math.hypot(dx, dy, dz)
    const targetAngle = atan2(dx, dz)
    const pitchUp = atan2(dy, hypot(dx, dz))

    const beamPivot = new T.Group()
    beamPivot.rotation.x = -pitchUp
    const beamMat = trackMat(createOpticalBeamShader(spec.accent))
    const beamMesh = new T.Mesh(unitBeamGeo, beamMat)
    beamPivot.add(beamMesh)
    turret.add(yokeL, yokeR, frame, mirror, mirrorBack, sideReel, emitter, beamPivot)

    const pedLight = new T.PointLight(spec.accent, 1.4, 7.5, 1.6)
    pedLight.position.set(0, 1.9, 0)
    group.add(pedLight)

    const state = {
      ...spec,
      group,
      turret,
      sideReel,
      beamPivot,
      beamMat,
      emitter,
      emitterMat,
      emitterHalo,
      pedLight,
      targetAngle,
      beamLen,
      step: spec.initStep,
      totalSteps: spec.initStep,
      visualStep: spec.initStep,
      alignedBlend: 0,
    }
    turret.rotation.y = targetAngle + state.visualStep * (pi / 4)
    beamPivot.scale.set(1, 1, beamLen * 0.45)
    return state
  })

  // --- 5. Anillos de onda expansiva, motas de polvo dorado en el cono y estallido de pétalos al resolver ---
  const ringPlaneGeo = trackGeo(new T.PlaneGeometry(1, 1))
  const shockRings = Array.from({ length: 4 }, () => {
    const mat = trackMat(createShockwaveRingShader(0xffe078))
    const mesh = new T.Mesh(ringPlaneGeo, mat)
    mesh.rotation.x = -pi / 2
    mesh.visible = false
    roomScene.add(mesh)
    return { mesh, active: false, t: 0, dur: 0.85, maxScale: 4.0 }
  })

  const spawnRing = (x, y, z, colorHex, maxScale = 3.8, dur = 0.82) => {
    const slot = shockRings.find((r) => !r.active) || shockRings[0]
    slot.active = true
    slot.t = 0
    slot.dur = dur
    slot.maxScale = maxScale
    slot.mesh.position.set(x, y, z)
    slot.mesh.scale.setScalar(0.5)
    slot.mesh.material.uniforms.uColor.value.setHex(colorHex)
    slot.mesh.material.uniforms.uProgress.value = 0
    slot.mesh.visible = true
  }

  const unitOct = trackGeo(new T.OctahedronGeometry(1, 0))
  const DUST_COUNT = 110
  const dustMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe28a,
      transparent: true,
      opacity: 0.65,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dustMesh = new T.InstancedMesh(unitOct, dustMat, DUST_COUNT)
  roomScene.add(dustMesh)

  const BURST_COUNT = 84
  const burstMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe85c,
      transparent: true,
      opacity: 0.94,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const burstMesh = new T.InstancedMesh(unitOct, burstMat, BURST_COUNT)
  burstMesh.visible = false
  roomScene.add(burstMesh)
  const burstSeeds = Array.from({ length: BURST_COUNT }, (_, i) => ({
    a: i * 2.39996,
    spd: 1.4 + (i % 7) * 0.4,
    vy: 1.5 + (i % 5) * 0.5,
  }))

  // --- 6. Estado de la Cabina del Cinematógrafo ---
  const tmpPos = new T.Vector3()
  const tmpScale = new T.Vector3()
  const tmpQuat = new T.Quaternion()
  const tmpMat = new T.Matrix4()

  let isActive = false
  let solved = false
  let montageBlend = 0
  let burstTimer = -1
  let lastT = 0
  let prevParent = null
  const entryPos = new T.Vector3(51.0, 0, 15.2)
  let entryYaw = 0

  const getPlayerPos = (overrideP) => overrideP || player?.root?.position || entryPos
  const countAligned = () => pedestals.reduce((acc, pd) => acc + (pd.step === 0 ? 1 : 0), 0)

  const nearestPedestalIndex = (p) => {
    let best = -1
    let bestDist = 2.25
    for (let i = 0; i < pedestals.length; i++) {
      const d = hypot(pedestals[i].x - p.x, pedestals[i].z - p.z)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    return best
  }

  const isNearExit = (p) => p.z > 4.75 && abs(p.x) < 2.0

  function enter() {
    if (isActive) return true
    const root = player?.root
    if (root) {
      prevParent = root.parent || scene || null
      entryPos.copy(root.position)
      entryYaw = root.rotation.y
      roomScene.add(root)
      root.position.set(0, 0.04, 4.25)
      root.rotation.y = 0
    }
    if (contact) {
      roomScene.add(contact)
      contact.position.set(0, 0.045, 4.25)
    }
    if (!roomScene.environment && (envMap || scene?.environment)) {
      roomScene.environment = envMap || scene.environment
    }
    isActive = true
    burstTimer = -1
    burstMesh.visible = false
    for (const r of shockRings) {
      r.active = false
      r.mesh.visible = false
    }
    if (solved) montageBlend = 1
    post?.setMood?.(INTERIOR_MOOD)
    tone?.(329.63, 0.6, 0, 0.048)
    tone?.(493.88, 0.75, 0.14, 0.045)
    sfx?.bellChime?.(523.25)
    say?.(
      solved
        ? 'El montaje dorado de Macondo sigue proyectándose sobre la pantalla plateada.'
        : 'Entras a La Cabina del Cinematógrafo. Acércate a los tres pedestales ópticos y pulsa E para dirigir sus espejos hacia la pantalla.',
      6200,
    )
    return true
  }

  function leave() {
    if (!isActive) return false
    const targetScene = prevParent || scene
    if (player?.root && targetScene) {
      targetScene.add(player.root)
      player.root.position.copy(entryPos)
      player.root.rotation.y = entryYaw
    }
    if (contact && targetScene) {
      targetScene.add(contact)
      contact.position.set(entryPos.x, 0.019, entryPos.z)
    }
    isActive = false
    post?.setMood?.(CAP5_EXTERIOR_MOOD)
    tone?.(349.23, 0.42, 0, 0.04)
    return true
  }

  function setSolved(v) {
    solved = Boolean(v)
    if (solved) {
      for (const pd of pedestals) {
        pd.step = 0
        pd.totalSteps = Math.ceil(pd.totalSteps / 8) * 8
        pd.visualStep = pd.totalSteps
        pd.alignedBlend = 1
        pd.turret.rotation.y = pd.targetAngle
        pd.beamPivot.scale.set(1, 1, pd.beamLen)
        pd.beamMat.uniforms.uAligned.value = 1
      }
      montageBlend = 1
      screenMat.uniforms.uSolved.value = 1
      screenMat.uniforms.uAligned.value = 3
    } else {
      for (const pd of pedestals) {
        pd.step = pd.initStep
        pd.totalSteps = pd.initStep
        pd.visualStep = pd.initStep
        pd.alignedBlend = 0
        pd.turret.rotation.y = pd.targetAngle + pd.visualStep * (pi / 4)
        pd.beamPivot.scale.set(1, 1, pd.beamLen * 0.45)
        pd.beamMat.uniforms.uAligned.value = 0
      }
      montageBlend = 0
      screenMat.uniforms.uSolved.value = 0
      screenMat.uniforms.uAligned.value = 0
    }
  }

  function act() {
    if (!isActive) return false
    const p = getPlayerPos()

    if (isNearExit(p)) {
      leave()
      return true
    }

    const idx = nearestPedestalIndex(p)
    if (idx >= 0) {
      const pd = pedestals[idx]
      if (solved) {
        sfx?.bellChime?.(587 + idx * 80)
        spawnRing(0, 0.14, -4.4, 0xffe47a, 4.8, 0.95)
        say?.(
          'Los tres espejos sostienen el montaje dorado de Macondo. Regresa a la estación por la cortina sur.',
        )
        return true
      }

      if (pd.step === 0) {
        sfx?.bellChime?.(523.25 + idx * 65)
        spawnRing(pd.x, 0.12, pd.z, pd.accent, 2.8, 0.7)
        say?.(`${pd.name} ya enfoca la pantalla plateada. Alinea los demás pedestales ópticos.`)
        return true
      }

      pd.totalSteps += 1
      pd.step = pd.totalSteps % 8
      tone?.(277 + pd.step * 24, 0.34, 0, 0.048)

      if (pd.step === 0) {
        const aligned = countAligned()
        sfx?.bellChime?.(587 + idx * 90)
        spawnRing(pd.x, 0.12, pd.z, pd.accent, 3.6, 0.85)
        spawnRing(0, 0.14, -4.2, 0xffe072, 4.4, 0.92)

        if (aligned === pedestals.length) {
          solved = true
          burstTimer = 0
          burstMesh.visible = true
          spawnRing(0, 0.16, -3.5, 0xffe57d, 8.8, 1.4)
          for (const other of pedestals) {
            spawnRing(other.x, 0.12, other.z, other.accent, 4.0, 1.05)
          }
          sfx?.solveFanfare?.()
          ;[329.63, 415.3, 493.88, 659.25, 739.99, 880].forEach((freq, i) => {
            tone?.(freq, 1.8, i * 0.12, 0.052)
          })
          say?.(
            '¡Los tres espejos convergen sobre la pantalla plateada! El montaje dorado de Macondo cobra vida: recibes el Sello del Cinematógrafo.',
            7400,
          )
          onSolved?.()
        } else {
          say?.(`${pd.name} encaja su foco sobre la pantalla (${aligned} / 3 espejos ópticos).`)
        }
      } else {
        sfx?.bellChime?.(370 + idx * 45)
        spawnRing(pd.x, 0.12, pd.z, pd.accent, 2.4, 0.62)
        say?.(`${pd.name} gira 45° con un clic de carrete. Orienta su haz hacia la pantalla plateada.`)
      }
      return true
    }

    if (p.z < -3.2 && abs(p.x) < 4.2) {
      const aligned = countAligned()
      sfx?.bellChime?.(440)
      say?.(
        solved
          ? 'El montaje dorado de la pantalla reúne el río, las flores amarillas y el tren.'
          : `La pantalla plateada aguarda el enfoque de los tres pedestales (${aligned} / 3 alineados).`,
      )
      return true
    }

    say?.(
      solved
        ? 'Camina hacia el umbral dorado del sur para volver a la estación.'
        : 'Acércate a uno de los tres pedestales ópticos y pulsa E para girar su espejo.',
    )
    return true
  }

  function free(x, z) {
    if (abs(x) >= WALK_W || abs(z) >= WALK_D) return false
    // Proscenio al norte (z < -4.25)
    if (z < -4.25) return false
    // Mesa del proyector en el lateral oeste
    if (abs(x + 5.45) < 0.95 && abs(z + 2.4) < 1.05) return false
    // 3 pedestales ópticos
    for (const pd of pedestals) {
      if (hypot(x - pd.x, z - pd.z) < 0.78) return false
    }
    return true
  }

  function update(t = 0, dtArg, pArg, _yaw) {
    const dt =
      typeof dtArg === 'number' && Number.isFinite(dtArg)
        ? min(0.08, max(0.001, dtArg))
        : min(0.08, max(0.001, t - lastT || 0.016))
    lastT = t

    if (!isActive) return scene

    const p = getPlayerPos(pArg)

    if (cam) {
      const aspect = cam.aspect || 1.6
      const close = max(0, 1.35 - aspect)
      cam.position.set(p.x * (0.34 + close * 0.45), 4.85 + close * 1.45, 9.45 + close * 2.4)
      cam.lookAt(p.x * (0.38 + close * 0.4), 1.75, p.z * 0.32 - 1.45)
    }
    if (contact) {
      contact.position.set(p.x, 0.045, p.z)
    }

    const alignedCount = countAligned()
    const targetSolved = solved ? 1 : 0
    montageBlend += (targetSolved - montageBlend) * (1 - Math.exp(-dt * 2.4))

    // Pantalla plateada, cortinas y proyector girando
    screenMat.uniforms.uTime.value = t
    screenMat.uniforms.uAligned.value +=
      (alignedCount - screenMat.uniforms.uAligned.value) * (1 - Math.exp(-dt * 4.5))
    screenMat.uniforms.uSolved.value = montageBlend

    const reelSpeed = 1.4 + alignedCount * 0.55 + montageBlend * 1.2
    reelTop.rotation.x = t * reelSpeed
    reelBot.rotation.x = -t * reelSpeed * 1.15

    // Cortinas se abren ligeramente más al completar el montaje
    leftCurtain.position.x = -montageBlend * 0.35
    rightCurtain.position.x = montageBlend * 0.35

    coneUniforms.uTime.value = t
    coneUniforms.uPower.value = 0.42 + alignedCount * 0.14 + montageBlend * 0.35
    screenLight.intensity = 1.9 + alignedCount * 0.55 + montageBlend * 1.3 + 0.2 * sin(t * 12.0)
    projectorHalo.scale.setScalar(1.8 + 0.16 * sin(t * 14.0) + montageBlend * 0.45)

    // Apliques laterales con latido cálido
    for (let i = 0; i < sconceHalos.length; i++) {
      sconceHalos[i].material.opacity = 0.46 + 0.1 * sin(t * 2.6 + i * 0.9)
    }
    exitGlowMat.opacity = 0.44 + 0.18 * sin(t * 2.5)

    // Actualizar los 3 pedestales ópticos y sus haces volumétricos
    const ease = 1 - Math.exp(-dt * 9.5)
    for (let i = 0; i < pedestals.length; i++) {
      const pd = pedestals[i]
      pd.visualStep += (pd.totalSteps - pd.visualStep) * ease
      pd.turret.rotation.y = pd.targetAngle + pd.visualStep * (pi / 4)
      pd.sideReel.rotation.x = t * (0.9 + pd.alignedBlend * 2.2) + i

      const alignedTarget = pd.step === 0 ? 1 : 0
      pd.alignedBlend += (alignedTarget - pd.alignedBlend) * (1 - Math.exp(-dt * 6.5))
      const ab = pd.alignedBlend

      pd.beamMat.uniforms.uTime.value = t + i * 1.2
      pd.beamMat.uniforms.uAligned.value = ab
      pd.beamPivot.scale.set(1 + ab * 0.2, 1 + ab * 0.2, pd.beamLen * (0.45 + 0.55 * ab))

      pd.emitter.rotation.y = t * (1.2 + ab * 2.0) + i
      pd.emitterMat.emissiveIntensity = 0.8 + 1.0 * ab + 0.15 * sin(t * 4.2 + i)
      pd.emitterHalo.scale.setScalar(1.2 + 0.52 * ab + 0.12 * sin(t * 3.5 + i))
      pd.pedLight.intensity = 1.25 + 1.35 * ab
    }

    // Ondas expansivas en el suelo Art-Déco
    for (const r of shockRings) {
      if (!r.active) continue
      r.t += dt
      const u = r.t / r.dur
      if (u >= 1) {
        r.active = false
        r.mesh.visible = false
      } else {
        r.mesh.scale.setScalar(0.6 + u * r.maxScale)
        r.mesh.material.uniforms.uProgress.value = u
      }
    }

    // Estallido celebratorio de chispas doradas al resolver
    if (burstTimer >= 0) {
      burstTimer += dt
      if (burstTimer > 2.6) {
        burstTimer = -1
        burstMesh.visible = false
      } else {
        const fade = max(0, 1 - burstTimer / 2.6)
        burstMat.opacity = fade * 0.94
        for (let i = 0; i < BURST_COUNT; i++) {
          const bs = burstSeeds[i]
          const rad = 0.4 + bs.spd * burstTimer
          const bx = cos(bs.a + burstTimer * 1.1) * rad
          const bz = -3.2 + sin(bs.a + burstTimer * 1.1) * rad * 0.8
          const by = 1.8 + bs.vy * burstTimer - 0.42 * burstTimer * burstTimer
          const sc = (0.044 + 0.018 * sin(i + burstTimer * 10)) * fade
          tmpPos.set(bx, max(0.14, by), bz)
          tmpScale.setScalar(sc)
          tmpMat.compose(tmpPos, tmpQuat, tmpScale)
          burstMesh.setMatrixAt(i, tmpMat)
        }
        burstMesh.instanceMatrix.needsUpdate = true
      }
    }

    // Motas doradas bailando dentro del cono de proyección
    for (let i = 0; i < DUST_COUNT; i++) {
      const u = ((i * 0.173 + t * (solved ? 0.16 : 0.08)) % 1)
      const z = 4.2 - u * 9.5
      const spread = 0.25 + u * 2.2
      const ang = i * 2.39996 + t * 0.35
      const x = cos(ang) * spread + sin(t * 0.6 + i) * 0.18
      const y = 3.9 - u * 1.55 + sin(ang * 1.3) * spread * 0.45
      const sc = 0.022 + 0.014 * sin(t * 2.8 + i)
      tmpPos.set(x, max(0.3, min(4.9, y)), z)
      tmpScale.setScalar(sc)
      tmpMat.compose(tmpPos, tmpQuat, tmpScale)
      dustMesh.setMatrixAt(i, tmpMat)
    }
    dustMesh.instanceMatrix.needsUpdate = true

    return roomScene
  }

  function dispose() {
    if (isActive) leave()
    roomScene.clear()
    for (const g of ownedGeos) {
      try {
        g.dispose()
      } catch {}
    }
    for (const m of ownedMats) {
      try {
        m.dispose()
      } catch {}
    }
    for (const tx of ownedTexs) {
      try {
        tx.dispose()
      } catch {}
    }
    ownedGeos.clear()
    ownedMats.clear()
    ownedTexs.clear()
  }

  return {
    get active() {
      return isActive
    },
    get roomScene() {
      return roomScene
    },
    get position() {
      return isActive ? entryPos : getPlayerPos()
    },
    get label() {
      if (!isActive) return ''
      const p = getPlayerPos()
      if (isNearExit(p)) return 'Salir a la estación'
      const idx = nearestPedestalIndex(p)
      if (idx >= 0) {
        if (solved) return ''
        const pd = pedestals[idx]
        return pd.step === 0 ? `${pd.name} (alineado)` : `Girar · ${pd.name}`
      }
      if (p.z < -3.2 && abs(p.x) < 4.2) {
        return solved ? 'Contemplar el montaje dorado' : 'Observar la pantalla plateada'
      }
      return ''
    },
    get goal() {
      if (solved) return 'Vuelve al andén de la estación'
      const aligned = countAligned()
      if (aligned === 0) return 'Alinea los 3 espejos ópticos hacia la pantalla plateada'
      if (aligned === 1) return 'Orienta los 2 espejos restantes hacia la pantalla'
      return 'Alinea el último espejo hacia la pantalla plateada'
    },
    get score() {
      return `${countAligned()} / 3`
    },
    enter,
    leave,
    act,
    free,
    update,
    isSolved() {
      return solved
    },
    setSolved,
    dispose,
  }
}
