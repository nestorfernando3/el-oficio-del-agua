import * as M from './modelos.js'
import * as T from 'three'

const { sin, cos, PI: pi, hypot, max, min, abs } = Math
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 18, 12),
  rod = new T.CylinderGeometry(1, 1, 1, 24)

export function hasModel(id) {
  if (typeof M.hasModel === 'function') return M.hasModel(id)
  try {
    M.geometry(id)
    return true
  } catch {
    return false
  }
}

export function tryGeometry(id) {
  if (!hasModel(id)) return null
  try {
    return M.geometry(id)
  } catch {
    return null
  }
}

export function cloneTex(tex, rx = 1, ry = 1, srgb = true) {
  if (!tex) return null
  if (rx === 1 && ry === 1) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (srgb) tex.colorSpace = T.SRGBColorSpace
    return tex
  }
  const c = tex.clone()
  c.wrapS = c.wrapT = T.RepeatWrapping
  c.repeat.set(rx, ry)
  if (srgb) c.colorSpace = T.SRGBColorSpace
  c.anisotropy = 4
  c.needsUpdate = true
  if (tex.image && !tex.image.complete && tex.image.addEventListener) {
    tex.image.addEventListener('load', () => {
      c.needsUpdate = true
    })
  }
  return c
}

export function resolveTexture(getTexture, id, rx = 1, ry = 1, srgb = true) {
  if (typeof getTexture !== 'function') return null
  try {
    const t = getTexture(id)
    return t ? cloneTex(t, rx, ry, srgb) : null
  } catch {
    return null
  }
}

let cachedFallbackTiles = null
export function fallbackTilesTexture() {
  if (cachedFallbackTiles) return cachedFallbackTiles
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')
  // Warm ivory base with subtle Caribbean ceramic patina
  c.fillStyle = '#efe0be'
  c.fillRect(0, 0, 512, 512)
  const tile = 256
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const ox = gx * tile,
        oy = gy * tile,
        cx = ox + tile / 2,
        cy = oy + tile / 2
      // Outer deep teal border frame
      c.strokeStyle = '#14605d'
      c.lineWidth = 14
      c.strokeRect(ox + 10, oy + 10, tile - 20, tile - 20)
      // Inner terracotta hairline
      c.strokeStyle = '#b85232'
      c.lineWidth = 5
      c.strokeRect(ox + 26, oy + 26, tile - 52, tile - 52)
      // Corner teal quarter-rosettes
      c.fillStyle = '#14605d'
      for (const [dx, dy] of [
        [0, 0],
        [tile, 0],
        [0, tile],
        [tile, tile],
      ]) {
        c.beginPath()
        c.arc(ox + dx, oy + dy, 34, 0, pi * 2)
        c.fill()
        c.fillStyle = '#d99735'
        c.beginPath()
        c.arc(ox + dx, oy + dy, 16, 0, pi * 2)
        c.fill()
        c.fillStyle = '#14605d'
      }
      // Central 8-point Caribbean hydraulic star
      c.save()
      c.translate(cx, cy)
      for (let k = 0; k < 8; k++) {
        c.rotate(pi / 4)
        c.fillStyle = k % 2 ? '#b85232' : '#14605d'
        c.beginPath()
        c.moveTo(0, -76)
        c.quadraticCurveTo(22, -32, 0, 0)
        c.quadraticCurveTo(-22, -32, 0, -76)
        c.fill()
      }
      c.fillStyle = '#ffebc2'
      c.beginPath()
      c.arc(0, 0, 24, 0, pi * 2)
      c.fill()
      c.fillStyle = '#d99735'
      c.beginPath()
      c.arc(0, 0, 12, 0, pi * 2)
      c.fill()
      c.restore()
      // Subtle grout lines
      c.strokeStyle = 'rgba(42,30,22,0.28)'
      c.lineWidth = 3
      c.strokeRect(ox + 1.5, oy + 1.5, tile - 3, tile - 3)
    }
  }
  // Ceramic wear grain
  for (let i = 0; i < 900; i++) {
    const x = (i * 197.3) % 512,
      y = (i * 313.7) % 512
    c.fillStyle = i % 2 ? 'rgba(90,62,40,0.045)' : 'rgba(255,248,225,0.06)'
    c.fillRect(x, y, 3, 3)
  }
  const tex = new T.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  cachedFallbackTiles = tex
  return tex
}

let cachedFallbackRug = null
function fallbackRugTexture() {
  if (cachedFallbackRug) return cachedFallbackRug
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 768
  const c = cv.getContext('2d')
  c.fillStyle = '#7e2a21'
  c.fillRect(0, 0, 512, 768)
  // Subtle woven horizontal threads
  for (let y = 0; y < 768; y += 4) {
    c.fillStyle = y % 8 === 0 ? 'rgba(255,220,165,0.05)' : 'rgba(35,10,8,0.08)'
    c.fillRect(0, y, 512, 2)
  }
  // Ornate triple border
  c.strokeStyle = '#d99735'
  c.lineWidth = 10
  c.strokeRect(20, 22, 472, 724)
  c.strokeStyle = '#14605d'
  c.lineWidth = 18
  c.strokeRect(42, 44, 428, 680)
  c.strokeStyle = '#ffebc2'
  c.lineWidth = 4
  c.strokeRect(58, 60, 396, 648)
  // Wayúu geometric diamond chains along sides
  c.fillStyle = '#ffdf9b'
  for (let y = 88; y <= 680; y += 38) {
    for (const x of [42, 470]) {
      c.beginPath()
      c.moveTo(x, y - 10)
      c.lineTo(x + 9, y)
      c.lineTo(x, y + 10)
      c.lineTo(x - 9, y)
      c.closePath()
      c.fill()
    }
  }
  // Central medallion & stepped Caribbean diamond
  c.save()
  c.translate(256, 384)
  for (const [r, col] of [
    [138, '#d99735'],
    [116, '#14605d'],
    [92, '#b85232'],
    [64, '#ffebc2'],
    [38, '#d99735'],
    [18, '#7e2a21'],
  ]) {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, -r * 1.25)
    c.lineTo(r, 0)
    c.lineTo(0, r * 1.25)
    c.lineTo(-r, 0)
    c.closePath()
    c.fill()
  }
  c.restore()
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  cachedFallbackRug = tex
  return tex
}

let cachedMedallionTex = null
function medallionSkyTexture() {
  if (cachedMedallionTex) return cachedMedallionTex
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const c = cv.getContext('2d')
  const g = c.createRadialGradient(128, 128, 12, 128, 128, 128)
  g.addColorStop(0, '#1e2c5a')
  g.addColorStop(0.58, '#121a3b')
  g.addColorStop(1, '#0a0e22')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996,
      rad = 18 + (i / 64) * 102
    c.fillStyle = i % 3 === 0 ? 'rgba(255,228,155,0.9)' : 'rgba(210,235,255,0.65)'
    c.beginPath()
    c.arc(128 + cos(a) * rad, 128 + sin(a) * rad, i % 5 === 0 ? 2.1 : 1.1, 0, pi * 2)
    c.fill()
  }
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  cachedMedallionTex = tex
  return tex
}

function make(parent, g, c, x, y, z, w, h, d, lit = false, metal = 0.04, rough = 0.74) {
  let m = new T.Mesh(
    g,
    lit
      ? new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
      : new T.MeshStandardMaterial({
          color: c,
          roughness: rough,
          metalness: metal,
          side: T.DoubleSide,
        }),
  )
  parent.add(m)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  return m
}
const box = (p, ...args) => make(p, cube, ...args),
  orb = (p, ...args) => make(p, sphere, ...args),
  post = (p, c, x, y, z, r, h, l, m, rg) => make(p, rod, c, x, y, z, r, h, r, l, m, rg)

const glowCanvas = document.createElement('canvas')
glowCanvas.width = glowCanvas.height = 96
let ctx = glowCanvas.getContext('2d'),
  gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
for (let [i, a] of [
  [0, 1],
  [0.09, 0.8],
  [0.28, 0.32],
  [0.63, 0.08],
  [1, 0],
])
  gradient.addColorStop(i, 'rgba(255,255,255,' + a + ')')
ctx.fillStyle = gradient
ctx.fillRect(0, 0, 96, 96)
export const bloom = new T.CanvasTexture(glowCanvas)

export function halo(parent, x, y, z, c, size, opacity = 0.68) {
  let m = new T.Sprite(
    new T.SpriteMaterial({
      map: bloom,
      color: c,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity,
    }),
  )
  parent.add(m)
  m.scale.setScalar(size)
  m.position.set(x, y, z)
  return m
}

// Shared shader uniform for sinusoidal swimming undulation on sculpted Blender golden fish
const fishSwimUniform = { value: 0 }
let sharedGlbFishMat = null
function getGlbFishMaterial() {
  if (sharedGlbFishMat) return sharedGlbFishMat
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    metalness: 0.78,
    roughness: 0.24,
    emissive: 0x6b3800,
    emissiveIntensity: 0.34,
    envMapIntensity: 1.45,
    side: T.DoubleSide,
  })
  mat.customProgramCacheKey = () => 'pez_filigrana_swim_v2'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFishTime = fishSwimUniform
    shader.vertexShader =
      'uniform float uFishTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float swimMask = clamp(0.45 - transformed.z * 0.85, 0.0, 1.0);
        transformed.x += sin(uFishTime * 6.4 - transformed.z * 4.4) * swimMask * swimMask * 0.14;
        `,
      )
  }
  sharedGlbFishMat = mat
  return mat
}

export function setFishTime(t) {
  fishSwimUniform.value = t
}

let cachedFallbackFishBody = null
let cachedFallbackFishFin = null
let cachedFallbackGoldMat = null
function getFallbackFishAssets() {
  if (cachedFallbackFishBody)
    return {
      body: cachedFallbackFishBody,
      fin: cachedFallbackFishFin,
      goldMat: cachedFallbackGoldMat,
    }
  // Tapered sculptural fish profile along Y, rotated so nose is +X
  const pts = [
    [0.0, -0.52],
    [0.08, -0.4],
    [0.19, -0.18],
    [0.24, 0.05],
    [0.21, 0.28],
    [0.12, 0.45],
    [0.0, 0.54],
  ].map(([x, y]) => new T.Vector2(x, y))
  const body = new T.LatheGeometry(pts, 20)
  body.rotateZ(-pi / 2)
  body.scale(1.15, 1.05, 0.56)
  body.computeVertexNormals()
  const fin = new T.Shape()
  fin.moveTo(0, 0)
  fin.bezierCurveTo(-0.18, 0.27, -0.34, 0.34, -0.64, 0.42)
  fin.quadraticCurveTo(-0.3, 0, -0.64, -0.42)
  fin.bezierCurveTo(-0.27, -0.32, -0.2, -0.15, 0, 0)
  const finGeo = new T.ShapeGeometry(fin, 12)
  const goldMat = new T.MeshStandardMaterial({
    color: 0xffb824,
    metalness: 0.78,
    roughness: 0.23,
    emissive: 0x6a3400,
    emissiveIntensity: 0.36,
    envMapIntensity: 1.4,
    side: T.DoubleSide,
  })
  cachedFallbackFishBody = body
  cachedFallbackFishFin = finGeo
  cachedFallbackGoldMat = goldMat
  return { body, fin: finGeo, goldMat }
}

export function fish(p, s) {
  const f = new T.Group()
  p.add(f)
  f.scale.setScalar(s)

  const glb = tryGeometry('pez_dorado_filigrana')
  if (glb) {
    if (!glb.boundingBox) glb.computeBoundingBox()
    const bb = glb.boundingBox
    const size = new T.Vector3()
    const center = new T.Vector3()
    bb.getSize(size)
    bb.getCenter(center)
    const maxLen = max(size.x, size.z, 0.01)
    const norm = 1.24 / maxLen
    const bodyPivot = new T.Group()
    const mesh = new T.Mesh(glb, getGlbFishMaterial())
    mesh.position.set(-center.x * norm, -center.y * norm, -center.z * norm)
    mesh.scale.setScalar(norm)
    if (size.z > size.x * 1.15) bodyPivot.rotation.y = pi / 2
    bodyPivot.add(mesh)
    f.add(bodyPivot)
    // Expose tail proxy so existing callers (encantos.js & patio.js) can drive tail.rotation.y
    const tailProxy = new T.Object3D()
    f.add(tailProxy)
    f.userData.tail = tailProxy
    f.userData.bodyPivot = bodyPivot
    f.userData.isGlb = true
    halo(f, 0, 0, 0, 0xffa524, 2.55, 0.5)
    return f
  }

  // Sculpted metallic PBR fallback when pez_dorado_filigrana is not packed yet
  const { body, fin, goldMat } = getFallbackFishAssets()
  const bodyMesh = new T.Mesh(body, goldMat)
  f.add(bodyMesh)
  // Filigree dorsal & ventral crests
  const crestMat = new T.MeshStandardMaterial({
    color: 0xffe478,
    metalness: 0.85,
    roughness: 0.2,
    emissive: 0x804600,
    emissiveIntensity: 0.35,
    side: T.DoubleSide,
  })
  const tail = new T.Mesh(fin, crestMat)
  tail.position.set(-0.5, 0, 0)
  f.add(tail)
  for (let k of [-1, 1]) {
    const dorsal = new T.Mesh(sphere, crestMat)
    dorsal.position.set(-0.08, k * 0.25, 0)
    dorsal.scale.set(0.24, 0.09, 0.04)
    dorsal.rotation.z = -k * 0.44
    f.add(dorsal)
    const pec = new T.Mesh(sphere, crestMat)
    pec.position.set(-0.02, -0.04, k * 0.14)
    pec.scale.set(0.22, 0.075, 0.042)
    pec.rotation.set(0, k * 0.32, 0.48)
    f.add(pec)
    orb(f, 0x3b1812, 0.43, 0.065, k * 0.095, 0.042, 0.042, 0.024, true)
    orb(f, 0xfff6be, 0.446, 0.074, k * 0.114, 0.017, 0.017, 0.012, true)
  }
  // Filigree brass belly ring accent
  const ring = new T.Mesh(new T.TorusGeometry(0.16, 0.014, 6, 20), crestMat)
  ring.rotation.y = pi / 2
  ring.position.set(0.12, 0, 0)
  f.add(ring)
  halo(f, 0, 0, 0, 0xff9a1c, 2.55, 0.48)
  f.userData.tail = tail
  return f
}

function createWaterSurfaceShader(baseHex, accentHex) {
  const baseCol = new T.Color(baseHex),
    accCol = new T.Color(accentHex)
  return new T.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uBase: { value: baseCol },
      uAccent: { value: accCol },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform float uTime;uniform vec3 uBase,uAccent;
    void main(){
      vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;
      float w1=sin(r*14.-uTime*3.6)*.5+.5;
      float w2=sin((p.x*7.+p.y*5.)+uTime*2.3)*.5+.5;
      float caustic=smoothstep(.45,.95,w1*.6+w2*.4);
      vec3 col=mix(uBase,uAccent,.32+caustic*.52);
      col+=vec3(.7,.95,1.)*pow(caustic,3.)*.45;
      col+=uAccent*smoothstep(.76,1.,r)*.35;
      gl_FragColor=vec4(col,.92);
    }`,
  })
}

function createSunbeamMaterial(tintHex) {
  const tint = new T.Color(tintHex)
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: tint } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main(){
        vUv=uv;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vNormalV=normalize(normalMatrix*normal);
        vViewDir=normalize(-mv.xyz);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      uniform float uTime;
      uniform vec3 uColor;
      void main(){
        float fresnel=pow(abs(dot(vNormalV,vViewDir)),1.45);
        float axial=smoothstep(0.,.26,vUv.y)*smoothstep(1.,.06,vUv.y);
        float shimmer=.84+.16*sin(vUv.x*18.+uTime*.9+vUv.y*6.);
        float alpha=fresnel*axial*shimmer*.155;
        gl_FragColor=vec4(uColor,alpha);
      }
    `,
  })
}

function createShockwaveRing(colorHex) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uProgress: { value: 1 },
      uColor: { value: new T.Color(colorHex) },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform float uProgress;uniform vec3 uColor;
    void main(){
      float r=length(vUv*2.-1.);
      float ring=exp(-pow((r-uProgress)*.115*120.,2.))*smoothstep(1.,.7,r);
      float ring2=exp(-pow((r-max(0.,uProgress-.16))*14.,2.))*.45;
      float fade=(1.-uProgress)*(1.-uProgress);
      float a=(ring+ring2)*fade*.9;
      if(a<.004)discard;
      gl_FragColor=vec4(uColor*1.35,a);
    }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
  mesh.rotation.x = -pi / 2
  mesh.visible = false
  return mesh
}

function makeFittedProp(id, targetHeight, mat, opts = {}) {
  const g = tryGeometry(id)
  if (!g) return null
  if (!g.boundingBox) g.computeBoundingBox()
  const bb = g.boundingBox
  const size = new T.Vector3(),
    center = new T.Vector3()
  bb.getSize(size)
  bb.getCenter(center)
  const pivot = new T.Group()
  const mesh = new T.Mesh(g, mat)
  let scaleAxis = size.y
  if (opts.alignWallXY) {
    // Orient thin decorative medallion/astrolabe to stand parallel to XY back wall
    if (size.y < min(size.x, size.z) * 0.45) {
      mesh.rotation.x = pi / 2
      scaleAxis = max(size.x, size.z)
    } else if (size.x < min(size.y, size.z) * 0.45) {
      mesh.rotation.y = pi / 2
      scaleAxis = max(size.y, size.z)
    } else {
      scaleAxis = max(size.x, size.y)
    }
  } else if (opts.maxExtent) {
    scaleAxis = max(size.x, size.y, size.z)
  }
  const s = targetHeight / max(scaleAxis, 0.01)
  mesh.scale.setScalar(s)
  if (opts.centerAll) {
    // Center all axes after rotation
    const box3 = new T.Box3().setFromObject(mesh)
    const c = new T.Vector3()
    box3.getCenter(c)
    mesh.position.sub(c)
  } else {
    mesh.position.set(-center.x * s, -bb.min.y * s, -center.z * s)
  }
  pivot.add(mesh)
  return { pivot, mesh }
}

const colors = [0x69ffef, 0xffc242, 0xff849f]
const titles = ['La casa del río', 'La casa de las horas', 'La casa de la primavera']
const commands = [
  'Llama al pez y llévalo al agua',
  'Toca las campanas de grave a aguda',
  'Recoge la lluvia y riega las semillas',
]
const endings = [
  'El pez encontró su corriente. Ahora los peces nadan sobre los tejados.',
  'El pueblo recuperó la hora azul. Mira el cielo al salir.',
  'La primavera se escapó por las ventanas. Ahora llueven pétalos en la plaza.',
]
const wood = 0x6b311c,
  ivory = 0xffdf9b,
  brass = 0xd99735
const places = [
  [
    [-3, 0],
    [3, -1],
  ],
  [
    [0, -2],
    [3, 0],
    [-3, 0],
  ],
  [
    [0, -2],
    [-3, 0],
    [3, 0],
  ],
]

function buildRoom(type, texture, { getTexture, envMap } = {}) {
  const s = new T.Scene(),
    accent = colors[type],
    wall = [0x176769, 0x743b29, 0x325947][type]
  s.background = new T.Color(0x141222)
  if (envMap) s.environment = envMap

  // Warm PBR Caribbean interior lighting (calibrated for ACES + PostFX Bloom)
  let key = new T.DirectionalLight(0xffd7a0, 1.5)
  key.position.set(-4.5, 8.2, 3.4)
  let fill = new T.DirectionalLight(0x88b4f0, 0.42)
  fill.position.set(5, 4, -3)
  s.add(key, fill, new T.HemisphereLight(0xffe9ce, 0x4c3f68, 0.92))

  function lamp(x, y, z, c, power) {
    let light = new T.PointLight(c, power, 10, 1.7)
    light.position.set(x, y, z)
    s.add(light)
    halo(s, x, y, z, c, 2.7, 0.56)
    return light
  }

  // PBR wood plank material with optional normal & roughness maps
  const woodNrm = resolveTexture(getTexture, 'wood_table_worn_nrm', 1, 2, false)
  const woodRgh = resolveTexture(getTexture, 'wood_table_worn_rgh', 1, 2, false)
  const plankMat = new T.MeshStandardMaterial({
    color: 0xdca468,
    map: texture,
    normalMap: woodNrm,
    normalScale: new T.Vector2(0.45, 0.45),
    roughnessMap: woodRgh,
    roughness: 0.64,
    metalness: 0.04,
    side: T.DoubleSide,
  })
  function plank(x, y, z, w, h, d) {
    let o = new T.Mesh(cube, plankMat)
    s.add(o)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    return o
  }
  for (let i = -10; i <= 10; i++) plank(i * 0.5, -0.085, 0, 0.493, 0.16, 9.3)

  // Colonial hydraulic tile floor border (baldosas_hidraulicas + PBR maps)
  const tileMap =
    resolveTexture(getTexture, 'baldosas_hidraulicas', 1, 1, true) ||
    cloneTex(fallbackTilesTexture(), 1, 1, true)
  const tileNrm = resolveTexture(getTexture, 'baldosas_hidraulicas_nrm', 1, 1, false)
  const tileRgh = resolveTexture(getTexture, 'baldosas_hidraulicas_rgh', 1, 1, false)
  const tileMat = new T.MeshStandardMaterial({
    color: 0xe6d9c2,
    map: tileMap,
    normalMap: tileNrm,
    normalScale: new T.Vector2(0.55, 0.55),
    roughnessMap: tileRgh,
    roughness: tileRgh ? 0.92 : 0.44,
    metalness: 0.06,
  })
  // Perimeter inlaid hydraulic tile strips framing the central room & rug
  const borderStrips = [
    [0, 0.005, -3.72, 9.6, 0.012, 1.3],
    [0, 0.005, 4.18, 9.6, 0.012, 0.72],
    [-4.35, 0.005, 0.4, 1.12, 0.012, 7.1],
    [4.35, 0.005, 0.4, 1.12, 0.012, 7.1],
  ]
  for (const [bx, by, bz, bw, bh, bd] of borderStrips) {
    const stripGeo = new T.BoxGeometry(bw, bh, bd)
    // Scale UVs proportionally to world size for crisp square colonial tiles
    const uv = stripGeo.attributes.uv
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, uv.getX(k) * (bw / 1.25), uv.getY(k) * (bd / 1.25))
    }
    const tileMesh = new T.Mesh(stripGeo, tileMat)
    tileMesh.position.set(bx, by, bz)
    s.add(tileMesh)
  }

  // Subtle wall plaster texture if available
  const wallNrm = resolveTexture(getTexture, 'rough_plaster_03_nrm', 3, 2, false)
  const wallMat = new T.MeshStandardMaterial({
    color: wall,
    normalMap: wallNrm,
    normalScale: new T.Vector2(0.35, 0.35),
    roughness: 0.86,
    metalness: 0.02,
    side: T.DoubleSide,
  })
  function wallBox(x, y, z, w, h, d) {
    const m = new T.Mesh(cube, wallMat)
    s.add(m)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    return m
  }

  wallBox(0, 2.8, -4.7, 10.5, 5.6, 0.24)
  for (let y of [0.16, 1.01, 4.45, 5.4]) plank(0, y, -4.48, 10.1, 0.15, 0.18)
  for (let x = -4.8; x <= 5; x += 0.4) box(s, wood, x, 0.55, -4.48, 0.06, 0.94, 0.08)

  // Volumetric golden sunbeam shader (shared per room)
  const beamMat = createSunbeamMaterial(type === 0 ? 0xffdfa0 : type === 1 ? 0xffcb78 : 0xffe2ad)
  const beamGeo = new T.CylinderGeometry(0.62, 1.48, 5.8, 16, 1, true)

  for (let k of [-1, 1]) {
    wallBox(k * 5.13, 2.8, 0, 0.26, 5.6, 9.3)
    for (let y of [0.15, 1, 4.45]) plank(k * 4.96, y, 0, 0.17, 0.16, 9.36)
    for (let z of [-4.46, -1.37, 1.72, 4.5]) plank(k * 4.91, 2.6, z, 0.22, 5.2, 0.21)
    for (let z of [-2.9, 0.14, 3.1]) {
      box(s, 0xffc875, k * 4.96, 2.56, z, 0.07, 2, 1.8, true)
      for (let j = -2; j <= 2; j++) plank(k * 4.87, 2.55, z + j * 0.36, 0.12, 2.14, 0.06)
      plank(k * 4.87, 2.5, z, 0.1, 0.06, 1.88)
      // Angled volumetric golden sunbeams pouring diagonally through the shuttered side windows
      if (k === -1) {
        const beam = new T.Mesh(beamGeo, beamMat)
        beam.position.set(-2.95, 1.62, z + 0.16)
        beam.rotation.z = -0.84
        beam.rotation.x = 0.07
        s.add(beam)
      } else if (z < 1.5) {
        const beam = new T.Mesh(beamGeo, beamMat)
        beam.position.set(3.25, 1.68, z + 0.1)
        beam.rotation.z = 0.88
        beam.scale.set(0.62, 0.78, 0.62)
        s.add(beam)
      }
    }
    let x = k * 3.34
    for (let j of [-1, 1]) plank(x + j * 1.19, 1.96, -4.06, 0.11, 3.81, 0.56)
    for (let j = 0; j < 5; j++) {
      plank(x, 0.54 + 0.79 * j, -4.06, 2.45, 0.1, 0.6)
      for (let a = 0; a < 6; a++) {
        let u = x - 0.94 + a * 0.36,
          h = 0.22 + 0.38 * (0.5 + 0.5 * sin(a + 3 * j))
        if (type === 1) {
          box(
            s,
            [brass, 0x393335, 0x933e31, 0x617463][(a + j) % 4],
            u,
            0.6 + 0.79 * j + h / 2,
            -4,
            0.28,
            h,
            0.32,
          )
          box(s, ivory, u, 0.67 + 0.79 * j, -3.83, 0.26, 0.03, 0.016)
        } else {
          orb(s, a % 2 ? 0x487f79 : 0xb1623a, u, 0.7 + 0.79 * j, -4, 0.145, 0.15, 0.145)
          post(s, brass, u, 0.84 + 0.79 * j, -4, 0.069, 0.15, false, 0.72, 0.3)
          if (type === 2)
            for (let b of [-1, 1])
              orb(s, 0x75b138, u + b * 0.069, 1 + 0.79 * j, -4, 0.07, 0.16, 0.055).rotation.z =
                -b * 0.65
        }
      }
    }
    M.prop(s, 'banca_plaza_caribena', k * 3.97, 0.04, 2.97, 1.1, (-k * pi) / 2)
    M.prop(
      s,
      ['tinaja_barro', 'caja_cedro_oficio', 'maceta_terracota_begonia'][type],
      k * 3.95,
      0,
      1.83,
      1.12,
    )
    post(s, brass, k * 2, 4.35, -2.85, 0.026, 2, false, 0.8, 0.26)
    orb(s, ivory, k * 2, 3.24, -2.85, 0.22, 0.34, 0.22, true)
    lamp(k * 2, 3.25, -2.63, 0xffa642, 3.6)
  }

  // Central woven Caribbean tapestry rug (tapete_caribeno + PBR maps)
  const rugMap =
    resolveTexture(getTexture, 'tapete_caribeno', 1, 1, true) || fallbackRugTexture()
  const rugNrm = resolveTexture(getTexture, 'tapete_caribeno_nrm', 1, 1, false)
  const rugRgh = resolveTexture(getTexture, 'tapete_caribeno_rgh', 1, 1, false)
  const rugMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    map: rugMap,
    normalMap: rugNrm,
    normalScale: new T.Vector2(0.45, 0.45),
    roughnessMap: rugRgh,
    roughness: 0.9,
    metalness: 0.02,
  })
  const rug = new T.Mesh(new T.BoxGeometry(4.32, 0.026, 6.62), rugMat)
  rug.position.set(0, 0.014, 0.54)
  s.add(rug)
  // Subtle woven cream fringe tassels at front & back edges of the rug
  for (let end of [-1, 1]) {
    for (let fx = -2.02; fx <= 2.04; fx += 0.18) {
      box(s, 0xead4a2, fx, 0.01, 0.54 + end * 3.39, 0.045, 0.012, 0.16, false, 0.0, 0.92)
    }
  }
  // Delicate brass floor inlay ring around the rug center
  const brassMat = new T.MeshStandardMaterial({
    color: brass,
    metalness: 0.82,
    roughness: 0.26,
    envMapIntensity: 1.35,
    side: T.DoubleSide,
  })
  for (let i = 0; i < 2; i++) {
    const tRing = new T.Mesh(new T.TorusGeometry(0.68 + i * 0.16, 0.018, 8, 48), brassMat)
    tRing.rotation.x = pi / 2
    tRing.position.set(0, 0.032, 0.58)
    s.add(tRing)
  }

  // Glowing exit threshold bar
  box(s, accent, 0, 0.018, 4.31, 2.1, 0.036, 0.18, true)

  // Back wall celestial medallion + astrolabio_mural centerpiece
  const displayMat = new T.MeshBasicMaterial({ map: medallionSkyTexture() })
  const display = new T.Mesh(new T.CircleGeometry(1.56, 48), displayMat)
  display.position.set(0, 2.66, -4.43)
  s.add(display)
  const frameRing = new T.Mesh(new T.TorusGeometry(1.57, 0.095, 12, 64), brassMat)
  frameRing.position.set(0, 2.66, -4.34)
  s.add(frameRing)

  const astrolabeGroup = new T.Group()
  astrolabeGroup.position.set(0, 2.66, -4.32)
  s.add(astrolabeGroup)
  const astroMat = new T.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    metalness: 0.84,
    roughness: 0.25,
    emissive: 0x3b2404,
    emissiveIntensity: 0.25,
    envMapIntensity: 1.45,
    side: T.DoubleSide,
  })
  const fittedAstro = makeFittedProp('astrolabio_mural', 3.04, astroMat, {
    alignWallXY: true,
    centerAll: true,
  })
  if (fittedAstro) {
    astrolabeGroup.add(fittedAstro.pivot)
  } else {
    // Sculpted brass concentric celestial astrolabe fallback
    for (const [rad, tube] of [
      [1.36, 0.03],
      [1.06, 0.024],
      [0.74, 0.018],
    ]) {
      astrolabeGroup.add(new T.Mesh(new T.TorusGeometry(rad, tube, 8, 56), brassMat))
    }
    const ecliptic = new T.Mesh(new T.TorusGeometry(0.95, 0.02, 8, 48), brassMat)
    ecliptic.position.set(0.14, 0.12, 0.02)
    astrolabeGroup.add(ecliptic)
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6
      const spoke = new T.Mesh(cube, brassMat)
      spoke.position.set(1.21 * sin(a), 1.21 * cos(a), 0.01)
      spoke.scale.set(0.028, 0.26, 0.025)
      spoke.rotation.z = -a
      astrolabeGroup.add(spoke)
    }
  }

  let clock = []
  for (let j = 0; j < 12; j++) {
    let a = (j * pi) / 6
    orb(s, ivory, 1.31 * sin(a), 2.66 + 1.31 * cos(a), -4.27, 0.041, 0.041, 0.04, true)
  }
  if (type === 1)
    for (let j = 0; j < 2; j++) {
      let m = new T.Group()
      s.add(m)
      m.position.set(0, 2.66, -4.2)
      box(m, ivory, 0, 0.45 - j * 0.12, 0, 0.05, 0.99 - j * 0.24, 0.074, true)
      clock.push(m)
    }
  else {
    orb(s, accent, 0, 2.66, -4.2, 0.56, 0.56, 0.14, true)
    halo(s, 0, 2.66, -3.98, accent, 4.1, 0.65)
  }

  // Interactive hero props per room
  let items = [],
    sprouts = [],
    waterMats = [],
    bellSwing = [0, 0, 0],
    bloomProg = [0, 0]

  const bellColors = [0xffad38, 0x65f9f7, 0xf790da]
  const urnGeoAvailable = hasModel('urna_begonias_florida')
  const bellGeoAvailable = hasModel('campana_horas_bronce')

  for (let [i, [x, z]] of places[type].entries()) {
    let g = new T.Group()
    s.add(g)
    g.position.set(x, 0, z)
    let color = type === 1 ? bellColors[i] : accent
    post(g, wood, 0, 0.16, 0, 0.61, 0.32, false, 0.05, 0.65)
    post(g, brass, 0, 0.33, 0, 0.63, 0.056, false, 0.82, 0.26)

    if (type === 1) {
      // Casa de las Horas: cast-bronze bells (campana_horas_bronce + luminous accent rings)
      const bellPivot = new T.Group()
      bellPivot.position.set(0, 1.84, 0)
      g.add(bellPivot)
      const scaleFactor = 1.18 - i * 0.22
      const bMat = new T.MeshStandardMaterial({
        vertexColors: bellGeoAvailable,
        color: bellGeoAvailable ? 0xe8c494 : color,
        metalness: 0.86,
        roughness: 0.24,
        emissive: new T.Color(color),
        emissiveIntensity: 0.14,
        envMapIntensity: 1.35,
        side: T.DoubleSide,
      })
      const fittedBell = makeFittedProp('campana_horas_bronce', 0.94, bMat)
      if (fittedBell) {
        fittedBell.pivot.position.y = -0.92
        bellPivot.add(fittedBell.pivot)
      } else {
        const bellMesh = new T.Mesh(
          new T.LatheGeometry(
            [
              [0.54, 0],
              [0.5, 0.06],
              [0.44, 0.16],
              [0.34, 0.48],
              [0.26, 0.68],
              [0.14, 0.78],
              [0, 0.82],
            ].map((v) => new T.Vector2(...v)),
            32,
          ),
          bMat,
        )
        bellMesh.position.y = -0.82
        bellPivot.add(bellMesh)
        // Molded bronze crown yoke & rim bands
        for (const [ry, rr] of [
          [-0.78, 0.52],
          [-0.66, 0.45],
          [-0.22, 0.3],
        ]) {
          const band = new T.Mesh(new T.TorusGeometry(rr, 0.022, 8, 32), brassMat)
          band.rotation.x = pi / 2
          band.position.y = ry
          bellPivot.add(band)
        }
        orb(bellPivot, brass, 0, -0.86, 0, 0.1, 0.12, 0.1, false, 0.85, 0.24)
      }
      // Signature luminous accent halo band around bell lip
      const accentRing = new T.Mesh(
        new T.TorusGeometry(0.42, 0.025, 8, 32),
        new T.MeshBasicMaterial({ color }),
      )
      accentRing.rotation.x = pi / 2
      accentRing.position.y = -0.88
      bellPivot.add(accentRing)
      bellPivot.scale.setScalar(scaleFactor)
      // Store reference to material for lit-up state when solved in sequence
      bellPivot.userData.mat = bMat
      bellPivot.userData.baseColor = color
      items.push(bellPivot)
      // Pedestal indicator beads (1, 2, 3)
      for (let j = 0; j <= i; j++)
        orb(g, color, 0.18 * (j - i / 2), 0.56, 0.44, 0.055, 0.055, 0.055, true)
    } else {
      // Water basin (Casa del Río or Casa de la Primavera rain fountain) or Flower Urn
      const isUrn = type === 2 && i > 0
      if (!isUrn) {
        post(g, 0xb95b2f, 0, 0.56, 0, 0.54, 0.4, false, 0.06, 0.72)
        post(g, brass, 0, 0.78, 0, 0.59, 0.11, false, 0.82, 0.26)
        const wMat = createWaterSurfaceShader(0x16808f, type === 2 ? 0xffb3cd : 0x69ffef)
        waterMats.push(wMat)
        const waterDisk = new T.Mesh(new T.CircleGeometry(0.53, 32), wMat)
        waterDisk.rotation.x = -pi / 2
        waterDisk.position.y = 0.86
        g.add(waterDisk)
      } else {
        // Casa de la Primavera flower urns: static sculpted terracotta/brass urn with shader-blooming begonia foliage!
        if (urnGeoAvailable) {
          const sproutGroup = new T.Group()
          sproutGroup.position.y = 0.35
          g.add(sproutGroup)
          const bloomUniform = { value: 0 }
          const urnMat = new T.MeshStandardMaterial({
            vertexColors: true,
            color: 0xffffff,
            roughness: 0.62,
            metalness: 0.08,
            envMapIntensity: 0.9,
            side: T.DoubleSide,
          })
          urnMat.customProgramCacheKey = () => 'urna_begonias_bloom'
          urnMat.onBeforeCompile = (shader) => {
            shader.uniforms.uBloom = bloomUniform
            shader.vertexShader =
              'attribute float materialKind; uniform float uBloom;\n' +
              shader.vertexShader.replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                if (materialKind > 6.5) {
                  vec3 bloomOrigin = vec3(0.0, 0.72, 0.0);
                  vec3 rel = transformed - bloomOrigin;
                  float sXZ = mix(0.28, 1.12, uBloom);
                  float sY = mix(0.16, 1.16, uBloom);
                  transformed = bloomOrigin + vec3(rel.x * sXZ, rel.y * sY, rel.z * sXZ);
                }`,
              )
          }
          const fittedUrn = makeFittedProp('urna_begonias_florida', 1.62, urnMat)
          if (fittedUrn) sproutGroup.add(fittedUrn.pivot)
          sproutGroup.userData.bloomUniform = bloomUniform
          sprouts.push(sproutGroup)
        } else {
          // Sculpted botanical urn + lush curved begonia canopy fallback
          post(g, 0xb95b2f, 0, 0.56, 0, 0.52, 0.42, false, 0.06, 0.72)
          post(g, brass, 0, 0.79, 0, 0.57, 0.09, false, 0.82, 0.26)
          post(g, 0x3b2217, 0, 0.84, 0, 0.5, 0.04, false, 0.0, 0.94)
          const sproutGroup = new T.Group()
          sproutGroup.position.y = 0.85
          g.add(sproutGroup)
          sprouts.push(sproutGroup)
          // Arched lush leaves + layered crimson-rose-gold blossom clusters
          for (let j = 0; j < 10; j++) {
            const ang = (j / 10) * pi * 2 + (j % 2) * 0.2
            const rOut = 0.26 + (j % 3) * 0.08
            const leafH = 0.35 + (j % 3) * 0.14
            const lf = orb(
              sproutGroup,
              j % 2 ? 0x2c6e3b : 0x458b3a,
              cos(ang) * rOut,
              leafH,
              sin(ang) * rOut,
              0.24,
              0.08,
              0.16,
              false,
              0.02,
              0.68,
            )
            lf.rotation.set(0.35 * sin(ang), -ang, -0.35 * cos(ang))
          }
          for (let j = 0; j < 9; j++) {
            const ang = j * 2.39996
            const rOut = j === 0 ? 0 : 0.18 + (j % 3) * 0.11
            const h = 0.62 + 0.42 * (1 - rOut * 1.4) + 0.12 * sin(j * 3)
            const u = cos(ang) * rOut,
              v = sin(ang) * rOut
            post(sproutGroup, 0x3f7b30, u * 0.5, h * 0.5, v * 0.5, 0.022, h, false, 0.0, 0.75)
            for (let a = 0; a < 5; a++) {
              const pa = (a * pi * 2) / 5
              orb(
                sproutGroup,
                a % 2 ? 0xff5f8b : 0xffa8c2,
                u + 0.11 * sin(pa),
                h + 0.07 * cos(pa),
                v + 0.11 * cos(pa),
                0.095,
                0.085,
                0.085,
                true,
              )
            }
            orb(sproutGroup, 0xffc636, u, h + 0.03, v, 0.075, 0.075, 0.075, true)
          }
        }
      }
    }
    halo(g, 0, 1.05, 0, color, 2.35, 0.58)
  }

  // Expanding shockwave ring pool (up to 4 simultaneous rings for bells/water/celebration)
  const rings = Array.from({ length: 4 }, () => {
    const r = createShockwaveRing(accent)
    s.add(r)
    return { mesh: r, active: false, t: 0, dur: 0.9, maxScale: 4.5 }
  })

  // Celebration burst particle pool (80 glowing golden/accent spark motes)
  const burstCount = 80
  const burst = new T.InstancedMesh(
    sphere,
    new T.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.92 }),
    burstCount,
  )
  burst.visible = false
  s.add(burst)
  const burstSeeds = Array.from({ length: burstCount }, (_, i) => ({
    a: i * 2.39996,
    spd: 1.4 + ((i * 73) % 100) * 0.028,
    vy: 1.8 + ((i * 41) % 100) * 0.024,
    ox: 0,
    oz: 0,
  }))

  const pet = type === 0 ? fish(s, 1.2) : null
  const dust = new T.InstancedMesh(
    sphere,
    new T.MeshBasicMaterial({ color: type === 0 ? 0xa3fff6 : type === 1 ? 0xffe084 : 0xffb3c9 }),
    150,
  )
  s.add(dust)

  return {
    s,
    pet,
    clock,
    items,
    sprouts,
    dust,
    beamMat,
    waterMats,
    astrolabeGroup,
    rings,
    bellSwing,
    bloomProg,
    burst,
    burstSeeds,
    burstTimer: -1,
  }
}

export function enchant({
  scene,
  cam,
  player,
  contact,
  houses,
  texture,
  say,
  tone,
  ui,
  sky,
  sun,
  getTexture,
  envMap,
  audio,
}) {
  // Preload interior & patio WebP textures on startup so Frame 0 on room entry never flashes white
  if (typeof getTexture === 'function') {
    for (const id of [
      'baldosas_hidraulicas',
      'baldosas_hidraulicas_nrm',
      'baldosas_hidraulicas_rgh',
      'tapete_caribeno',
      'tapete_caribeno_nrm',
      'tapete_caribeno_rgh',
      'wood_table_worn_nrm',
      'wood_table_worn_rgh',
      'rough_plaster_03_nrm',
    ]) {
      getTexture(id)
    }
  }
  const p = player.root.position,
    rooms = [],
    matrix = new T.Matrix4()
  let inside = -1,
    entry,
    door = -1,
    phase = 0,
    solved = new Set(),
    room,
    type,
    finished = false,
    lastT = 0
  try {
    solved = new Set(JSON.parse(localStorage['macondo-magic']))
  } catch {}
  const entrances = houses.flatMap(([x, z], i) => [1, -1].map((k) => [x, z + k * 2.79, i]))
  const shoal = Array.from({ length: 26 }, (_, i) =>
    fish(scene, i === 0 ? 1.57 : 0.23 + 0.52 * (0.5 + 0.5 * sin(i * 33))),
  )
  const doorLights = entrances.map(([x, z, i]) => halo(scene, x, 1.64, z, colors[i % 3], 2.3))
  const motes = new T.InstancedMesh(sphere, new T.MeshBasicMaterial({ color: 0xffe565 }), 330)
  const stars = new T.InstancedMesh(sphere, new T.MeshBasicMaterial({ color: 0xffdc91 }), 600)
  for (let j = 0; j < 600; j++) {
    let a = j * 2.39996,
      r = 7 + j * 0.043,
      h = 8 + 5 * cos(a) + sin(j * 9)
    stars.setMatrixAt(
      j,
      matrix.makeScale(0.038, 0.071, 0.038).setPosition(r * cos(a), h, r * sin(a)),
    )
  }
  scene.add(stars)
  const petals = new T.InstancedMesh(
    new T.PlaneGeometry(0.16, 0.095),
    new T.MeshBasicMaterial({ color: 0xff80a7, side: T.DoubleSide }),
    480,
  )
  scene.add(motes, petals)

  function spawnRing(rObj, x, y, z, colorHex, maxScale = 4.6, dur = 0.85) {
    if (!rObj) return
    const slot = rObj.rings.find((r) => !r.active) || rObj.rings[0]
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

  function triggerBurst(rObj, ox, oz) {
    if (!rObj) return
    rObj.burstTimer = 0
    rObj.burst.visible = true
    for (const bs of rObj.burstSeeds) {
      bs.ox = ox
      bs.oz = oz
    }
  }

  function leave() {
    if (inside < 0) return
    scene.add(player.root, contact)
    p.copy(entry)
    inside = -1
    ui(false)
    phase = 0
  }
  function start() {
    let [, , i] = entrances[door]
    inside = i
    type = i % 3
    entry = p.clone()
    phase = 0
    finished = false
    room = rooms[type] ??= buildRoom(type, texture, {
      getTexture,
      envMap: envMap || scene.environment,
    })
    if (!room.s.environment && (envMap || scene.environment)) {
      room.s.environment = envMap || scene.environment
    }
    room.bloomProg[0] = 0
    room.bloomProg[1] = 0
    room.bellSwing.fill(0)
    room.burstTimer = -1
    room.burst.visible = false
    if (room.pet) {
      room.pet.position.set(-3, 1.66, 0)
      room.pet.rotation.set(0, 0, 0)
    }
    room.s.add(player.root, contact)
    p.set(0, 0.04, 3.25)
    player.root.rotation.y = 0
    ui(true, titles[type])
    tone(330)
    tone(494, 0.7, 0.18)
  }
  function nearest() {
    return places[type].findIndex(([x, z]) => hypot(x - p.x, z - p.z) < 1.85)
  }
  function label() {
    if (inside === -1) return door < 0 ? '' : 'Entrar · ' + titles[entrances[door][2] % 3]
    if (p.z > 3.63 && Math.abs(p.x) < 1.7) return 'Salir al patio'
    if (finished) return ''
    let n = nearest()
    return n < 0
      ? ''
      : [
          ['Llamar al pez', 'Abrir la corriente'],
          ['Campana grave', 'Campana media', 'Campana aguda'],
          ['Recoger lluvia', 'Regar la maceta', 'Regar la maceta'],
        ][type][n]
  }
  function act() {
    if (inside < 0) {
      if (door < 0) return false
      start()
      return true
    }
    if (p.z > 3.63 && Math.abs(p.x) < 1.7) {
      leave()
      return true
    }
    if (finished) return true
    let n = nearest()
    if (n < 0) {
      say(commands[type])
      return true
    }
    const [px, pz] = places[type][n]
    if (type === 2) {
      if (n === 0) {
        phase |= 1
        tone(494)
        spawnRing(room, px, 0.9, pz, 0x69ffef, 3.6, 0.75)
        say('Llevas agua en las manos. Riega las dos macetas.')
      } else if (phase & 1) {
        phase |= 1 << n
        room.bloomProg[n - 1] = max(room.bloomProg[n - 1], 0.65)
        tone(n === 1 ? 523 : 659)
        spawnRing(room, px, 0.9, pz, 0xff849f, 4.2, 0.85)
        triggerBurst(room, px, pz)
      } else say('Recoge lluvia en la fuente del fondo.')
    } else {
      tone([262, 392, 523][n], 1.65)
      if (type === 1) {
        room.bellSwing[n] = 0.56
        spawnRing(room, px, 1.05, pz, [0xffad38, 0x65f9f7, 0xf790da][n], 4.6, 0.95)
        audio?.bellChime?.([262, 392, 523][n])
      } else {
        spawnRing(room, px, 0.9, pz, 0x69ffef, 4.0, 0.85)
      }
      if (n === phase) phase++
      else if (type === 1) {
        phase = n === 0 ? 1 : 0
        say('El reloj retrocedió. Prueba de la más grande a la más pequeña.')
      } else say('Llama al pez en la vasija de la izquierda.')
    }
    if (phase === [2, 3, 7][type]) {
      finished = true
      solved.add(type)
      try {
        localStorage['macondo-magic'] = JSON.stringify([...solved])
      } catch {}
      say(endings[type])
      spawnRing(room, 0, 0.14, 0.54, 0xffe074, 8.8, 1.35)
      triggerBurst(room, 0, 0.3)
      audio?.solveFanfare?.()
      ;[392, 494, 587, 784].forEach((f, i) => tone(f, 2, i * 0.18))
    }
    return true
  }
  function update(t) {
    const dt = min(0.08, max(0.001, t - lastT || 0.016))
    lastT = t
    setFishTime(t)

    if (inside < 0) {
      door = entrances.findIndex(([x, z]) => hypot(x - p.x, z - p.z) < 1.78)
      stars.visible = solved.has(1)
      stars.rotation.y = t * 0.052
      sky.material.color.setHex(solved.has(1) ? 0x6d65b4 : 0xffe2ba)
      sun.color.setHex(solved.has(1) ? 0xffb68b : 0xffdfac)
      doorLights.forEach((m, i) => {
        m.material.opacity = 0.63 + 0.19 * sin(3 * t + i)
      })
      shoal.forEach((f, i) => {
        let a = t * 0.32 - i * 0.21
        let r = i === 0 ? 6 : 4 + 2 * sin(i * 1.3)
        f.position.set(r * sin(a), 4.4 + 1.6 * sin(a * 2) + 0.42 * cos(i * 22), 13 + 3 * cos(a))
        if (i > 12 && solved.has(0)) f.position.set(18 * sin(a), 6.14 + sin(a * 4), 12 * cos(a))
        f.rotation.set(0, a, 0.31 * cos(a * 2))
        const wag = sin(6 * t + i) * 0.82
        f.userData.tail.rotation.y = wag
        if (f.userData.bodyPivot) f.userData.bodyPivot.rotation.z = wag * 0.08
      })
      for (let j = 0; j < motes.count; j++) {
        let a = j * 0.334 + t * 0.49,
          z = 22 - ((j * 0.121 + t * 1.5) % 29),
          r = 1.25 + (2.74 * (22 - z)) / 29
        motes.setMatrixAt(
          j,
          matrix
            .makeScale(0.024, 0.044, 0.022)
            .setPosition(sin(a) * r, 1.93 + 1.4 * sin(a * 0.85) + 0.12 * (22 - z), z),
        )
      }
      motes.instanceMatrix.needsUpdate = true
      petals.visible = solved.has(2)
      if (petals.visible) {
        for (let i = 0; i < petals.count; i++)
          petals.setMatrixAt(
            i,
            matrix
              .makeRotationFromEuler(new T.Euler(i + t, t * 2, i))
              .setPosition(
                17 * sin(i * 8.1) + sin(i + t),
                9 - ((t + i * 0.57) % 9),
                18 * cos(i * 3.7),
              ),
          )
        petals.instanceMatrix.needsUpdate = true
      }
      return scene
    }
    const close = Math.max(0, 1.3 - cam.aspect)
    cam.position.set(p.x * (0.36 + close * 0.7), 5.48 + close * 2, 8.32 + close * 3)
    cam.lookAt(p.x * (0.45 + close * 0.62), 1.34, p.z * 0.55 - 0.43)
    contact.position.set(p.x, 0.052, p.z)

    // Animate sunbeams, water basins, and back-wall brass astrolabe
    room.beamMat.uniforms.uTime.value = t
    for (const wm of room.waterMats) wm.uniforms.uTime.value = t
    if (room.astrolabeGroup) {
      room.astrolabeGroup.rotation.z = (finished ? -0.14 : 0.035) * t
    }

    if (room.pet) {
      let f = room.pet
      const tx = finished ? 3 : phase ? p.x + 0.54 : -3
      const tz = finished ? -1 : phase ? p.z - 0.4 : 0
      f.position.x += (tx - f.position.x) * (1 - Math.exp(-dt * 5))
      f.position.z += (tz - f.position.z) * (1 - Math.exp(-dt * 5))
      f.position.y = 1.66 + 0.22 * sin(3 * t)
      const dx = tx - f.position.x,
        dz = tz - f.position.z
      if (hypot(dx, dz) > 0.06) {
        f.rotation.y = Math.atan2(-dz, dx)
      } else {
        f.rotation.y = 0.28 * sin(t * 1.4)
      }
      const wag = sin(7 * t) * 0.77
      f.userData.tail.rotation.y = wag
      if (f.userData.bodyPivot) f.userData.bodyPivot.rotation.z = wag * 0.08
    }

    room.clock.forEach(
      (m, i) => (m.rotation.z = finished ? -t * (i ? 1 : 0.12) : t * (i ? 0.7 : 0.13)),
    )

    room.items.forEach((m, i) => {
      room.bellSwing[i] *= Math.exp(-dt * 2.4)
      m.position.y = 1.84 + 0.08 * sin(2.1 * t + i)
      m.rotation.z =
        0.09 * sin(2.8 * t + i) + room.bellSwing[i] * sin(t * 14 + i)
      const lit = i < phase || finished
      m.userData.mat.emissiveIntensity = lit ? 0.52 + 0.14 * sin(t * 4 + i) : 0.13
    })

    // Smooth upward blooming for Casa de la Primavera urns (urn stays full-scale; foliage/flowers bloom out of rim!)
    room.sprouts.forEach((sp, i) => {
      const watered = !!(phase & (2 << i))
      const target = watered ? 1.0 : 0.0
      room.bloomProg[i] += (target - room.bloomProg[i]) * (1 - Math.exp(-dt * 8.5))
      const bp = room.bloomProg[i]
      if (sp.userData.bloomUniform) {
        sp.userData.bloomUniform.value = bp + (watered ? 0.03 * sin(t * 2.2 + i) : 0)
        sp.scale.setScalar(1)
        sp.rotation.z = watered ? 0.028 * sin(t * 1.5 + i * 1.7) : 0
      } else {
        const pulse = watered ? 1 + 0.035 * sin(t * 2.2 + i) : 1
        sp.scale.set(
          (0.35 + 0.65 * bp) * pulse,
          (0.18 + 0.82 * bp) * pulse,
          (0.35 + 0.65 * bp) * pulse,
        )
        sp.rotation.z = 0.042 * sin(t * 1.5 + i * 1.7)
      }
    })

    // Update shockwave rings
    for (const r of room.rings) {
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

    // Update celebration sparkle burst
    if (room.burstTimer >= 0) {
      room.burstTimer += dt
      const bt = room.burstTimer
      if (bt > 2.4) {
        room.burstTimer = -1
        room.burst.visible = false
      } else {
        const fade = max(0, 1 - bt / 2.4)
        room.burst.material.opacity = fade * 0.95
        for (let i = 0; i < room.burstSeeds.length; i++) {
          const bs = room.burstSeeds[i]
          const r0 = 0.45 + (i % 9) * 0.14
          const rad = r0 + bs.spd * bt * (1 - bt * 0.16)
          const bx = bs.ox + cos(bs.a + bt * 1.4) * rad
          const bz = bs.oz + sin(bs.a + bt * 1.4) * rad
          const by = 0.55 + (i % 5) * 0.18 + bs.vy * bt - 0.55 * bt * bt
          const sc = (0.026 + 0.015 * sin(i + bt * 12)) * fade
          room.burst.setMatrixAt(i, matrix.makeScale(sc, sc, sc).setPosition(bx, max(0.08, by), bz))
        }
        room.burst.instanceMatrix.needsUpdate = true
      }
    }

    for (let i = 0; i < 150; i++) {
      let a = t + i * 3.7
      let x = 4.7 * sin(i * 7.9),
        y = (i + t * 0.38) % 5,
        z = 4 * cos(i * 4.6)
      if (finished) {
        x = 2.9 * cos(a * 0.18)
        z = 2.9 * sin(a * 0.18)
        y = (t * 0.75 + i * 0.12) % 4.7
      }
      if (type === 2 && phase && i < 30) {
        x = p.x + 0.53 * sin(a)
        z = p.z + 0.53 * cos(a)
        y = 1.1 + 0.12 * sin(i + t)
      }
      room.dust.setMatrixAt(
        i,
        matrix.makeScale(0.019, type === 2 ? 0.056 : 0.019, 0.019).setPosition(x, y, z),
      )
    }
    room.dust.instanceMatrix.needsUpdate = true
    return room.s
  }
  return {
    completed: (i) => solved.has(i % 3),
    get active() {
      return inside >= 0
    },
    get position() {
      return inside < 0 ? p : entry
    },
    get goal() {
      return finished
        ? 'Vuelve al patio'
        : type === 0 && phase
          ? 'Lleva el pez a la otra vasija'
          : type === 1 && phase
            ? phase === 1
              ? 'Busca la campana mediana'
              : 'Toca la campana pequeña'
            : type === 2 && phase
              ? 'Riega las dos macetas'
              : commands[type]
    },
    get score() {
      return solved.size + ' / 3'
    },
    label,
    update,
    act,
    leave,
    free(x, z) {
      return (
        Math.abs(x) < 4.53 &&
        Math.abs(z) < 4.24 &&
        !(Math.abs(x) > 2 && z < -3.35) &&
        !(Math.abs(x) > 2.9 && z > 1.86) &&
        !places[type].some(([a, b]) => hypot(x - a, z - b) < 0.86)
      )
    },
    reset() {
      leave()
      solved.clear()
      try {
        localStorage.removeItem('macondo-magic')
      } catch {}
    },
  }
}
