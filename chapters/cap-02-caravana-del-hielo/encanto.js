// Encanto 3D · Capítulo 2 (Época II): El Gabinete del Astrolabio y el Alquimista.
// Sala interior octagonal independiente con suelo procedural de rosa de los vientos en piedra índigo
// y latón dorado, cúpula estrellada, esfera armilar giratoria, bancos de alquimia y 3 pedestales
// meridianos cuyos haces volumétricos convergen para desplegar la bóveda celeste de Macondo.
// Código original bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

import * as T from 'three'
import { bloom } from '../../encantos.js'

const { sin, cos, atan2, hypot, max, min, abs, PI: pi, SQRT1_2 } = Math

const R_WALL = 7.2
const R_CORNER = R_WALL / cos(pi / 8)
const R_WALK = 6.5
const WALL_HEIGHT = 5.8
const PRISM_POS = new T.Vector3(0, 1.8, 0)

const PEDESTAL_SPECS = [
  {
    id: 'rio',
    name: 'Meridiano del Río',
    x: -4.2,
    z: 2.2,
    initStep: 6,
    accent: 0x67e8f9,
  },
  {
    id: 'solsticio',
    name: 'Meridiano del Solsticio',
    x: 0,
    z: -4.6,
    initStep: 5,
    accent: 0xffd166,
  },
  {
    id: 'iman',
    name: 'Meridiano del Imán',
    x: 4.2,
    z: 2.2,
    initStep: 7,
    accent: 0xf6a95e,
  },
]

const BENCH_SPECS = [
  { x: -5.75, z: -1.25, rotY: pi / 2 },
  { x: 5.75, z: -1.25, rotY: -pi / 2 },
]

const INTERIOR_MOOD = {
  bloom: 0.48,
  threshold: 0.86,
  exposure: 1.06,
  vignette: 0.28,
  warmth: 0.08,
}

const CAP2_EXTERIOR_MOOD = {
  bloom: 0.42,
  threshold: 0.92,
  exposure: 1.04,
  vignette: 0.32,
  warmth: 0.14,
}

function createCompassFloorTextures(floorRadius) {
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

  // Deep indigo flagstone radial base
  const baseGrad = c.createRadialGradient(half, half, 32, half, half, half)
  baseGrad.addColorStop(0, '#1c2a54')
  baseGrad.addColorStop(0.45, '#131d3d')
  baseGrad.addColorStop(0.82, '#0e1530')
  baseGrad.addColorStop(1, '#090e22')
  c.fillStyle = baseGrad
  c.fillRect(0, 0, size, size)

  // High roughness stone base on roughness map
  rc.fillStyle = '#c8c8c8'
  rc.fillRect(0, 0, roughSize, roughSize)

  // Subtle radial indigo stone slabs & mineral fleck grain
  c.strokeStyle = 'rgba(7, 11, 26, 0.52)'
  c.lineWidth = 2.5
  for (let ring = 1; ring <= 6; ring++) {
    const rad = ring * 74
    c.beginPath()
    c.arc(half, half, rad, 0, pi * 2)
    c.stroke()
    const segs = ring * 8
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * pi * 2 + (ring % 2) * (pi / segs)
      c.beginPath()
      c.moveTo(half + cos(a) * (rad - 74), half + sin(a) * (rad - 74))
      c.lineTo(half + cos(a) * rad, half + sin(a) * rad)
      c.stroke()
    }
  }

  for (let i = 0; i < 1800; i++) {
    const x = (i * 223.7 + sin(i * 1.9) * 31) % size
    const y = (i * 397.3 + cos(i * 2.3) * 29) % size
    const px = x < 0 ? x + size : x
    const py = y < 0 ? y + size : y
    c.fillStyle = i % 3 === 0 ? 'rgba(130, 168, 255, 0.045)' : 'rgba(6, 9, 22, 0.09)'
    c.fillRect(px, py, 3, 3)
  }

  // Outer octagonal hydraulic-tile indigo & gold frieze matching room walls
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
  drawOctagon(c, half, half, wallPx - 6)
  c.strokeStyle = '#1f366c'
  c.lineWidth = 44
  c.stroke()
  drawOctagon(c, half, half, wallPx - 28)
  c.strokeStyle = '#d8a23f'
  c.lineWidth = 4
  c.stroke()
  drawOctagon(c, half, half, wallPx + 14)
  c.strokeStyle = '#c88c34'
  c.lineWidth = 3
  c.stroke()

  // Repeating geometric cobalt & brass diamond inlays around the octagonal rim
  const tileRingR = wallPx - 6
  for (let k = 0; k < 8; k++) {
    const a0 = pi / 8 + (k * pi) / 4
    const a1 = pi / 8 + ((k + 1) * pi) / 4
    const cr = tileRingR / cos(pi / 8)
    const x0 = half + cos(a0) * cr
    const y0 = half + sin(a0) * cr
    const x1 = half + cos(a1) * cr
    const y1 = half + sin(a1) * cr
    for (let j = 1; j <= 7; j++) {
      const u = j / 8
      const mx = x0 + (x1 - x0) * u
      const my = y0 + (y1 - y0) * u
      c.save()
      c.translate(mx, my)
      c.rotate(a0 + pi / 8)
      c.fillStyle = j % 2 === 0 ? '#e3b354' : '#355aa8'
      c.beginPath()
      c.moveTo(0, -11)
      c.lineTo(8, 0)
      c.lineTo(0, 11)
      c.lineTo(-8, 0)
      c.closePath()
      c.fill()
      c.restore()
    }
  }
  c.restore()

  // Helper to paint inlaid brass simultaneously onto color and glossy roughness maps
  const strokeBrass = (drawFn, width, color = '#d9a443') => {
    c.save()
    c.strokeStyle = color
    c.lineWidth = width
    drawFn(c, half, 1)
    c.stroke()
    c.restore()

    rc.save()
    rc.strokeStyle = '#383838'
    rc.lineWidth = max(1.5, width * 0.65)
    drawFn(rc, rHalf, 0.5)
    rc.stroke()
    rc.restore()
  }

  const fillBrass = (drawFn, color = '#e4b756') => {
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

  // Concentric inlaid golden brass astrolabe circles
  const ringRadii = [96, 178, 286, 368, 404]
  for (let i = 0; i < ringRadii.length; i++) {
    const r = ringRadii[i]
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr, ctr, r * sc, 0, pi * 2)
      },
      i === 2 || i === 4 ? 5.5 : 3.2,
      i === 4 ? '#f2cb72' : '#d69f3e',
    )
  }

  // Degree ticks every 5 degrees between rings 368 and 404
  for (let deg = 0; deg < 360; deg += 5) {
    const a = (deg * pi) / 180
    const isMajor = deg % 45 === 0
    const isMid = deg % 15 === 0
    const r0 = isMajor ? 356 : isMid ? 368 : 378
    const r1 = 403
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * r0 * sc, ctr + sin(a) * r0 * sc)
        ctx.lineTo(ctr + cos(a) * r1 * sc, ctr + sin(a) * r1 * sc)
      },
      isMajor ? 4.5 : isMid ? 2.8 : 1.6,
      isMajor ? '#ffe08a' : '#c68f36',
    )
  }

  // 16-point celestial compass rose radiating from the central armillary plinth
  for (let k = 0; k < 16; k++) {
    const a = (k * pi) / 8 - pi / 2
    const isCard = k % 4 === 0
    const isInter = k % 2 === 0 && !isCard
    const tipR = isCard ? 352 : isInter ? 274 : 206
    const baseW = isCard ? 34 : isInter ? 22 : 13
    const perp = a + pi / 2

    // Bright right half of each compass point
    fillBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * tipR * sc, ctr + sin(a) * tipR * sc)
        ctx.lineTo(ctr + cos(perp) * baseW * sc, ctr + sin(perp) * baseW * sc)
        ctx.lineTo(ctr, ctr)
        ctx.closePath()
      },
      isCard ? '#f0c462' : isInter ? '#d89f3f' : '#a87834',
    )

    // Shaded copper-gold left half for 3D inlaid bevel illusion
    fillBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * tipR * sc, ctr + sin(a) * tipR * sc)
        ctx.lineTo(ctr - cos(perp) * baseW * sc, ctr - sin(perp) * baseW * sc)
        ctx.lineTo(ctr, ctr)
        ctx.closePath()
      },
      isCard ? '#9c6823' : isInter ? '#7e5220' : '#5f3f1e',
    )
  }

  // Inlaid golden meridian ley-lines leading precisely to the 3 pedestal sockets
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
      '#f6d27a',
    )
    // Brass socket ring around each pedestal footprint
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(
          ctr + (spec.x / floorRadius) * ctr,
          ctr + (spec.z / floorRadius) * ctr,
          56 * sc,
          0,
          pi * 2,
        )
      },
      5,
      '#f2c96d',
    )
    // Inner dark indigo medallion under pedestal
    c.fillStyle = '#0f1938'
    c.beginPath()
    c.arc(px, py, 44, 0, pi * 2)
    c.fill()
    // 8 small brass 45-degree alignment ticks around the pedestal socket
    for (let s = 0; s < 8; s++) {
      const ta = (s * pi) / 4
      c.strokeStyle = '#eab955'
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(px + cos(ta) * 44, py + sin(ta) * 44)
      c.lineTo(px + cos(ta) * 56, py + sin(ta) * 56)
      c.stroke()
    }
  }

  // Central indigo-brass sun medallion beneath the armillary pedestal
  c.fillStyle = '#121d42'
  c.beginPath()
  c.arc(half, half, 92, 0, pi * 2)
  c.fill()
  fillBrass(
    (ctx, ctr, sc) => {
      ctx.beginPath()
      ctx.arc(ctr, ctr, 36 * sc, 0, pi * 2)
    },
    '#f4ce73',
  )

  // Tiny scattered golden star inlays between outer orbital rings
  for (let i = 0; i < 36; i++) {
    const a = i * 0.17453 + 0.08
    const rad = 212 + ((i * 47) % 136)
    const sx = half + cos(a) * rad
    const sy = half + sin(a) * rad
    c.fillStyle = 'rgba(255, 224, 140, 0.85)'
    c.beginPath()
    c.arc(sx, sy, i % 4 === 0 ? 3.2 : 1.9, 0, pi * 2)
    c.fill()
  }

  const colorTex = new T.CanvasTexture(colorCanvas)
  colorTex.colorSpace = T.SRGBColorSpace
  colorTex.anisotropy = 4

  const roughTex = new T.CanvasTexture(roughCanvas)
  roughTex.anisotropy = 4

  return { colorTex, roughTex }
}

function createIndigoWallTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')

  // Deep indigo masonry gradient
  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#101834')
  g.addColorStop(0.55, '#19264d')
  g.addColorStop(0.76, '#152042')
  g.addColorStop(1, '#0e1630')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)

  // Ashlar indigo stone blocks in upper 76% of wall
  const rowH = 48
  for (let row = 0; row < 8; row++) {
    const y = row * rowH
    const offset = (row % 2) * 44
    for (let x = -44; x < 540; x += 88) {
      const shade = ((row * 17 + x) % 19) - 9
      c.fillStyle = `rgb(${23 + shade}, ${34 + shade}, ${69 + shade})`
      c.fillRect(x + offset + 2, y + 2, 84, rowH - 4)
    }
    c.strokeStyle = 'rgba(6, 10, 24, 0.55)'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(512, y)
    c.stroke()
  }

  // Upper celestial brass frieze band near cornice
  c.fillStyle = '#c89438'
  c.fillRect(0, 22, 512, 5)
  c.fillRect(0, 48, 512, 3)
  for (let x = 16; x < 512; x += 32) {
    c.fillStyle = '#f2ca70'
    c.beginPath()
    c.arc(x, 36, 4.5, 0, pi * 2)
    c.fill()
  }

  // Lower hydraulic-tile dado (zócalo de baldosas hidráulicas en índigo, cobalto y oro)
  const dadoY = 392
  c.fillStyle = '#d49d3c'
  c.fillRect(0, dadoY - 8, 512, 8)
  c.fillStyle = '#111b3b'
  c.fillRect(0, dadoY, 512, 512 - dadoY)

  const tile = 64
  for (let tx = 0; tx < 512; tx += tile) {
    for (let ty = dadoY; ty < 512; ty += tile) {
      const cx = tx + tile / 2
      const cy = ty + tile / 2
      c.strokeStyle = '#29488c'
      c.lineWidth = 3
      c.strokeRect(tx + 3, ty + 3, tile - 6, tile - 6)
      c.save()
      c.translate(cx, cy)
      for (let k = 0; k < 8; k++) {
        c.rotate(pi / 4)
        c.fillStyle = k % 2 === 0 ? '#2b529c' : '#c9933a'
        c.beginPath()
        c.moveTo(0, -21)
        c.lineTo(6, -6)
        c.lineTo(0, 0)
        c.lineTo(-6, -6)
        c.closePath()
        c.fill()
      }
      c.fillStyle = '#f3d280'
      c.beginPath()
      c.arc(0, 0, 5, 0, pi * 2)
      c.fill()
      c.restore()
    }
  }

  // Subtle mineral stone speckles
  for (let i = 0; i < 900; i++) {
    const px = (i * 193.1) % 512
    const py = (i * 311.7) % 386
    c.fillStyle = i % 2 === 0 ? 'rgba(200, 220, 255, 0.035)' : 'rgba(5, 8, 20, 0.08)'
    c.fillRect(px, py, 2, 2)
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createDomeSkyTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#050816')
  g.addColorStop(0.42, '#0b122d')
  g.addColorStop(0.8, '#152450')
  g.addColorStop(1, '#1d3066')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)

  // Soft celestial indigo nebula veil
  for (let i = 0; i < 6; i++) {
    const cx = (i * 97 + 64) % 512
    const cy = 110 + (i % 3) * 85
    const ng = c.createRadialGradient(cx, cy, 8, cx, cy, 120)
    ng.addColorStop(0, i % 2 === 0 ? 'rgba(84, 134, 232, 0.14)' : 'rgba(225, 174, 86, 0.09)')
    ng.addColorStop(1, 'rgba(10, 16, 40, 0)')
    c.fillStyle = ng
    c.fillRect(0, 0, 512, 512)
  }

  // Subtle painted celestial grid lines on the dome vault
  c.strokeStyle = 'rgba(228, 184, 96, 0.16)'
  c.lineWidth = 1.5
  for (let y = 90; y <= 450; y += 90) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(512, y)
    c.stroke()
  }
  for (let x = 0; x < 512; x += 64) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, 512)
    c.stroke()
  }

  // Fine background micro-stars
  for (let i = 0; i < 180; i++) {
    const sx = (i * 157.3) % 512
    const sy = (i * 271.9) % 440
    c.fillStyle = i % 3 === 0 ? 'rgba(255, 226, 148, 0.72)' : 'rgba(195, 224, 255, 0.55)'
    c.beginPath()
    c.arc(sx, sy, i % 7 === 0 ? 1.8 : 1.0, 0, pi * 2)
    c.fill()
  }

  const tex = new T.CanvasTexture(cv)
  tex.wrapS = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function createConstellationFloorShader() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0.68 },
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
        float rotOuter = ang + uTime * (0.14 + uAligned * 0.04);
        float rotMid = ang - uTime * (0.22 + uAligned * 0.06);
        float rotInner = ang + uTime * (0.34 + uAligned * 0.08);

        float r1 = ringLine(r, 0.86, 0.011);
        float r2 = ringLine(r, 0.62, 0.012);
        float r3 = ringLine(r, 0.37, 0.013);

        // Degree ticks rotating with the rings
        float ticksOuter = smoothstep(0.72, 0.98, cos(rotOuter * 24.0)) * ringLine(r, 0.82, 0.036);
        float ticksMid = smoothstep(0.78, 0.99, cos(rotMid * 16.0)) * ringLine(r, 0.58, 0.034);
        float spokes = pow(max(0.0, cos(rotInner * 8.0)), 14.0) * smoothstep(0.18, 0.36, r) * smoothstep(0.88, 0.60, r);

        // Glowing star nodes orbiting on the rings
        float nodeA = pow(max(0.0, cos(rotOuter * 6.0)), 26.0) * ringLine(r, 0.86, 0.03);
        float nodeB = pow(max(0.0, cos(rotMid * 8.0)), 26.0) * ringLine(r, 0.62, 0.03);
        float nodeC = pow(max(0.0, cos(rotInner * 4.0)), 22.0) * ringLine(r, 0.37, 0.032);

        float coreHalo = exp(-r * r * 11.5) * 0.42;
        float pulse = 0.88 + 0.12 * sin(uTime * 2.4 + r * 8.0);

        float mask = (r1 * 0.85 + r2 * 0.78 + r3 * 0.72 + ticksOuter * 0.45 + ticksMid * 0.42 + spokes * 0.38 + (nodeA + nodeB + nodeC) * 1.15 + coreHalo);
        mask *= smoothstep(1.0, 0.88, r) * pulse;

        vec3 gold = vec3(1.0, 0.79, 0.34);
        vec3 cyan = vec3(0.48, 0.93, 1.0);
        vec3 col = mix(gold, cyan, clamp(uAligned * 0.16, 0.0, 0.48) * (nodeA + nodeB + r1 * 0.4));
        col += vec3(1.0, 0.95, 0.78) * (nodeA + nodeB + nodeC) * 0.45;

        float alpha = clamp(mask * 0.52 * uPower, 0.0, 0.92);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * 1.25, alpha);
      }
    `,
  })
}

function createMeridianBeamShader(accentHex) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uAligned: { value: 0 },
      uBaseColor: { value: new T.Color(accentHex) },
      uLockColor: { value: new T.Color(0xffe787) },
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
        float travel = 0.78 + 0.22 * sin(vUv.y * 22.0 - uTime * (4.2 + uAligned * 3.8));
        float streak = 0.84 + 0.16 * sin(vUv.x * 18.84 + uTime * 1.6);

        vec3 col = mix(uBaseColor, uLockColor, uAligned * 0.72);
        col += vec3(0.45, 0.95, 1.0) * uAligned * 0.25 * (1.0 - vUv.y * 0.4);
        float alpha = fresnel * nearFade * farFade * travel * streak * mix(0.30, 0.56, uAligned);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * (1.15 + uAligned * 0.45), alpha);
      }
    `,
  })
}

function createHologramDomeShader() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vLocal;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vLocal = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vLocal;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform float uReveal;

      void main() {
        float rim = pow(1.0 - abs(dot(vNormalV, vViewDir)), 1.8);
        float lat = exp(-pow(fract(vLocal.y * 5.0 - uTime * 0.08) - 0.5, 2.0) * 180.0);
        float lon = exp(-pow(fract(atan(vLocal.z, vLocal.x) / 6.28318 * 12.0 + uTime * 0.04) - 0.5, 2.0) * 200.0);
        float grid = max(lat, lon) * 0.55;
        float shimmer = 0.8 + 0.2 * sin(vLocal.y * 16.0 - uTime * 2.6);
        float edge = smoothstep(0.02, 0.22, vLocal.y);
        vec3 col = mix(vec3(0.42, 0.88, 1.0), vec3(1.0, 0.84, 0.42), 0.48 + 0.52 * vLocal.y);
        float alpha = (rim * 0.26 + grid * 0.34) * shimmer * edge * uReveal;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * 1.3, alpha);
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

export function createAstrolabeCabinet({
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

  // Local halo sprite factory reusing shared `bloom` texture (never disposes `bloom`)
  const addHalo = (parent, x, y, z, colorHex, size, opacity = 0.64) => {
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
  roomScene.background = new T.Color(0x0b1024)
  roomScene.fog = new T.FogExp2(0x0c132a, 0.018)
  if (envMap || scene?.environment) {
    roomScene.environment = envMap || scene.environment
  }

  // Shared primitive geometries owned by this chamber
  const unitBox = trackGeo(new T.BoxGeometry(1, 1, 1))
  const unitCyl = trackGeo(new T.CylinderGeometry(1, 1, 1, 20))
  const unitOct = trackGeo(new T.OctahedronGeometry(1, 0))
  const unitSphere = trackGeo(new T.SphereGeometry(1, 16, 12))

  // Lighting calibrated for ACES + PostFX Bloom
  const roomHemi = new T.HemisphereLight(0x7aa0ef, 0x241c3c, 0.82)
  const keyLight = new T.DirectionalLight(0xffcb82, 1.24)
  keyLight.position.set(-4.6, 9.2, 4.4)
  const rimLight = new T.DirectionalLight(0x7ab2ff, 0.56)
  rimLight.position.set(5.4, 6.8, -5.2)
  const prismLight = new T.PointLight(0xffcb6b, 3.2, 14, 1.55)
  prismLight.position.copy(PRISM_POS)
  roomScene.add(roomHemi, keyLight, rimLight, prismLight)

  // Shared PBR materials owned by this chamber
  const brassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xe0ab47,
      metalness: 0.86,
      roughness: 0.24,
      emissive: 0x3b2404,
      emissiveIntensity: 0.22,
      envMapIntensity: 1.45,
    }),
  )
  const brightBrassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf6cf74,
      metalness: 0.88,
      roughness: 0.19,
      emissive: 0x5c3908,
      emissiveIntensity: 0.34,
      envMapIntensity: 1.55,
    }),
  )
  const darkStoneMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0x1a2548,
      roughness: 0.78,
      metalness: 0.08,
    }),
  )
  const cedarMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0x563222,
      roughness: 0.68,
      metalness: 0.06,
    }),
  )
  const copperMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xc9703c,
      metalness: 0.82,
      roughness: 0.28,
      emissive: 0x2c1104,
      emissiveIntensity: 0.16,
    }),
  )

  // 1. Bespoke procedural Celestial Compass-Rose Floor (indigo stone + inlaid golden brass)
  const floorRadius = 8.15
  const { colorTex: floorColorTex, roughTex: floorRoughTex } = createCompassFloorTextures(floorRadius)
  trackTex(floorColorTex)
  trackTex(floorRoughTex)
  const floorGeo = trackGeo(new T.CircleGeometry(floorRadius, 64))
  const floorMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffffff,
      map: floorColorTex,
      roughnessMap: floorRoughTex,
      roughness: 0.92,
      metalness: 0.38,
      envMapIntensity: 1.15,
    }),
  )
  const floorMesh = new T.Mesh(floorGeo, floorMat)
  floorMesh.rotation.x = -pi / 2
  floorMesh.position.y = 0
  roomScene.add(floorMesh)

  // Glowing golden constellation ring ShaderMaterial projected onto the floor
  const floorRingGeo = trackGeo(new T.PlaneGeometry(11.2, 11.2))
  const floorRingMat = trackMat(createConstellationFloorShader())
  const floorRingMesh = new T.Mesh(floorRingGeo, floorRingMat)
  floorRingMesh.rotation.x = -pi / 2
  floorRingMesh.position.y = 0.022
  roomScene.add(floorRingMesh)

  // 2. Octagonal Indigo Stone Walls & Hydraulic-Tile Zócalo
  const wallTex = trackTex(createIndigoWallTexture())
  const wallMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffffff,
      map: wallTex,
      roughness: 0.82,
      metalness: 0.08,
      side: T.FrontSide,
    }),
  )

  const sideWidth = 2 * R_WALL * Math.tan(pi / 8)
  const fullWallGeo = trackGeo(new T.PlaneGeometry(sideWidth + 0.14, WALL_HEIGHT))
  const lowDadoGeo = trackGeo(new T.BoxGeometry(sideWidth + 0.1, 0.56, 0.24))
  const pilasterGeo = trackGeo(new T.CylinderGeometry(0.24, 0.28, WALL_HEIGHT + 0.2, 8))
  const lancetMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0x3b67ba,
    }),
  )

  // Side indices around the octagon:
  // 0: North (0, -R), 1: NE, 2: East (+R, 0), 3: SE, 4: South (0, +R, camera side), 5: SW, 6: West, 7: NW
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

      // Upper brass cornice bar
      const cornice = new T.Mesh(unitBox, brassMat)
      cornice.scale.set(sideWidth + 0.1, 0.18, 0.26)
      cornice.position.set(nx * (R_WALL - 0.12), WALL_HEIGHT - 0.08, nz * (R_WALL - 0.12))
      cornice.lookAt(0, WALL_HEIGHT - 0.08, 0)
      roomScene.add(cornice)

      // Tall twilight-indigo observatory lancet window on NW, N, NE walls
      if (k === 0 || k === 1 || k === 7) {
        const winGroup = new T.Group()
        winGroup.position.set(nx * (R_WALL - 0.08), 3.35, nz * (R_WALL - 0.08))
        winGroup.lookAt(0, 3.35, 0)

        const glass = new T.Mesh(unitBox, lancetMat)
        glass.scale.set(1.38, 2.45, 0.05)
        winGroup.add(glass)

        // Brass astronomical mullion & astrolabe ring inside window
        const vBar = new T.Mesh(unitBox, brassMat)
        vBar.scale.set(0.06, 2.52, 0.12)
        winGroup.add(vBar)
        const hBar = new T.Mesh(unitBox, brassMat)
        hBar.scale.set(1.44, 0.06, 0.12)
        hBar.position.y = 0.35
        winGroup.add(hBar)
        const archFrame = new T.Mesh(
          trackGeo(new T.TorusGeometry(0.68, 0.045, 8, 24, pi)),
          brassMat,
        )
        archFrame.position.y = 1.22
        winGroup.add(archFrame)
        const starCircle = new T.Mesh(trackGeo(new T.TorusGeometry(0.42, 0.025, 8, 24)), brightBrassMat)
        starCircle.position.y = 0.65
        winGroup.add(starCircle)

        addHalo(winGroup, 0, 0.45, 0.22, 0x6ea6ff, 2.6, 0.26)
        roomScene.add(winGroup)
      }
    } else if (k === 3 || k === 5) {
      // Low carved indigo-brass dado curb on SE/SW so camera remains 100% unobstructed
      const curb = new T.Mesh(lowDadoGeo, darkStoneMat)
      curb.position.set(wx, 0.28, wz)
      curb.lookAt(0, 0.28, 0)
      roomScene.add(curb)

      const rail = new T.Mesh(unitBox, brassMat)
      rail.scale.set(sideWidth + 0.08, 0.07, 0.3)
      rail.position.set(wx, 0.58, wz)
      rail.lookAt(0, 0.58, 0)
      roomScene.add(rail)
    }

    // Octagonal corner stone pilasters with brass capitals (short on the two front south corners)
    const ca = normalAngle + pi / 8
    const cx = sin(ca) * (R_CORNER - 0.16)
    const cz = -cos(ca) * (R_CORNER - 0.16)
    const isFrontCorner = k === 3 || k === 4
    const colH = isFrontCorner ? 1.45 : WALL_HEIGHT
    const pil = new T.Mesh(pilasterGeo, darkStoneMat)
    pil.scale.set(1, colH / (WALL_HEIGHT + 0.2), 1)
    pil.position.set(cx, colH / 2, cz)
    roomScene.add(pil)

    const cap = new T.Mesh(unitCyl, brassMat)
    cap.scale.set(0.32, 0.14, 0.32)
    cap.position.set(cx, colH, cz)
    roomScene.add(cap)

    // Warm sconce lanterns on the 6 visible pilasters
    if (!isFrontCorner && (k === 0 || k === 1 || k === 2 || k === 6 || k === 7)) {
      const lx = sin(ca) * (R_CORNER - 0.62)
      const lz = -cos(ca) * (R_CORNER - 0.62)
      const lantern = new T.Mesh(unitOct, brightBrassMat)
      lantern.scale.set(0.14, 0.22, 0.14)
      lantern.position.set(lx, 3.65, lz)
      roomScene.add(lantern)
      addHalo(roomScene, lx, 3.65, lz, 0xffbe55, 2.0, 0.48)
    }
  }

  // South exit threshold glowing strip & twin brass gateposts at (0, 0, 6.75)
  const exitGlowMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0x76d4ff,
      transparent: true,
      opacity: 0.58,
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
    postMesh.scale.set(0.11, 1.35, 0.11)
    postMesh.position.set(side * 1.55, 0.675, 6.68)
    roomScene.add(postMesh)
    const finial = new T.Mesh(unitOct, brightBrassMat)
    finial.scale.setScalar(0.16)
    finial.position.set(side * 1.55, 1.44, 6.68)
    roomScene.add(finial)
    addHalo(roomScene, side * 1.55, 1.48, 6.68, 0x7fd8ff, 1.5, 0.55)
  }

  // 3. Deep Starry Dome Overhead with 140 Golden Stars
  const domeTex = trackTex(createDomeSkyTexture())
  const domeGeo = trackGeo(new T.SphereGeometry(R_CORNER + 0.15, 32, 18, 0, pi * 2, 0, pi * 0.55))
  const domeMat = trackMat(
    new T.MeshBasicMaterial({
      map: domeTex,
      side: T.BackSide,
    }),
  )
  const domeMesh = new T.Mesh(domeGeo, domeMat)
  domeMesh.position.y = WALL_HEIGHT - 0.45
  roomScene.add(domeMesh)

  // Open brass cornice arc crowning ONLY the 5 visible walls (W, NW, N, NE, E),
  // leaving the camera-side south hemisphere (SE, S, SW) 100% unobstructed.
  const corniceRing = new T.Mesh(
    trackGeo(new T.TorusGeometry(R_CORNER - 0.12, 0.11, 10, 5, (5 * pi) / 4)),
    brassMat,
  )
  corniceRing.rotation.x = pi / 2
  corniceRing.rotation.z = (7 * pi) / 8
  corniceRing.position.y = WALL_HEIGHT
  roomScene.add(corniceRing)

  // 140 golden twinkling stars studded across the dome interior
  const STAR_COUNT = 140
  const starGeo = trackGeo(new T.OctahedronGeometry(0.085, 0))
  const starMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe08a,
    }),
  )
  const domeStars = new T.InstancedMesh(starGeo, starMat, STAR_COUNT)
  const starData = []
  const tmpMat = new T.Matrix4()
  const tmpPos = new T.Vector3()
  const tmpQuat = new T.Quaternion()
  const tmpScale = new T.Vector3()
  for (let i = 0; i < STAR_COUNT; i++) {
    const phi = i * 2.3999632
    const elev = 0.14 + ((i + 0.5) / STAR_COUNT) * 0.82
    const theta = (1 - elev) * (pi * 0.46)
    const rad = R_CORNER - 0.35
    const sx = sin(theta) * cos(phi) * rad
    const sz = sin(theta) * sin(phi) * rad
    const sy = WALL_HEIGHT - 0.35 + cos(theta) * rad
    const baseScale = i % 7 === 0 ? 1.45 : i % 3 === 0 ? 1.05 : 0.72
    starData.push({
      x: sx,
      y: sy,
      z: sz,
      base: baseScale,
      speed: 1.4 + (i % 11) * 0.24,
      phase: i * 1.73,
    })
    tmpPos.set(sx, sy, sz)
    tmpScale.setScalar(baseScale)
    tmpMat.compose(tmpPos, tmpQuat, tmpScale)
    domeStars.setMatrixAt(i, tmpMat)
  }
  domeStars.instanceMatrix.needsUpdate = true
  roomScene.add(domeStars)

  // 4. Central Monumental Armillary Sphere (`astrolabio_esfera_armilar` + counter-rotating rings)
  const armillaryGroup = new T.Group()
  roomScene.add(armillaryGroup)

  // Stepped octagonal indigo-stone & brass dais
  const dais1 = new T.Mesh(trackGeo(new T.CylinderGeometry(1.36, 1.48, 0.14, 8)), darkStoneMat)
  dais1.position.y = 0.07
  dais1.rotation.y = pi / 8
  armillaryGroup.add(dais1)
  const daisRim = new T.Mesh(trackGeo(new T.TorusGeometry(1.38, 0.032, 8, 8)), brassMat)
  daisRim.rotation.x = pi / 2
  daisRim.rotation.z = pi / 8
  daisRim.position.y = 0.14
  armillaryGroup.add(daisRim)

  let loadedArmillaryGlb = false
  if (typeof prop === 'function' && typeof hasModel === 'function' && hasModel('astrolabio_esfera_armilar')) {
    try {
      const m = prop(armillaryGroup, 'astrolabio_esfera_armilar', 0, 0.14, 0, 1, 0)
      if (m && m.geometry) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
        const bb = m.geometry.boundingBox
        const h = max(0.01, bb.max.y - bb.min.y)
        const scale = 3.15 / h
        m.scale.setScalar(scale)
        m.position.y = 0.14 - bb.min.y * scale
        loadedArmillaryGlb = true
      }
    } catch {
      loadedArmillaryGlb = false
    }
  }

  if (!loadedArmillaryGlb) {
    // Museum-grade procedural armillary pedestal & brass cradle fallback
    const plinth = new T.Mesh(trackGeo(new T.CylinderGeometry(0.54, 0.72, 0.72, 8)), darkStoneMat)
    plinth.position.y = 0.5
    plinth.rotation.y = pi / 8
    armillaryGroup.add(plinth)

    const col = new T.Mesh(trackGeo(new T.CylinderGeometry(0.24, 0.34, 0.42, 16)), brassMat)
    col.position.y = 0.96
    armillaryGroup.add(col)

    const cradle = new T.Mesh(
      trackGeo(new T.TorusGeometry(1.08, 0.045, 10, 32, pi)),
      brassMat,
    )
    cradle.rotation.z = pi
    cradle.position.y = PRISM_POS.y
    armillaryGroup.add(cradle)

    const polarAxis = new T.Mesh(trackGeo(new T.CylinderGeometry(0.025, 0.025, 2.45, 10)), brightBrassMat)
    polarAxis.position.y = PRISM_POS.y
    polarAxis.rotation.z = 0.38
    armillaryGroup.add(polarAxis)
  }

  // Concentric animated outer / middle / inner golden brass armillary rings
  const ringsPivot = new T.Group()
  ringsPivot.position.copy(PRISM_POS)
  armillaryGroup.add(ringsPivot)

  const ringRadiusScale = loadedArmillaryGlb ? 1.18 : 1.0
  const outerRing = new T.Group()
  const outerTorus = new T.Mesh(
    trackGeo(new T.TorusGeometry(1.04 * ringRadiusScale, 0.036, 10, 48)),
    brassMat,
  )
  outerRing.add(outerTorus)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    const stud = new T.Mesh(unitSphere, brightBrassMat)
    stud.scale.setScalar(0.055)
    stud.position.set(cos(a) * 1.04 * ringRadiusScale, sin(a) * 1.04 * ringRadiusScale, 0)
    outerRing.add(stud)
  }
  ringsPivot.add(outerRing)

  const middleRing = new T.Group()
  const midTorus = new T.Mesh(
    trackGeo(new T.TorusGeometry(0.84 * ringRadiusScale, 0.032, 10, 44)),
    brightBrassMat,
  )
  middleRing.add(midTorus)
  const eclipticBand = new T.Mesh(
    trackGeo(new T.TorusGeometry(0.84 * ringRadiusScale, 0.018, 8, 44)),
    copperMat,
  )
  eclipticBand.rotation.x = pi / 2
  middleRing.add(eclipticBand)
  middleRing.rotation.x = 0.41
  ringsPivot.add(middleRing)

  const innerRing = new T.Group()
  const inTorus = new T.Mesh(
    trackGeo(new T.TorusGeometry(0.62 * ringRadiusScale, 0.026, 10, 36)),
    brightBrassMat,
  )
  innerRing.add(inTorus)
  innerRing.rotation.y = pi / 3
  ringsPivot.add(innerRing)

  // Central glowing faceted armillary prism crystal at (0, 1.8, 0)
  const prismMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffb83d,
      emissiveIntensity: 1.15,
      metalness: 0.25,
      roughness: 0.14,
      transparent: true,
      opacity: 0.94,
    }),
  )
  const prismMesh = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.24, 0)), prismMat)
  prismMesh.scale.set(0.82, 1.38, 0.82)
  ringsPivot.add(prismMesh)
  const prismHalo = addHalo(ringsPivot, 0, 0, 0, 0xffd275, 2.35, 0.64)

  // 5. Two Flanking Alchemy Benches (`taller_alquimista_mesa` + glowing flasks)
  const flaskMaterials = []
  const flaskHalos = []
  const benchLights = []

  const flaskGeoBody = trackGeo(new T.SphereGeometry(0.11, 14, 12))
  const flaskGeoNeck = trackGeo(new T.CylinderGeometry(0.035, 0.048, 0.14, 10))
  const flaskColors = [
    { col: 0x62f2ff, em: 0x22d3ee },
    { col: 0xffcb62, em: 0xf59e0b },
    { col: 0xc084fc, em: 0x9333ea },
  ]

  BENCH_SPECS.forEach((bSpec, bIdx) => {
    const benchGroup = new T.Group()
    benchGroup.position.set(bSpec.x, 0, bSpec.z)
    benchGroup.rotation.y = bSpec.rotY
    roomScene.add(benchGroup)

    let loadedBenchGlb = false
    if (typeof prop === 'function' && typeof hasModel === 'function' && hasModel('taller_alquimista_mesa')) {
      try {
        const m = prop(benchGroup, 'taller_alquimista_mesa', 0, 0, 0, 1, 0)
        if (m && m.geometry) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
          const bb = m.geometry.boundingBox
          const width = max(0.01, bb.max.x - bb.min.x)
          const scale = 2.5 / width
          m.scale.setScalar(scale)
          m.position.y = -bb.min.y * scale
          loadedBenchGlb = true
        }
      } catch {
        loadedBenchGlb = false
      }
    }

    if (!loadedBenchGlb) {
      // Procedural cedar alchemy bench with copper alembic still & brass retort
      const top = new T.Mesh(unitBox, cedarMat)
      top.scale.set(2.48, 0.12, 1.04)
      top.position.y = 0.88
      benchGroup.add(top)

      const shelf = new T.Mesh(unitBox, cedarMat)
      shelf.scale.set(2.26, 0.07, 0.86)
      shelf.position.y = 0.28
      benchGroup.add(shelf)

      for (const lx of [-1.08, 1.08]) {
        for (const lz of [-0.4, 0.4]) {
          const leg = new T.Mesh(unitBox, cedarMat)
          leg.scale.set(0.11, 0.88, 0.11)
          leg.position.set(lx, 0.44, lz)
          benchGroup.add(leg)
        }
      }

      // Copper alembic boiler & dome on one side of the bench
      const boiler = new T.Mesh(unitCyl, copperMat)
      boiler.scale.set(0.22, 0.34, 0.22)
      boiler.position.set(-0.72, 1.11, -0.1)
      benchGroup.add(boiler)
      const capDome = new T.Mesh(unitSphere, copperMat)
      capDome.scale.set(0.21, 0.18, 0.21)
      capDome.position.set(-0.72, 1.29, -0.1)
      benchGroup.add(capDome)
      const swanNeck = new T.Mesh(trackGeo(new T.TorusGeometry(0.18, 0.025, 8, 16, pi)), brassMat)
      swanNeck.position.set(-0.54, 1.42, -0.1)
      benchGroup.add(swanNeck)

      // Brass mortar & open celestial folio
      const folio = new T.Mesh(
        unitBox,
        trackMat(new T.MeshStandardMaterial({ color: 0xe9d6ab, roughness: 0.88 })),
      )
      folio.scale.set(0.56, 0.03, 0.38)
      folio.position.set(0.05, 0.96, 0.12)
      folio.rotation.y = bIdx === 0 ? 0.14 : -0.14
      benchGroup.add(folio)
    }

    // Glowing alchemical glass flasks placed cleanly along the bench top
    const flaskOffsets = [
      [-0.28, 0.98, -0.14],
      [0.48, 0.98, -0.18],
      [0.78, 0.98, 0.12],
    ]
    flaskOffsets.forEach(([fx, fy, fz], fIdx) => {
      const palette = flaskColors[(bIdx + fIdx) % flaskColors.length]
      const fMat = trackMat(
        new T.MeshStandardMaterial({
          color: palette.col,
          emissive: palette.em,
          emissiveIntensity: 0.92,
          roughness: 0.14,
          metalness: 0.12,
          transparent: true,
          opacity: 0.86,
        }),
      )
      flaskMaterials.push({ mat: fMat, phase: bIdx * 2.1 + fIdx * 1.3 })

      const bulb = new T.Mesh(flaskGeoBody, fMat)
      bulb.position.set(fx, fy + 0.07, fz)
      bulb.scale.setScalar(fIdx === 1 ? 1.18 : 0.92)
      benchGroup.add(bulb)

      const neck = new T.Mesh(flaskGeoNeck, brassMat)
      neck.position.set(fx, fy + 0.21, fz)
      benchGroup.add(neck)

      const fh = addHalo(benchGroup, fx, fy + 0.14, fz, palette.col, 0.95, 0.44)
      flaskHalos.push({ sprite: fh, phase: bIdx * 1.9 + fIdx * 1.7 })
    })

    const bLight = new T.PointLight(bIdx === 0 ? 0xffb35c : 0x73d8ff, 2.2, 7.5, 1.7)
    bLight.position.set(bSpec.x * 0.84, 2.15, bSpec.z)
    roomScene.add(bLight)
    benchLights.push(bLight)
  })

  // 6. Three Walkable Brass Meridian Pedestals + Directional Volumetric Light Beams
  const beamOuterGeo = trackGeo(new T.CylinderGeometry(0.28, 0.085, 1, 18, 1, true))
  beamOuterGeo.translate(0, 0.5, 0)
  beamOuterGeo.rotateX(pi / 2)

  const beamCoreGeo = trackGeo(new T.CylinderGeometry(0.065, 0.032, 1, 12, 1, true))
  beamCoreGeo.translate(0, 0.5, 0)
  beamCoreGeo.rotateX(pi / 2)

  const pedBaseGeo = trackGeo(new T.CylinderGeometry(0.42, 0.54, 0.96, 8))
  const pedCollarGeo = trackGeo(new T.CylinderGeometry(0.46, 0.46, 0.12, 16))
  const pedRingGeo = trackGeo(new T.TorusGeometry(0.42, 0.036, 10, 28))
  const pedEmitterGeo = trackGeo(new T.OctahedronGeometry(0.14, 0))

  const pedestals = PEDESTAL_SPECS.map((spec) => {
    const group = new T.Group()
    group.position.set(spec.x, 0, spec.z)
    roomScene.add(group)

    // Exact target azimuth & pitch toward the central armillary prism (0, 1.8, 0)
    const dx = PRISM_POS.x - spec.x
    const dz = PRISM_POS.z - spec.z
    const horizDist = hypot(dx, dz)
    const dy = PRISM_POS.y - 1.48
    const beamLen = hypot(horizDist, dy)
    const targetAngle = atan2(dx, dz)
    const pitchUp = atan2(dy, horizDist)

    // Octagonal indigo stone pedestal body + brass trim collar
    const baseMesh = new T.Mesh(pedBaseGeo, darkStoneMat)
    baseMesh.position.y = 0.48
    baseMesh.rotation.y = pi / 8
    group.add(baseMesh)

    const collar = new T.Mesh(pedCollarGeo, brassMat)
    collar.position.y = 1.0
    group.add(collar)

    // Rotating turret holding the concentric brass ring, emitter crystal & volumetric beam
    const turret = new T.Group()
    turret.position.y = 1.48
    group.add(turret)

    const dialRing = new T.Mesh(pedRingGeo, brightBrassMat)
    dialRing.rotation.x = pi / 2
    dialRing.position.y = -0.34
    turret.add(dialRing)

    // Sighting pointer bar along local +Z showing beam direction clearly
    const pointerBar = new T.Mesh(unitBox, brightBrassMat)
    pointerBar.scale.set(0.08, 0.05, 0.58)
    pointerBar.position.set(0, -0.3, 0.24)
    turret.add(pointerBar)

    const cradleRing = new T.Mesh(trackGeo(new T.TorusGeometry(0.28, 0.026, 8, 24)), brassMat)
    turret.add(cradleRing)

    const emitterMat = trackMat(
      new T.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 0.95,
        roughness: 0.16,
        metalness: 0.2,
      }),
    )
    const emitter = new T.Mesh(pedEmitterGeo, emitterMat)
    turret.add(emitter)
    const emitterHalo = addHalo(turret, 0, 0, 0, spec.accent, 1.45, 0.58)

    // Directional volumetric light beam (outer cone + inner core)
    const beamPivot = new T.Group()
    beamPivot.rotation.x = -pitchUp
    turret.add(beamPivot)

    const beamMat = trackMat(createMeridianBeamShader(spec.accent))
    const outerBeam = new T.Mesh(beamOuterGeo, beamMat)
    beamPivot.add(outerBeam)

    const coreMat = trackMat(
      new T.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.42,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
    const coreBeam = new T.Mesh(beamCoreGeo, coreMat)
    beamPivot.add(coreBeam)

    const pedLight = new T.PointLight(spec.accent, 1.6, 5.5, 1.7)
    pedLight.position.set(0, 1.62, 0)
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

  // 7. Radiant Suspended Holographic Constellation Dome of Macondo (unfolds on solve)
  const holoGroup = new T.Group()
  holoGroup.position.set(0, 2.55, 0)
  holoGroup.visible = false
  roomScene.add(holoGroup)

  const holoShellGeo = trackGeo(new T.SphereGeometry(5.6, 32, 16, 0, pi * 2, 0, pi * 0.52))
  const holoShellMat = trackMat(createHologramDomeShader())
  const holoShell = new T.Mesh(holoShellGeo, holoShellMat)
  holoGroup.add(holoShell)

  // Three golden holographic celestial equator / meridian arcs
  const holoArcMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffdf7a,
      transparent: true,
      opacity: 0.52,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  for (let i = 0; i < 3; i++) {
    const arc = new T.Mesh(
      trackGeo(new T.TorusGeometry(5.45 - i * 0.32, 0.022, 8, 64, pi)),
      holoArcMat,
    )
    arc.rotation.y = (i * pi) / 3
    holoGroup.add(arc)
  }

  // Five original symbolic constellations of Macondo suspended across the hologram dome
  const constellationDefs = [
    // El Río de Piedras Pulidas (North-West arc)
    [
      [-3.4, 2.0, -2.5],
      [-2.5, 2.55, -2.9],
      [-1.5, 2.95, -2.4],
      [-0.6, 3.2, -3.1],
      [0.4, 3.35, -2.6],
    ],
    // El Pez de Filigrana (North-East figure)
    [
      [1.4, 2.55, -2.5],
      [2.2, 3.05, -2.1],
      [3.1, 2.6, -1.7],
      [2.2, 2.15, -2.2],
      [1.4, 2.55, -2.5],
      [3.1, 2.6, -1.7],
      [3.7, 2.95, -1.3],
      [3.65, 2.25, -1.45],
      [3.1, 2.6, -1.7],
    ],
    // El Prisma de Hielo (West crystal hexagon)
    [
      [-3.6, 2.1, 0.9],
      [-3.9, 2.85, 0.2],
      [-3.2, 3.4, -0.35],
      [-2.6, 2.8, 0.15],
      [-2.85, 2.05, 0.8],
      [-3.6, 2.1, 0.9],
    ],
    // El Imán del Norte (East horseshoe arc)
    [
      [2.7, 2.0, 1.3],
      [3.3, 2.65, 0.9],
      [3.55, 3.25, 0.25],
      [3.15, 3.55, -0.45],
      [2.55, 3.15, -0.85],
    ],
    // La Estrella de la Caravana (Zenith compass star directly over the armillary)
    [
      [0, 4.45, -1.0],
      [0, 4.45, 1.0],
      [-1.0, 4.45, 0],
      [1.0, 4.45, 0],
      [0, 4.85, 0],
      [0, 4.05, 0],
    ],
  ]

  const lineVerts = []
  const holoStarPositions = []
  const seenKey = new Set()
  for (let cIdx = 0; cIdx < constellationDefs.length; cIdx++) {
    const pts = constellationDefs[cIdx]
    const step = cIdx === 4 ? 2 : 1
    for (let i = 0; i < pts.length - 1; i += step) {
      lineVerts.push(...pts[i], ...pts[i + 1])
    }
    for (const pt of pts) {
      const key = pt.join(',')
      if (!seenKey.has(key)) {
        seenKey.add(key)
        holoStarPositions.push(pt)
      }
    }
  }

  const holoLineGeo = trackGeo(new T.BufferGeometry())
  holoLineGeo.setAttribute('position', new T.Float32BufferAttribute(lineVerts, 3))
  const holoLineMat = trackMat(
    new T.LineBasicMaterial({
      color: 0xffe694,
      transparent: true,
      opacity: 0.82,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  holoGroup.add(new T.LineSegments(holoLineGeo, holoLineMat))

  const holoStarMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xfff5c8,
      transparent: true,
      opacity: 0.95,
    }),
  )
  const holoStarsMesh = new T.InstancedMesh(starGeo, holoStarMat, holoStarPositions.length)
  holoStarPositions.forEach(([hx, hy, hz], idx) => {
    tmpPos.set(hx, hy, hz)
    tmpScale.setScalar(idx >= holoStarPositions.length - 6 ? 1.55 : 1.15)
    tmpMat.compose(tmpPos, tmpQuat, tmpScale)
    holoStarsMesh.setMatrixAt(idx, tmpMat)
    if (idx % 2 === 0) {
      addHalo(holoGroup, hx, hy, hz, idx % 4 === 0 ? 0x7ef7ff : 0xffe07d, 0.72, 0.55)
    }
  })
  holoStarsMesh.instanceMatrix.needsUpdate = true
  holoGroup.add(holoStarsMesh)

  // 8. Shockwave Rings, Floating Golden Dust & Celebration Sparkle Burst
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

  const DUST_COUNT = 120
  const dustMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffdf8c,
      transparent: true,
      opacity: 0.68,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dustMesh = new T.InstancedMesh(unitOct, dustMat, DUST_COUNT)
  roomScene.add(dustMesh)

  const BURST_COUNT = 96
  const burstMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xfff0aa,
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
    spd: 1.5 + (i % 7) * 0.42,
    vy: 1.8 + (i % 5) * 0.55,
  }))

  // Mutable chamber state
  let isActive = false
  let solved = false
  let domeOpen = 0
  let burstTimer = -1
  let lastT = 0
  let prevParent = null
  const entryPos = new T.Vector3(24, 0, -58)
  let entryYaw = 0

  const getPlayerPos = (overrideP) => overrideP || player?.root?.position || entryPos

  const countAligned = () => pedestals.reduce((acc, pd) => acc + (pd.step === 0 ? 1 : 0), 0)

  const nearestPedestalIndex = (p) => {
    let best = -1
    let bestDist = 2.2
    for (let i = 0; i < pedestals.length; i++) {
      const d = hypot(pedestals[i].x - p.x, pedestals[i].z - p.z)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    return best
  }

  const isNearExit = (p) => p.z > 5.75 && abs(p.x) < 1.95

  function enter() {
    if (isActive) return true
    const root = player?.root
    if (root) {
      prevParent = root.parent || scene || null
      entryPos.copy(root.position)
      entryYaw = root.rotation.y
      roomScene.add(root)
      root.position.set(0, 0.04, 5.35)
      root.rotation.y = 0
    }
    if (contact) {
      roomScene.add(contact)
      contact.position.set(0, 0.045, 5.35)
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
      domeOpen = 1
      holoGroup.visible = true
    }
    post?.setMood?.(INTERIOR_MOOD)
    tone?.(293.66, 0.65, 0, 0.052)
    tone?.(440, 0.8, 0.14, 0.048)
    sfx?.bellChime?.(587)
    say?.(
      solved
        ? 'La bóveda celeste de Macondo resplandece sobre el Gabinete del Astrolabio.'
        : 'Entras al Gabinete del Astrolabio. Acércate a los tres pedestales meridianos y pulsa E hasta orientar sus haces hacia la esfera central.',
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
    post?.setMood?.(CAP2_EXTERIOR_MOOD)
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
      domeOpen = 1
      holoGroup.visible = true
      holoGroup.scale.setScalar(1)
      holoShellMat.uniforms.uReveal.value = 1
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
      domeOpen = 0
      holoGroup.visible = false
      holoShellMat.uniforms.uReveal.value = 0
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
        sfx?.bellChime?.(587 + idx * 88)
        spawnRing(0, 0.14, 0, 0xffe482, 5.2, 1.0)
        say?.(
          'Los tres meridianos ya sostienen la constelación de Macondo. Regresa a la feria por el arco sur.',
        )
        return true
      }

      if (pd.step === 0) {
        sfx?.bellChime?.(523.25 + idx * 72)
        spawnRing(pd.x, 0.12, pd.z, 0x7ef7ff, 2.8, 0.72)
        say?.(`${pd.name} ya converge en el prisma central. Orienta los demás meridianos.`)
        return true
      }

      // Rotate pedestal meridian by 45 degrees toward alignment
      pd.totalSteps += 1
      pd.step = pd.totalSteps % 8
      tone?.(262 + pd.step * 26, 0.38, 0, 0.05)

      if (pd.step === 0) {
        const aligned = countAligned()
        sfx?.bellChime?.(587 + idx * 95)
        spawnRing(pd.x, 0.12, pd.z, 0x7ef7ff, 3.8, 0.88)
        spawnRing(0, 0.14, 0, 0xffe07d, 4.4, 0.95)

        if (aligned === pedestals.length) {
          solved = true
          holoGroup.visible = true
          burstTimer = 0
          burstMesh.visible = true
          spawnRing(0, 0.16, 0, 0xffe485, 9.6, 1.45)
          for (const other of pedestals) {
            spawnRing(other.x, 0.12, other.z, 0x7ef7ff, 4.2, 1.1)
          }
          sfx?.solveFanfare?.()
          ;[293.66, 369.99, 440, 554.37, 587.33, 739.99, 880].forEach((freq, i) => {
            tone?.(freq, 1.9, i * 0.12, 0.056)
          })
          say?.(
            '¡Los tres meridianos convergen en el núcleo! La constelación holográfica de Macondo se despliega en la cúpula: recibes el Sello del Astrolabio.',
            7500,
          )
          onSolved?.()
        } else {
          say?.(`${pd.name} queda alineado con el prisma central (${aligned} / 3 meridianos).`)
        }
      } else {
        sfx?.bellChime?.(370 + idx * 48)
        spawnRing(pd.x, 0.12, pd.z, pd.accent, 2.5, 0.65)
        say?.(`${pd.name} gira 45° con un compás de bronce. Sigue orientando el haz hacia el centro.`)
      }
      return true
    }

    if (hypot(p.x, p.z) < 2.55) {
      const aligned = countAligned()
      sfx?.bellChime?.(440)
      spawnRing(0, 0.14, 0, 0xffd56e, 3.6, 0.82)
      say?.(
        solved
          ? 'La esfera armilar proyecta la carta celeste completa de Macondo sobre la sala.'
          : `El prisma armilar aguarda la convergencia de los tres haces meridianos (${aligned} / 3 alineados).`,
      )
      return true
    }

    say?.(
      solved
        ? 'Camina hacia el arco luminoso del sur para volver a la explanada.'
        : 'Acércate a uno de los tres pedestales de bronce y pulsa E para girar su meridiano.',
    )
    return true
  }

  function free(x, z) {
    // Inside octagonal chamber boundary
    if (abs(x) >= R_WALK || abs(z) >= R_WALK) return false
    if ((abs(x) + abs(z)) * SQRT1_2 >= R_WALK) return false
    // Central monumental armillary dais obstacle
    if (hypot(x, z) < 1.52) return false
    // 3 meridian pedestals
    for (const pd of pedestals) {
      if (hypot(x - pd.x, z - pd.z) < 0.78) return false
    }
    // 2 flanking alchemy benches
    for (const b of BENCH_SPECS) {
      if (abs(x - b.x) < 0.82 && abs(z - b.z) < 1.56) return false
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

    // Smooth interior framing covering the entire octagonal observatory & constellation vault
    if (cam) {
      const aspect = cam.aspect || 1.6
      const close = max(0, 1.35 - aspect)
      const lift = solved ? 0.32 * domeOpen : 0
      cam.position.set(
        p.x * (0.36 + close * 0.5),
        6.35 + close * 2.15 + lift,
        10.55 + close * 3.05,
      )
      cam.lookAt(
        p.x * (0.42 + close * 0.44),
        1.55 + (solved ? 0.52 * domeOpen : 0),
        p.z * 0.44 - 0.55,
      )
    }
    if (contact) {
      contact.position.set(p.x, 0.045, p.z)
    }

    const alignedCount = countAligned()
    const speedBoost = 1 + alignedCount * 0.35 + (solved ? 0.85 : 0)

    // Counter-rotating armillary concentric rings & glowing central prism
    outerRing.rotation.y = t * 0.26 * speedBoost
    outerRing.rotation.x = 0.22 * sin(t * 0.45)
    middleRing.rotation.y = -t * 0.42 * speedBoost
    middleRing.rotation.z = 0.34 + 0.16 * cos(t * 0.52)
    innerRing.rotation.x = t * 0.62 * speedBoost
    innerRing.rotation.y = -t * 0.34 * speedBoost

    prismMesh.rotation.y = t * (0.9 + alignedCount * 0.35)
    prismMesh.position.y = 0.06 * sin(t * 2.4)
    prismMat.emissiveIntensity = 1.05 + alignedCount * 0.32 + (solved ? 0.55 : 0) + 0.15 * sin(t * 3.8)
    prismLight.intensity = 2.8 + alignedCount * 0.85 + (solved ? 1.8 : 0) + 0.3 * sin(t * 3.2)
    prismHalo.scale.setScalar(2.15 + alignedCount * 0.38 + (solved ? 0.85 : 0) + 0.18 * sin(t * 2.9))
    prismHalo.material.color.setHex(solved ? 0x9ef7ff : 0xffd275)

    // Floor constellation shader projection
    floorRingMat.uniforms.uTime.value = t
    floorRingMat.uniforms.uAligned.value +=
      (alignedCount - floorRingMat.uniforms.uAligned.value) * (1 - Math.exp(-dt * 4))
    const targetPower = 0.65 + alignedCount * 0.18 + (solved ? 0.32 : 0)
    floorRingMat.uniforms.uPower.value +=
      (targetPower - floorRingMat.uniforms.uPower.value) * (1 - Math.exp(-dt * 4))

    // Update 3 brass meridian pedestals & volumetric beams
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
      pd.emitterHalo.scale.setScalar(1.35 + 0.58 * ab + 0.12 * sin(t * 3.4 + i))
      pd.pedLight.intensity = 1.45 + 1.45 * ab
    }

    // Flanking alchemy flasks pulse
    for (const fm of flaskMaterials) {
      fm.mat.emissiveIntensity = 0.8 + 0.28 * sin(t * 2.5 + fm.phase)
    }
    for (const fh of flaskHalos) {
      fh.sprite.scale.setScalar(0.88 + 0.16 * sin(t * 2.8 + fh.phase))
    }
    for (let i = 0; i < benchLights.length; i++) {
      benchLights[i].intensity = 2.0 + 0.28 * sin(t * 3.1 + i * 2.2)
    }

    // Exit threshold gentle pulse
    exitGlowMat.opacity = 0.46 + 0.2 * sin(t * 2.6)

    // 140 golden dome stars twinkling
    for (let i = 0; i < STAR_COUNT; i++) {
      const sd = starData[i]
      const sc = sd.base * (0.76 + 0.34 * sin(t * sd.speed + sd.phase)) * (solved ? 1.18 : 1)
      tmpPos.set(sd.x, sd.y, sd.z)
      tmpScale.setScalar(sc)
      tmpMat.compose(tmpPos, tmpQuat, tmpScale)
      domeStars.setMatrixAt(i, tmpMat)
    }
    domeStars.instanceMatrix.needsUpdate = true

    // Holographic Macondo constellation dome unfolding on solve
    if (solved || domeOpen > 0.002) {
      const targetOpen = solved ? 1 : 0
      domeOpen += (targetOpen - domeOpen) * (1 - Math.exp(-dt * 2.1))
      holoGroup.visible = domeOpen > 0.005
      if (holoGroup.visible) {
        const sc = 0.12 + 0.88 * domeOpen
        holoGroup.scale.setScalar(sc)
        holoGroup.position.y = 2.1 + 0.55 * domeOpen + 0.08 * sin(t * 1.1)
        holoGroup.rotation.y = t * 0.12
        holoShellMat.uniforms.uTime.value = t
        holoShellMat.uniforms.uReveal.value = domeOpen
        holoLineMat.opacity = 0.82 * domeOpen * (0.86 + 0.14 * sin(t * 2.2))
        holoArcMat.opacity = 0.52 * domeOpen
      }
    }

    // Update shockwave rings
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

    // Update celebration stardust burst
    if (burstTimer >= 0) {
      burstTimer += dt
      if (burstTimer > 2.8) {
        burstTimer = -1
        burstMesh.visible = false
      } else {
        const fade = max(0, 1 - burstTimer / 2.8)
        burstMat.opacity = fade * 0.95
        for (let i = 0; i < BURST_COUNT; i++) {
          const bs = burstSeeds[i]
          const rad = 0.35 + bs.spd * burstTimer * (1 - burstTimer * 0.14)
          const bx = cos(bs.a + burstTimer * 1.3) * rad
          const bz = sin(bs.a + burstTimer * 1.3) * rad
          const by = 1.65 + bs.vy * burstTimer - 0.38 * burstTimer * burstTimer
          const sc = (0.042 + 0.018 * sin(i + burstTimer * 11)) * fade
          tmpPos.set(bx, max(0.12, by), bz)
          tmpScale.setScalar(sc)
          tmpMat.compose(tmpPos, tmpQuat, tmpScale)
          burstMesh.setMatrixAt(i, tmpMat)
        }
        burstMesh.instanceMatrix.needsUpdate = true
      }
    }

    // Floating ambient golden dust motes
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = t * (solved ? 0.42 : 0.18) + i * 2.39996
      const rad = solved ? 1.8 + (i % 9) * 0.48 : 0.9 + (i % 13) * 0.44
      const mx = cos(a) * rad + sin(t * 0.5 + i) * 0.18
      const mz = sin(a) * rad + cos(t * 0.45 + i) * 0.18
      const my = (i * 0.29 + t * (solved ? 0.62 : 0.22)) % 5.4 + 0.25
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
      if (isNearExit(p)) return 'Salir a la feria'
      const idx = nearestPedestalIndex(p)
      if (idx >= 0) {
        if (solved) return ''
        const pd = pedestals[idx]
        return pd.step === 0 ? `${pd.name} (alineado)` : `Girar · ${pd.name}`
      }
      if (hypot(p.x, p.z) < 2.55) {
        return solved ? 'Contemplar la constelación' : 'Examinar la esfera armilar'
      }
      return ''
    },
    get goal() {
      if (solved) return 'Vuelve a la explanada de la feria'
      const aligned = countAligned()
      if (aligned === 0) return 'Alinea los 3 meridianos hacia la esfera armilar'
      if (aligned === 1) return 'Orienta los 2 meridianos restantes al prisma central'
      return 'Alinea el último meridiano hacia el prisma central'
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
