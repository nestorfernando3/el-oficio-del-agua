// Encanto 3D · Capítulo 4 (Época IV): La Platería Secreta del Patio.
// Recinto interior de adobe cálido y carbón alumbrado por velas con suelo procedural de baldosas
// hidráulicas y peces de latón incrustados, hogar central de crisol con un carrusel flotante de
// diecisiete peces diminutos de oro, vitrina y banco de orfebre, y 3 pedestales de oficio
// (Crisol del Oro, Fuelle del Viento, Yunque de la Filigrana) cuyos haces despiertan el aro áureo.
// Licencia del código: GPL-3.0 · Contenido y diseños originales: CC BY-SA 4.0.

import * as T from 'three'
import { bloom } from '../../encantos.js'

const { sin, cos, atan2, hypot, max, min, abs, PI: pi, SQRT1_2 } = Math

const R_WALL = 7.3
const R_CORNER = R_WALL / cos(pi / 8)
const R_WALK = 6.55
const WALL_HEIGHT = 5.4
const CRUCIBLE_POS = new T.Vector3(0, 1.82, 0)

const PEDESTAL_SPECS = [
  {
    id: 'crisol',
    name: 'Crisol del Oro',
    x: -4.1,
    z: 2.1,
    initStep: 6,
    accent: 0xffb838,
  },
  {
    id: 'fuelle',
    name: 'Fuelle del Viento',
    x: 0,
    z: -4.4,
    initStep: 5,
    accent: 0xff7e3e,
  },
  {
    id: 'yunque',
    name: 'Yunque de la Filigrana',
    x: 4.1,
    z: 2.1,
    initStep: 7,
    accent: 0xffe07d,
  },
]

const BENCH_SPECS = [
  { x: -5.7, z: -1.35, rotY: pi / 2, kind: 'anvil' },
  { x: 5.7, z: -1.35, rotY: -pi / 2, kind: 'vitrine' },
]

const INTERIOR_MOOD = {
  bloom: 0.44,
  threshold: 0.88,
  exposure: 1.05,
  vignette: 0.30,
  warmth: 0.22,
}

const CAP4_EXTERIOR_MOOD = {
  bloom: 0.34,
  threshold: 0.94,
  exposure: 1.01,
  vignette: 0.36,
  warmth: 0.24,
}

// Suelo procedural exclusivo: baldosas de barro cocido y carbón con 17 peces de latón incrustados en círculo.
function createBrassFishFloorTextures(floorRadius) {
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

  // Base radial de terracota tostada y piedra de carbón
  const baseGrad = c.createRadialGradient(half, half, 36, half, half, half)
  baseGrad.addColorStop(0, '#4f2718')
  baseGrad.addColorStop(0.38, '#381e15')
  baseGrad.addColorStop(0.76, '#261712')
  baseGrad.addColorStop(1, '#1a110e')
  c.fillStyle = baseGrad
  c.fillRect(0, 0, size, size)

  rc.fillStyle = '#cfcfcf'
  rc.fillRect(0, 0, roughSize, roughSize)

  // Retícula de losas artesanales de barro cocido y pizarra
  const tile = 64
  for (let gx = 0; gx < size; gx += tile) {
    for (let gy = 0; gy < size; gy += tile) {
      const idx = (gx / tile + gy / tile) & 1
      c.fillStyle = idx === 0 ? 'rgba(138, 62, 34, 0.22)' : 'rgba(26, 20, 18, 0.26)'
      c.fillRect(gx + 2, gy + 2, tile - 4, tile - 4)
      c.strokeStyle = 'rgba(18, 10, 7, 0.45)'
      c.lineWidth = 2
      c.strokeRect(gx + 1, gy + 1, tile - 2, tile - 2)
    }
  }

  // Granulado mineral y ceniza de fragua
  for (let i = 0; i < 1600; i++) {
    const px = ((i * 211.7 + sin(i * 1.7) * 29) % size + size) % size
    const py = ((i * 383.3 + cos(i * 2.1) * 27) % size + size) % size
    c.fillStyle = i % 3 === 0 ? 'rgba(255, 198, 118, 0.05)' : 'rgba(12, 8, 6, 0.09)'
    c.fillRect(px, py, 3, 3)
  }

  const strokeBrass = (drawFn, width, color = '#dda43f') => {
    c.save()
    c.strokeStyle = color
    c.lineWidth = width
    drawFn(c, half, 1)
    c.stroke()
    c.restore()

    rc.save()
    rc.strokeStyle = '#363636'
    rc.lineWidth = max(1.5, width * 0.65)
    drawFn(rc, rHalf, 0.5)
    rc.stroke()
    rc.restore()
  }

  const fillBrass = (drawFn, color = '#eab850') => {
    c.save()
    c.fillStyle = color
    drawFn(c, half, 1)
    c.fill()
    c.restore()

    rc.save()
    rc.fillStyle = '#2d2d2d'
    drawFn(rc, rHalf, 0.5)
    rc.fill()
    rc.restore()
  }

  // Cenefa octogonal exterior de terracota y latón coincidente con los muros de adobe
  const drawOctagon = (ctx, cx, cy, apothem) => {
    const cr = apothem / cos(pi / 8)
    ctx.beginPath()
    for (let k = 0; k < 8; k++) {
      const a = pi / 8 + (k * pi) / 4
      const vx = cx + cos(a) * cr
      const vy = cy + sin(a) * cr
      if (k === 0) ctx.moveTo(vx, vy)
      else ctx.lineTo(vx, vy)
    }
    ctx.closePath()
  }

  const wallPx = (R_WALL / floorRadius) * half
  c.save()
  drawOctagon(c, half, half, wallPx - 8)
  c.strokeStyle = '#6c2d1b'
  c.lineWidth = 42
  c.stroke()
  drawOctagon(c, half, half, wallPx - 29)
  c.strokeStyle = '#e0a843'
  c.lineWidth = 4
  c.stroke()
  drawOctagon(c, half, half, wallPx + 12)
  c.strokeStyle = '#b97b2c'
  c.lineWidth = 3
  c.stroke()
  c.restore()

  // Círculos concéntricos de orfebrería en latón pulido
  for (const [r, w, col] of [
    [104, 4.5, '#f2ca6b'],
    [192, 3.0, '#cf9334'],
    [296, 5.2, '#f0c464'],
    [378, 3.8, '#d49a3a'],
  ]) {
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr, ctr, r * sc, 0, pi * 2)
      },
      w,
      col,
    )
  }

  // 17 siluetas de peces de latón incrustados nadando en círculo alrededor del crisol central
  const drawInlaidFish = (ctx, ctr, sc, angle, rad, scaleLen) => {
    const fx = ctr + cos(angle) * rad * sc
    const fy = ctr + sin(angle) * rad * sc
    ctx.save()
    ctx.translate(fx, fy)
    ctx.rotate(angle + pi / 2)
    ctx.beginPath()
    ctx.moveTo(scaleLen * sc, 0)
    ctx.quadraticCurveTo(0, -scaleLen * 0.48 * sc, -scaleLen * 0.68 * sc, 0)
    ctx.lineTo(-scaleLen * 1.15 * sc, -scaleLen * 0.38 * sc)
    ctx.lineTo(-scaleLen * 0.96 * sc, 0)
    ctx.lineTo(-scaleLen * 1.15 * sc, scaleLen * 0.38 * sc)
    ctx.lineTo(-scaleLen * 0.68 * sc, 0)
    ctx.quadraticCurveTo(0, scaleLen * 0.48 * sc, scaleLen * sc, 0)
    ctx.closePath()
    ctx.restore()
  }

  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * pi * 2 - pi / 2
    fillBrass((ctx, ctr, sc) => drawInlaidFish(ctx, ctr, sc, a, 244, 24), i % 2 === 0 ? '#f2c864' : '#d6993a')
  }

  // Líneas doradas de latón enlazando el crisol central con los 3 pedestales de oficio
  for (const spec of PEDESTAL_SPECS) {
    const px = half + (spec.x / floorRadius) * half
    const py = half + (spec.z / floorRadius) * half
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr, ctr)
        ctx.lineTo(ctr + (spec.x / floorRadius) * ctr, ctr + (spec.z / floorRadius) * ctr)
      },
      6,
      '#f5ce70',
    )
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr + (spec.x / floorRadius) * ctr, ctr + (spec.z / floorRadius) * ctr, 54 * sc, 0, pi * 2)
      },
      5,
      '#f0c25e',
    )
    c.fillStyle = '#24140f'
    c.beginPath()
    c.arc(px, py, 43, 0, pi * 2)
    c.fill()
    for (let s = 0; s < 8; s++) {
      const ta = (s * pi) / 4
      c.strokeStyle = '#eab54f'
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(px + cos(ta) * 43, py + sin(ta) * 43)
      c.lineTo(px + cos(ta) * 54, py + sin(ta) * 54)
      c.stroke()
    }
  }

  // Medallón central de piedra negra bajo el hogar del crisol
  c.fillStyle = '#1b1310'
  c.beginPath()
  c.arc(half, half, 96, 0, pi * 2)
  c.fill()
  fillBrass(
    (ctx, ctr, sc) => {
      ctx.beginPath()
      ctx.arc(ctr, ctr, 38 * sc, 0, pi * 2)
    },
    '#ebaa3e',
  )

  const colorTex = new T.CanvasTexture(colorCanvas)
  colorTex.colorSpace = T.SRGBColorSpace
  colorTex.anisotropy = 4
  const roughTex = new T.CanvasTexture(roughCanvas)
  roughTex.anisotropy = 4
  return { colorTex, roughTex }
}

// Textura procedural de paredes de adobe terracota cálido con zócalo de carbón y filetes de latón.
function createAdobeWallTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#5a2b1c')
  g.addColorStop(0.52, '#7d3d25')
  g.addColorStop(0.76, '#65311f')
  g.addColorStop(1, '#261814')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)

  // Sutil textura de adobe encalado a mano
  for (let i = 0; i < 1200; i++) {
    const px = (i * 179.3) % 512
    const py = (i * 307.9) % 380
    c.fillStyle = i % 2 === 0 ? 'rgba(255, 212, 160, 0.045)' : 'rgba(28, 12, 6, 0.065)'
    c.fillRect(px, py, 6, 3)
  }

  // Friso superior de latón repujado
  c.fillStyle = '#cf9538'
  c.fillRect(0, 24, 512, 5)
  c.fillRect(0, 48, 512, 3)
  for (let x = 20; x < 512; x += 40) {
    c.fillStyle = '#f2c86a'
    c.beginPath()
    c.arc(x, 36, 4.2, 0, pi * 2)
    c.fill()
  }

  // Zócalo inferior de carbón vitrificado y baldosas geométricas terracota-oro
  const dadoY = 386
  c.fillStyle = '#d99e3c'
  c.fillRect(0, dadoY - 8, 512, 8)
  c.fillStyle = '#221714'
  c.fillRect(0, dadoY, 512, 512 - dadoY)

  const tile = 64
  for (let tx = 0; tx < 512; tx += tile) {
    for (let ty = dadoY; ty < 512; ty += tile) {
      const cx = tx + tile / 2
      const cy = ty + tile / 2
      c.strokeStyle = '#6c3420'
      c.lineWidth = 3
      c.strokeRect(tx + 3, ty + 3, tile - 6, tile - 6)
      c.fillStyle = '#b97c2f'
      c.beginPath()
      c.moveTo(cx, cy - 16)
      c.lineTo(cx + 16, cy)
      c.lineTo(cx, cy + 16)
      c.lineTo(cx - 16, cy)
      c.closePath()
      c.fill()
      c.fillStyle = '#221714'
      c.beginPath()
      c.arc(cx, cy, 6, 0, pi * 2)
      c.fill()
    }
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createFiligreeFloorShader() {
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
        float rotOuter = ang + uTime * (0.16 + uAligned * 0.05);
        float rotMid = ang - uTime * (0.24 + uAligned * 0.07);

        float r1 = ringLine(r, 0.84, 0.012);
        float r2 = ringLine(r, 0.58, 0.014);
        float r3 = ringLine(r, 0.32, 0.014);
        float ticks = pow(max(0.0, cos(rotOuter * 17.0)), 14.0) * ringLine(r, 0.58, 0.045);
        float sparks = pow(max(0.0, cos(rotMid * 8.0)), 18.0) * ringLine(r, 0.84, 0.032);
        float hearth = exp(-r * r * 10.5) * 0.5;
        float pulse = 0.86 + 0.14 * sin(uTime * 2.6 + r * 7.0);

        float mask = (r1 * 0.78 + r2 * 0.82 + r3 * 0.75 + ticks * 1.15 + sparks * 0.78 + hearth);
        mask *= smoothstep(1.0, 0.86, r) * pulse;

        vec3 ember = vec3(1.0, 0.56, 0.16);
        vec3 gold  = vec3(1.0, 0.86, 0.42);
        vec3 col = mix(ember, gold, clamp(0.45 + uAligned * 0.18 + ticks * 0.4, 0.0, 1.0));
        float alpha = clamp(mask * 0.48 * uPower, 0.0, 0.9);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
  })
}

function createArtisanBeamShader(accentHex) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uAligned: { value: 0 },
      uBaseColor: { value: new T.Color(accentHex) },
      uLockColor: { value: new T.Color(0xffe88c) },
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
        float fresnel = pow(abs(dot(vNormalV, vViewDir)), 1.25);
        float nearFade = smoothstep(0.0, 0.08, vUv.y);
        float farFade = mix(smoothstep(1.0, 0.15, vUv.y), smoothstep(1.0, 0.84, vUv.y) * 0.55 + 0.45, uAligned);
        float travel = 0.78 + 0.22 * sin(vUv.y * 20.0 - uTime * (4.0 + uAligned * 3.6));
        float streak = 0.84 + 0.16 * sin(vUv.x * 18.84 + uTime * 1.5);

        vec3 col = mix(uBaseColor, uLockColor, uAligned * 0.75);
        float alpha = fresnel * nearFade * farFade * travel * streak * mix(0.32, 0.58, uAligned);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * (1.18 + uAligned * 0.42), alpha);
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
        float ring2 = exp(-pow((r - max(0.0, uProgress - 0.16)) * 13.0, 2.0)) * 0.45;
        float fade = (1.0 - uProgress) * (1.0 - uProgress);
        float a = (ring + ring2) * fade * 0.88;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * 1.35, a);
      }
    `,
  })
}

export function createPlateriaRoom({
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
  roomScene.background = new T.Color(0x1f110c)
  roomScene.fog = new T.FogExp2(0x24130d, 0.017)
  if (envMap || scene?.environment) {
    roomScene.environment = envMap || scene.environment
  }

  // Geometrías primitivas compartidas
  const unitBox = trackGeo(new T.BoxGeometry(1, 1, 1))
  const unitCyl = trackGeo(new T.CylinderGeometry(1, 1, 1, 18))
  const unitOct = trackGeo(new T.OctahedronGeometry(1, 0))
  const unitSphere = trackGeo(new T.SphereGeometry(1, 14, 10))

  // Iluminación íntima de velas, adobe y brasas de oro
  const roomHemi = new T.HemisphereLight(0xffcb8a, 0x3b1b10, 0.78)
  const keyLight = new T.DirectionalLight(0xffbe72, 1.18)
  keyLight.position.set(-4.5, 8.8, 4.2)
  const rimLight = new T.DirectionalLight(0xff8e42, 0.54)
  rimLight.position.set(5.2, 6.2, -4.8)
  const crucibleLight = new T.PointLight(0xffaa38, 3.6, 15, 1.5)
  crucibleLight.position.copy(CRUCIBLE_POS)
  roomScene.add(roomHemi, keyLight, rimLight, crucibleLight)

  // Materiales propios del santuario de adobe y oro
  const goldMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffd15c,
      metalness: 0.9,
      roughness: 0.18,
      emissive: 0x804606,
      emissiveIntensity: 0.36,
      envMapIntensity: 1.5,
    }),
  )
  const brassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xd99c3c,
      metalness: 0.84,
      roughness: 0.26,
      emissive: 0x3a2004,
      emissiveIntensity: 0.22,
      envMapIntensity: 1.35,
    }),
  )
  const copperMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xc46734,
      metalness: 0.8,
      roughness: 0.3,
      emissive: 0x321204,
      emissiveIntensity: 0.18,
    }),
  )
  const charcoalStoneMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0x2b221f,
      roughness: 0.84,
      metalness: 0.1,
    }),
  )
  const cedarMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0x4e2b19,
      roughness: 0.72,
      metalness: 0.06,
    }),
  )
  const ironMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0x2a292d,
      roughness: 0.44,
      metalness: 0.78,
    }),
  )
  const waxMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf4e3be,
      roughness: 0.78,
      metalness: 0.02,
    }),
  )
  const flameMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffdc78,
    }),
  )

  // 1. Suelo procedural de baldosas de barro cocido y 17 peces de latón incrustados
  const floorRadius = 8.2
  const { colorTex: floorColorTex, roughTex: floorRoughTex } = createBrassFishFloorTextures(floorRadius)
  trackTex(floorColorTex)
  trackTex(floorRoughTex)
  const floorMesh = new T.Mesh(
    trackGeo(new T.CircleGeometry(floorRadius, 64)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0xffffff,
        map: floorColorTex,
        roughnessMap: floorRoughTex,
        roughness: 0.9,
        metalness: 0.34,
        envMapIntensity: 1.1,
      }),
    ),
  )
  floorMesh.rotation.x = -pi / 2
  roomScene.add(floorMesh)

  const floorRingMat = trackMat(createFiligreeFloorShader())
  const floorRingMesh = new T.Mesh(trackGeo(new T.PlaneGeometry(11.4, 11.4)), floorRingMat)
  floorRingMesh.rotation.x = -pi / 2
  floorRingMesh.position.y = 0.022
  roomScene.add(floorRingMesh)

  // 2. Cámara octogonal de adobe cálido, zócalo de carbón, vigas de cedro y nichos con velas
  const wallTex = trackTex(createAdobeWallTexture())
  const wallMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffffff,
      map: wallTex,
      roughness: 0.86,
      metalness: 0.05,
      side: T.FrontSide,
    }),
  )

  const sideWidth = 2 * R_WALL * Math.tan(pi / 8)
  const fullWallGeo = trackGeo(new T.PlaneGeometry(sideWidth + 0.14, WALL_HEIGHT))
  const lowDadoGeo = trackGeo(new T.BoxGeometry(sideWidth + 0.1, 0.56, 0.24))
  const pilasterGeo = trackGeo(new T.BoxGeometry(0.42, WALL_HEIGHT + 0.15, 0.42))
  const candleHalos = []

  // Lados del octágono (3, 4, 5 son el frente sur para la cámara → 100% despejados de obstáculos en encuadre)
  for (let k = 0; k < 8; k++) {
    const normalAngle = (k * pi) / 4
    const nx = sin(normalAngle)
    const nz = -cos(normalAngle)
    const wx = nx * R_WALL
    const wz = nz * R_WALL
    const isCameraSide = k === 3 || k === 4 || k === 5

    if (!isCameraSide) {
      const panel = new T.Mesh(fullWallGeo, wallMat)
      panel.position.set(wx, WALL_HEIGHT / 2, wz)
      panel.lookAt(0, WALL_HEIGHT / 2, 0)
      roomScene.add(panel)

      // Viga horizontal de cedro coronando los muros visibles (norte, noreste, noroeste, este, oeste)
      const beam = new T.Mesh(unitBox, cedarMat)
      beam.scale.set(sideWidth + 0.2, 0.22, 0.28)
      beam.position.set(nx * (R_WALL - 0.12), WALL_HEIGHT - 0.1, nz * (R_WALL - 0.12))
      beam.lookAt(0, WALL_HEIGHT - 0.1, 0)
      roomScene.add(beam)

      // Hornacina con trío de velas encendidas en muros NW, N, NE, E y W
      const nicheGroup = new T.Group()
      nicheGroup.position.set(nx * (R_WALL - 0.14), 2.55, nz * (R_WALL - 0.14))
      nicheGroup.lookAt(0, 2.55, 0)

      const recess = new T.Mesh(unitBox, charcoalStoneMat)
      recess.scale.set(1.22, 1.38, 0.18)
      nicheGroup.add(recess)

      const shelf = new T.Mesh(unitBox, cedarMat)
      shelf.scale.set(1.36, 0.1, 0.34)
      shelf.position.set(0, -0.68, 0.12)
      nicheGroup.add(shelf)

      const archTop = new T.Mesh(trackGeo(new T.TorusGeometry(0.6, 0.05, 8, 18, pi)), brassMat)
      archTop.position.set(0, 0.66, 0.1)
      nicheGroup.add(archTop)

      for (const [cx, ch] of [
        [-0.32, 0.36],
        [0, 0.48],
        [0.32, 0.3],
      ]) {
        const candle = new T.Mesh(unitCyl, waxMat)
        candle.scale.set(0.055, ch, 0.055)
        candle.position.set(cx, -0.63 + ch / 2, 0.16)
        nicheGroup.add(candle)
        const flame = new T.Mesh(unitOct, flameMat)
        flame.scale.set(0.036, 0.072, 0.036)
        flame.position.set(cx, -0.63 + ch + 0.06, 0.16)
        nicheGroup.add(flame)
      }
      candleHalos.push({
        sprite: addHalo(nicheGroup, 0, -0.1, 0.24, 0xffbe55, 2.2, 0.44),
        phase: k * 1.4,
      })
      roomScene.add(nicheGroup)
    } else if (k === 3 || k === 5) {
      const curb = new T.Mesh(lowDadoGeo, charcoalStoneMat)
      curb.position.set(wx, 0.28, wz)
      curb.lookAt(0, 0.28, 0)
      roomScene.add(curb)

      const rail = new T.Mesh(unitBox, brassMat)
      rail.scale.set(sideWidth + 0.08, 0.07, 0.28)
      rail.position.set(wx, 0.58, wz)
      rail.lookAt(0, 0.58, 0)
      roomScene.add(rail)
    }

    // Pilastras de cedro oscuro en las esquinas (bajas en las dos esquinas frontales sur para cámara limpia)
    const ca = normalAngle + pi / 8
    const cx = sin(ca) * (R_CORNER - 0.18)
    const cz = -cos(ca) * (R_CORNER - 0.18)
    const isFrontCorner = k === 3 || k === 4
    const colH = isFrontCorner ? 1.3 : WALL_HEIGHT
    const pil = new T.Mesh(pilasterGeo, cedarMat)
    pil.scale.set(1, colH / (WALL_HEIGHT + 0.15), 1)
    pil.position.set(cx, colH / 2, cz)
    pil.rotation.y = ca
    roomScene.add(pil)
  }

  // Techumbre abovedada cálida elevada (y >= 5.4 m, sin vigas bajas que crucen el borde superior del encuadre)
  const ceilingDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(R_CORNER + 0.2, 24, 14, 0, pi * 2, 0, pi * 0.45)),
    trackMat(new T.MeshBasicMaterial({ color: 0x26140e, side: T.BackSide })),
  )
  ceilingDome.position.y = WALL_HEIGHT - 0.2
  roomScene.add(ceilingDome)

  // Umbral luminoso de salida al patio en el borde sur (0, 0, 6.65)
  const exitGlowMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffc86a,
      transparent: true,
      opacity: 0.56,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const exitStrip = new T.Mesh(unitBox, exitGlowMat)
  exitStrip.scale.set(2.8, 0.04, 0.34)
  exitStrip.position.set(0, 0.03, 6.65)
  roomScene.add(exitStrip)
  for (const side of [-1, 1]) {
    const postMesh = new T.Mesh(unitCyl, brassMat)
    postMesh.scale.set(0.1, 1.25, 0.1)
    postMesh.position.set(side * 1.55, 0.625, 6.68)
    roomScene.add(postMesh)
    const finial = new T.Mesh(unitOct, goldMat)
    finial.scale.setScalar(0.15)
    finial.position.set(side * 1.55, 1.34, 6.68)
    roomScene.add(finial)
    addHalo(roomScene, side * 1.55, 1.38, 6.68, 0xffca68, 1.45, 0.52)
  }

  // 3. Pieza central: Crisol Mayor de piedra negra y cobre + Carrusel flotante de 17 peces de oro
  const hearthGroup = new T.Group()
  roomScene.add(hearthGroup)

  const hearthStep = new T.Mesh(trackGeo(new T.CylinderGeometry(1.38, 1.52, 0.16, 16)), charcoalStoneMat)
  hearthStep.position.y = 0.08
  hearthGroup.add(hearthStep)
  const hearthRim = new T.Mesh(trackGeo(new T.TorusGeometry(1.4, 0.035, 8, 28)), brassMat)
  hearthRim.rotation.x = pi / 2
  hearthRim.position.y = 0.16
  hearthGroup.add(hearthRim)

  // Pedestal de fragua y cuenco del Crisol Mayor
  const hearthCol = new T.Mesh(trackGeo(new T.CylinderGeometry(0.58, 0.74, 0.88, 12)), charcoalStoneMat)
  hearthCol.position.y = 0.6
  hearthGroup.add(hearthCol)

  const crucibleBowl = new T.Mesh(trackGeo(new T.CylinderGeometry(0.76, 0.44, 0.48, 16)), copperMat)
  crucibleBowl.position.y = 1.24
  hearthGroup.add(crucibleBowl)
  const crucibleLip = new T.Mesh(trackGeo(new T.TorusGeometry(0.76, 0.055, 8, 28)), brassMat)
  crucibleLip.rotation.x = pi / 2
  crucibleLip.position.y = 1.48
  hearthGroup.add(crucibleLip)

  // Superficie viva de oro fundido en la boca del crisol
  const moltenMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe07a,
      emissive: 0xff8c1a,
      emissiveIntensity: 1.55,
      roughness: 0.16,
      metalness: 0.35,
    }),
  )
  const moltenPool = new T.Mesh(trackGeo(new T.CircleGeometry(0.68, 24)), moltenMat)
  moltenPool.rotation.x = -pi / 2
  moltenPool.position.y = 1.46
  hearthGroup.add(moltenPool)

  const crucibleCoreHalo = addHalo(hearthGroup, 0, 1.85, 0, 0xffbe48, 2.5, 0.62)

  // Carrusel central flotante de 17 peces diminutos de oro suspendidos sobre el crisol
  const carouselGroup = new T.Group()
  carouselGroup.position.set(0, 2.15, 0)
  roomScene.add(carouselGroup)

  // Aro sutil de filigrana dorada sobre el cual nadan los 17 peces
  const fishRingMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe07d,
      emissive: 0xd48318,
      emissiveIntensity: 0.55,
      metalness: 0.88,
      roughness: 0.2,
    }),
  )
  const carouselHaloRing = new T.Mesh(trackGeo(new T.TorusGeometry(1.38, 0.022, 8, 56)), fishRingMat)
  carouselHaloRing.rotation.x = pi / 2
  carouselGroup.add(carouselHaloRing)

  const fishBodyGeo = trackGeo(new T.SphereGeometry(0.088, 12, 8))
  const fishTailGeo = trackGeo(new T.ConeGeometry(0.072, 0.17, 4))
  const fishFinGeo = trackGeo(new T.ConeGeometry(0.042, 0.095, 4))

  const seventeenFish = []
  for (let i = 0; i < 17; i++) {
    const fg = new T.Group()
    const body = new T.Mesh(fishBodyGeo, goldMat)
    body.scale.set(2.05, 0.84, 0.42)
    const tail = new T.Mesh(fishTailGeo, goldMat)
    tail.rotation.z = pi / 2
    tail.position.x = -0.19
    const dorsal = new T.Mesh(fishFinGeo, brassMat)
    dorsal.position.set(0.02, 0.085, 0)
    dorsal.rotation.z = 0.22
    const eyeL = new T.Mesh(unitSphere, flameMat)
    eyeL.scale.setScalar(0.018)
    eyeL.position.set(0.11, 0.02, 0.032)
    const eyeR = eyeL.clone()
    eyeR.position.z = -0.032
    fg.add(body, tail, dorsal, eyeL, eyeR)
    if (i % 3 === 0) addHalo(fg, 0, 0, 0, 0xffe184, 0.56, 0.42)
    carouselGroup.add(fg)
    seventeenFish.push({
      mesh: fg,
      baseAngle: (i / 17) * pi * 2,
      tier: i % 2 === 0 ? 1 : -1,
      phase: i * 0.73,
    })
  }

  // Corona dorada ascendente desplegada al resolver los 3 pedestales
  const crownGroup = new T.Group()
  crownGroup.position.set(0, 2.45, 0)
  crownGroup.visible = false
  roomScene.add(crownGroup)

  const crownArcMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe282,
      transparent: true,
      opacity: 0.6,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  for (let i = 0; i < 3; i++) {
    const arc = new T.Mesh(trackGeo(new T.TorusGeometry(2.45 + i * 0.52, 0.024, 8, 56)), crownArcMat)
    arc.rotation.x = pi / 2 + (i - 1) * 0.26
    arc.rotation.y = (i * pi) / 3
    crownGroup.add(arc)
  }

  // 4. Mobiliario lateral propio de platería (taller_plateria_yunque & peces_oro_vitrina + respaldos)
  BENCH_SPECS.forEach((bSpec) => {
    const bg = new T.Group()
    bg.position.set(bSpec.x, 0, bSpec.z)
    bg.rotation.y = bSpec.rotY
    roomScene.add(bg)

    const targetGlb = bSpec.kind === 'anvil' ? 'taller_plateria_yunque' : 'peces_oro_vitrina'
    let loaded = false
    if (typeof prop === 'function' && typeof hasModel === 'function' && hasModel(targetGlb)) {
      try {
        const m = prop(bg, targetGlb, 0, 0, 0, 1, 0)
        if (m && m.geometry) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
          const bb = m.geometry.boundingBox
          const width = max(0.01, bb.max.x - bb.min.x)
          const targetW = bSpec.kind === 'anvil' ? 2.3 : 1.75
          const sc = targetW / width
          m.scale.setScalar(sc)
          m.position.y = -bb.min.y * sc
          loaded = true
        }
      } catch {
        loaded = false
      }
    }
    if (!loaded) {
      // Respaldo artesanal de banco de platería o vitrina de peces dorados (cero reutilización de Cap. 1)
      const top = new T.Mesh(unitBox, cedarMat)
      top.scale.set(2.2, 0.12, 0.96)
      top.position.y = 0.86
      bg.add(top)
      for (const lx of [-0.95, 0.95]) {
        for (const lz of [-0.36, 0.36]) {
          const leg = new T.Mesh(unitBox, cedarMat)
          leg.scale.set(0.1, 0.86, 0.1)
          leg.position.set(lx, 0.43, lz)
          bg.add(leg)
        }
      }
      if (bSpec.kind === 'anvil') {
        const anvil = new T.Mesh(unitBox, ironMat)
        anvil.scale.set(0.46, 0.24, 0.24)
        anvil.position.set(-0.35, 1.04, 0)
        const wire = new T.Mesh(trackGeo(new T.TorusGeometry(0.16, 0.025, 8, 18)), goldMat)
        wire.rotation.x = pi / 2
        wire.position.set(0.42, 0.96, 0.08)
        bg.add(anvil, wire)
      } else {
        for (let i = -2; i <= 2; i++) {
          const sample = new T.Mesh(fishBodyGeo, goldMat)
          sample.scale.set(1.5, 0.65, 0.35)
          sample.position.set(i * 0.34, 1.04, 0)
          bg.add(sample)
        }
      }
    }
    const bLight = new T.PointLight(0xffb452, 1.8, 7.2, 1.65)
    bLight.position.set(0, 1.9, 0.3)
    bg.add(bLight)
    addHalo(bg, 0, 1.65, 0.1, 0xffc666, 1.5, 0.38)
  })

  // 5. Tres pedestales caminables de oficio (Crisol del Oro, Fuelle del Viento, Yunque de la Filigrana)
  const beamGeo = trackGeo(new T.CylinderGeometry(0.14, 0.07, 1, 16, 1, true))
  beamGeo.rotateX(pi / 2)
  beamGeo.translate(0, 0, 0.5)
  const coreBeamGeo = trackGeo(new T.CylinderGeometry(0.035, 0.02, 1, 10, 1, true))
  coreBeamGeo.rotateX(pi / 2)
  coreBeamGeo.translate(0, 0, 0.5)

  const pedestals = PEDESTAL_SPECS.map((spec) => {
    const group = new T.Group()
    group.position.set(spec.x, 0, spec.z)
    roomScene.add(group)

    const base = new T.Mesh(trackGeo(new T.CylinderGeometry(0.56, 0.68, 0.24, 8)), charcoalStoneMat)
    base.position.y = 0.12
    const shaft = new T.Mesh(trackGeo(new T.CylinderGeometry(0.32, 0.42, 0.94, 8)), charcoalStoneMat)
    shaft.position.y = 0.71
    const collar = new T.Mesh(trackGeo(new T.CylinderGeometry(0.46, 0.4, 0.14, 12)), brassMat)
    collar.position.y = 1.24
    group.add(base, shaft, collar)

    const targetAngle = atan2(-spec.x, -spec.z)
    const beamLen = hypot(spec.x, spec.z)

    const turret = new T.Group()
    turret.position.y = 1.48
    group.add(turret)

    // Silueta artesanal única en cada pedestal (crisol, fuelle o yunque en miniatura)
    if (spec.id === 'crisol') {
      const pot = new T.Mesh(trackGeo(new T.CylinderGeometry(0.26, 0.16, 0.28, 12)), copperMat)
      turret.add(pot)
    } else if (spec.id === 'fuelle') {
      const boardA = new T.Mesh(unitBox, cedarMat)
      boardA.scale.set(0.36, 0.06, 0.52)
      boardA.rotation.x = 0.18
      const nozzle = new T.Mesh(trackGeo(new T.ConeGeometry(0.07, 0.34, 8)), brassMat)
      nozzle.rotation.x = pi / 2
      nozzle.position.z = 0.32
      turret.add(boardA, nozzle)
    } else {
      const anvilBody = new T.Mesh(unitBox, ironMat)
      anvilBody.scale.set(0.24, 0.2, 0.44)
      const horn = new T.Mesh(trackGeo(new T.ConeGeometry(0.09, 0.3, 8)), brassMat)
      horn.rotation.x = pi / 2
      horn.position.z = 0.32
      turret.add(anvilBody, horn)
    }

    const emitterMat = trackMat(
      new T.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.35,
      }),
    )
    const emitter = new T.Mesh(unitOct, emitterMat)
    emitter.scale.setScalar(0.14)
    emitter.position.set(0, 0.22, 0.18)
    turret.add(emitter)

    const emitterHalo = addHalo(turret, 0, 0.22, 0.18, spec.accent, 1.35, 0.58)

    const beamPivot = new T.Group()
    beamPivot.position.set(0, 0.22, 0.18)
    turret.add(beamPivot)

    const beamMat = trackMat(createArtisanBeamShader(spec.accent))
    const beamMesh = new T.Mesh(beamGeo, beamMat)
    const coreMat = trackMat(
      new T.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.34,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const coreMesh = new T.Mesh(coreBeamGeo, coreMat)
    beamPivot.add(beamMesh, coreMesh)

    const pedLight = new T.PointLight(spec.accent, 1.5, 6.8, 1.65)
    pedLight.position.set(0, 1.85, 0)
    group.add(pedLight)

    const state = {
      ...spec,
      group,
      turret,
      beamPivot,
      beamMat,
      coreMat,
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
    beamPivot.scale.set(1, 1, beamLen * 0.56)
    return state
  })

  // 6. Ondas expansivas, motas de polvo áureo y estallido de chispas de celebración
  const ringPlaneGeo = trackGeo(new T.PlaneGeometry(1, 1))
  const shockRings = Array.from({ length: 4 }, () => {
    const mat = trackMat(createShockwaveRingShader(0xffe07d))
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

  const DUST_COUNT = 110
  const dustMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffd578,
      transparent: true,
      opacity: 0.65,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dustMesh = new T.InstancedMesh(unitOct, dustMat, DUST_COUNT)
  roomScene.add(dustMesh)

  const BURST_COUNT = 88
  const burstMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffee9c,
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
    spd: 1.45 + (i % 7) * 0.4,
    vy: 1.7 + (i % 5) * 0.52,
  }))

  const tmpMat = new T.Matrix4()
  const tmpPos = new T.Vector3()
  const tmpQuat = new T.Quaternion()
  const tmpScale = new T.Vector3()

  // Estado mutable del santuario
  let isActive = false
  let solved = false
  let crownOpen = 0
  let burstTimer = -1
  let lastT = 0
  let prevParent = null
  const entryPos = new T.Vector3(-40.2, 0, 0)
  let entryYaw = 0

  const getPlayerPos = (overrideP) => overrideP || player?.root?.position || entryPos
  const countAligned = () => pedestals.reduce((acc, pd) => acc + (pd.step === 0 ? 1 : 0), 0)

  const nearestPedestalIndex = (p) => {
    let best = -1
    let bestDist = 2.35
    for (let i = 0; i < pedestals.length; i++) {
      const d = hypot(pedestals[i].x - p.x, pedestals[i].z - p.z)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    return best
  }

  const isNearExit = (p) => p.z > 5.75 && abs(p.x) < 2.0

  function enter() {
    if (isActive) return true
    const pRoot = player?.root
    if (pRoot) {
      prevParent = pRoot.parent || scene || null
      entryPos.copy(pRoot.position)
      entryYaw = pRoot.rotation.y
      roomScene.add(pRoot)
      pRoot.position.set(0, 0.04, 5.2)
      pRoot.rotation.y = 0
    }
    if (contact) {
      roomScene.add(contact)
      contact.position.set(0, 0.045, 5.2)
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
      crownOpen = 1
      crownGroup.visible = true
    }
    post?.setMood?.(INTERIOR_MOOD)
    tone?.(261.63, 0.65, 0, 0.05)
    tone?.(392.0, 0.8, 0.14, 0.048)
    sfx?.bellChime?.(523.25)
    say?.(
      solved
        ? 'Los diecisiete peces de oro giran encendidos sobre el Crisol Mayor.'
        : 'Entras en La Platería Secreta del Patio. Acércate a los tres pedestales de oficio y pulsa E para orientar sus haces hacia el crisol central.',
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
    post?.setMood?.(CAP4_EXTERIOR_MOOD)
    tone?.(329.63, 0.45, 0, 0.04)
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
      crownOpen = 1
      crownGroup.visible = true
      crownGroup.scale.setScalar(1)
    } else {
      for (const pd of pedestals) {
        pd.step = pd.initStep
        pd.totalSteps = pd.initStep
        pd.visualStep = pd.initStep
        pd.alignedBlend = 0
        pd.turret.rotation.y = pd.targetAngle + pd.visualStep * (pi / 4)
        pd.beamPivot.scale.set(1, 1, pd.beamLen * 0.56)
        pd.beamMat.uniforms.uAligned.value = 0
      }
      crownOpen = 0
      crownGroup.visible = false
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
        spawnRing(0, 0.14, 0, 0xffe482, 5.2, 1.0)
        say?.('Los tres oficios ya sostienen el aro de los diecisiete peces. Regresa al patio por el umbral sur.')
        return true
      }

      if (pd.step === 0) {
        sfx?.bellChime?.(523.25 + idx * 72)
        spawnRing(pd.x, 0.12, pd.z, 0xffe28a, 2.8, 0.72)
        say?.(`${pd.name} ya apunta al Crisol Mayor. Orienta los demás pedestales.`)
        return true
      }

      pd.totalSteps += 1
      pd.step = pd.totalSteps % 8
      tone?.(246.94 + pd.step * 28, 0.36, 0, 0.05)

      if (pd.step === 0) {
        const aligned = countAligned()
        sfx?.bellChime?.(587 + idx * 92)
        spawnRing(pd.x, 0.12, pd.z, 0xffe28a, 3.8, 0.88)
        spawnRing(0, 0.14, 0, 0xffc64b, 4.4, 0.95)

        if (aligned === pedestals.length) {
          solved = true
          crownGroup.visible = true
          burstTimer = 0
          burstMesh.visible = true
          spawnRing(0, 0.16, 0, 0xffe485, 9.4, 1.45)
          for (const other of pedestals) {
            spawnRing(other.x, 0.12, other.z, 0xffca62, 4.0, 1.08)
          }
          sfx?.solveFanfare?.()
          ;[261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99].forEach((freq, i) => {
            tone?.(freq, 1.8, i * 0.12, 0.055)
          })
          say?.(
            '¡Los tres oficios convergen sobre la fragua! Los diecisiete peces de oro despiertan en espiral: recibes el Sello de la Filigrana.',
            7500,
          )
          onSolved?.()
        } else {
          say?.(`${pd.name} queda alineado con el Crisol Mayor (${aligned} / 3 oficios).`)
        }
      } else {
        sfx?.bellChime?.(349.23 + idx * 44)
        spawnRing(pd.x, 0.12, pd.z, pd.accent, 2.5, 0.65)
        say?.(`${pd.name} gira 45° con un timbre de bronce. Sigue orientando el haz hacia el crisol.`)
      }
      return true
    }

    if (hypot(p.x, p.z) < 2.55) {
      const aligned = countAligned()
      sfx?.bellChime?.(440)
      spawnRing(0, 0.14, 0, 0xffcf64, 3.6, 0.82)
      say?.(
        solved
          ? 'Los diecisiete peces de filigrana nadan en armonía sobre el Crisol Mayor.'
          : `El Crisol Mayor aguarda la convergencia de los tres pedestales de oficio (${aligned} / 3 alineados).`,
      )
      return true
    }

    say?.(
      solved
        ? 'Camina hacia el umbral luminoso del sur para volver al barrio de los talleres.'
        : 'Acércate a uno de los tres pedestales de oficio y pulsa E para girar su torreta.',
    )
    return true
  }

  function free(x, z) {
    if (abs(x) >= R_WALK || abs(z) >= R_WALK) return false
    if ((abs(x) + abs(z)) * SQRT1_2 >= R_WALK) return false
    if (hypot(x, z) < 1.56) return false
    for (const pd of pedestals) {
      if (hypot(x - pd.x, z - pd.z) < 0.78) return false
    }
    for (const b of BENCH_SPECS) {
      if (abs(x - b.x) < 0.84 && abs(z - b.z) < 1.48) return false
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
      const lift = solved ? 0.28 * crownOpen : 0
      cam.position.set(p.x * (0.36 + close * 0.5), 6.2 + close * 2.1 + lift, 10.4 + close * 3.0)
      cam.lookAt(p.x * (0.42 + close * 0.44), 1.6 + (solved ? 0.44 * crownOpen : 0), p.z * 0.44 - 0.5)
    }
    if (contact) {
      contact.position.set(p.x, 0.045, p.z)
    }

    const alignedCount = countAligned()
    const speedBoost = 1 + alignedCount * 0.36 + (solved ? 0.9 : 0)

    // Animación del carrusel flotante de los 17 peces de oro
    carouselGroup.rotation.y = t * 0.38 * speedBoost
    carouselGroup.position.y = 2.08 + alignedCount * 0.08 + (solved ? 0.24 * crownOpen : 0)
    for (let i = 0; i < seventeenFish.length; i++) {
      const f = seventeenFish[i]
      const ang = f.baseAngle
      const rad = 1.38 + 0.14 * sin(t * 1.4 + f.phase) + (solved ? 0.22 * crownOpen : 0)
      const yOff = f.tier * (0.14 + 0.12 * sin(t * 2.1 * speedBoost + f.phase)) + (solved ? 0.18 * crownOpen * sin(ang * 2 + t * 2) : 0)
      f.mesh.position.set(cos(ang) * rad, yOff, sin(ang) * rad)
      f.mesh.rotation.y = -ang + pi / 2
      f.mesh.rotation.z = 0.14 * sin(t * 4.2 + f.phase)
    }

    moltenMat.emissiveIntensity = 1.4 + alignedCount * 0.28 + (solved ? 0.55 : 0) + 0.16 * sin(t * 3.6)
    crucibleLight.intensity = 3.2 + alignedCount * 0.85 + (solved ? 1.6 : 0) + 0.28 * sin(t * 3.4)
    crucibleCoreHalo.scale.setScalar(2.35 + alignedCount * 0.35 + (solved ? 0.9 : 0) + 0.16 * sin(t * 2.8))

    // Proyección de filigrana dorada sobre el suelo
    floorRingMat.uniforms.uTime.value = t
    floorRingMat.uniforms.uAligned.value +=
      (alignedCount - floorRingMat.uniforms.uAligned.value) * (1 - Math.exp(-dt * 4))
    const targetPower = 0.62 + alignedCount * 0.18 + (solved ? 0.35 : 0)
    floorRingMat.uniforms.uPower.value +=
      (targetPower - floorRingMat.uniforms.uPower.value) * (1 - Math.exp(-dt * 4))

    // 3 pedestales de oficio y haces volumétricos hacia el crisol
    const ease = 1 - Math.exp(-dt * 9.5)
    for (let i = 0; i < pedestals.length; i++) {
      const pd = pedestals[i]
      pd.visualStep += (pd.totalSteps - pd.visualStep) * ease
      pd.turret.rotation.y = pd.targetAngle + pd.visualStep * (pi / 4)

      const alignedTarget = pd.step === 0 ? 1 : 0
      pd.alignedBlend += (alignedTarget - pd.alignedBlend) * (1 - Math.exp(-dt * 6.5))
      const ab = pd.alignedBlend

      pd.beamMat.uniforms.uTime.value = t + i * 1.1
      pd.beamMat.uniforms.uAligned.value = ab
      pd.beamPivot.scale.set(1 + ab * 0.18, 1 + ab * 0.18, pd.beamLen * (0.56 + 0.44 * ab))

      pd.coreMat.opacity = 0.28 + 0.5 * ab
      pd.coreMat.color.setHex(ab > 0.55 ? 0xfff0a6 : pd.accent)
      pd.emitter.rotation.y = t * (1.2 + ab * 1.8) + i
      pd.emitterMat.emissiveIntensity = 0.85 + 0.95 * ab + 0.15 * sin(t * 4 + i)
      pd.emitterHalo.scale.setScalar(1.3 + 0.56 * ab + 0.12 * sin(t * 3.4 + i))
      pd.pedLight.intensity = 1.45 + 1.45 * ab
    }

    for (const ch of candleHalos) {
      ch.sprite.scale.setScalar(2.1 + 0.18 * sin(t * 4.2 + ch.phase))
    }
    exitGlowMat.opacity = 0.46 + 0.18 * sin(t * 2.5)

    // Corona áurea al completarse el santuario
    if (solved || crownOpen > 0.002) {
      const targetOpen = solved ? 1 : 0
      crownOpen += (targetOpen - crownOpen) * (1 - Math.exp(-dt * 2.2))
      crownGroup.visible = crownOpen > 0.005
      if (crownGroup.visible) {
        crownGroup.scale.setScalar(0.18 + 0.82 * crownOpen)
        crownGroup.rotation.y = -t * 0.34
        crownArcMat.opacity = 0.58 * crownOpen * (0.86 + 0.14 * sin(t * 2.4))
      }
    }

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

    if (burstTimer >= 0) {
      burstTimer += dt
      if (burstTimer > 2.8) {
        burstTimer = -1
        burstMesh.visible = false
      } else {
        const fade = max(0, 1 - burstTimer / 2.8)
        burstMat.opacity = fade * 0.94
        for (let i = 0; i < BURST_COUNT; i++) {
          const bs = burstSeeds[i]
          const rad = 0.35 + bs.spd * burstTimer * (1 - burstTimer * 0.14)
          const bx = cos(bs.a + burstTimer * 1.3) * rad
          const bz = sin(bs.a + burstTimer * 1.3) * rad
          const by = 1.75 + bs.vy * burstTimer - 0.38 * burstTimer * burstTimer
          const sc = (0.042 + 0.018 * sin(i + burstTimer * 11)) * fade
          tmpPos.set(bx, max(0.12, by), bz)
          tmpScale.setScalar(sc)
          tmpMat.compose(tmpPos, tmpQuat, tmpScale)
          burstMesh.setMatrixAt(i, tmpMat)
        }
        burstMesh.instanceMatrix.needsUpdate = true
      }
    }

    // Motas doradas flotantes de cera y carbón encendido
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = t * (solved ? 0.42 : 0.18) + i * 2.39996
      const rad = solved ? 1.6 + (i % 9) * 0.46 : 0.9 + (i % 13) * 0.42
      const mx = cos(a) * rad + sin(t * 0.5 + i) * 0.16
      const mz = sin(a) * rad + cos(t * 0.45 + i) * 0.16
      const my = ((i * 0.29 + t * (solved ? 0.58 : 0.22)) % 4.9) + 0.25
      const sc = 0.02 + 0.012 * sin(t * 2.4 + i)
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
      if (isNearExit(p)) return 'Salir al patio'
      const idx = nearestPedestalIndex(p)
      if (idx >= 0) {
        if (solved) return ''
        const pd = pedestals[idx]
        return pd.step === 0 ? `${pd.name} (alineado)` : `Girar · ${pd.name}`
      }
      if (hypot(p.x, p.z) < 2.55) {
        return solved ? 'Contemplar los diecisiete peces' : 'Examinar el Crisol Mayor'
      }
      return ''
    },
    get goal() {
      if (solved) return 'Vuelve al patio de los talleres'
      const aligned = countAligned()
      if (aligned === 0) return 'Orienta los 3 pedestales hacia el Crisol Mayor'
      if (aligned === 1) return 'Alinea los 2 oficios restantes hacia la fragua'
      return 'Orienta el último pedestal hacia el crisol'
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
