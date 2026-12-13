// Encanto 3D · Capítulo 3 (Época III): La Sala de los Letreros Vivos.
// Archivo nocturno abovedado en madera de cedro e índigo con suelo procedural pintado
// como libro mayor de la memoria, cientos de etiquetas flotantes alrededor de una lámpara
// central de nombres y 3 atriles mnemotécnicos caminables cuyos haces dorados convergen.
// Código original bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

import * as T from 'three'
import { bloom } from '../../encantos.js'

const { sin, cos, atan2, hypot, max, min, abs, PI: pi } = Math

const R_WALL = 7.4
const R_WALK = 6.4
const WALL_HEIGHT = 6.4
const CHANDELIER_CORE = new T.Vector3(0, 2.25, 0)

const LECTERN_SPECS = [
  {
    id: 'agua',
    name: 'Atril del Agua',
    x: -4.1,
    z: 2.1,
    initStep: 6,
    accent: 0x7de2e8,
  },
  {
    id: 'oficios',
    name: 'Atril de los Oficios',
    x: 0,
    z: -4.4,
    initStep: 5,
    accent: 0xffd178,
  },
  {
    id: 'sueno',
    name: 'Atril del Sueño',
    x: 4.1,
    z: 2.1,
    initStep: 7,
    accent: 0xb7b3ff,
  },
]

const INTERIOR_MOOD = {
  bloom: 0.5,
  threshold: 0.84,
  exposure: 1.06,
  vignette: 0.3,
  warmth: 0.1,
}

const CAP3_EXTERIOR_MOOD = {
  bloom: 0.44,
  threshold: 0.88,
  exposure: 1.02,
  vignette: 0.34,
  warmth: 0.04,
}

// Suelo procedural pintado como un libro mayor de la memoria (piedra azul-pizarra, cedro y oro).
function createMemoryLedgerFloorTextures(floorRadius) {
  const size = 1024
  const half = size / 2

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = colorCanvas.height = size
  const c = colorCanvas.getContext('2d')

  const roughSize = 512
  const rHalf = roughSize / 2
  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = roughCanvas.height = roughSize
  const rc = roughCanvas.getContext('2d')

  // Base radial de pizarra índigo y nogal bruñido
  const bg = c.createRadialGradient(half, half, 28, half, half, half)
  bg.addColorStop(0, '#1e2c4f')
  bg.addColorStop(0.45, '#16203d')
  bg.addColorStop(0.82, '#101830')
  bg.addColorStop(1, '#090e20')
  c.fillStyle = bg
  c.fillRect(0, 0, size, size)

  rc.fillStyle = '#c4c4c4'
  rc.fillRect(0, 0, roughSize, roughSize)

  // Renglones sutiles de libro mayor cruzando la cámara de norte a sur y este a oeste
  c.strokeStyle = 'rgba(214, 176, 102, 0.12)'
  c.lineWidth = 1.6
  for (let p = 64; p < size; p += 32) {
    c.beginPath()
    c.moveTo(40, p)
    c.lineTo(size - 40, p)
    c.stroke()
  }

  // Márgenes dobles de cuaderno en tinta ocre tenue
  c.strokeStyle = 'rgba(208, 126, 76, 0.18)'
  c.lineWidth = 2.5
  for (const offset of [168, 182, size - 182, size - 168]) {
    c.beginPath()
    c.moveTo(offset, 40)
    c.lineTo(offset, size - 40)
    c.stroke()
  }

  // Grano sutil de piedra y tinta vieja
  for (let i = 0; i < 1600; i++) {
    const px = ((i * 227.3 + sin(i * 1.7) * 29) % size + size) % size
    const py = ((i * 389.1 + cos(i * 2.1) * 27) % size + size) % size
    c.fillStyle = i % 3 === 0 ? 'rgba(155, 190, 255, 0.04)' : 'rgba(6, 10, 22, 0.08)'
    c.fillRect(px, py, 3, 3)
  }

  const strokeGold = (drawFn, width, color = '#dfb054') => {
    c.save()
    c.strokeStyle = color
    c.lineWidth = width
    drawFn(c, half, 1)
    c.stroke()
    c.restore()

    rc.save()
    rc.strokeStyle = '#363636'
    rc.lineWidth = max(1.4, width * 0.65)
    drawFn(rc, rHalf, 0.5)
    rc.stroke()
    rc.restore()
  }

  const fillGold = (drawFn, color = '#e6be68') => {
    c.save()
    c.fillStyle = color
    drawFn(c, half, 1)
    c.fill()
    c.restore()

    rc.save()
    rc.fillStyle = '#303030'
    drawFn(rc, rHalf, 0.5)
    rc.fill()
    rc.restore()
  }

  // Friso exterior dodecagonal de libro encuadernado con rombos de latón
  const wallPx = (R_WALL / floorRadius) * half
  strokeGold(
    (ctx, ctr, sc) => {
      ctx.beginPath()
      ctx.arc(ctr, ctr, (wallPx - 14) * sc, 0, pi * 2)
    },
    18,
    '#203463',
  )
  for (const r of [94, 172, 268, 356, wallPx - 26, wallPx - 2]) {
    strokeGold(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr, ctr, r * sc, 0, pi * 2)
      },
      r > 350 ? 4.2 : 2.8,
      r > 350 ? '#f0ca76' : '#d49f46',
    )
  }

  // Marcas de foliación radial (24 sectores de archivo)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * pi * 2
    const major = i % 3 === 0
    strokeGold(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * (major ? 268 : 340) * sc, ctr + sin(a) * (major ? 268 : 340) * sc)
        ctx.lineTo(ctr + cos(a) * (wallPx - 28) * sc, ctr + sin(a) * (wallPx - 28) * sc)
      },
      major ? 3.2 : 1.6,
      major ? '#f4d382' : '#b7893a',
    )
  }

  // Rosa mnemotécnica central de 12 pétalos caligráficos
  for (let k = 0; k < 12; k++) {
    const a = (k * pi) / 6
    const tipR = k % 2 === 0 ? 168 : 132
    const side = 18
    const perp = a + pi / 2
    fillGold(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * tipR * sc, ctr + sin(a) * tipR * sc)
        ctx.lineTo(ctr + cos(perp) * side * sc, ctr + sin(perp) * side * sc)
        ctx.lineTo(ctr, ctr)
        ctx.closePath()
      },
      k % 2 === 0 ? '#ecc368' : '#c4923e',
    )
    fillGold(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * tipR * sc, ctr + sin(a) * tipR * sc)
        ctx.lineTo(ctr - cos(perp) * side * sc, ctr - sin(perp) * side * sc)
        ctx.lineTo(ctr, ctr)
        ctx.closePath()
      },
      k % 2 === 0 ? '#9e6f28' : '#7b5521',
    )
  }

  // Líneas guía doradas y rosetones exactamente bajo los 3 atriles mnemotécnicos
  for (const spec of LECTERN_SPECS) {
    const lx = half + (spec.x / floorRadius) * half
    const ly = half + (spec.z / floorRadius) * half
    strokeGold(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr, ctr)
        ctx.lineTo(ctr + (spec.x / floorRadius) * ctr, ctr + (spec.z / floorRadius) * ctr)
      },
      5.5,
      '#f6d586',
    )
    strokeGold(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr + (spec.x / floorRadius) * ctr, ctr + (spec.z / floorRadius) * ctr, 54 * sc, 0, pi * 2)
      },
      4.5,
      '#f0c970',
    )
    c.fillStyle = '#101a38'
    c.beginPath()
    c.arc(lx, ly, 42, 0, pi * 2)
    c.fill()
    for (let s = 0; s < 8; s++) {
      const ta = (s * pi) / 4
      c.strokeStyle = '#ebc064'
      c.lineWidth = 2.4
      c.beginPath()
      c.moveTo(lx + cos(ta) * 42, ly + sin(ta) * 42)
      c.lineTo(lx + cos(ta) * 54, ly + sin(ta) * 54)
      c.stroke()
    }
  }

  // Medallón central bajo la lámpara de los nombres
  c.fillStyle = '#121d3e'
  c.beginPath()
  c.arc(half, half, 86, 0, pi * 2)
  c.fill()
  fillGold(
    (ctx, ctr, sc) => {
      ctx.beginPath()
      ctx.arc(ctr, ctr, 32 * sc, 0, pi * 2)
    },
    '#f4d07a',
  )

  const colorTex = new T.CanvasTexture(colorCanvas)
  colorTex.colorSpace = T.SRGBColorSpace
  colorTex.anisotropy = 4

  const roughTex = new T.CanvasTexture(roughCanvas)
  roughTex.anisotropy = 4

  return { colorTex, roughTex }
}

// Textura procedural para muros abovedados de madera de cedro y paneles índigo del archivo.
function createArchiveWallTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#0c142d')
  g.addColorStop(0.45, '#152248')
  g.addColorStop(0.72, '#1d1c2e')
  g.addColorStop(1, '#2a1a13')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)

  // Moldura superior índigo con filetes dorados de encuadernación
  c.fillStyle = '#d39f42'
  c.fillRect(0, 26, 512, 5)
  c.fillRect(0, 52, 512, 3)

  // Zócalo inferior de madera de cedro con cuarterones verticales
  const dadoY = 330
  c.fillStyle = '#362117'
  c.fillRect(0, dadoY, 512, 512 - dadoY)
  c.fillStyle = '#d9a84c'
  c.fillRect(0, dadoY - 6, 512, 6)

  for (let x = 16; x < 512; x += 64) {
    c.strokeStyle = '#5a3824'
    c.lineWidth = 4
    c.strokeRect(x, dadoY + 18, 48, 146)
    c.strokeStyle = 'rgba(235, 192, 102, 0.35)'
    c.lineWidth = 1.5
    c.strokeRect(x + 6, dadoY + 24, 36, 134)
  }

  // Arcos pintados sutiles en la parte alta del muro índigo
  c.strokeStyle = 'rgba(224, 182, 98, 0.24)'
  c.lineWidth = 2.5
  for (let x = 64; x < 512; x += 128) {
    c.beginPath()
    c.arc(x, 150, 52, pi, 0)
    c.lineTo(x + 52, dadoY - 12)
    c.moveTo(x - 52, 150)
    c.lineTo(x - 52, dadoY - 12)
    c.stroke()
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Textura para las cientos de papeletas de algodón flotantes (trazos caligráficos sin texto legible).
function createFloatingSlipTexture() {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 192
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 256, 192)
  g.addColorStop(0, '#fbf3dd')
  g.addColorStop(0.55, '#f0e0ba')
  g.addColorStop(1, '#dfc694')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 192)

  // Marco de borde dorado y ojal
  c.strokeStyle = '#9a6d32'
  c.lineWidth = 5
  c.strokeRect(10, 10, 236, 172)

  c.fillStyle = '#3b2919'
  c.beginPath()
  c.arc(32, 96, 8, 0, pi * 2)
  c.fill()

  // Trazos ondulados simulando caligrafía de tinta de nogal viva
  c.strokeStyle = '#2c2017'
  c.lineWidth = 5
  c.lineCap = 'round'
  for (let row = 0; row < 3; row++) {
    const y = 58 + row * 38
    c.beginPath()
    for (let x = 58; x <= 214; x += 12) {
      const wave = sin(x * 0.14 + row * 1.9) * 5.5
      if (x === 58) c.moveTo(x, y + wave)
      else c.lineTo(x, y + wave)
    }
    c.stroke()
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Shader luminoso sobre el libro mayor del suelo que responde al avance de los 3 atriles.
function createLedgerFloorShader() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.65 },
      uAligned: { value: 0 },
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
      uniform float uPower;
      uniform float uAligned;

      float ringLine(float r, float target, float width) {
        return exp(-pow((r - target) / width, 2.0));
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float ang = atan(p.y, p.x);
        float rotA = ang + uTime * (0.12 + uAligned * 0.04);
        float rotB = ang - uTime * (0.18 + uAligned * 0.05);

        float r1 = ringLine(r, 0.84, 0.012);
        float r2 = ringLine(r, 0.58, 0.012);
        float r3 = ringLine(r, 0.34, 0.014);
        float ticks = smoothstep(0.75, 0.98, cos(rotA * 24.0)) * ringLine(r, 0.80, 0.035);
        float runes = pow(max(0.0, cos(rotB * 12.0)), 18.0) * ringLine(r, 0.58, 0.032);
        float coreHalo = exp(-r * r * 10.5) * 0.45;
        float pulse = 0.86 + 0.14 * sin(uTime * 2.2 + r * 7.0);

        float mask = (r1 * 0.85 + r2 * 0.78 + r3 * 0.72 + ticks * 0.46 + runes * 0.95 + coreHalo);
        mask *= smoothstep(1.0, 0.86, r) * pulse;

        vec3 gold = vec3(1.0, 0.81, 0.40);
        vec3 moon = vec3(0.56, 0.88, 1.0);
        vec3 col = mix(gold, moon, clamp(0.28 - uAligned * 0.06, 0.05, 0.35) * r1);
        float alpha = clamp(mask * 0.50 * uPower, 0.0, 0.9);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
  })
}

// Shader de haz volumétrico proyectado por cada atril hacia la lámpara central de nombres.
function createLecternBeamShader(accentHex) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uAligned: { value: 0 },
      uBaseColor: { value: new T.Color(accentHex) },
      uLockColor: { value: new T.Color(0xffe48c) },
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
        float farFade = mix(smoothstep(1.0, 0.16, vUv.y), smoothstep(1.0, 0.82, vUv.y) * 0.52 + 0.48, uAligned);
        float travel = 0.78 + 0.22 * sin(vUv.y * 20.0 - uTime * (3.8 + uAligned * 3.4));
        vec3 col = mix(uBaseColor, uLockColor, uAligned * 0.8);
        float alpha = fresnel * nearFade * farFade * travel * mix(0.28, 0.58, uAligned);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * (1.18 + uAligned * 0.45), alpha);
      }
    `,
  })
}

// Shader de onda expansiva en el suelo al girar o alinear un atril.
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
        float a = ring * fade * 0.88;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * 1.35, a);
      }
    `,
  })
}

export function createVigiliaHall({
  scene,
  cam,
  player,
  contact,
  sky,
  sun,
  hemi,
  post,
  prop,
  hasModel,
  getTexture,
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

  // Reutiliza `bloom` compartido de encantos.js sin destruirlo en dispose()
  const addHalo = (parent, x, y, z, colorHex, size, opacity = 0.62) => {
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
  roomScene.background = new T.Color(0x091024)
  roomScene.fog = new T.FogExp2(0x0b132b, 0.017)
  if (envMap || scene?.environment) {
    roomScene.environment = envMap || scene.environment
  }

  // Geometrías primitivas compartidas propias de esta sala
  const unitBox = trackGeo(new T.BoxGeometry(1, 1, 1))
  const unitCyl = trackGeo(new T.CylinderGeometry(1, 1, 1, 18))
  const unitOct = trackGeo(new T.OctahedronGeometry(1, 0))
  const unitSphere = trackGeo(new T.SphereGeometry(1, 14, 10))

  // Iluminación nocturna abovedada cálida + reflejo índigo
  const roomHemi = new T.HemisphereLight(0x7ca2f0, 0x2d1e18, 0.86)
  const keyLight = new T.DirectionalLight(0xffcb80, 1.2)
  keyLight.position.set(-4.4, 8.8, 4.2)
  const rimLight = new T.DirectionalLight(0x79b4ff, 0.58)
  rimLight.position.set(5.2, 6.4, -4.8)
  const coreLight = new T.PointLight(0xffcb6e, 3.2, 16, 1.5)
  coreLight.position.copy(CHANDELIER_CORE)
  roomScene.add(roomHemi, keyLight, rimLight, coreLight)

  // Materiales PBR propios de La Sala de los Letreros Vivos
  const cedarMat = trackMat(
    new T.MeshStandardMaterial({ color: 0x4b2d1d, roughness: 0.76, metalness: 0.06 }),
  )
  const darkCedarMat = trackMat(
    new T.MeshStandardMaterial({ color: 0x2a1811, roughness: 0.82, metalness: 0.08 }),
  )
  const indigoMat = trackMat(
    new T.MeshStandardMaterial({ color: 0x16244b, roughness: 0.86, metalness: 0.04 }),
  )
  const brassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xe0ae4c,
      metalness: 0.86,
      roughness: 0.24,
      emissive: 0x3b2406,
      emissiveIntensity: 0.24,
      envMapIntensity: 1.4,
    }),
  )
  const parchmentMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf6e9c8,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x5c3e14,
      emissiveIntensity: 0.18,
    }),
  )
  const lanternGlassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe6a6,
      emissive: 0xffb340,
      emissiveIntensity: 1.75,
      roughness: 0.18,
      metalness: 0.05,
    }),
  )

  // 1. Suelo circular de Libro Mayor de la Memoria + proyección luminosa animada
  const floorRadius = R_WALL + 0.55
  const { colorTex: floorColorTex, roughTex: floorRoughTex } = createMemoryLedgerFloorTextures(floorRadius)
  trackTex(floorColorTex)
  trackTex(floorRoughTex)

  const floorMesh = new T.Mesh(
    trackGeo(new T.CircleGeometry(floorRadius, 48)),
    trackMat(
      new T.MeshStandardMaterial({
        map: floorColorTex,
        roughnessMap: floorRoughTex,
        roughness: 0.78,
        metalness: 0.18,
        envMapIntensity: 0.85,
      }),
    ),
  )
  floorMesh.rotation.x = -pi / 2
  floorMesh.receiveShadow = true
  roomScene.add(floorMesh)

  const floorShaderMat = trackMat(createLedgerFloorShader())
  const floorGlowOverlay = new T.Mesh(trackGeo(new T.PlaneGeometry(R_WALL * 1.76, R_WALL * 1.76)), floorShaderMat)
  floorGlowOverlay.rotation.x = -pi / 2
  floorGlowOverlay.position.y = 0.018
  roomScene.add(floorGlowOverlay)

  // 2. Cámara abovedada de madera de cedro e índigo con 12 nervaduras arqueadas y nichos de archivo
  const wallTex = trackTex(createArchiveWallTexture())
  wallTex.wrapS = T.RepeatWrapping
  wallTex.repeat.set(6, 1)
  const wallMat = trackMat(
    new T.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.84,
      metalness: 0.06,
      side: T.BackSide,
    }),
  )
  const wallCyl = new T.Mesh(trackGeo(new T.CylinderGeometry(R_WALL, R_WALL, WALL_HEIGHT, 24, 1, true)), wallMat)
  wallCyl.position.y = WALL_HEIGHT / 2
  roomScene.add(wallCyl)

  // Bóveda índigo estrellada superior con oculus de latón
  const domeMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0x0d1736,
      roughness: 0.9,
      metalness: 0.04,
      side: T.BackSide,
    }),
  )
  const vaultDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(R_WALL + 0.1, 24, 14, 0, pi * 2, 0, pi * 0.46)),
    domeMat,
  )
  vaultDome.position.y = WALL_HEIGHT - 0.15
  vaultDome.scale.set(1, 0.56, 1)
  roomScene.add(vaultDome)

  // 12 columnas de cedro con nervaduras arqueadas subiendo hacia el óculo central + anaqueles altos
  // Regla de cámara interior: omitir columnas/nervaduras/anaqueles en el arco sur frente al lente (sin(a) > 0.28)
  const ribGeo = trackGeo(new T.TorusGeometry(R_WALL * 0.52, 0.11, 8, 22, pi * 0.48))
  const candleLights = []
  const candleHalos = []
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * pi * 2
    const isCameraSide = sin(a) > 0.28
    const cx = cos(a) * (R_WALL - 0.18)
    const cz = sin(a) * (R_WALL - 0.18)

    if (!isCameraSide) {
      // Columna de cedro
      const col = new T.Mesh(unitBox, cedarMat)
      col.scale.set(0.32, WALL_HEIGHT, 0.32)
      col.position.set(cx, WALL_HEIGHT / 2, cz)
      col.rotation.y = -a
      roomScene.add(col)

      // Nervadura de bóveda de cedro convergiendo hacia el óculo superior
      const rib = new T.Mesh(ribGeo, darkCedarMat)
      rib.position.set(cos(a) * (R_WALL * 0.48), WALL_HEIGHT - 0.05, sin(a) * (R_WALL * 0.48))
      rib.rotation.y = -a
      roomScene.add(rib)
    }

    // Omitir anaqueles en el arco sur frente a la cámara y la salida
    const bayA = a + pi / 12
    const isSouthBay = sin(bayA) > 0.28
    if (!isSouthBay) {
      const bx = cos(bayA) * (R_WALL - 0.42)
      const bz = sin(bayA) * (R_WALL - 0.42)
      const shelfGroup = new T.Group()
      shelfGroup.position.set(bx, 0, bz)
      shelfGroup.rotation.y = atan2(-bx, -bz)

      // 4 repisas altas de archivo con libros/rollos luminosos
      for (let sh = 0; sh < 4; sh++) {
        const plank = new T.Mesh(unitBox, cedarMat)
        plank.scale.set(2.25, 0.09, 0.44)
        plank.position.set(0, 0.95 + sh * 0.92, 0)
        shelfGroup.add(plank)

        // Hileras de legajos y rollos de archivo
        for (let b = -3; b <= 3; b++) {
          const folio = new T.Mesh(unitBox, (b + sh) % 2 === 0 ? parchmentMat : indigoMat)
          folio.scale.set(0.14, 0.36 + ((abs(b) + sh) % 3) * 0.07, 0.28)
          folio.position.set(b * 0.26, 1.18 + sh * 0.92, -0.02)
          shelfGroup.add(folio)
        }
      }
      roomScene.add(shelfGroup)
    }

    // Palmatorias con velas cálidas en columnas alternadas (norte/este/oeste despejando la cámara)
    if (i % 2 === 0 && !isCameraSide) {
      const sconceX = cos(a) * (R_WALL - 0.62)
      const sconceZ = sin(a) * (R_WALL - 0.62)
      const holder = new T.Mesh(unitCyl, brassMat)
      holder.scale.set(0.12, 0.08, 0.12)
      holder.position.set(sconceX, 2.55, sconceZ)
      const candle = new T.Mesh(unitCyl, parchmentMat)
      candle.scale.set(0.055, 0.28, 0.055)
      candle.position.set(sconceX, 2.74, sconceZ)
      const flame = new T.Mesh(unitOct, lanternGlassMat)
      flame.scale.set(0.06, 0.12, 0.06)
      flame.position.set(sconceX, 2.95, sconceZ)
      roomScene.add(holder, candle, flame)
      candleHalos.push({
        sprite: addHalo(roomScene, sconceX, 2.98, sconceZ, 0xffbe56, 1.55, 0.56),
        phase: i * 0.9,
      })
      if (i % 4 === 0) {
        const pl = new T.PointLight(0xffb454, 1.75, 11, 1.6)
        pl.position.set(sconceX * 0.92, 3.0, sconceZ * 0.92)
        roomScene.add(pl)
        candleLights.push({ light: pl, phase: i * 1.3 })
      }
    }
  }

  // Aro del óculo superior en latón (muy por encima de la línea visual de la cámara)
  const oculusRing = new T.Mesh(trackGeo(new T.TorusGeometry(1.55, 0.1, 10, 32)), brassMat)
  oculusRing.rotation.x = pi / 2
  oculusRing.position.y = WALL_HEIGHT + 3.45
  roomScene.add(oculusRing)

  // Umbral luminoso de salida al sur (bolardos bajos sin dintel superior para mantener 100% libre el lente)
  const exitGroup = new T.Group()
  exitGroup.position.set(0, 0, R_WALL - 0.55)
  roomScene.add(exitGroup)
  for (const sx of [-1.25, 1.25]) {
    const post = new T.Mesh(unitBox, cedarMat)
    post.scale.set(0.24, 1.35, 0.24)
    post.position.set(sx, 0.68, 0)
    const cap = new T.Mesh(unitCyl, brassMat)
    cap.scale.set(0.14, 0.1, 0.14)
    cap.position.set(sx, 1.4, 0)
    const bulb = new T.Mesh(unitOct, lanternGlassMat)
    bulb.scale.set(0.09, 0.14, 0.09)
    bulb.position.set(sx, 1.54, 0)
    exitGroup.add(post, cap, bulb)
  }
  const exitGlowMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0x9ecaff,
      transparent: true,
      opacity: 0.48,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const exitStrip = new T.Mesh(trackGeo(new T.PlaneGeometry(2.3, 0.85)), exitGlowMat)
  exitStrip.rotation.x = -pi / 2
  exitStrip.position.set(0, 0.03, -0.15)
  exitGroup.add(exitStrip)
  addHalo(exitGroup, 0, 0.55, -0.15, 0x8cc4ff, 2.2, 0.36)

  // 3. Lámpara central de los nombres (araña suspendida de latón, faroles y núcleo de memoria)
  const chandelierGroup = new T.Group()
  chandelierGroup.position.set(0, 0, 0)
  roomScene.add(chandelierGroup)

  // Estrado circular bajo de piedra e incrustación de latón
  const daisBase = new T.Mesh(trackGeo(new T.CylinderGeometry(1.22, 1.38, 0.24, 24)), indigoMat)
  daisBase.position.y = 0.12
  const daisRim = new T.Mesh(trackGeo(new T.TorusGeometry(1.24, 0.045, 8, 32)), brassMat)
  daisRim.rotation.x = pi / 2
  daisRim.position.y = 0.24
  chandelierGroup.add(daisBase, daisRim)

  // Cadena vertical desde el óculo hasta la gran araña de latón
  const chain = new T.Mesh(trackGeo(new T.CylinderGeometry(0.035, 0.035, 5.2, 8)), brassMat)
  chain.position.y = 6.2
  chandelierGroup.add(chain)

  // Tres aros concéntricos de la lámpara de los nombres con pequeños faroles cálidos
  const ringBig = new T.Group()
  ringBig.position.y = 3.55
  const torusBig = new T.Mesh(trackGeo(new T.TorusGeometry(1.55, 0.05, 10, 36)), brassMat)
  torusBig.rotation.x = pi / 2
  ringBig.add(torusBig)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * pi * 2
    const bulb = new T.Mesh(unitCyl, lanternGlassMat)
    bulb.scale.set(0.09, 0.22, 0.09)
    bulb.position.set(cos(a) * 1.55, 0.14, sin(a) * 1.55)
    ringBig.add(bulb)
  }
  chandelierGroup.add(ringBig)

  const ringMid = new T.Group()
  ringMid.position.y = 2.88
  const torusMid = new T.Mesh(trackGeo(new T.TorusGeometry(1.02, 0.045, 10, 32)), brassMat)
  torusMid.rotation.x = pi / 2
  ringMid.add(torusMid)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * pi * 2
    const bulb = new T.Mesh(unitCyl, lanternGlassMat)
    bulb.scale.set(0.075, 0.18, 0.075)
    bulb.position.set(cos(a) * 1.02, 0.12, sin(a) * 1.02)
    ringMid.add(bulb)
  }
  chandelierGroup.add(ringMid)

  // Núcleo luminoso central donde convergen los haces de los 3 atriles
  const coreCrystalMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfff0be,
      emissive: 0xffba42,
      emissiveIntensity: 1.2,
      roughness: 0.12,
      metalness: 0.25,
    }),
  )
  const coreCrystal = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.32, 1)), coreCrystalMat)
  coreCrystal.position.copy(CHANDELIER_CORE)
  chandelierGroup.add(coreCrystal)
  const coreHalo = addHalo(chandelierGroup, CHANDELIER_CORE.x, CHANDELIER_CORE.y, CHANDELIER_CORE.z, 0xffd678, 2.5, 0.58)

  // 4. Cientos de papeletas flotantes (260 etiquetas instanciadas orbitando la lámpara central)
  const SLIP_COUNT = 260
  const slipTex = trackTex(createFloatingSlipTexture())
  const slipGeo = trackGeo(new T.PlaneGeometry(0.28, 0.2))
  const slipMat = trackMat(
    new T.MeshStandardMaterial({
      map: slipTex,
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0xd9a042,
      emissiveIntensity: 0.34,
      side: T.DoubleSide,
    }),
  )
  const floatingSlips = new T.InstancedMesh(slipGeo, slipMat, SLIP_COUNT)
  floatingSlips.frustumCulled = false
  roomScene.add(floatingSlips)

  const slipSeeds = Array.from({ length: SLIP_COUNT }, (_, i) => {
    const tier = i % 3
    return {
      tier,
      baseAngle: i * 2.3999632,
      radius: 1.45 + ((i * 37) % 100) * 0.036,
      targetRadius: 1.85 + tier * 0.92,
      baseY: 1.45 + ((i * 53) % 100) * 0.042,
      targetY: 2.35 + tier * 0.82,
      speed: (tier % 2 === 0 ? 1 : -1) * (0.14 + (i % 7) * 0.028),
      bobPhase: i * 0.71,
      scale: 0.78 + (i % 5) * 0.11,
    }
  })

  // 5. Tres atriles mnemotécnicos caminables (Atril del Agua, Atril de los Oficios, Atril del Sueño)
  const lecterns = LECTERN_SPECS.map((spec) => {
    const group = new T.Group()
    group.position.set(spec.x, 0, spec.z)
    roomScene.add(group)

    // Pedestal tallado de madera de cedro con zócalo escalonado
    const plinth = new T.Mesh(trackGeo(new T.CylinderGeometry(0.46, 0.56, 0.22, 8)), darkCedarMat)
    plinth.position.y = 0.11
    const shaft = new T.Mesh(trackGeo(new T.CylinderGeometry(0.18, 0.25, 0.96, 8)), cedarMat)
    shaft.position.y = 0.68
    const collar = new T.Mesh(trackGeo(new T.TorusGeometry(0.24, 0.035, 8, 18)), brassMat)
    collar.rotation.x = pi / 2
    collar.position.y = 1.14
    group.add(plinth, shaft, collar)

    // Cabezal giratorio del atril: pupitre inclinado + cuaderno abierto + prisma emisor
    const targetAngle = atan2(-spec.x, -spec.z)
    const turret = new T.Group()
    turret.position.y = 1.2
    turret.rotation.y = targetAngle + spec.initStep * (pi / 4)
    group.add(turret)

    const desk = new T.Mesh(unitBox, cedarMat)
    desk.scale.set(0.76, 0.08, 0.54)
    desk.rotation.x = 0.34
    desk.position.set(0, 0.08, -0.02)
    turret.add(desk)

    const openLedger = new T.Mesh(unitBox, parchmentMat)
    openLedger.scale.set(0.62, 0.04, 0.42)
    openLedger.rotation.x = 0.34
    openLedger.position.set(0, 0.13, -0.02)
    turret.add(openLedger)

    // Puntero de latón orientable + cristal mnemotécnico
    const pointerRing = new T.Mesh(trackGeo(new T.TorusGeometry(0.18, 0.028, 8, 20)), brassMat)
    pointerRing.position.set(0, 0.42, 0.16)
    turret.add(pointerRing)

    const emitterMat = trackMat(
      new T.MeshStandardMaterial({
        color: 0xffffff,
        emissive: spec.accent,
        emissiveIntensity: 0.95,
        roughness: 0.14,
        metalness: 0.2,
      }),
    )
    const emitter = new T.Mesh(unitOct, emitterMat)
    emitter.scale.setScalar(0.14)
    emitter.position.set(0, 0.42, 0.16)
    turret.add(emitter)
    const emitterHalo = addHalo(turret, 0, 0.42, 0.16, spec.accent, 1.35, 0.58)

    // Haz volumétrico saliendo del cabezal del atril hacia la dirección orientada (+Z local)
    const beamLen = hypot(spec.x, spec.z) - 0.25
    const beamPivot = new T.Group()
    beamPivot.position.set(0, 0.42, 0.22)
    // Inclinación ascendente suave hacia CHANDELIER_CORE.y = 2.25 desde y = 1.62
    const beamPitch = -atan2(CHANDELIER_CORE.y - 1.62, beamLen)
    beamPivot.rotation.x = beamPitch
    turret.add(beamPivot)

    const beamGeo = trackGeo(new T.CylinderGeometry(0.11, 0.22, 1, 16, 1, true))
    beamGeo.translate(0, 0.5, 0)
    beamGeo.rotateX(pi / 2)
    const beamMat = trackMat(createLecternBeamShader(spec.accent))
    const beamMesh = new T.Mesh(beamGeo, beamMat)
    beamPivot.add(beamMesh)

    const coreGeo = trackGeo(new T.CylinderGeometry(0.032, 0.055, 1, 10, 1, true))
    coreGeo.translate(0, 0.5, 0)
    coreGeo.rotateX(pi / 2)
    const coreMat = trackMat(
      new T.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.34,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const coreMesh = new T.Mesh(coreGeo, coreMat)
    beamPivot.add(coreMesh)

    beamPivot.scale.set(1, 1, beamLen * 0.54)

    const pedLight = new T.PointLight(spec.accent, 1.55, 8.5, 1.6)
    pedLight.position.set(0, 1.78, 0)
    group.add(pedLight)

    return {
      ...spec,
      group,
      turret,
      emitter,
      emitterMat,
      emitterHalo,
      beamPivot,
      beamMat,
      coreMat,
      pedLight,
      beamLen,
      targetAngle,
      step: spec.initStep,
      totalSteps: spec.initStep,
      visualStep: spec.initStep,
      alignedBlend: 0,
    }
  })

  // 6. Clímax volumétrico al resolver: columna dorada ascendente + coronas de luz en la bóveda
  const climaxGroup = new T.Group()
  climaxGroup.visible = false
  roomScene.add(climaxGroup)

  const climaxPillarUniforms = { uTime: { value: 0 }, uReveal: { value: 0 } }
  const climaxPillarMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: climaxPillarUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uReveal;
        varying vec2 vUv;
        void main() {
          float bands = 0.65 + 0.35 * sin(vUv.y * 24.0 - uTime * 3.4 + vUv.x * 12.56);
          float vert = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
          vec3 col = mix(vec3(1.0, 0.80, 0.36), vec3(0.68, 0.94, 1.0), vUv.y * 0.45);
          float a = bands * vert * uReveal * 0.54;
          if (a < 0.005) discard;
          gl_FragColor = vec4(col, a);
        }
      `,
    }),
  )
  const climaxPillar = new T.Mesh(trackGeo(new T.CylinderGeometry(0.95, 1.55, 7.6, 24, 1, true)), climaxPillarMat)
  climaxPillar.position.y = 3.9
  climaxGroup.add(climaxPillar)

  const climaxRingMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe490,
      transparent: true,
      opacity: 0.65,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  for (let i = 0; i < 3; i++) {
    const rMesh = new T.Mesh(trackGeo(new T.TorusGeometry(1.9 + i * 0.9, 0.025, 8, 48)), climaxRingMat)
    rMesh.rotation.x = pi / 2
    rMesh.position.y = 2.35 + i * 0.82
    climaxGroup.add(rMesh)
  }

  // 7. Ondas expansivas en el suelo + motas de polvo dorado + ráfaga de celebración
  const ringPlaneGeo = trackGeo(new T.PlaneGeometry(1, 1))
  const shockRings = Array.from({ length: 4 }, () => {
    const mat = trackMat(createShockwaveRingShader(0xffe084))
    const mesh = new T.Mesh(ringPlaneGeo, mat)
    mesh.rotation.x = -pi / 2
    mesh.visible = false
    roomScene.add(mesh)
    return { mesh, active: false, t: 0, dur: 0.9, maxScale: 4.5 }
  })

  const spawnRing = (x, y, z, colorHex, maxScale = 4.2, dur = 0.85) => {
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

  const DUST_COUNT = 108
  const dustMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe296,
      transparent: true,
      opacity: 0.66,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dustMesh = new T.InstancedMesh(unitOct, dustMat, DUST_COUNT)
  roomScene.add(dustMesh)

  const BURST_COUNT = 88
  const burstMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xfff2b2,
      transparent: true,
      opacity: 0.95,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const burstMesh = new T.InstancedMesh(unitOct, burstMat, BURST_COUNT)
  burstMesh.visible = false
  roomScene.add(burstMesh)
  const burstSeeds = Array.from({ length: BURST_COUNT }, (_, i) => ({
    a: i * 2.39996,
    spd: 1.45 + (i % 7) * 0.4,
    vy: 1.7 + (i % 5) * 0.52,
  }))

  // Estado interno mutable de la sala
  let isActive = false
  let solved = false
  let climaxReveal = 0
  let burstTimer = -1
  let lastT = 0
  let prevParent = null
  const entryPos = new T.Vector3(22, 0, -19)
  let entryYaw = 0

  const tmpPos = new T.Vector3()
  const tmpEuler = new T.Euler()
  const tmpQuat = new T.Quaternion()
  const tmpScale = new T.Vector3()
  const tmpMat = new T.Matrix4()

  const getPlayerPos = (overrideP) => overrideP || player?.root?.position || entryPos
  const countAligned = () => lecterns.reduce((acc, l) => acc + (l.step === 0 ? 1 : 0), 0)

  const nearestLecternIndex = (p) => {
    let best = -1
    let bestDist = 2.25
    for (let i = 0; i < lecterns.length; i++) {
      const d = hypot(lecterns[i].x - p.x, lecterns[i].z - p.z)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    return best
  }

  const isNearExit = (p) => p.z > 5.7 && abs(p.x) < 2.0

  function enter() {
    if (isActive) return true
    const root = player?.root
    if (root) {
      prevParent = root.parent || scene || null
      entryPos.copy(root.position)
      entryYaw = root.rotation.y
      roomScene.add(root)
      root.position.set(0, 0.04, 5.25)
      root.rotation.y = 0
    }
    if (contact) {
      roomScene.add(contact)
      contact.position.set(0, 0.045, 5.25)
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
    if (solved) {
      climaxReveal = 1
      climaxGroup.visible = true
    }
    post?.setMood?.(INTERIOR_MOOD)
    tone?.(329.63, 0.6, 0, 0.048)
    tone?.(493.88, 0.78, 0.14, 0.044)
    sfx?.bellChime?.(587.33)
    say?.(
      solved
        ? 'Los letreros de la sala orbitan en calma dorada alrededor de la lámpara de los nombres.'
        : 'Entras a La Sala de los Letreros Vivos. Acércate a los tres atriles y pulsa E para dirigir sus haces hacia la lámpara central.',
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
    post?.setMood?.(CAP3_EXTERIOR_MOOD)
    tone?.(293.66, 0.42, 0, 0.038)
    return true
  }

  function setSolved(v) {
    solved = Boolean(v)
    if (solved) {
      for (const lc of lecterns) {
        lc.step = 0
        lc.totalSteps = Math.ceil(lc.totalSteps / 8) * 8
        lc.visualStep = lc.totalSteps
        lc.alignedBlend = 1
        lc.turret.rotation.y = lc.targetAngle
        lc.beamPivot.scale.set(1, 1, lc.beamLen)
        lc.beamMat.uniforms.uAligned.value = 1
      }
      climaxReveal = 1
      climaxGroup.visible = true
      climaxPillarUniforms.uReveal.value = 1
    } else {
      for (const lc of lecterns) {
        lc.step = lc.initStep
        lc.totalSteps = lc.initStep
        lc.visualStep = lc.initStep
        lc.alignedBlend = 0
        lc.turret.rotation.y = lc.targetAngle + lc.visualStep * (pi / 4)
        lc.beamPivot.scale.set(1, 1, lc.beamLen * 0.54)
        lc.beamMat.uniforms.uAligned.value = 0
      }
      climaxReveal = 0
      climaxGroup.visible = false
      climaxPillarUniforms.uReveal.value = 0
    }
  }

  function act() {
    if (!isActive) return false
    const p = getPlayerPos()

    if (isNearExit(p)) {
      leave()
      return true
    }

    const idx = nearestLecternIndex(p)
    if (idx >= 0) {
      const lc = lecterns[idx]
      if (solved) {
        sfx?.bellChime?.(587 + idx * 82)
        spawnRing(0, 0.12, 0, 0xffe488, 5.0, 0.95)
        say?.('Los tres atriles sostienen ya la corona de nombres. Regresa a la plaza por el arco sur.')
        return true
      }

      if (lc.step === 0) {
        sfx?.bellChime?.(523.25 + idx * 66)
        spawnRing(lc.x, 0.1, lc.z, lc.accent, 2.7, 0.72)
        say?.(`${lc.name} ya ilumina la lámpara central. Orienta los demás atriles.`)
        return true
      }

      // Gira el lector del atril 45° hacia su alineación
      lc.totalSteps += 1
      lc.step = lc.totalSteps % 8
      tone?.(277 + lc.step * 24, 0.36, 0, 0.048)

      if (lc.step === 0) {
        const aligned = countAligned()
        sfx?.bellChime?.(587.33 + idx * 88)
        spawnRing(lc.x, 0.1, lc.z, 0xffe28a, 3.6, 0.86)
        spawnRing(0, 0.12, 0, 0xffe28a, 4.4, 0.95)

        if (aligned === lecterns.length) {
          solved = true
          climaxGroup.visible = true
          burstTimer = 0
          burstMesh.visible = true
          spawnRing(0, 0.14, 0, 0xffe692, 9.4, 1.45)
          for (const other of lecterns) {
            spawnRing(other.x, 0.1, other.z, other.accent, 4.0, 1.05)
          }
          sfx?.solveFanfare?.()
          ;[329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77].forEach((freq, i) => {
            tone?.(freq, 1.85, i * 0.12, 0.052)
          })
          say?.(
            '¡Los tres atriles convergen en la lámpara central! Los letreros vivos se ordenan bajo la bóveda: recibes el Sello de los Nombres.',
            7400,
          )
          onSolved?.()
        } else {
          say?.(`${lc.name} queda alineado con la lámpara de los nombres (${aligned} / 3 atriles).`)
        }
      } else {
        sfx?.bellChime?.(392 + idx * 44)
        spawnRing(lc.x, 0.1, lc.z, lc.accent, 2.4, 0.64)
        say?.(`${lc.name} gira 45° con un compás de latón. Sigue dirigiendo su haz hacia el centro.`)
      }
      return true
    }

    if (hypot(p.x, p.z) < 2.45) {
      const aligned = countAligned()
      sfx?.bellChime?.(440)
      spawnRing(0, 0.12, 0, 0xffd978, 3.4, 0.8)
      say?.(
        solved
          ? 'La lámpara de los nombres sostiene en armonía cada papeleta del archivo.'
          : `La lámpara de los nombres aguarda la convergencia de los tres atriles (${aligned} / 3 alineados).`,
      )
      return true
    }

    say?.(
      solved
        ? 'Camina hacia el arco luminoso del sur para regresar a la plaza.'
        : 'Acércate a uno de los tres atriles de cedro y pulsa E para girar su haz luminoso.',
    )
    return true
  }

  function free(x, z) {
    // Recinto circular caminable dentro de los anaqueles del archivo
    if (hypot(x, z) >= R_WALK) return false
    // Estrado central bajo la lámpara de los nombres
    if (hypot(x, z) < 1.48) return false
    // Colisionadores compactos de los 3 atriles mnemotécnicos
    for (const lc of lecterns) {
      if (hypot(x - lc.x, z - lc.z) < 0.78) return false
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

    // Encuadre cinematográfico interior (lente 100% despejado sin arcos ni cornisas en primer plano)
    if (cam) {
      const aspect = cam.aspect || 1.6
      const close = max(0, 1.35 - aspect)
      const lift = solved ? 0.28 * climaxReveal : 0
      cam.position.set(p.x * (0.35 + close * 0.46), 5.65 + close * 2.0 + lift, 9.55 + close * 2.8)
      cam.lookAt(p.x * (0.4 + close * 0.42), 1.65 + (solved ? 0.42 * climaxReveal : 0), p.z * 0.4 - 0.45)
    }
    if (contact) {
      contact.position.set(p.x, 0.045, p.z)
    }

    const alignedCount = countAligned()

    // Lámpara central de los nombres girando suavemente
    ringBig.rotation.y = t * (0.12 + alignedCount * 0.04)
    ringMid.rotation.y = -t * (0.2 + alignedCount * 0.06)
    coreCrystal.rotation.y = t * (0.8 + alignedCount * 0.3)
    coreCrystal.position.y = CHANDELIER_CORE.y + 0.06 * sin(t * 2.2)
    coreCrystalMat.emissiveIntensity = 1.0 + alignedCount * 0.3 + (solved ? 0.65 : 0) + 0.14 * sin(t * 3.4)
    coreLight.intensity = 2.8 + alignedCount * 0.75 + (solved ? 1.65 : 0) + 0.25 * sin(t * 2.8)
    coreHalo.scale.setScalar(2.2 + alignedCount * 0.35 + (solved ? 0.9 : 0) + 0.16 * sin(t * 2.6))

    // Shader del suelo de libro mayor
    floorShaderMat.uniforms.uTime.value = t
    floorShaderMat.uniforms.uAligned.value +=
      (alignedCount - floorShaderMat.uniforms.uAligned.value) * (1 - Math.exp(-dt * 4))
    const targetPower = 0.62 + alignedCount * 0.18 + (solved ? 0.34 : 0)
    floorShaderMat.uniforms.uPower.value +=
      (targetPower - floorShaderMat.uniforms.uPower.value) * (1 - Math.exp(-dt * 4))

    // Actualizar 3 atriles mnemotécnicos y sus haces dorados
    const ease = 1 - Math.exp(-dt * 9.5)
    for (let i = 0; i < lecterns.length; i++) {
      const lc = lecterns[i]
      lc.visualStep += (lc.totalSteps - lc.visualStep) * ease
      lc.turret.rotation.y = lc.targetAngle + lc.visualStep * (pi / 4)

      const alignedTarget = lc.step === 0 ? 1 : 0
      lc.alignedBlend += (alignedTarget - lc.alignedBlend) * (1 - Math.exp(-dt * 6.5))
      const ab = lc.alignedBlend

      lc.beamMat.uniforms.uTime.value = t + i * 1.15
      lc.beamMat.uniforms.uAligned.value = ab
      lc.beamPivot.scale.set(1 + ab * 0.16, 1 + ab * 0.16, lc.beamLen * (0.54 + 0.46 * ab))

      lc.coreMat.opacity = 0.28 + 0.52 * ab
      lc.coreMat.color.setHex(ab > 0.55 ? 0xffe99a : lc.accent)
      lc.emitter.rotation.y = t * (1.1 + ab * 1.6) + i
      lc.emitterMat.emissiveIntensity = 0.85 + 0.95 * ab + 0.14 * sin(t * 3.8 + i)
      lc.emitterHalo.scale.setScalar(1.3 + 0.55 * ab + 0.12 * sin(t * 3.2 + i))
      lc.pedLight.intensity = 1.45 + 1.4 * ab
    }

    // Velas laterales y arco de salida
    for (const ch of candleHalos) {
      ch.sprite.scale.setScalar(1.48 + 0.16 * sin(t * 3.2 + ch.phase))
    }
    for (const cl of candleLights) {
      cl.light.intensity = 1.7 + 0.22 * sin(t * 3.0 + cl.phase)
    }
    exitGlowMat.opacity = 0.4 + 0.16 * sin(t * 2.4)

    // Clímax volumétrico al resolver
    if (solved || climaxReveal > 0.002) {
      const targetReveal = solved ? 1 : 0
      climaxReveal += (targetReveal - climaxReveal) * (1 - Math.exp(-dt * 2.1))
      climaxGroup.visible = climaxReveal > 0.005
      if (climaxGroup.visible) {
        climaxPillarUniforms.uTime.value = t
        climaxPillarUniforms.uReveal.value = climaxReveal
        climaxRingMat.opacity = 0.65 * climaxReveal * (0.85 + 0.15 * sin(t * 2.1))
        climaxGroup.rotation.y = t * 0.14
      }
    }

    // Actualizar las 260 papeletas flotantes orbitando (se ordenan en 3 anillos dorados al resolver)
    slipMat.emissiveIntensity = 0.3 + alignedCount * 0.14 + climaxReveal * 0.45
    for (let i = 0; i < SLIP_COUNT; i++) {
      const s = slipSeeds[i]
      const ang = s.baseAngle + t * s.speed * (1 - climaxReveal * 0.35)
      const rad = s.radius + (s.targetRadius - s.radius) * climaxReveal
      const yy =
        s.baseY +
        (s.targetY - s.baseY) * climaxReveal +
        sin(t * 1.15 + s.bobPhase) * (0.24 - climaxReveal * 0.14)
      tmpPos.set(cos(ang) * rad, yy, sin(ang) * rad)
      tmpEuler.set(
        0.22 * sin(t * 1.4 + s.bobPhase),
        -ang + pi * 0.5,
        0.16 * cos(t * 1.1 + s.bobPhase),
      )
      tmpQuat.setFromEuler(tmpEuler)
      tmpScale.setScalar(s.scale)
      tmpMat.compose(tmpPos, tmpQuat, tmpScale)
      floatingSlips.setMatrixAt(i, tmpMat)
    }
    floatingSlips.instanceMatrix.needsUpdate = true

    // Ondas expansivas en el suelo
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

    // Ráfaga de celebración al resolver
    if (burstTimer >= 0) {
      burstTimer += dt
      if (burstTimer > 2.8) {
        burstTimer = -1
        burstMesh.visible = false
      } else {
        const fade = max(0, 1 - burstTimer / 2.8)
        burstMat.opacity = fade * 0.95
        tmpQuat.identity()
        for (let i = 0; i < BURST_COUNT; i++) {
          const bs = burstSeeds[i]
          const rad = 0.35 + bs.spd * burstTimer * (1 - burstTimer * 0.14)
          const bx = cos(bs.a + burstTimer * 1.25) * rad
          const bz = sin(bs.a + burstTimer * 1.25) * rad
          const by = 1.9 + bs.vy * burstTimer - 0.36 * burstTimer * burstTimer
          const sc = (0.042 + 0.016 * sin(i + burstTimer * 10)) * fade
          tmpPos.set(bx, max(0.14, by), bz)
          tmpScale.setScalar(sc)
          tmpMat.compose(tmpPos, tmpQuat, tmpScale)
          burstMesh.setMatrixAt(i, tmpMat)
        }
        burstMesh.instanceMatrix.needsUpdate = true
      }
    }

    // Motas doradas flotando bajo la bóveda del archivo
    tmpQuat.identity()
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = t * (solved ? 0.38 : 0.16) + i * 2.39996
      const rad = solved ? 1.7 + (i % 9) * 0.48 : 0.95 + (i % 12) * 0.45
      const mx = cos(a) * rad + sin(t * 0.48 + i) * 0.16
      const mz = sin(a) * rad + cos(t * 0.44 + i) * 0.16
      const my = ((i * 0.31 + t * (solved ? 0.56 : 0.2)) % 5.2) + 0.25
      const sc = 0.019 + 0.011 * sin(t * 2.2 + i)
      tmpPos.set(mx, my, mz)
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
      if (isNearExit(p)) return 'Salir a la plaza'
      const idx = nearestLecternIndex(p)
      if (idx >= 0) {
        if (solved) return ''
        const lc = lecterns[idx]
        return lc.step === 0 ? `${lc.name} (alineado)` : `Girar · ${lc.name}`
      }
      if (hypot(p.x, p.z) < 2.45) {
        return solved ? 'Contemplar la corona de nombres' : 'Examinar la lámpara de los nombres'
      }
      return ''
    },
    get goal() {
      if (solved) return 'Vuelve a la plaza de la vigilia'
      const aligned = countAligned()
      if (aligned === 0) return 'Alinea los 3 atriles hacia la lámpara de los nombres'
      if (aligned === 1) return 'Orienta los 2 atriles restantes hacia la lámpara central'
      return 'Alinea el último atril hacia la lámpara central'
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
