// Encanto 3D · Capítulo 6 (Época VI): El Cuarto de los Pergaminos.
// Sala circular de piedra ribereña y costillas de cedro fuera del alcance del aguacero,
// con mandala procedimental de las seis épocas (sol y río en latón incrustado),
// reloj de arena dorado, pergaminos iluminados en órbita y 3 atriles de lectura en bronce
// cuya alineación desata la espiral dorada que cierra la crónica de Macondo.
// Código original bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

import * as T from 'three'
import { bloom } from '../../encantos.js'

const { sin, cos, atan2, hypot, max, min, abs, PI: pi } = Math

const R_WALL = 7.4
const R_WALK = 6.5
const WALL_HEIGHT = 7.2
const CORE_POS = new T.Vector3(0, 1.85, 0)

const ATRIL_SPECS = [
  {
    id: 'origen',
    name: 'Atril del Origen',
    x: -4.2,
    z: 2.2,
    initStep: 6,
    accent: 0x52e6dd,
  },
  {
    id: 'prodigios',
    name: 'Atril de los Prodigios',
    x: 0,
    z: -4.6,
    initStep: 5,
    accent: 0xffd166,
  },
  {
    id: 'retorno',
    name: 'Atril del Retorno',
    x: 4.2,
    z: 2.2,
    initStep: 7,
    accent: 0xffa657,
  },
]

const INTERIOR_MOOD = {
  bloom: 0.46,
  threshold: 0.86,
  exposure: 1.05,
  vignette: 0.26,
  warmth: 0.14,
}

const CAP6_EXTERIOR_MOOD = {
  bloom: 0.36,
  threshold: 0.9,
  exposure: 0.98,
  vignette: 0.32,
  warmth: 0.02,
}

function createMandalaFloorTextures(floorRadius) {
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

  // Laja ribereña cálida pizarra-cedro
  const baseGrad = c.createRadialGradient(half, half, 24, half, half, half)
  baseGrad.addColorStop(0, '#3a3028')
  baseGrad.addColorStop(0.42, '#2a2626')
  baseGrad.addColorStop(0.76, '#1f2329')
  baseGrad.addColorStop(1, '#15191f')
  c.fillStyle = baseGrad
  c.fillRect(0, 0, size, size)

  rc.fillStyle = '#c4c4c4'
  rc.fillRect(0, 0, roughSize, roughSize)

  // Anillos de piedra labrada radial
  c.strokeStyle = 'rgba(10, 11, 15, 0.48)'
  c.lineWidth = 2.4
  for (let ring = 1; ring <= 6; ring++) {
    const rad = ring * 74
    c.beginPath()
    c.arc(half, half, rad, 0, pi * 2)
    c.stroke()
    const segs = ring * 6
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * pi * 2 + (ring % 2) * (pi / segs)
      c.beginPath()
      c.moveTo(half + cos(a) * (rad - 74), half + sin(a) * (rad - 74))
      c.lineTo(half + cos(a) * rad, half + sin(a) * rad)
      c.stroke()
    }
  }

  // Grano mineral sutil sobre la piedra
  for (let i = 0; i < 1600; i++) {
    const px = ((i * 227.3 + sin(i * 1.7) * 28) % size + size) % size
    const py = ((i * 389.1 + cos(i * 2.1) * 24) % size + size) % size
    c.fillStyle = i % 3 === 0 ? 'rgba(235, 206, 152, 0.04)' : 'rgba(8, 10, 14, 0.08)'
    c.fillRect(px, py, 3, 3)
  }

  // Anillo exterior de cedro oscuro y friso perimetral
  const wallPx = (R_WALL / floorRadius) * half
  c.strokeStyle = '#3b2416'
  c.lineWidth = 42
  c.beginPath()
  c.arc(half, half, wallPx - 6, 0, pi * 2)
  c.stroke()

  // Cauce sinuoso turquesa-río rodeando el mandala central
  c.save()
  c.strokeStyle = '#2c6f78'
  c.lineWidth = 30
  c.beginPath()
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * pi * 2
    const r = 216 + sin(a * 6) * 14
    const x = half + cos(a) * r
    const y = half + sin(a) * r
    if (i === 0) c.moveTo(x, y)
    else c.lineTo(x, y)
  }
  c.closePath()
  c.stroke()
  c.strokeStyle = 'rgba(130, 232, 234, 0.42)'
  c.lineWidth = 6
  c.stroke()
  c.restore()

  // Brillo especular sobre el cauce del río en roughnessMap
  rc.strokeStyle = '#484848'
  rc.lineWidth = 14
  rc.beginPath()
  rc.arc(rHalf, rHalf, 108, 0, pi * 2)
  rc.stroke()

  const strokeBrass = (drawFn, width, color = '#d9a443') => {
    c.save()
    c.strokeStyle = color
    c.lineWidth = width
    drawFn(c, half, 1)
    c.stroke()
    c.restore()

    rc.save()
    rc.strokeStyle = '#363636'
    rc.lineWidth = max(1.4, width * 0.6)
    drawFn(rc, rHalf, 0.5)
    rc.stroke()
    rc.restore()
  }

  const fillBrass = (drawFn, color = '#e4b858') => {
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

  // Círculos concéntricos de latón del mandala
  const rings = [94, 174, 258, 356, wallPx - 26, wallPx + 14]
  for (let i = 0; i < rings.length; i++) {
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr, ctr, rings[i] * sc, 0, pi * 2)
      },
      i === 2 || i === 4 ? 5.2 : 3.2,
      i === 4 ? '#f2cc74' : '#d59d3c',
    )
  }

  // 6 divisiones radiales (una por cada época de Macondo) + emblemas icónicos sin texto
  for (let e = 0; e < 6; e++) {
    const aDiv = (e * pi) / 3 - pi / 2
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(aDiv) * 94 * sc, ctr + sin(aDiv) * 94 * sc)
        ctx.lineTo(ctr + cos(aDiv) * 356 * sc, ctr + sin(aDiv) * 356 * sc)
      },
      3.5,
      '#dca847',
    )

    // Medallón de cada época a mitad de sector
    const aMid = aDiv + pi / 6
    const mx = half + cos(aMid) * 308
    const my = half + sin(aMid) * 308
    c.fillStyle = '#1b242c'
    c.beginPath()
    c.arc(mx, my, 32, 0, pi * 2)
    c.fill()
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.arc(ctr + cos(aMid) * 308 * sc, ctr + sin(aMid) * 308 * sc, 32 * sc, 0, pi * 2)
      },
      3.4,
      '#f2ca70',
    )

    // Símbolo geométrico puro para cada una de las 6 épocas (cero letras ni números)
    c.save()
    c.translate(mx, my)
    c.strokeStyle = '#f7d888'
    c.fillStyle = '#f0be58'
    c.lineWidth = 2.6
    if (e === 0) {
      // Época I: ondas concéntricas del pozo
      c.beginPath()
      c.arc(0, 0, 16, 0, pi * 2)
      c.stroke()
      c.beginPath()
      c.arc(0, 0, 8, 0, pi * 2)
      c.stroke()
    } else if (e === 1) {
      // Época II: estrella cristalina del hielo
      for (let k = 0; k < 3; k++) {
        const ka = (k * pi) / 3
        c.beginPath()
        c.moveTo(-cos(ka) * 18, -sin(ka) * 18)
        c.lineTo(cos(ka) * 18, sin(ka) * 18)
        c.stroke()
      }
    } else if (e === 2) {
      // Época III: luna menguante de la vigilia
      c.beginPath()
      c.arc(-2, 0, 14, 0.35 * pi, 1.65 * pi)
      c.arc(5, 0, 11, 1.55 * pi, 0.45 * pi, true)
      c.closePath()
      c.fill()
    } else if (e === 3) {
      // Época IV: pez de filigrana de oro
      c.beginPath()
      c.ellipse(-2, 0, 13, 7, 0, 0, pi * 2)
      c.stroke()
      c.beginPath()
      c.moveTo(10, 0)
      c.lineTo(18, -7)
      c.lineTo(18, 7)
      c.closePath()
      c.fill()
    } else if (e === 4) {
      // Época V: flor de cinco pétalos del tren amarillo
      for (let k = 0; k < 5; k++) {
        const ka = (k * pi * 2) / 5
        c.beginPath()
        c.arc(cos(ka) * 10, sin(ka) * 10, 5.5, 0, pi * 2)
        c.fill()
      }
    } else {
      // Época VI: espiral del diluvio y los pergaminos
      c.beginPath()
      for (let s = 0; s <= 36; s++) {
        const u = s / 36
        const sa = u * pi * 4.2
        const sr = u * 18
        if (s === 0) c.moveTo(cos(sa) * sr, sin(sa) * sr)
        else c.lineTo(cos(sa) * sr, sin(sa) * sr)
      }
      c.stroke()
    }
    c.restore()
  }

  // Sol caribeño de 12 rayos incrustado en el centro del mandala
  for (let k = 0; k < 12; k++) {
    const a = (k * pi) / 6
    const tipR = k % 2 === 0 ? 164 : 132
    const baseW = k % 2 === 0 ? 20 : 14
    const perp = a + pi / 2
    fillBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * tipR * sc, ctr + sin(a) * tipR * sc)
        ctx.lineTo(ctr + cos(perp) * baseW * sc, ctr + sin(perp) * baseW * sc)
        ctx.lineTo(ctr, ctr)
        ctx.closePath()
      },
      k % 2 === 0 ? '#f3ca68' : '#d69d3b',
    )
    fillBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr + cos(a) * tipR * sc, ctr + sin(a) * tipR * sc)
        ctx.lineTo(ctr - cos(perp) * baseW * sc, ctr - sin(perp) * baseW * sc)
        ctx.lineTo(ctr, ctr)
        ctx.closePath()
      },
      k % 2 === 0 ? '#9c6822' : '#7b501e',
    )
  }

  // Líneas guía de latón hacia los 3 atriles de lectura
  for (const spec of ATRIL_SPECS) {
    const px = half + (spec.x / floorRadius) * half
    const py = half + (spec.z / floorRadius) * half
    strokeBrass(
      (ctx, ctr, sc) => {
        ctx.beginPath()
        ctx.moveTo(ctr, ctr)
        ctx.lineTo(ctr + (spec.x / floorRadius) * ctr, ctr + (spec.z / floorRadius) * ctr)
      },
      6,
      '#f5d076',
    )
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
      4.8,
      '#f2c96d',
    )
    c.fillStyle = '#1b1d22'
    c.beginPath()
    c.arc(px, py, 44, 0, pi * 2)
    c.fill()
    for (let s = 0; s < 8; s++) {
      const ta = (s * pi) / 4
      c.strokeStyle = '#eab955'
      c.lineWidth = 2.4
      c.beginPath()
      c.moveTo(px + cos(ta) * 44, py + sin(ta) * 44)
      c.lineTo(px + cos(ta) * 56, py + sin(ta) * 56)
      c.stroke()
    }
  }

  // Disco solar central bajo el reloj de arena y el manuscrito
  c.fillStyle = '#241c18'
  c.beginPath()
  c.arc(half, half, 88, 0, pi * 2)
  c.fill()
  fillBrass(
    (ctx, ctr, sc) => {
      ctx.beginPath()
      ctx.arc(ctr, ctr, 38 * sc, 0, pi * 2)
    },
    '#f6d278',
  )

  const colorTex = new T.CanvasTexture(colorCanvas)
  colorTex.colorSpace = T.SRGBColorSpace
  colorTex.anisotropy = 4

  const roughTex = new T.CanvasTexture(roughCanvas)
  roughTex.anisotropy = 4

  return { colorTex, roughTex }
}

function createArchiveWallTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')

  // Piedra cálida de ribera arriba + zócalo de cedro tallado abajo
  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#2e2924')
  g.addColorStop(0.55, '#463d34')
  g.addColorStop(0.72, '#3d332a')
  g.addColorStop(1, '#261810')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)

  // Sillares de piedra ribereña
  const rowH = 44
  for (let row = 0; row < 8; row++) {
    const y = row * rowH
    const offset = (row % 2) * 42
    for (let x = -42; x < 540; x += 84) {
      const shade = ((row * 13 + x) % 17) - 8
      c.fillStyle = `rgb(${68 + shade}, ${59 + shade}, ${50 + shade})`
      c.fillRect(x + offset + 2, y + 2, 80, rowH - 4)
    }
    c.strokeStyle = 'rgba(18, 14, 12, 0.5)'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(512, y)
    c.stroke()
  }

  // Friso superior de latón
  c.fillStyle = '#cfa042'
  c.fillRect(0, 20, 512, 5)
  c.fillRect(0, 44, 512, 3)

  // Zócalo inferior de paneles de cedro
  const dadoY = 362
  c.fillStyle = '#d4a143'
  c.fillRect(0, dadoY - 7, 512, 7)
  c.fillStyle = '#382215'
  c.fillRect(0, dadoY, 512, 512 - dadoY)
  for (let x = 0; x < 512; x += 64) {
    c.strokeStyle = '#5a3822'
    c.lineWidth = 3
    c.strokeRect(x + 6, dadoY + 12, 52, 124)
    c.strokeStyle = 'rgba(218, 166, 68, 0.45)'
    c.lineWidth = 1.5
    c.strokeRect(x + 12, dadoY + 18, 40, 112)
  }

  const tex = new T.CanvasTexture(cv)
  tex.wrapS = T.RepeatWrapping
  tex.repeat.set(6, 1)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createScrollTexture() {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 384
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 256, 384)
  g.addColorStop(0, '#f7e8c6')
  g.addColorStop(0.5, '#edd5a0')
  g.addColorStop(1, '#d9b574')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 384)

  // Orla ornamental dorada (sin letras ni dígitos)
  c.strokeStyle = '#9a6424'
  c.lineWidth = 5
  c.strokeRect(14, 14, 228, 356)
  c.strokeStyle = '#d49a3a'
  c.lineWidth = 2
  c.strokeRect(22, 22, 212, 340)

  // Emblema circular superior de seis puntos
  c.strokeStyle = '#a86a24'
  c.lineWidth = 2.4
  c.beginPath()
  c.arc(128, 72, 26, 0, pi * 2)
  c.stroke()
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    c.fillStyle = '#c8872c'
    c.beginPath()
    c.arc(128 + cos(a) * 18, 72 + sin(a) * 18, 3.2, 0, pi * 2)
    c.fill()
  }

  // Trazo ondulado caligráfico estilizado
  c.strokeStyle = 'rgba(72, 44, 20, 0.74)'
  c.lineWidth = 3.2
  for (let row = 0; row < 12; row++) {
    const y = 122 + row * 19
    c.beginPath()
    c.moveTo(38, y)
    for (let x = 44; x <= 216; x += 10) {
      c.lineTo(x, y + sin(x * 0.16 + row * 1.4) * 2.4)
    }
    c.stroke()
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function createMandalaFloorShader() {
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

      float ringLine(float r, float target, float w) {
        return exp(-pow((r - target) / w, 2.0));
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float ang = atan(p.y, p.x);
        float rotA = ang + uTime * (0.12 + uAligned * 0.05);
        float rotB = ang - uTime * (0.20 + uAligned * 0.06);

        float rRiver = ringLine(r, 0.45 + 0.028 * sin(ang * 6.0 + uTime * 0.8), 0.016);
        float rOuter = ringLine(r, 0.78, 0.012);
        float rInner = ringLine(r, 0.24, 0.014);
        float rays = pow(max(0.0, cos(rotA * 6.0)), 18.0) * smoothstep(0.16, 0.30, r) * smoothstep(0.84, 0.62, r);
        float nodes = pow(max(0.0, cos(rotB * 6.0)), 28.0) * ringLine(r, 0.64, 0.032);
        float core = exp(-r * r * 12.0) * 0.44;
        float pulse = 0.88 + 0.12 * sin(uTime * 2.2 + r * 7.5);

        float mask = (rRiver * 0.85 + rOuter * 0.72 + rInner * 0.76 + rays * 0.48 + nodes * 1.1 + core) * smoothstep(1.0, 0.86, r) * pulse;
        vec3 gold = vec3(1.0, 0.79, 0.36);
        vec3 teal = vec3(0.36, 0.90, 0.92);
        vec3 col = mix(gold, teal, rRiver * 0.65);
        col += vec3(1.0, 0.94, 0.76) * nodes * 0.45;

        float a = clamp(mask * 0.50 * uPower, 0.0, 0.90);
        if (a < 0.004) discard;
        gl_FragColor = vec4(col * 1.25, a);
      }
    `,
  })
}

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
      uLockColor: { value: new T.Color(0xffe68a) },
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
        float travel = 0.78 + 0.22 * sin(vUv.y * 20.0 - uTime * (4.0 + uAligned * 3.5));
        vec3 col = mix(uBaseColor, uLockColor, uAligned * 0.74);
        col += vec3(0.45, 0.92, 0.96) * uAligned * 0.22;
        float alpha = fresnel * nearFade * farFade * travel * mix(0.28, 0.58, uAligned);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * (1.18 + uAligned * 0.45), alpha);
      }
    `,
  })
}

function createSpiralVortexShader() {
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
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uReveal;
      void main() {
        float pulse = 0.62 + 0.38 * sin(vUv.x * 32.0 - uTime * 5.2);
        float ends = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.80, vUv.x);
        vec3 col = mix(vec3(1.0, 0.82, 0.38), vec3(0.48, 0.94, 0.96), 0.32 + 0.45 * sin(vUv.x * 9.0 + uTime));
        float a = pulse * ends * uReveal * 0.84;
        if (a < 0.004) discard;
        gl_FragColor = vec4(col * 1.35, a);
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
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uProgress;
      uniform vec3 uColor;
      void main() {
        float r = length(vUv * 2.0 - 1.0);
        float ring = exp(-pow((r - uProgress) * 14.0, 2.0)) * smoothstep(1.0, 0.72, r);
        float fade = (1.0 - uProgress) * (1.0 - uProgress);
        float a = ring * fade * 0.86;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * 1.35, a);
      }
    `,
  })
}

export function createScrollSanctuary({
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

  const checkModel = (id) => {
    if (typeof hasModel !== 'function') return false
    try {
      return Boolean(hasModel(id))
    } catch {
      return false
    }
  }

  const placePropSafe = (parent, id, x, y, z, scale, ry, fallbackBuilder) => {
    if (typeof prop === 'function' && checkModel(id)) {
      try {
        return prop(parent, id, x, y, z, scale, ry)
      } catch {
        // Respaldo escultórico
      }
    }
    const g = fallbackBuilder()
    g.position.set(x, y, z)
    g.rotation.y = ry
    g.scale.setScalar(scale)
    parent.add(g)
    return g
  }

  // Reutiliza `bloom` compartido de encantos.js sin disponerlo en dispose()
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
  roomScene.background = new T.Color(0x16120f)
  roomScene.fog = new T.FogExp2(0x1b1512, 0.017)
  if (envMap || scene?.environment) {
    roomScene.environment = envMap || scene.environment
  }

  const unitBox = trackGeo(new T.BoxGeometry(1, 1, 1))
  const unitCyl = trackGeo(new T.CylinderGeometry(1, 1, 1, 18))
  const unitOct = trackGeo(new T.OctahedronGeometry(1, 0))

  // Iluminación cálida atemporal de archivo sagrado
  const roomHemi = new T.HemisphereLight(0xf6cf92, 0x2c221c, 0.92)
  const keyLight = new T.DirectionalLight(0xffcf84, 1.32)
  keyLight.position.set(-4.4, 9.6, 4.6)
  const rimLight = new T.DirectionalLight(0x6cd8df, 0.56)
  rimLight.position.set(5.2, 6.8, -5.0)
  const coreLight = new T.PointLight(0xffcb68, 3.2, 16, 1.5)
  coreLight.position.copy(CORE_POS)
  roomScene.add(roomHemi, keyLight, rimLight, coreLight)

  // Materiales propios de la sala
  const cedarMat = trackMat(new T.MeshStandardMaterial({ color: 0x4b2c1a, roughness: 0.72, metalness: 0.06 }))
  const darkCedarMat = trackMat(new T.MeshStandardMaterial({ color: 0x2f1b10, roughness: 0.78, metalness: 0.08 }))
  const stoneMat = trackMat(new T.MeshStandardMaterial({ color: 0x5c534a, roughness: 0.82, metalness: 0.06 }))
  const brassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xdca744,
      metalness: 0.86,
      roughness: 0.24,
      emissive: 0x3b2406,
      emissiveIntensity: 0.2,
    }),
  )
  const brightBrassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf7d074,
      metalness: 0.88,
      roughness: 0.18,
      emissive: 0x623d0a,
      emissiveIntensity: 0.35,
    }),
  )
  const scrollTex = trackTex(createScrollTexture())
  const parchmentMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf8e7c2,
      map: scrollTex,
      emissive: 0x6b4512,
      emissiveIntensity: 0.32,
      roughness: 0.66,
      metalness: 0.04,
      side: T.DoubleSide,
    }),
  )
  const glassMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0xffd178,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.66,
    }),
  )

  // 1. Suelo circular con mandala procedimental de las seis épocas + proyección luminosa
  const floorRadius = R_WALL + 0.55
  const { colorTex: floorColorTex, roughTex: floorRoughTex } = createMandalaFloorTextures(floorRadius)
  trackTex(floorColorTex)
  trackTex(floorRoughTex)
  const floorMat = trackMat(
    new T.MeshStandardMaterial({
      map: floorColorTex,
      roughnessMap: floorRoughTex,
      roughness: 0.82,
      metalness: 0.18,
    }),
  )
  const floorMesh = new T.Mesh(trackGeo(new T.CircleGeometry(floorRadius, 48)), floorMat)
  floorMesh.rotation.x = -pi / 2
  floorMesh.receiveShadow = true
  roomScene.add(floorMesh)

  const mandalaGlowMat = trackMat(createMandalaFloorShader())
  const mandalaGlow = new T.Mesh(trackGeo(new T.PlaneGeometry(R_WALL * 1.9, R_WALL * 1.9)), mandalaGlowMat)
  mandalaGlow.rotation.x = -pi / 2
  mandalaGlow.position.y = 0.025
  roomScene.add(mandalaGlow)

  // 2. Sala circular de piedra ribereña y costillas de cedro + cúpula con óculo atemporal
  const wallTex = trackTex(createArchiveWallTexture())
  const wallMat = trackMat(
    new T.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.84,
      metalness: 0.05,
      side: T.BackSide,
    }),
  )
  const wallCylinder = new T.Mesh(
    trackGeo(new T.CylinderGeometry(R_WALL, R_WALL, WALL_HEIGHT, 32, 1, true)),
    wallMat,
  )
  wallCylinder.position.y = WALL_HEIGHT / 2
  roomScene.add(wallCylinder)

  // Cornisa circular abierta en el cuadrante sur (lado cámara) para que ningún aro cruce frente al lente
  const cornice = new T.Mesh(
    trackGeo(new T.TorusGeometry(R_WALL - 0.08, 0.16, 10, 40, pi * 1.44)),
    cedarMat,
  )
  cornice.rotation.x = pi / 2
  cornice.rotation.z = pi * 0.78
  cornice.position.y = WALL_HEIGHT - 0.14
  const brassCornice = new T.Mesh(
    trackGeo(new T.TorusGeometry(R_WALL - 0.18, 0.048, 8, 40, pi * 1.44)),
    brassMat,
  )
  brassCornice.rotation.x = pi / 2
  brassCornice.rotation.z = pi * 0.78
  brassCornice.position.y = WALL_HEIGHT - 0.3
  roomScene.add(cornice, brassCornice)

  // Bóveda oscura con costillas arqueadas de cedro convergiendo en el óculo dorado (sin obstruir el frente sur)
  const vaultDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(R_WALL + 0.1, 32, 16, 0, pi * 2, 0, pi * 0.44)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0x16141a,
        roughness: 0.9,
        metalness: 0.04,
        side: T.BackSide,
      }),
    ),
  )
  vaultDome.position.y = WALL_HEIGHT - 0.2
  roomScene.add(vaultDome)

  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4 + pi / 8
    // Omitir las 2 costillas del cuadrante sur frente a la cámara (z > 5.5) para mantener encuadre 100% limpio
    if (sin(a) > 0.75) continue
    const pillar = new T.Mesh(unitCyl, cedarMat)
    pillar.scale.set(0.22, WALL_HEIGHT, 0.22)
    pillar.position.set(cos(a) * (R_WALL - 0.18), WALL_HEIGHT / 2, sin(a) * (R_WALL - 0.18))
    roomScene.add(pillar)

    // Costilla arqueada hacia el óculo superior
    const pts = []
    for (let s = 0; s <= 12; s++) {
      const u = s / 12
      const rad = (R_WALL - 0.2) * (1 - u * 0.78)
      const y = WALL_HEIGHT - 0.15 + sin(u * pi * 0.5) * 2.55
      pts.push(new T.Vector3(cos(a) * rad, y, sin(a) * rad))
    }
    const ribCurve = new T.CatmullRomCurve3(pts)
    const rib = new T.Mesh(trackGeo(new T.TubeGeometry(ribCurve, 18, 0.11, 6, false)), cedarMat)
    roomScene.add(rib)
  }

  const oculusRing = new T.Mesh(trackGeo(new T.TorusGeometry(1.65, 0.12, 10, 36)), brightBrassMat)
  oculusRing.rotation.x = pi / 2
  oculusRing.position.y = WALL_HEIGHT + 2.45
  roomScene.add(oculusRing)
  const oculusGlow = addHalo(roomScene, 0, WALL_HEIGHT + 2.3, 0, 0xffd47a, 4.6, 0.36)

  // 3. Estanterías de manuscritos perimetrales (`estanteria_manuscritos`) + apliques de luz cálida
  const buildInteriorShelfFallback = () => {
    const g = new T.Group()
    const body = new T.Mesh(trackGeo(new T.BoxGeometry(2.2, 3.1, 0.52)), darkCedarMat)
    body.position.y = 1.55
    g.add(body)
    for (let s = 0; s < 5; s++) {
      const plank = new T.Mesh(trackGeo(new T.BoxGeometry(2.04, 0.07, 0.46)), cedarMat)
      plank.position.set(0, 0.45 + s * 0.58, 0.05)
      g.add(plank)
      for (let r = -3; r <= 3; r++) {
        const roll = new T.Mesh(trackGeo(new T.CylinderGeometry(0.05, 0.05, 0.34, 8)), parchmentMat)
        roll.rotation.x = pi / 2
        roll.position.set(r * 0.27, 0.56 + s * 0.58, 0.14)
        g.add(roll)
      }
    }
    return g
  }

  const shelfAngles = [-pi * 0.82, -pi * 0.5, -pi * 0.18, pi * 0.12, pi * 0.88]
  const sconceHalos = []
  for (let i = 0; i < shelfAngles.length; i++) {
    const a = shelfAngles[i]
    const sx = cos(a) * (R_WALL - 0.52)
    const sz = sin(a) * (R_WALL - 0.52)
    placePropSafe(roomScene, 'estanteria_manuscritos', sx, 0, sz, 0.96, -a - pi / 2, buildInteriorShelfFallback)
    const h = addHalo(
      roomScene,
      cos(a) * (R_WALL - 0.9),
      3.55,
      sin(a) * (R_WALL - 0.9),
      0xffc668,
      2.1,
      0.42,
    )
    sconceHalos.push({ sprite: h, phase: i * 1.3 })
  }

  // Umbral luminoso de salida al ras del suelo en el sur (sin dintel alto frente a la cámara)
  const exitGroup = new T.Group()
  exitGroup.position.set(0, 0, R_WALL - 0.72)
  const exitCurbL = new T.Mesh(unitCyl, stoneMat)
  exitCurbL.scale.set(0.22, 0.95, 0.22)
  exitCurbL.position.set(-1.35, 0.475, 0)
  const exitCurbR = exitCurbL.clone()
  exitCurbR.position.x = 1.35
  const exitCapL = new T.Mesh(trackGeo(new T.SphereGeometry(0.16, 10, 8)), brightBrassMat)
  exitCapL.position.set(-1.35, 1.02, 0)
  const exitCapR = exitCapL.clone()
  exitCapR.position.x = 1.35
  const exitSill = new T.Mesh(unitBox, brassMat)
  exitSill.scale.set(2.45, 0.06, 0.56)
  exitSill.position.set(0, 0.03, 0)
  const exitGlowMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0x62dce0,
      transparent: true,
      opacity: 0.52,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  const exitGlow = new T.Mesh(trackGeo(new T.PlaneGeometry(2.2, 0.95)), exitGlowMat)
  exitGlow.rotation.x = -pi / 2
  exitGlow.position.set(0, 0.07, -0.18)
  exitGroup.add(exitCurbL, exitCurbR, exitCapL, exitCapR, exitSill, exitGlow)
  roomScene.add(exitGroup)

  // 4. Estrado central: Manuscrito Mayor (`mesa_pergaminos_luz`) + Reloj de Arena Dorado flotante
  const daisGroup = new T.Group()
  roomScene.add(daisGroup)
  const daisBase = new T.Mesh(trackGeo(new T.CylinderGeometry(1.36, 1.5, 0.24, 24)), stoneMat)
  daisBase.position.y = 0.12
  const daisTrim = new T.Mesh(trackGeo(new T.TorusGeometry(1.38, 0.045, 8, 36)), brightBrassMat)
  daisTrim.rotation.x = pi / 2
  daisTrim.position.y = 0.25
  daisGroup.add(daisBase, daisTrim)

  const buildCentralTableFallback = () => {
    const g = new T.Group()
    const ped = new T.Mesh(trackGeo(new T.CylinderGeometry(0.42, 0.62, 0.92, 12)), cedarMat)
    ped.position.y = 0.46
    const top = new T.Mesh(trackGeo(new T.CylinderGeometry(0.95, 0.88, 0.14, 16)), darkCedarMat)
    top.position.y = 0.98
    const folio = new T.Mesh(trackGeo(new T.PlaneGeometry(0.92, 0.64)), parchmentMat)
    folio.rotation.x = -pi / 2
    folio.position.y = 1.07
    g.add(ped, top, folio)
    return g
  }
  placePropSafe(daisGroup, 'mesa_pergaminos_luz', 0, 0.24, 0, 0.95, 0, buildCentralTableFallback)

  // Reloj de arena dorado levitando sobre el manuscrito central
  const hourglassGroup = new T.Group()
  hourglassGroup.position.copy(CORE_POS)
  roomScene.add(hourglassGroup)

  const hgTopCap = new T.Mesh(trackGeo(new T.CylinderGeometry(0.36, 0.36, 0.07, 18)), brightBrassMat)
  hgTopCap.position.y = 0.56
  const hgBotCap = hgTopCap.clone()
  hgBotCap.position.y = -0.56
  const hgUpperCone = new T.Mesh(trackGeo(new T.ConeGeometry(0.3, 0.54, 16)), glassMat)
  hgUpperCone.rotation.x = pi
  hgUpperCone.position.y = 0.27
  const hgLowerCone = new T.Mesh(trackGeo(new T.ConeGeometry(0.3, 0.54, 16)), glassMat)
  hgLowerCone.position.y = -0.27
  const sandCoreMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffb838,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.3,
    }),
  )
  const hgSandCore = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.18, 1)), sandCoreMat)
  const hgOuterRing = new T.Mesh(trackGeo(new T.TorusGeometry(0.76, 0.032, 8, 32)), brightBrassMat)
  const hgInnerRing = new T.Mesh(trackGeo(new T.TorusGeometry(0.58, 0.026, 8, 28)), brassMat)
  hgInnerRing.rotation.x = pi / 2.6
  for (let i = 0; i < 3; i++) {
    const a = (i * pi * 2) / 3
    const strut = new T.Mesh(trackGeo(new T.CylinderGeometry(0.02, 0.02, 1.12, 8)), brassMat)
    strut.position.set(cos(a) * 0.31, 0, sin(a) * 0.31)
    hourglassGroup.add(strut)
  }
  hourglassGroup.add(hgTopCap, hgBotCap, hgUpperCone, hgLowerCone, hgSandCore, hgOuterRing, hgInnerRing)
  const coreHalo = addHalo(roomScene, CORE_POS.x, CORE_POS.y, CORE_POS.z, 0xffd272, 2.4, 0.54)

  // 5. Tres atriles caminables de lectura en bronce (`Atril del Origen`, `Atril de los Prodigios`, `Atril del Retorno`)
  const beamGeo = trackGeo(new T.CylinderGeometry(0.065, 0.15, 1, 14, 1, true))
  beamGeo.rotateX(pi / 2)
  beamGeo.translate(0, 0, 0.5)
  const coreBeamGeo = trackGeo(new T.CylinderGeometry(0.022, 0.042, 1, 10, 1, true))
  coreBeamGeo.rotateX(pi / 2)
  coreBeamGeo.translate(0, 0, 0.5)

  const atriles = ATRIL_SPECS.map((spec) => {
    const baseGroup = new T.Group()
    baseGroup.position.set(spec.x, 0, spec.z)
    roomScene.add(baseGroup)

    const plinth = new T.Mesh(trackGeo(new T.CylinderGeometry(0.48, 0.58, 0.32, 8)), stoneMat)
    plinth.position.y = 0.16
    const column = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.16, 1.15, 12)), brassMat)
    column.position.y = 0.86
    const collar = new T.Mesh(trackGeo(new T.TorusGeometry(0.28, 0.036, 8, 22)), brightBrassMat)
    collar.rotation.x = pi / 2
    collar.position.y = 1.42
    baseGroup.add(plinth, column, collar)

    const targetAngle = atan2(CORE_POS.x - spec.x, CORE_POS.z - spec.z)
    const beamLen = hypot(CORE_POS.x - spec.x, CORE_POS.z - spec.z)

    const turret = new T.Group()
    turret.position.y = 1.48
    turret.rotation.y = targetAngle + spec.initStep * (pi / 4)
    baseGroup.add(turret)

    // Tablero inclinado de lectura en cedro y latón con pergamino iluminado
    const desk = new T.Mesh(trackGeo(new T.BoxGeometry(0.76, 0.06, 0.54)), cedarMat)
    desk.rotation.x = -0.44
    desk.position.set(0, 0.12, -0.06)
    const deskSheet = new T.Mesh(trackGeo(new T.PlaneGeometry(0.62, 0.44)), parchmentMat)
    deskSheet.rotation.x = -pi / 2 - 0.44
    deskSheet.position.set(0, 0.165, -0.045)
    const pointer = new T.Mesh(trackGeo(new T.ConeGeometry(0.1, 0.34, 6)), brightBrassMat)
    pointer.rotation.x = pi / 2
    pointer.position.set(0, 0.24, 0.32)
    turret.add(desk, deskSheet, pointer)

    const emitterMat = trackMat(
      new T.MeshStandardMaterial({
        color: spec.accent,
        emissive: spec.accent,
        emissiveIntensity: 1.0,
        roughness: 0.18,
        metalness: 0.25,
      }),
    )
    const emitter = new T.Mesh(unitOct, emitterMat)
    emitter.scale.setScalar(0.14)
    emitter.position.set(0, 0.36, 0.16)
    turret.add(emitter)
    const emitterHalo = addHalo(turret, 0, 0.36, 0.16, spec.accent, 1.35, 0.55)

    // Haz volumétrico direccional desde el atril hacia el reloj de arena central
    const beamPivot = new T.Group()
    beamPivot.position.set(0, 0.36, 0.22)
    const beamMat = trackMat(createLecternBeamShader(spec.accent))
    const beamMesh = new T.Mesh(beamGeo, beamMat)
    const coreMat = trackMat(
      new T.MeshBasicMaterial({
        color: spec.accent,
        transparent: true,
        opacity: 0.32,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const coreMesh = new T.Mesh(coreBeamGeo, coreMat)
    beamPivot.add(beamMesh, coreMesh)
    beamPivot.scale.set(1, 1, beamLen * 0.56)
    turret.add(beamPivot)

    const pedLight = new T.PointLight(spec.accent, 1.5, 7.5, 1.7)
    pedLight.position.set(0, 1.95, 0)
    baseGroup.add(pedLight)

    return {
      ...spec,
      step: spec.initStep,
      totalSteps: spec.initStep,
      visualStep: spec.initStep,
      alignedBlend: 0,
      targetAngle,
      beamLen,
      turret,
      beamPivot,
      beamMat,
      coreMat,
      emitter,
      emitterMat,
      emitterHalo,
      pedLight,
    }
  })

  // 6. Pergaminos iluminados en órbita lenta alrededor de la sala
  const orbitScrollGeo = trackGeo(new T.PlaneGeometry(0.48, 0.68, 4, 4))
  const osPos = orbitScrollGeo.attributes.position
  for (let i = 0; i < osPos.count; i++) {
    osPos.setZ(i, sin(osPos.getX(i) * 5.0) * 0.055)
  }
  orbitScrollGeo.computeVertexNormals()

  const orbitScrolls = Array.from({ length: 12 }, (_, i) => {
    const mesh = new T.Mesh(orbitScrollGeo, parchmentMat)
    const rad = i % 2 === 0 ? 3.25 : 5.35
    const baseY = i % 2 === 0 ? 3.2 + (i % 3) * 0.45 : 4.2 + (i % 3) * 0.5
    const angle = (i / 12) * pi * 2
    const speed = (i % 2 === 0 ? 0.22 : -0.15)
    addHalo(mesh, 0, 0, 0, 0xffd67a, 1.15, 0.36)
    roomScene.add(mesh)
    return { mesh, rad, baseY, angle, speed }
  })

  // 7. Espiral dorada volumétrica que cierra la saga al alinear los 3 atriles
  const spiralGroup = new T.Group()
  spiralGroup.visible = false
  roomScene.add(spiralGroup)

  const spiralMat = trackMat(createSpiralVortexShader())
  for (let h = 0; h < 3; h++) {
    const pts = []
    for (let s = 0; s <= 44; s++) {
      const u = s / 44
      const ang = u * pi * 6.0 + (h * pi * 2) / 3
      const rad = 0.55 + sin(u * pi) * 2.15
      pts.push(new T.Vector3(cos(ang) * rad, 1.35 + u * 6.8, sin(ang) * rad))
    }
    const curve = new T.CatmullRomCurve3(pts)
    const tube = new T.Mesh(trackGeo(new T.TubeGeometry(curve, 72, 0.062, 6, false)), spiralMat)
    spiralGroup.add(tube)
  }

  // 6 orbes de época flotando dentro de la espiral final
  const epochHex = [0x4be3df, 0x8ef2ff, 0x8ea8ff, 0xffc84a, 0xffe44d, 0xffad52]
  const spiralEpochGems = epochHex.map((hex, i) => {
    const m = new T.Mesh(
      unitOct,
      trackMat(
        new T.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 1.5,
          roughness: 0.16,
          metalness: 0.2,
        }),
      ),
    )
    m.scale.setScalar(0.15)
    spiralGroup.add(m)
    return { mesh: m, angle: (i / 6) * pi * 2, y: 2.3 + i * 0.65 }
  })

  // 8. Ondas de choque, motas doradas de reloj de arena y estallido de celebración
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

  const DUST_COUNT = 136
  const dustMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffe094,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dustMesh = new T.InstancedMesh(unitOct, dustMat, DUST_COUNT)
  roomScene.add(dustMesh)

  const BURST_COUNT = 90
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
    spd: 1.4 + (i % 7) * 0.42,
    vy: 1.8 + (i % 5) * 0.55,
  }))

  const tmpPos = new T.Vector3()
  const tmpScale = new T.Vector3()
  const tmpQuat = new T.Quaternion()
  const tmpMat = new T.Matrix4()

  // Estado mutable de la sala
  let isActive = false
  let solved = false
  let spiralOpen = 0
  let burstTimer = -1
  let lastT = 0
  let prevParent = null
  const entryPos = new T.Vector3(0, 0, -26.8)
  let entryYaw = 0

  const getPlayerPos = (overrideP) => overrideP || player?.root?.position || entryPos

  const countAligned = () => atriles.reduce((acc, at) => acc + (at.step === 0 ? 1 : 0), 0)

  const nearestAtrilIndex = (p) => {
    let best = -1
    let bestDist = 2.25
    for (let i = 0; i < atriles.length; i++) {
      const d = hypot(atriles[i].x - p.x, atriles[i].z - p.z)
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
      spiralOpen = 1
      spiralGroup.visible = true
    }
    post?.setMood?.(INTERIOR_MOOD)
    tone?.(261.63, 0.65, 0, 0.05)
    tone?.(392.0, 0.8, 0.14, 0.046)
    sfx?.bellChime?.(523.25)
    say?.(
      solved
        ? 'La espiral dorada de las seis épocas gira serena en El Cuarto de los Pergaminos.'
        : 'Entras al Cuarto de los Pergaminos. Acércate a los tres atriles de bronce y pulsa E hasta orientar sus haces hacia el manuscrito central.',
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
    post?.setMood?.(CAP6_EXTERIOR_MOOD)
    tone?.(329.63, 0.45, 0, 0.04)
    return true
  }

  function setSolved(v) {
    solved = Boolean(v)
    if (solved) {
      for (const at of atriles) {
        at.step = 0
        at.totalSteps = Math.ceil(at.totalSteps / 8) * 8
        at.visualStep = at.totalSteps
        at.alignedBlend = 1
        at.turret.rotation.y = at.targetAngle
        at.beamPivot.scale.set(1, 1, at.beamLen)
        at.beamMat.uniforms.uAligned.value = 1
      }
      spiralOpen = 1
      spiralGroup.visible = true
      spiralGroup.scale.setScalar(1)
      spiralMat.uniforms.uReveal.value = 1
    } else {
      for (const at of atriles) {
        at.step = at.initStep
        at.totalSteps = at.initStep
        at.visualStep = at.initStep
        at.alignedBlend = 0
        at.turret.rotation.y = at.targetAngle + at.visualStep * (pi / 4)
        at.beamPivot.scale.set(1, 1, at.beamLen * 0.56)
        at.beamMat.uniforms.uAligned.value = 0
      }
      spiralOpen = 0
      spiralGroup.visible = false
      spiralMat.uniforms.uReveal.value = 0
    }
  }

  function act() {
    if (!isActive) return false
    const p = getPlayerPos()

    if (isNearExit(p)) {
      leave()
      return true
    }

    const idx = nearestAtrilIndex(p)
    if (idx >= 0) {
      const at = atriles[idx]
      if (solved) {
        sfx?.bellChime?.(587 + idx * 88)
        spawnRing(0, 0.14, 0, 0xffe482, 5.4, 1.0)
        say?.(
          'Los tres atriles sostienen la espiral de las seis épocas. Sal a la plaza por el arco sur y acércate al Monolito del Círculo del Agua.',
        )
        return true
      }

      if (at.step === 0) {
        sfx?.bellChime?.(523.25 + idx * 72)
        spawnRing(at.x, 0.12, at.z, at.accent, 2.8, 0.72)
        say?.(`${at.name} ya apunta al manuscrito central. Alinea los demás atriles.`)
        return true
      }

      at.totalSteps += 1
      at.step = at.totalSteps % 8
      tone?.(262 + at.step * 26, 0.38, 0, 0.05)

      if (at.step === 0) {
        const aligned = countAligned()
        sfx?.bellChime?.(587 + idx * 95)
        spawnRing(at.x, 0.12, at.z, at.accent, 3.8, 0.88)
        spawnRing(0, 0.14, 0, 0xffe07d, 4.4, 0.95)

        if (aligned === atriles.length) {
          solved = true
          spiralGroup.visible = true
          burstTimer = 0
          burstMesh.visible = true
          spawnRing(0, 0.16, 0, 0xffe485, 9.6, 1.45)
          for (const other of atriles) {
            spawnRing(other.x, 0.12, other.z, other.accent, 4.2, 1.1)
          }
          sfx?.solveFanfare?.()
          ;[261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            tone?.(freq, 1.9, i * 0.12, 0.054)
          })
          say?.(
            '¡Los tres atriles convergen sobre el manuscrito! La espiral dorada de las seis épocas asciende al óculo: recibes el Sello de los Pergaminos.',
            7500,
          )
          onSolved?.()
        } else {
          say?.(`${at.name} queda alineado con el manuscrito central (${aligned} / 3 atriles).`)
        }
      } else {
        sfx?.bellChime?.(370 + idx * 48)
        spawnRing(at.x, 0.12, at.z, at.accent, 2.5, 0.65)
        say?.(`${at.name} gira 45° sobre el mandala. Sigue orientando su haz hacia el centro.`)
      }
      return true
    }

    if (hypot(p.x, p.z) < 2.55) {
      const aligned = countAligned()
      sfx?.bellChime?.(440)
      spawnRing(0, 0.14, 0, 0xffd56e, 3.6, 0.82)
      say?.(
        solved
          ? 'El manuscrito mayor y el reloj de arena sostienen la espiral completa de las seis épocas.'
          : `El manuscrito central aguarda la alineación de los tres atriles (${aligned} / 3 alineados).`,
      )
      return true
    }

    say?.(
      solved
        ? 'Camina hacia el arco turquesa del sur para volver a la plaza y acercarte al Monolito.'
        : 'Acércate a uno de los tres atriles de bronce y pulsa E para girar su haz hacia el centro.',
    )
    return true
  }

  function free(x, z) {
    // Límite circular caminable de la cámara
    if (hypot(x, z) >= R_WALK) return false
    // Estrado central del manuscrito
    if (hypot(x, z) < 1.52) return false
    // Tres atriles de lectura
    for (const at of atriles) {
      if (hypot(x - at.x, z - at.z) < 0.78) return false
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

    // Encuadre suave cubriendo el mandala, los 3 atriles y la bóveda del cuarto
    if (cam) {
      const aspect = cam.aspect || 1.6
      const close = max(0, 1.35 - aspect)
      const lift = solved ? 0.35 * spiralOpen : 0
      cam.position.set(
        p.x * (0.36 + close * 0.5),
        6.4 + close * 2.1 + lift,
        10.6 + close * 3.0,
      )
      cam.lookAt(
        p.x * (0.42 + close * 0.44),
        1.65 + (solved ? 0.58 * spiralOpen : 0),
        p.z * 0.44 - 0.55,
      )
    }
    if (contact) {
      contact.position.set(p.x, 0.045, p.z)
    }

    const alignedCount = countAligned()
    const boost = 1 + alignedCount * 0.35 + (solved ? 0.9 : 0)

    // Reloj de arena dorado levitando y girando
    hourglassGroup.position.y = CORE_POS.y + 0.08 * sin(t * 1.9)
    hourglassGroup.rotation.y = t * 0.32 * boost
    hgOuterRing.rotation.x = t * 0.42 * boost
    hgOuterRing.rotation.z = 0.25 * sin(t * 0.6)
    hgInnerRing.rotation.y = -t * 0.64 * boost
    hgSandCore.rotation.y = t * 1.4
    sandCoreMat.emissiveIntensity = 1.15 + alignedCount * 0.34 + (solved ? 0.65 : 0) + 0.14 * sin(t * 3.5)
    coreLight.intensity = 2.9 + alignedCount * 0.85 + (solved ? 1.9 : 0) + 0.28 * sin(t * 3.1)
    coreHalo.scale.setScalar(2.25 + alignedCount * 0.38 + (solved ? 0.95 : 0) + 0.16 * sin(t * 2.8))
    oculusGlow.material.opacity = 0.32 + alignedCount * 0.08 + (solved ? 0.28 : 0)

    // Proyección luminosa del mandala en el suelo
    mandalaGlowMat.uniforms.uTime.value = t
    mandalaGlowMat.uniforms.uAligned.value +=
      (alignedCount - mandalaGlowMat.uniforms.uAligned.value) * (1 - Math.exp(-dt * 4))
    const targetPower = 0.62 + alignedCount * 0.2 + (solved ? 0.35 : 0)
    mandalaGlowMat.uniforms.uPower.value +=
      (targetPower - mandalaGlowMat.uniforms.uPower.value) * (1 - Math.exp(-dt * 4))

    // Actualizar 3 atriles de bronce y sus haces direccionales
    const ease = 1 - Math.exp(-dt * 9.5)
    for (let i = 0; i < atriles.length; i++) {
      const at = atriles[i]
      at.visualStep += (at.totalSteps - at.visualStep) * ease
      at.turret.rotation.y = at.targetAngle + at.visualStep * (pi / 4)

      const targetBlend = at.step === 0 ? 1 : 0
      at.alignedBlend += (targetBlend - at.alignedBlend) * (1 - Math.exp(-dt * 6.5))
      const ab = at.alignedBlend

      at.beamMat.uniforms.uTime.value = t + i * 1.1
      at.beamMat.uniforms.uAligned.value = ab
      at.beamPivot.scale.set(1 + ab * 0.2, 1 + ab * 0.2, at.beamLen * (0.56 + 0.44 * ab))

      at.coreMat.opacity = 0.28 + 0.52 * ab
      at.coreMat.color.setHex(ab > 0.55 ? 0xfff0a6 : at.accent)
      at.emitter.rotation.y = t * (1.2 + ab * 1.8) + i
      at.emitterMat.emissiveIntensity = 0.9 + 0.95 * ab + 0.15 * sin(t * 3.8 + i)
      at.emitterHalo.scale.setScalar(1.32 + 0.6 * ab + 0.12 * sin(t * 3.2 + i))
      at.pedLight.intensity = 1.45 + 1.45 * ab
    }

    // Pergaminos iluminados orbitando
    for (let i = 0; i < orbitScrolls.length; i++) {
      const os = orbitScrolls[i]
      const ang = os.angle + t * os.speed * (solved ? 1.8 : 1)
      const rad = os.rad * (solved ? 0.84 : 1)
      os.mesh.position.set(cos(ang) * rad, os.baseY + 0.24 * sin(t * 1.3 + i), sin(ang) * rad)
      os.mesh.rotation.set(0.18 * sin(t * 1.1 + i), -ang + pi / 2, 0.12 * cos(t * 1.4 + i))
    }

    // Apliques perimetrales y umbral sur
    for (const sh of sconceHalos) {
      sh.sprite.material.opacity = 0.38 + 0.08 * sin(t * 2.4 + sh.phase)
    }
    exitGlowMat.opacity = 0.42 + 0.18 * sin(t * 2.5)

    // Espiral dorada de cierre al alinear los 3 atriles
    if (solved || spiralOpen > 0.002) {
      const targetOpen = solved ? 1 : 0
      spiralOpen += (targetOpen - spiralOpen) * (1 - Math.exp(-dt * 2.2))
      spiralGroup.visible = spiralOpen > 0.005
      if (spiralGroup.visible) {
        spiralGroup.scale.setScalar(0.15 + 0.85 * spiralOpen)
        spiralGroup.rotation.y = t * 0.42
        spiralMat.uniforms.uTime.value = t
        spiralMat.uniforms.uReveal.value = spiralOpen
        for (let i = 0; i < spiralEpochGems.length; i++) {
          const g = spiralEpochGems[i]
          const a = g.angle + t * 0.85
          g.mesh.position.set(cos(a) * 1.65, g.y + 0.18 * sin(t * 1.7 + i), sin(a) * 1.65)
          g.mesh.rotation.y = t * 1.8 + i
        }
      }
    }

    // Ondas de choque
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

    // Estallido dorado al completar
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
          const bx = cos(bs.a + burstTimer * 1.4) * rad
          const bz = sin(bs.a + burstTimer * 1.4) * rad
          const by = 1.75 + bs.vy * burstTimer - 0.36 * burstTimer * burstTimer
          const sc = (0.042 + 0.018 * sin(i + burstTimer * 10)) * fade
          tmpPos.set(bx, max(0.12, by), bz)
          tmpScale.setScalar(sc)
          tmpMat.compose(tmpPos, tmpQuat, tmpScale)
          burstMesh.setMatrixAt(i, tmpMat)
        }
        burstMesh.instanceMatrix.needsUpdate = true
      }
    }

    // Motas doradas del reloj de arena flotando en el aire inmóvil
    for (let i = 0; i < DUST_COUNT; i++) {
      const a = t * (solved ? 0.44 : 0.16) + i * 2.39996
      const rad = solved ? 1.5 + (i % 9) * 0.5 : 0.75 + (i % 13) * 0.46
      const mx = cos(a) * rad + sin(t * 0.48 + i) * 0.16
      const mz = sin(a) * rad + cos(t * 0.44 + i) * 0.16
      const my = ((i * 0.27 + t * (solved ? 0.65 : 0.2)) % 5.8) + 0.25
      const sc = 0.02 + 0.012 * sin(t * 2.3 + i)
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
      const idx = nearestAtrilIndex(p)
      if (idx >= 0) {
        if (solved) return ''
        const at = atriles[idx]
        return at.step === 0 ? `${at.name} (alineado)` : `Alinear · ${at.name}`
      }
      if (hypot(p.x, p.z) < 2.55) {
        return solved ? 'Contemplar la espiral final' : 'Examinar el manuscrito central'
      }
      return ''
    },
    get goal() {
      if (solved) return 'Vuelve a la plaza y acércate al Monolito del Círculo del Agua'
      const aligned = countAligned()
      if (aligned === 0) return 'Alinea los 3 atriles de bronce hacia el manuscrito central'
      if (aligned === 1) return 'Orienta los 2 atriles restantes hacia el reloj de arena'
      return 'Alinea el último atril hacia el manuscrito central'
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
