import { geometry, inhabitant, gallery, prop, hasModel, createEnvMap, registerModels } from './modelos.js'
import { CHRONICLE_CHAPTERS, createChronicleStore, registerChapterModule, getChapterModule } from './chapters/index.js'
import { createCap2Chapter, CAP2_SLUG } from './chapters/cap-02-caravana-del-hielo/index.js'
import { CAP2_REPARTO } from './chapters/cap-02-caravana-del-hielo/narrativa.js'
import { createCap3Chapter, CAP3_SLUG } from './chapters/cap-03-vigilia-de-los-nombres/index.js'
import { CAP3_REPARTO } from './chapters/cap-03-vigilia-de-los-nombres/narrativa.js'
import { createCap4Chapter, CAP4_SLUG } from './chapters/cap-04-tiempo-detenido/index.js'
import { CAP4_REPARTO } from './chapters/cap-04-tiempo-detenido/narrativa.js'
import { createCap5Chapter, CAP5_SLUG } from './chapters/cap-05-tren-amarillo/index.js'
import { CAP5_REPARTO } from './chapters/cap-05-tren-amarillo/narrativa.js'
import { createCap6Chapter, CAP6_SLUG } from './chapters/cap-06-diluvio-y-pergaminos/index.js'
import { CAP6_REPARTO } from './chapters/cap-06-diluvio-y-pergaminos/narrativa.js'
import {
  createAlbumController,
  createPostcardMode,
  createEpochCurtain,
  getNextEpoch,
} from './album_postal.js'
import { buildSpatialInstancedBatches } from './perf_lod.js'
import { createPostFX } from './postfx.js'
import { createLivingWorld } from './habitantes.js'
import { createAudio } from './audio.js'
import { courtyard } from './patio.js'
import { trial } from './pruebas.js'
import { guide } from './guia.js'
import { river, reaches } from './rio.js'
import { enchant, halo } from './encantos.js'
import {
  SONIDOS,
  AFUERAS,
  FINALES,
  RECUERDOS,
  ESTAMPAS,
  VECINOS,
  revisitaSonido,
  frasePulso,
  saludoVecino,
} from './narrativa.js'
import * as T from 'three'

const $ = (s) => document.querySelector(s),
  pi = Math.PI,
  { sin, cos, abs, min, max, atan2 } = Math

// Reference esbuild defines ONCE each to prevent duplicate inline expansion!
const _bundle = typeof globalThis !== 'undefined' ? globalThis.__MACONDO_BUNDLE__ : null
const assets = (_bundle && _bundle.ASSETS) || ASSETS
const art = (_bundle && _bundle.ART) || ART
const audioAssets = (_bundle && _bundle.AUDIO) || AUDIO
const chronicle = createChronicleStore()
let firstFrameMs = null
let activeChapter = null
const loadedModelChunks = new Set(['cap-01-aldea-del-agua'])
const pendingModelLoads = new Map()

async function ensureChapterModels(slug) {
  if (!slug || loadedModelChunks.has(slug)) return
  if (pendingModelLoads.has(slug)) return pendingModelLoads.get(slug)
  const task = (async () => {
    if (!_bundle || !_bundle.manifest || !Array.isArray(_bundle.manifest.chapters)) {
      loadedModelChunks.add(slug)
      return
    }
    const entry = _bundle.manifest.chapters.find((c) => c.slug === slug)
    if (!entry || !entry.modelsUrl) {
      loadedModelChunks.add(slug)
      return
    }
    const res = await fetch(entry.modelsUrl)
    if (!res.ok) throw new Error('chapter chunk ' + slug + ' (' + res.status + ')')
    const chunk = await res.json()
    registerModels(chunk)
    loadedModelChunks.add(slug)
  })()
  pendingModelLoads.set(slug, task)
  try {
    await task
  } finally {
    pendingModelLoads.delete(slug)
  }
}

let seed = 831,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  R = (a, b) => a + (b - a) * rand(),
  pick = (a) => a[Math.floor(rand() * a.length)]

function angleLerp(cur, target, alpha) {
  let diff = ((target - cur + pi * 3) % (pi * 2)) - pi
  return cur + diff * alpha
}

const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(52, 1, 0.08, 220),
  gl = new T.WebGLRenderer({ antialias: true })
document.body.prepend(gl.domElement)
gl.shadowMap.enabled = true
gl.shadowMap.autoUpdate = false
gl.shadowMap.needsUpdate = true
gl.shadowMap.type = T.PCFSoftShadowMap
gl.toneMapping = T.ACESFilmicToneMapping
gl.toneMappingExposure = 0.98
gl.outputColorSpace = T.SRGBColorSpace

const envMap = createEnvMap(gl)
scene.environment = envMap
scene.background = new T.Color(0xffe4ae)
scene.fog = new T.FogExp2(0x8fa9a7, 0.0052)

const sun = new T.DirectionalLight(0xffe1b5, 1.72)
sun.position.set(-32, 46, 22)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -92, right: 92, top: 92, bottom: -92, near: -55, far: 180 })
sun.shadow.mapSize.set(3072, 3072)
sun.shadow.normalBias = 0.024
sun.shadow.bias = -0.00018
const hemi = new T.HemisphereLight(0xd9ecff, 0xe8b882, 0.94)
scene.add(sun, hemi)

let quality = 'high'
try {
  const savedQ = localStorage.getItem('macondo-quality')
  if (savedQ === 'standard' || savedQ === 'high') quality = savedQ
} catch {}
const post = createPostFX(gl, { quality })

// Cached texture loader shared with encantos.js / rio.js / patio.js via getTexture(id)
const texCache = new Map()
const texLoader = new T.TextureLoader()
function getTexture(id) {
  if (!id || !assets[id]) return null
  if (texCache.has(id)) return texCache.get(id)
  const tex = texLoader.load(assets[id])
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  if (!id.endsWith('_nrm') && !id.endsWith('_rgh')) tex.colorSpace = T.SRGBColorSpace
  texCache.set(id, tex)
  return tex
}

function makeFlatDataTex(r, g, b) {
  const dt = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, T.RGBAFormat)
  dt.wrapS = dt.wrapT = T.RepeatWrapping
  dt.needsUpdate = true
  return dt
}
const neutralNormal = makeFlatDataTex(128, 128, 255)
const neutralRough = makeFlatDataTex(196, 196, 196)

const dome = getTexture('sky')
const sky = new T.Mesh(
  new T.SphereGeometry(165, 64, 32),
  new T.MeshBasicMaterial({ map: dome, side: T.BackSide, fog: false, color: 0xfff3e3 }),
)
sky.scale.x = -1
sky.rotation.y = 1.35
scene.add(sky)

// Warm golden horizon glow ring attached to sky so sunset/afternoon light spills seamlessly over mountains
const horizonGlow = new T.Mesh(
  new T.CylinderGeometry(148, 148, 34, 64, 1, true),
  new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
    uniforms: {
      uColor: { value: new T.Color(0xffc06a) },
      uStrength: { value: 0.15 },
    },
    vertexShader: `varying vec2 vUv; varying vec3 vDir;
      void main() { vUv = uv; vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying vec2 vUv; varying vec3 vDir;
      void main() {
        float band = pow(1.0 - abs(vUv.y - 0.34) * 1.9, 2.2);
        band = clamp(band, 0.0, 1.0) * smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        float sunSide = 0.65 + 0.55 * max(0.0, dot(normalize(vDir.xz), normalize(vec2(-0.82, 0.57))));
        gl_FragColor = vec4(uColor, band * sunSide * uStrength);
      }`,
  }),
)
horizonGlow.position.y = 5.5
sky.add(horizonGlow)

const surfaceNames = [
  'wood_table_worn',
  'rough_plaster_03',
  'grass_path_2',
  'stony_dirt_path',
  'palm_bark',
  'clay_roof_tiles_02',
]
const surface = surfaceNames.map((id) => {
  const tex = texLoader.load(assets[id])
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
})
const surfaceNrm = surfaceNames.map((id) => getTexture(id + '_nrm') || neutralNormal)
const surfaceRgh = surfaceNames.map((id) => getTexture(id + '_rgh') || neutralRough)
const hasPbrNrm = surfaceNames.map((id) => Boolean(assets[id + '_nrm']))
const hasPbrRgh = surfaceNames.map((id) => Boolean(assets[id + '_rgh']))

const roofGeo = new T.BoxGeometry(),
  soil = new T.BoxGeometry(),
  stucco = new T.BoxGeometry(),
  trunk = new T.CylinderGeometry(0.76, 1.2, 1, 12),
  pebble = new T.IcosahedronGeometry(1, 1)
let box = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(1),
  rock = new T.IcosahedronGeometry(1),
  cyl = new T.CylinderGeometry(1, 1, 1, 12),
  cone = new T.CylinderGeometry(0.05, 1, 1, 7),
  mat = new T.MeshStandardMaterial({
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.48,
    side: T.DoubleSide,
  }),
  batches = new Map(),
  group = null,
  base = new T.Object3D()

function obj(g, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  if (group && g === ball) g = pebble
  let m = group
    ? new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: c,
          roughness: 0.58,
          metalness: 0.06,
          side: T.DoubleSide,
        }),
      )
    : new T.Object3D()
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.rotation.set(rx, ry, rz, 'YXZ')
  if (group) {
    group.add(m)
    m.castShadow = false
    m.receiveShadow = true
    return m
  }
  m.updateMatrix()
  if (!batches.has(g)) batches.set(g, [])
  batches.get(g).push([new T.Matrix4().multiplyMatrices(base.matrix, m.matrix), new T.Color(c)])
}
const B = (...a) => obj(box, ...a),
  O = (...a) => obj(ball, ...a),
  C = (c, x, y, z, w, h, ...a) => obj(cyl, c, x, y, z, w, h, w, ...a)

function place(id, x, z, y = 0, a = 0, scale = 1) {
  const g = geometry(id)
  obj(g, 0xffffff, x, y, z, scale, scale, scale, 0, a)
}
function origin(x = 0, z = 0, a = 0) {
  base.position.set(x, 0, z)
  base.rotation.y = a
  base.updateMatrix()
}

const wood = 0x68391f,
  dark = 0x382524,
  cream = 0xffebc2,
  gold = 0xffbb14,
  teal = 0x11605b,
  red = 0xbc4325
let walls = [],
  houses = [],
  trees = []

function block(x, z, w, d) {
  walls.push([x, z, w / 2 + 0.29, d / 2 + 0.29])
}

// --- Layered Smooth Atmospheric Sierra Nevada Misty Coastal Mountain Ranges ---
function buildMountainRing({ radius, baseY, minH, maxH, segs, rings, lowHex, midHex, peakHex, freq, seedOff }) {
  const positions = []
  const colors = []
  const indices = []
  const cLow = new T.Color(lowHex)
  const cMid = new T.Color(midHex)
  const cPeak = new T.Color(peakHex)
  const tmpC = new T.Color()

  function ridgeHeight(a) {
    const h1 = 0.5 + 0.5 * sin(a * freq + seedOff)
    const h2 = 0.5 + 0.5 * sin(a * (freq * 2.13) - seedOff * 1.7 + 0.8)
    const h3 = 0.5 + 0.5 * cos(a * (freq * 4.31) + seedOff * 0.6)
    const h4 = 0.5 + 0.5 * sin(a * (freq * 7.5) + 1.9)
    const profile = (h1 * 0.46 + h2 * 0.3 + h3 * 0.16 + h4 * 0.08) ** 1.18
    // Gently dip slightly near east/west river horizon so the river feels like it runs toward the sea/ciénaga
    const valley = 1 - 0.24 * Math.exp(-((cos(a) ** 2) * 8))
    return minH + (maxH - minH) * profile * valley
  }

  for (let r = 0; r <= rings; r++) {
    const v = r / rings
    const rad = radius + (1 - v) * 14
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * pi * 2
      const peak = ridgeHeight(a)
      const smoothV = v * v * (3 - 2 * v)
      const y = baseY + peak * smoothV
      const wobble = (1 - v) * 2.8 * sin(a * 9 + seedOff)
      positions.push((rad + wobble) * sin(a), y, (rad + wobble) * cos(a))

      const sunFacing = 0.5 + 0.5 * max(0, -0.78 * sin(a) + 0.55 * cos(a))
      if (v < 0.55) {
        tmpC.copy(cLow).lerp(cMid, v / 0.55)
      } else {
        tmpC.copy(cMid).lerp(cPeak, ((v - 0.55) / 0.45) * (0.65 + 0.35 * sunFacing))
      }
      colors.push(tmpC.r, tmpC.g, tmpC.b)
    }
  }
  const stride = segs + 1
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s
      const b = a + 1
      const c = a + stride
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.16,
      fog: false,
      side: T.DoubleSide,
    }),
  )
  scene.add(mesh)
  return mesh
}

// Keep PRNG consumption count deterministic for village tree/plant/pebble layout!
for (let i = 0; i < 55; i++) {
  R(0, 7)
  R(99, 110)
  pick([0x508778, 0x476469, 0x32766a])
  R(10, 24)
  R(12, 23)
  R(12, 25)
}

buildMountainRing({
  radius: 102,
  baseY: -4.5,
  minH: 7.5,
  maxH: 20.5,
  segs: 120,
  rings: 6,
  lowHex: 0x264e48,
  midHex: 0x356860,
  peakHex: 0x528279,
  freq: 4,
  seedOff: 0.85,
})
buildMountainRing({
  radius: 126,
  baseY: -5.5,
  minH: 15,
  maxH: 37,
  segs: 140,
  rings: 7,
  lowHex: 0x395c68,
  midHex: 0x4c7180,
  peakHex: 0x7b9aa6,
  freq: 3,
  seedOff: 2.35,
})

// Subtle diagonal volumetric golden sunbeams filtering through the central plaza flamboyán
const sunbeams = new T.Group()
const beamMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  blending: T.AdditiveBlending,
  uniforms: {
    uColor: { value: new T.Color(0xffdfa0) },
    uTime: { value: 0 },
    uStrength: { value: 0.13 },
  },
  vertexShader: `varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
    void main() {
      vUv = uv;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mv.xyz;
      vNormalV = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uStrength;
    varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
    void main() {
      float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.65);
      float vert = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
      float shimmer = 0.82 + 0.18 * sin(uTime * 0.9 + vUv.x * 12.56);
      gl_FragColor = vec4(uColor, edge * vert * shimmer * uStrength);
    }`,
})
const beamSpecs = [
  [-2.6, 4.4, -1.2, 0.95, 2.55, 10.5],
  [-1.1, 4.6, -0.3, 0.72, 2.15, 10.0],
  [-3.8, 4.1, 0.4, 0.82, 2.25, 9.5],
]
for (const [bx, by, bz, rTop, rBot, h] of beamSpecs) {
  const b = new T.Mesh(new T.CylinderGeometry(rTop, rBot, h, 18, 1, true), beamMat)
  b.position.set(bx, by, bz)
  b.rotation.set(0.24, 0, -0.44)
  sunbeams.add(b)
}
scene.add(sunbeams)

obj(soil, 0xffffff, 0, -1, -39, 190, 2, 112)
obj(soil, 0xffffff, 0, -1, 60, 190, 2, 70)

// --- Upgraded River Water Shader: Shoreline Foam, Refractive Caustics, Golden Reflections ---
const water = new T.Mesh(
  new T.PlaneGeometry(190, 9),
  new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      waves: { value: surface[1] },
      clouds: { value: dome },
      uSunCol: { value: new T.Color(0xffe0a8) },
      uDeepCol: { value: new T.Color(0x09453c) },
      uShallowCol: { value: new T.Color(0x2d7863) },
      uFoamCol: { value: new T.Color(0xfff4dc) },
    },
    vertexShader: `varying vec3 pos; void main() { pos = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.); }`,
    fragmentShader: `varying vec3 pos;
      uniform sampler2D waves, clouds;
      uniform float clock;
      uniform vec3 uSunCol, uDeepCol, uShallowCol, uFoamCol;

      float causticPattern(vec2 p, float t) {
        vec2 a = p * 0.42 + vec2(t * 0.14, t * 0.05);
        vec2 b = p * 0.58 - vec2(t * 0.11, -t * 0.09);
        float c1 = texture2D(waves, a).r;
        float c2 = texture2D(waves, b.yx).g;
        return pow(clamp(1.0 - abs(c1 - c2) * 3.1, 0.0, 1.0), 3.4);
      }

      void main() {
        vec2 uv = pos.xz * 0.072;
        vec3 v = normalize(cameraPosition - pos);
        vec2 n1 = texture2D(waves, uv + vec2(clock * 0.028, 0.0)).rg;
        vec2 n2 = texture2D(waves, uv.yx * 1.7 + vec2(0.0, clock * 0.019)).gr;
        vec2 noise = n1 + n2 - 1.05;
        vec3 n = normalize(vec3(noise.x * 0.30, 1.0, noise.y * 0.52));
        vec3 ray = reflect(-v, n);
        vec3 skySample = texture2D(clouds, vec2(0.5 + atan(ray.z, ray.x) / 6.28318, 0.5 + asin(abs(ray.y)) / 3.14159)).rgb;
        float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);

        float bankDist = abs(pos.z - 21.0);
        float shallow = smoothstep(1.9, 4.1, bankDist + noise.x * 0.55);
        vec3 col = mix(uDeepCol, uShallowCol, shallow);

        // Animated refractive caustics glowing across shallow riverbed & white stones
        float caust = causticPattern(pos.xz, clock);
        col += vec3(0.24, 0.36, 0.25) * caust * (0.28 + 0.65 * shallow);

        // Sky reflection + warm golden solar specular ribbon
        col = mix(col, skySample * uSunCol, 0.16 + 0.64 * fresnel);
        float spec = pow(max(0.0, dot(ray, normalize(vec3(-0.56, 0.54, 0.63)))), 56.0);
        col += uSunCol * spec * 0.72;

        // Bridge shadow & pier foam eddies
        float dBridge = abs(mod(pos.x - 0.53 + 21.5, 43.0) - 21.5);
        float underBridge = smoothstep(1.37, 1.92, dBridge + 0.09 * noise.x);
        col *= mix(0.46, 1.0, underBridge);

        // Shoreline & bridge-pier curling white foam
        float shoreWave = sin(pos.x * 0.65 + clock * 1.8 + noise.x * 4.2) * 0.18;
        float shoreFoam = smoothstep(3.38, 4.18, bankDist + shoreWave + noise.y * 0.38);
        float pierFoam = (1.0 - smoothstep(1.32, 1.98, dBridge)) * smoothstep(1.4, 3.6, bankDist) * smoothstep(0.1, 0.42, n1.r);
        float midRipple = smoothstep(0.32, 0.58, noise.x * n2.r) * 0.14;
        float foam = clamp(shoreFoam * (0.55 + 0.45 * n1.r) + pierFoam * 0.5 + midRipple, 0.0, 0.78);
        col = mix(col, uFoamCol, foam);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }),
)
water.rotation.x = -pi / 2
water.position.set(0, -0.14, 21)
scene.add(water)

// Drifting crimson flamboyán petals floating downstream on the river & around the plaza
const petalCount = 88
const petalGeo = new T.PlaneGeometry(0.14, 0.09)
const petalMat = new T.MeshBasicMaterial({ color: 0xf45224, side: T.DoubleSide })
const petalsMesh = new T.InstancedMesh(petalGeo, petalMat, petalCount)
petalsMesh.frustumCulled = false
const petalData = []
for (let i = 0; i < petalCount; i++) {
  const onRiver = i < 56
  petalData.push({
    onRiver,
    x: onRiver ? -65 + (i * 2.35) % 130 : -7.5 + ((i * 3.17) % 10.5),
    z: onRiver ? 17.8 + ((i * 1.37) % 6.4) : -6.5 + ((i * 2.11) % 9.5),
    speed: onRiver ? 0.55 + (i % 5) * 0.14 : 0.25 + (i % 4) * 0.08,
    phase: i * 1.73,
  })
}
scene.add(petalsMesh)

const bridges = [0, -43, 43]
for (let i = 0; i < 1450; i++) {
  let x = R(-78, 78),
    z = R(16.9, 25.1),
    s = R(0.1, 0.62)
  if (bridges.some((b) => abs(x - b) < 1.7)) continue
  if (abs(z - 21) > 2.7 || rand() < 0.15)
    place(
      s > 0.4 ? 'canto_rodado_grande' : 'canto_rodado_mediano',
      x,
      z,
      -0.26,
      x * 2,
      s > 0.4 ? s * 1.7 : s * 3,
    )
}
const lanternHalos = []
for (let bx of bridges) {
  place(bx === 0 ? 'puente_tablones_macondo' : 'puente_arco_mamposteria', bx, 21, -0.42)
  for (let k of [-1, 1])
    for (let j of [-1, 1]) {
      const lx = bx + 3.12 * k,
        lz = 21 + 5.35 * j
      place('farol_caribeno', lx, lz, 0, j === 1 ? Math.PI : 0)
      lanternHalos.push(halo(scene, lx, 2.35, lz, 0xffbe52, 2.3, 0.18))
      place('formacion_orilla_rocas', bx + 4 * k, 21 + j * 3.66, -0.28, j)
    }
}

function plant(x, z, s = 1, flowers = false) {
  for (let i = 0; i < 7; i++) {
    let a = i * 2.4,
      l = s * R(0.4, 1)
    obj(
      cone,
      pick([0x436821, 0x80a331, 0x286032, 0xa9ba39]),
      x + 0.22 * l * sin(a),
      0.28 * l,
      z + 0.22 * l * cos(a),
      0.105 * l,
      0.85 * l,
      0.07 * l,
      0.83,
      a,
    )
    if (flowers && i % 2)
      O(
        pick([0xff4551, 0xe62143, 0xff9239]),
        x + 0.38 * l * sin(a),
        0.59 * l,
        z + 0.38 * l * cos(a),
        0.105,
        0.12,
        0.105,
      )
  }
}
function pot(x, z) {
  place('maceta_terracota_begonia', x, z)
  plant(x, z, 1.27, true)
}
function house(x, z, a) {
  const i = houses.length
  houses.push([x, z, a])
  block(x, z, 6.35, 4.65)
  const family = ['casa_caribena_rio', 'casa_caribena_horas', 'casa_caribena_primavera']
  place(i >= 12 && i % 4 === 3 ? 'casa_bahareque_solar' : family[i % 3], x, z, 0, a)
  origin(x, z, a)
  for (let k of [-1, 1]) {
    pot(k * 2.59, 3.22)
    for (let j = 0; j < 6; j++) plant(k * R(1.45, 3.55), R(-3.05, -2.45), R(0.48, 1.12))
  }
  if (abs(z - 14) > 2)
    place(i % 2 ? 'platanera_macolla_racimo' : 'platanera_solar_joven', 3.68, -2.91, 0, i, 1.04)
  if (i >= 12) place('cesto_palma_frutas', 1.84, 3.04, 0.14)
  origin()
}
for (let z of [-23, -6, 13.8]) for (let x of [-23, -6.6, 6.6, 23]) house(x, z, z > 0 ? pi : 0)
for (let x of [-15, 15])
  for (let z of [-23, -6, 13]) {
    for (let i = -4; i <= 4; i++) {
      plant(x + i * 0.62, z, 1.1, true)
      plant(x + i * 0.62, z + 1.3, 0.83, true)
    }
    for (let k of [-1, 1]) B(wood, x, 0.19, z + 0.65 + k * 0.98, 6, 0.24, 0.12)
  }

const leaf = new T.BufferGeometry(),
  vtx = []
for (let i = 0; i < 28; i++) {
  let t = i / 28,
    z = t * 3.35,
    h = 2.5 * t - 3.6 * t * t,
    w = 0.54 * sin(pi * (0.08 + t * 0.91)) ** 0.66
  for (let k of [-1, 1]) {
    let tip = [k * w, h - w * 0.65 - 0.09 * sin(i * 24), z + 0.46]
    vtx.push(
      0,
      h,
      z,
      k * w * 0.55,
      h - w * 0.2,
      z + 0.23,
      ...tip,
      0,
      h,
      z,
      ...tip,
      0,
      h + 0.085 - 0.24 * t,
      z + 0.154,
    )
  }
}
leaf.setAttribute('position', new T.Float32BufferAttribute(vtx, 3))
leaf.computeVertexNormals()

const tuft = new T.BufferGeometry(),
  blades = []
for (let i = 0; i < 16; i++) {
  let a = R(-pi, pi),
    x = R(-0.17, 0.17),
    z = R(-0.17, 0.17)
  blades.push(
    x,
    0,
    z,
    x + 0.03 * cos(a),
    0,
    z - 0.03 * sin(a),
    x + 0.12 * sin(a),
    R(0.09, 0.42),
    z + 0.12 * cos(a),
  )
}
tuft.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
tuft.computeVertexNormals()

function tree(x, z, h, palm = true, fire = false) {
  if (
    houses.some(([a, b]) => abs(x - a) < 3.73 && abs(z - b) < 4.15) ||
    [34, 52].some((v) => abs(abs(x) - v) < 3.7 && [-9, 8, 39, 55, -41].some((b) => abs(z - b) < 4.2)) ||
    (abs(abs(x) - 13) < 3.8 && (abs(z + 51) < 4.2 || abs(z - 48) < 4.2))
  )
    return
  trees.push([x, z])
  block(x, z, palm ? 0.43 : 0.92, palm ? 0.43 : 0.92)
  const index = trees.length
  const model = fire
    ? 'flamboyan_plaza_florido'
    : palm
      ? h < 5.2
        ? 'palma_caribena_joven'
        : index % 3
          ? 'palma_caribena_alta'
          : 'palma_caribena_inclinada'
      : index % 2
        ? 'flamboyan_verde_sombra'
        : 'flamboyan_copa_abierta'
  const g = geometry(model)
  if (!g.boundingBox) g.computeBoundingBox()
  place(model, x, z, 0, index * 2.4, fire ? 0.91 : (h * 1.08) / g.boundingBox.max.y)
  for (let i = 0; i < 10; i++) plant(x + R(-1, 1), z + R(-1, 1), R(0.5, 1.2))
}
tree(-3.3, -2, 5.8, false, true)
for (let x of [-1, 1]) {
  for (let z of [-23, -13, -4, 5, 15.8, 26.6]) tree(x * (z > 25 ? 7 : z > 15 ? 8.94 : 8.65), z, R(5, 8))
  for (let z of [-18, -9, 0, 8, 16]) tree(x * 18.9, z, R(4, 7), rand() < 0.5)
}
for (let i = 0; i < 345; i++) {
  let x = R(-82, 82),
    z = R(-74, 76)
  if (
    (abs(x) > 66 ||
      abs(z) > 61 ||
      ((abs(x) > 29 || z < -28 || z > 30) &&
        abs(x) > 6 &&
        abs(z) > 6 &&
        abs(abs(x) - 43) > 7 &&
        abs(abs(z) - 47) > 6)) &&
    abs(z - 21) > 4.6
  )
    tree(x, z, R(4, 10), rand() < 0.48)
}
for (let i = 0; i < 640; i++) {
  let x = R(-33, 33),
    z = pick([R(16, 17), R(25, 26.5), R(-31, 16)])
  if (
    abs(x) > 2 &&
    (z > 16 || abs(x) > 27 || z < -26 || (abs(x % 10) > 2.8 && abs(x % 10) < 7.2 && abs(z) > 3))
  )
    plant(x, z, R(0.3, 1.65), rand() < 0.12)
}
for (let z of [14, 9, -10]) {
  for (let j = -14; j <= 14; j++) {
    let x = j * 0.27,
      y = 4.12 + x * x * 0.055
    B(wood, x, y, z, 0.29, 0.026, 0.025, 0, 0, x * 0.11)
    if (j % 2 === 0)
      obj(
        cone,
        pick([0xffbd12, 0xf45c23, 0x008682, cream]),
        x,
        y - 0.21,
        z,
        0.205,
        0.43,
        0.037,
        0.08,
        0,
        pi + x * 0.1,
      )
  }
}

const sites = [
  [0, 0, SONIDOS[0].lugar, SONIDOS[0].resumen],
  [-10, 14, SONIDOS[1].lugar, SONIDOS[1].resumen],
  [10, 5, SONIDOS[2].lugar, SONIDOS[2].resumen],
  [-10, -6, SONIDOS[3].lugar, SONIDOS[3].resumen],
  [15, -10, SONIDOS[4].lugar, SONIDOS[4].resumen],
  [0, -21, SONIDOS[5].lugar, SONIDOS[5].resumen],
]
block(0, 0, 2, 2)
place('pozo_plaza_macondo', 0, 0)
for (let k of [-1, 1]) {
  place('banca_plaza_caribena', k * 4.76, 4.66, 0, (-k * pi) / 2)
  place('cerca_madera_caribena', k * 15, 15.21)
  place('piedras_cauce_sendero', k * 12, 16.32, -0.055, 0, 1.33)
}
for (let i = 0; i < 90; i++) O(0xf05a17, R(-6, 0), 0.04, R(-5, 2), 0.065, 0.018, 0.05)
for (let i = 1; i <= 5; i++) {
  let [x, z] = sites[i]
  origin(x, z)
  if (i == 1 || i == 4) {
    place('tendedero_caribeno', 0, 0)
    if (i === 1) place('lavadero_batea', 0.44, 1.15)
    block(x, z, 4, 0.28)
  } else if (i == 2) {
    for (let j = -3; j <= 3; j++) for (let k = 0; k < 2; k++) pot(j * 0.72, k * 0.75)
    block(x, z + 0.38, 5, 1.4)
  } else {
    place('mesa_oficio_caribena', 0, 0)
    place('taburete_costeno', -1.45, -0.38)
    if (i === 3) place('caja_cedro_oficio', 0.34, -0.22, 1.02, 0, 0.42)
    if (i === 5) {
      B(0x9efaff, 0, 1.48, 0, 1.23, 1, 1)
      for (let k of [-1, 1]) C(wood, k * 1.6, 1.56, 0, 0.07, 3.12)
      for (let j = -4; j <= 4; j++) B(j % 2 ? cream : red, j * 0.45, 3, 0, 0.45, 0.12, 2.95, 0.18)
    } else
      for (let j = -1; j <= 1; j++) {
        O(gold, j * 0.7, 1.09, 0, 0.22, 0.105, 0.11)
        obj(cone, gold, j * 0.7 + 0.21, 1.09, 0, 0.13, 0.22, 0.12, 0, 0, pi / 2)
      }
    block(x, z, 2.8, 1.3)
  }
  origin()
}

const outskirts = [
  [0, -47, AFUERAS[0].lugar, AFUERAS[0].resumen],
  [-43, 0, AFUERAS[1].lugar, AFUERAS[1].resumen],
  [43, 14, AFUERAS[2].lugar, AFUERAS[2].resumen],
  [0, 47, AFUERAS[3].lugar, AFUERAS[3].resumen],
]
for (let x of [-52, -34, 34, 52]) for (let z of [-9, 8, 39, 55, -41]) house(x, z, z > 0 ? pi : 0)
for (let x of [-13, 13]) for (let z of [-51, 48]) house(x, z, z > 0 ? pi : 0)
for (let x of [-43, 43, 0])
  for (let z of [-56, -39, 32, 54]) for (let k of [-1, 1]) tree(x + 5 * k, z, R(5, 8))
for (let i = 0; i < 7; i++) {
  for (let k of [-1, 1]) tree(k * (26 + i * 4.5), -24, R(4, 6), i % 3 == 0)
}
place('campanario_macondo', 0, -52)
block(0, -52, 4.6, 4.6)
for (let i = 0; i < 3; i++) {
  const x = -48 + i * 5
  block(x, -4, 3, 3)
  place('horno_alfarero', x, -4)
}
for (let i = -6; i <= 6; i++) place('tinaja_barro', -43 + i * 0.83, 2, 0, i * 0.77)
block(-43, 2, 11, 0.8)
for (let k of [-1, 1]) {
  let x = 43 + k * 4
  place('canoa_ribera', x, 21, -0.28, 0.44)
  C(wood, x - 1, 0.59, 16, 0.124, 1.47)
  place('cesto_palma_frutas', x - 1, 15)
  for (let i = -1; i <= 1; i++) {
    let u = k * 4.6,
      z = 47 + i * 5.8
    block(u, z, 2.5, 4.6)
    place('puesto_mercado_caribeno', u, z, 0, k > 0 ? pi : 0)
  }
}
for (let i = 0; i < 16600; i++) {
  let x = R(-67, 67),
    z = R(-62, 62),
    u = abs(x),
    v = abs(z)
  if (i < 2950) {
    x = R(-66, 66)
    z = pick([16.58, 25.41]) + R(-0.47, 0.47)
  }
  if (
    bridges.some((b) => abs(x - b) < 2.1) ||
    abs(z - 21) < 3.93 ||
    abs(z) < 2.4 ||
    abs(abs(z) - 47) < 2.32
  )
    continue
  if (
    z < 16 &&
    z > -27 &&
    u < 29 &&
    (abs(x - Math.round(x / 10) * 10) < 2.24 || abs(z - Math.round(z / 10) * 10) < 2.14)
  )
    continue
  let s = R(0.53, 1.53)
  obj(tuft, pick([0x89a22b, 0x7e8927, 0xb0a843, 0x586c1c, 0x486125]), x, 0, z, s, s, s, 0, x)
}

let visits = new Set()
try {
  visits = new Set(JSON.parse(localStorage.getItem('macondo-visits') || '[]'))
} catch {}
const encounters = [...sites, ...outskirts]
const player = inhabitant(scene, 'viajero', 0, 23.8),
  p = player.root.position,
  npcs = []
const reparto = [
  'elena',
  'ines',
  'saul',
  'tomasa',
  'jacinta',
  'remero',
  'alfarera',
  'remero',
  'alfarera',
]
for (let [x, z] of encounters.slice(1))
  npcs.push(
    inhabitant(scene, reparto[npcs.length], x - 1.35, z + 1.46, 1 + ((npcs.length % 4) - 2) * 0.025),
  )
for (let [x, z] of houses.slice(0, 12))
  npcs.push(
    inhabitant(scene, reparto[npcs.length % 7], x - 1.94, z + 3.35, 0.925 + (npcs.length % 4) * 0.033),
  )

// Shared GPU shader uniforms for wind sway, time, focus occlusion, lantern glow
const uTime = { value: 0 }
const uLanternGlow = { value: 0.7 }
const focus = { value: new T.Vector3() }

buildSpatialInstancedBatches(batches, scene, (g) => {
  let kind = [box, stucco, soil, pebble, trunk, roofGeo].indexOf(g)
  const material = mat.clone()
  if (g.hasAttribute('color')) {
    kind = 6
    material.vertexColors = true
  }
  const isWindMesh = g === tuft || g === cone
  const shaderKey = kind + (isWindMesh ? '-wind' : '')
  material.customProgramCacheKey = () => shaderKey
  material.onBeforeCompile = (shader) => shade(shader, kind, g === tuft ? 1 : g === cone ? 2 : 0)
  return {
    material,
    castShadow: g !== tuft && !g.name.startsWith('canto_'),
    receiveShadow: true,
    isTuft: g === tuft,
    isCone: g === cone,
    isBall: g === ball,
  }
}, { tileSize: 26 })
batches.clear()

function shade(shader, kind, windMode = 0) {
  const texIdx = kind === 6 ? 0 : max(0, kind)
  shader.uniforms.tex = { value: surface[texIdx] }
  shader.uniforms.texNrm = { value: surfaceNrm[texIdx] }
  shader.uniforms.texRgh = { value: surfaceRgh[texIdx] }
  shader.uniforms.useNrm = { value: hasPbrNrm[texIdx] ? 1.0 : 0.0 }
  shader.uniforms.useRgh = { value: hasPbrRgh[texIdx] ? 1.0 : 0.0 }
  if (kind === 6) {
    shader.uniforms.tiles = { value: surface[5] }
    shader.uniforms.tilesRgh = { value: surfaceRgh[5] }
    shader.uniforms.wall = { value: surface[1] }
    shader.uniforms.wallNrm = { value: surfaceNrm[1] }
    shader.uniforms.wallRgh = { value: surfaceRgh[1] }
  }
  shader.uniforms.dirt = { value: surface[3] }
  shader.uniforms.dirtRgh = { value: surfaceRgh[3] }
  shader.uniforms.uTime = uTime
  shader.uniforms.uLanternGlow = uLanternGlow
  shader.uniforms.focus = focus

  const windHeader =
    'uniform float uTime; varying vec3 wp; varying vec2 st;\n' +
    (kind === 6 ? 'attribute float materialKind; varying float category;\n' : '')

  const windCode =
    kind === 6
      ? `
        category = materialKind;
        vec3 w0 = (instanceMatrix * vec4(transformed, 1.0)).xyz;
        if (materialKind > 6.5 && materialKind < 7.5) {
          float swayH = clamp((transformed.y - 0.15) * 0.28, 0.0, 1.35);
          float phase = uTime * 1.85 + w0.x * 0.42 + w0.z * 0.37;
          transformed.x += sin(phase) * 0.075 * swayH;
          transformed.z += cos(phase * 0.83 + 1.2) * 0.055 * swayH;
        }
      `
      : windMode === 1
        ? `
          vec3 w0 = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          float sway = clamp(transformed.y * 2.8, 0.0, 1.0);
          float phase = uTime * 2.3 + w0.x * 0.55 + w0.z * 0.48;
          transformed.x += sin(phase) * 0.055 * sway;
          transformed.z += cos(phase * 0.9) * 0.038 * sway;
        `
        : windMode === 2
          ? `
            vec3 w0 = (instanceMatrix * vec4(transformed, 1.0)).xyz;
            if (w0.y > 2.5) {
              float phase = uTime * 3.1 + w0.x * 1.1 + w0.z * 0.6;
              transformed.z += sin(phase) * 0.14 * clamp(0.5 - transformed.y, 0.0, 1.0);
            } else {
              float sway = clamp(transformed.y + 0.5, 0.0, 1.0);
              transformed.x += sin(uTime * 1.9 + w0.x * 0.6 + w0.z * 0.5) * 0.045 * sway;
            }
          `
          : ''

  shader.vertexShader =
    windHeader +
    shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + windCode)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        wp = (instanceMatrix * vec4(transformed, 1.0)).xyz;
        st = uv;`,
      )

  shader.fragmentShader =
    'uniform sampler2D tex, texNrm, texRgh, dirt, dirtRgh; uniform float useNrm, useRgh, uLanternGlow; uniform vec3 focus; varying vec3 wp; varying vec2 st;\n' +
    (kind === 6 ? 'uniform sampler2D tiles, tilesRgh, wall, wallNrm, wallRgh; varying float category;\n' : '') +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec3 N = abs((vec4(normalize(vNormal), 0.) * viewMatrix).xyz);
        vec2 coord = N.y > .6 ? wp.xz : vec2(N.x > .6 ? wp.z : wp.x, wp.y);
        vec3 albedo = texture2D(tex, coord * .46).rgb;
        ${
          kind === 6
            ? `
          if (category > .5 && category < 1.5) diffuseColor.rgb *= .32 + texture2D(tiles, wp.xz * vec2(.29, .32)).r * 1.14;
          else if (category > 1.5 && category < 2.5) diffuseColor.rgb *= (.58 + texture2D(wall, coord * .37).r * .74) * (.70 + .30 * smoothstep(.0, 1., wp.y));
          else if (category > 2.5 && category < 3.5) diffuseColor.rgb *= .52 + albedo.r * 1.50;
          else if (category > 5.5 && category < 6.5) diffuseColor.rgb *= 1.08;
          else if (category < .5 && wp.y < 1.1 && wp.z > 15.5 && wp.z < 26.5) diffuseColor.rgb *= .82 + texture2D(wall, coord * .62).r * .30;
        `
            : ''
        }
        #if TYPE==2
        vec2 pt = wp.xz;
        float gap = min(abs(pt.x), abs(abs(pt.x) - 43.));
        if (pt.y < 16. && pt.y > -27. && abs(pt.x) < 29.) gap = min(gap, min(abs(mod(pt.x + 5., 10.) - 5.), abs(mod(pt.y + 5., 10.) - 5.)));
        if (pt.y < 17. || pt.y > 26.) gap = min(gap, min(abs(pt.y), abs(abs(pt.y) - 47.)));
        vec3 a = texture2D(tex, coord * .135).rgb;
        vec3 b = texture2D(dirt, coord * .22).rgb;
        float path = smoothstep(1.35, 3.5, gap + 1.6 * (a.x - .48));
        diffuseColor.rgb = mix(vec3(.75, .51, .27) * pow(b + .40, vec3(1.72)), a * a * vec3(.66, .98, .48), path) * (.72 + texture2D(tex, coord * .03).r * .50);
        #elif TYPE==5
        diffuseColor.rgb *= pow(texture2D(tex, st * vec2(2., 1.)).rgb, vec3(1.56));
        #elif TYPE==4
        diffuseColor.rgb *= pow(texture2D(tex, st * vec2(.7, 2.)).rgb * 2.55, vec3(2.));
        #elif TYPE==3
        diffuseColor.rgb *= .48 + texture2D(dirt, coord * .51).r * 1.5;
        #elif TYPE==1
        diffuseColor.rgb *= pow(albedo * 1.52, vec3(1.7)) * (.46 + .54 * smoothstep(.0, 1.55, wp.y));
        #elif TYPE==0
        diffuseColor.rgb *= pow(vec3(.38) + albedo.rrr * 1.71, vec3(2.3));
        #endif
        `.replaceAll('TYPE', String(kind)),
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        ${
          kind === 6
            ? `
          if (category > 5.5 && category < 6.5) roughnessFactor = 0.25;
          else if (category > 0.5 && category < 1.5) roughnessFactor = mix(0.62, texture2D(tilesRgh, wp.xz * vec2(0.29, 0.32)).r, useRgh);
          else if (category > 1.5 && category < 2.5) roughnessFactor = mix(0.88, texture2D(wallRgh, coord * 0.37).r, useRgh);
          else if (category > 2.5 && category < 3.5) roughnessFactor = mix(0.66, texture2D(texRgh, coord * 0.46).r, useRgh);
          else if (category > 6.5 && category < 7.5) roughnessFactor = 0.72;
          else if (category < 0.5 && wp.y < 1.1 && wp.z > 15.5 && wp.z < 26.5) roughnessFactor = 0.88;
          else roughnessFactor = 0.80;
        `
            : `
          float baseRgh = ${kind === 2 ? '0.92' : kind === 5 ? '0.62' : kind === 0 ? '0.66' : kind === 3 ? '0.58' : '0.86'};
          float sampledRgh = texture2D(texRgh, coord * 0.38).r;
          roughnessFactor = mix(baseRgh, clamp(sampledRgh, 0.35, 0.98), useRgh * 0.85);
        `
        }`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        ${kind === 6 ? 'if (category > 5.5 && category < 6.5) metalnessFactor = 0.84;' : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if (useNrm > 0.5) {
          vec3 nMap = texture2D(${kind === 6 ? 'wallNrm' : 'texNrm'}, coord * 0.42).rgb * 2.0 - 1.0;
          normal = normalize(normal + vec3(nMap.x, nMap.y, 0.0) * ${kind === 2 ? '0.16' : '0.24'});
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        ${
          kind === 6
            ? 'if (category > 7.5) totalEmissiveRadiance += vec3(1.25, 0.78, 0.24) * uLanternGlow;'
            : ''
        }`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        vec3 ray = normalize(focus);
        float along = dot(-vViewPosition, ray);
        float distToActor = length(-vViewPosition - along * ray);
        float edge = smoothstep(0.72, 1.8, distToActor);
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        if ((vec4(-vViewPosition, 0.) * viewMatrix).y + cameraPosition.y > 1.12 && along < length(focus) - .31 && grain > edge) discard;`,
      )
}

// Yellow magical butterflies
let wings = [],
  drops = []
for (let j = 0; j < 66; j++) {
  group = new T.Group()
  scene.add(group)
  for (let k of [-1, 1]) {
    O(0xffc300, k * 0.09, 0, 0, 0.091, 0.022, 0.133)
    O(0xffa000, k * 0.065, 0, 0.112, 0.06, 0.018, 0.072)
  }
  wings.push(group)
  group = null
}

const contact = new T.Mesh(
  new T.PlaneGeometry(1.22, 0.84),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 st;void main(){gl_FragColor=vec4(.06,.024,.01,.62*(1.-smoothstep(.0,.5,length(st-.5))));}',
  }),
)
contact.rotation.x = -pi / 2
scene.add(contact)

const rain = new T.InstancedMesh(
  new T.SphereGeometry(0.036, 4, 3),
  new T.MeshBasicMaterial({ color: 0xfff6cc }),
  650,
)
scene.add(rain)
for (let i = 0; i < 650; i++) drops.push([R(-17, 17), R(0, 12), R(-17, 17)])

// Ending-specific atmospheric particles (fireflies for 'rio', rising rose-gold blossoms for 'memoria')
const endingMotes = new T.InstancedMesh(
  new T.OctahedronGeometry(0.085, 0),
  new T.MeshBasicMaterial({ color: 0xffd27a }),
  120,
)
endingMotes.visible = false
scene.add(endingMotes)

// --- Signature Mechanic: "Llamar la memoria" (Crisp translucent concentric molten-gold acoustic ripples) ---
const memoryRingMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  uniforms: {
    uProgress: { value: 1.0 },
    uColor: { value: new T.Color(0xffb82e) },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float uProgress; uniform vec3 uColor; varying vec2 vUv;
    void main() {
      vec2 d = vUv * 2.0 - 1.0;
      float r = length(d);
      if (r > 1.0) discard;
      float ang = atan(d.y, d.x);
      float outerCrest = exp(-pow((r - uProgress) * 34.0, 2.0));
      float outerHalo = exp(-pow((r - uProgress) * 14.0, 2.0)) * 0.28;
      float innerCrest = exp(-pow((r - uProgress * 0.68) * 42.0, 2.0)) * 0.56 * smoothstep(0.06, 0.14, uProgress);
      float whisperCrest = exp(-pow((r - uProgress * 0.42) * 52.0, 2.0)) * 0.28 * smoothstep(0.10, 0.20, uProgress);
      float filigree = 0.86 + 0.14 * sin(ang * 18.0 + uProgress * 10.0);
      float fade = (1.0 - smoothstep(0.70, 1.0, uProgress)) * smoothstep(0.0, 0.04, uProgress);
      float ring = (outerCrest + outerHalo + innerCrest + whisperCrest) * filigree * fade;
      if (ring < 0.015) discard;
      vec3 deepAmber = vec3(0.86, 0.48, 0.06);
      vec3 moltenGold = vec3(1.02, 0.76, 0.20);
      vec3 col = mix(deepAmber, moltenGold, clamp(outerCrest * 0.85 + innerCrest * 0.6, 0.0, 1.0));
      gl_FragColor = vec4(col, clamp(ring * 0.62, 0.0, 0.64));
    }`,
})
const memoryRing = new T.Mesh(new T.PlaneGeometry(54, 54), memoryRingMat)
memoryRing.rotation.x = -pi / 2
memoryRing.position.y = 0.11
memoryRing.visible = false
scene.add(memoryRing)

const memorySparkCount = 32
const memorySparks = new T.InstancedMesh(
  new T.OctahedronGeometry(0.068, 0),
  new T.MeshBasicMaterial({ color: 0xf5b82e }),
  memorySparkCount,
)
memorySparks.visible = false
memorySparks.frustumCulled = false
scene.add(memorySparks)

let memoryWaveAge = 99
let memoryPulseCount = 0

// Living Macondo World (5 animated artisans, 14 strolling townsfolk, herons, leaping fish, chairs, vanes)
const livingWorld = createLivingWorld({
  scene,
  npcs,
  sites,
  houses,
  hasModel,
  prop,
  geometry,
  inhabitant,
  walls,
})

let save = 'macondo-agua-1',
  found = new Set(),
  done = false,
  yaw = 0,
  zoom = 1,
  keys = {},
  near = -1,
  menu = '',
  msgUntil = 0,
  walk = 0,
  sound = true,
  ac,
  step = 0
let mode = 'cover',
  stage = 0,
  ending = '',
  manual = null,
  challenge = null,
  practice = false,
  practiceStage = 0,
  routeTarget = null
let totals = [],
  lastSave = 0,
  started = false,
  returning = null,
  assist = false,
  storage = true,
  required = false
let revisitCounts = [0, 0, 0, 0, 0, 0]
let neighborChatCount = 0
let visionUntil = 0

const progressKey = 'macondo-campana-2'
try {
  const data = JSON.parse(localStorage[save] || '{}')
  found = new Set(data.f || [])
  done = !!data.d
  const state = JSON.parse(localStorage[progressKey] || '{}')
  stage = state.stage || 0
  ending = state.ending || ''
  totals = state.totals || []
  manual =
    Number.isInteger(state.manual) && state.manual >= 0 && state.manual <= 12 ? state.manual : null
  returning = state.p
  started = !!returning || found.size > 0 || visits.size > 0
  assist = !!state.assist
  sound = state.sound !== false
} catch {
  storage = false
}

function persist() {
  if (activeChapter?.active) return
  const pos = magic.position
  try {
    localStorage[save] = JSON.stringify({ f: [...found], d: done })
    localStorage[progressKey] = JSON.stringify({
      stage,
      ending,
      totals,
      manual,
      p: [pos.x, pos.z, yaw],
      assist,
      sound,
    })
    localStorage['macondo-visits'] = JSON.stringify([...visits])
  } catch {
    storage = false
  }
}

// Spatial Web Audio, MusicGen soundtrack crossfader & Caribbean foley engine
const audio = createAudio({ audioMap: audioAssets, enabled: sound })
let lastAudioMode = ''
function syncAudioMode() {
  if (activeChapter?.active) return
  const next =
    mode === 'cover'
      ? 'cover'
      : mode === 'river'
        ? 'river'
        : mode === 'court'
          ? 'court'
          : magic.active
            ? 'indoor'
            : ending
              ? 'ending'
              : 'village'
  if (next !== lastAudioMode) {
    lastAudioMode = next
    audio.setMode(next)
  }
}

function tone(freq, dur = 0.65, delay = 0, volume = 0.062) {
  audio.tone(freq, dur, delay, volume)
}

function wake() {
  audio.wake()
  syncAudioMode()
}

const sfx = {
  tone,
  uiClick: () => audio.uiClick(),
  pageTurn: () => audio.pageTurn(),
  solveFanfare: () => audio.solveFanfare(),
  bellChime: (pitch = 587) => audio.bellChime(pitch),
  memoryPulse: () => audio.memoryPulse(),
  footstep: (surf) => audio.footstep(surf),
  paddle: () => audio.paddle(),
  splash: () => audio.splash(),
  gate: () => {
    audio.tone(587, 0.45, 0, 0.048)
    audio.tone(880, 0.65, 0.09, 0.04)
  },
  hit: () => {
    audio.splash()
    audio.tone(118, 0.35, 0, 0.065)
  },
}

let notes = [196, 294, 330, 392, 440, 587]
function say(s, duration = 5500) {
  $('#text').textContent = s
  msgUntil = performance.now() + duration
}

function showVision(index, label) {
  const el = $('#vision')
  const rec = RECUERDOS[index]
  if (!el || !rec) return
  const src = art[rec.arte]
  el.innerHTML =
    (src ? '<img src="' + src + '" alt="">' : '') +
    '<div class="vision-copy"><span class="eyebrow">Recuerdo ' +
    (index + 1) +
    ' de 4</span><strong>' +
    (rec.etiqueta || label) +
    '</strong><p>' +
    rec.fragmento +
    '</p></div>'
  el.hidden = false
  visionUntil = performance.now() + 4400
  sfx.bellChime(523 + index * 66)
}

function storyArtHTML(key, caption = '', isEnding = false) {
  const src = key && art[key]
  if (!src) return ''
  return (
    '<figure class="story-art' +
    (isEnding ? ' ending' : '') +
    '"><img src="' +
    src +
    '" alt="">' +
    (caption ? '<figcaption>' + caption + '</figcaption>' : '') +
    '</figure>'
  )
}

const worldKeys = 'WASD  Caminar　·　E  Interactuar　·　Espacio  Memoria　·　J  Cuaderno'
const magic = enchant({
  scene,
  cam,
  player,
  contact,
  houses,
  texture: surface[0],
  getTexture,
  envMap,
  audio: sfx,
  say,
  tone,
  sky,
  sun,
  ui: (inside, name) => {
    keys = {}
    msgUntil = 0
    near = -1
    lift = 0
    document.body.classList.toggle('indoor', inside)
    $('#exit').hidden = !inside
    $('header small').textContent = inside ? name : 'El oficio del agua'
    $('aside').textContent = inside ? 'WASD  Caminar　·　E  Interactuar　·　Esc  Salir' : worldKeys
    if (!inside && manual >= 10) manual = null
  },
})

const path = guide(scene, walls)
const channel = river({
  cam,
  player,
  leaf,
  texture: surface[0],
  noise: surface[1],
  getTexture,
  envMap,
  onPaddle: () => sfx.paddle(),
  onGate: () => sfx.gate(),
  onHit: () => sfx.hit(),
  notify: (s) => say(s, 1040),
  tone,
  stop: result,
})

const houseNames = ['Casa del río', 'Casa de las horas', 'Casa de la primavera']
const benefits = [
  'Los arcos atraen tu canoa desde más lejos.',
  'Puedes frenar con más fuerza.',
  'La canoa resiste un golpe adicional.',
]
const rewards = AFUERAS.map((a) => a.recompensa)

const stamps = () => [0, 1, 2].filter((i) => magic.completed(i)).length
const ready = () => found.size === 5 && stamps() > 0

function checkpoint() {
  return ending
    ? 'Epílogo'
    : stage === 3
      ? 'Acto III  ·  La decisión'
      : ready()
        ? 'Acto II  ·  La ciénaga'
        : 'Acto I  ·  Los nombres'
}
function objective() {
  if (ending) return 'Explora Macondo'
  if (stage === 3) return 'Abre el cauce del pozo'
  if (found.size < 5) return 'Recupera los cinco sonidos'
  if (!stamps()) return 'Resuelve un encanto en una casa'
  return 'Embárcate en la orilla oriental'
}
function target(i) {
  const pos = magic.position
  if (i < 10) return encounters[i].slice(0, 3)
  let closest = null,
    d = Infinity
  houses.forEach(([x, z], j) => {
    if (j % 3 !== i - 10) return
    for (let k of [-1, 1]) {
      let b = z + k * 2.8,
        dist = Math.hypot(x - pos.x, b - pos.z)
      if (dist < d) {
        closest = [x, b, houseNames[i - 10], 1.24]
        d = dist
      }
    }
  })
  return closest
}
function choose() {
  if (manual != null) return target(manual)
  if (ending) return null
  if (stage === 3) return target(0)
  if (ready()) return target(8)
  let pos = magic.position
  let possible = found.size < 5 ? [1, 2, 3, 4, 5].filter((i) => !found.has(i)) : [10, 11, 12]
  const dist = ([x, z]) => Math.hypot(x - pos.x, z - pos.z)
  return possible.map(target).sort((a, b) => dist(a) - dist(b))[0]
}

const calm = matchMedia('(prefers-reduced-motion: reduce)')
let opener = null,
  redraw = true

function modal(id = '', lock = false) {
  redraw = true
  if (id) postcardMode?.leave?.()
  if (!menu && id) opener = document.activeElement
  $('#hud').inert = !!id
  $('#cover').inert = !!id
  $('#panel').dataset.view = id
  if (id) {
    queueMicrotask(() => {
      if (id !== menu) return
      const heading = $('#' + id + ' h2')
      if (!heading) return
      if (id !== 'reparto') {
        $('#panel-title')?.removeAttribute('id')
        heading.id = 'panel-title'
      }
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    })
  } else if (opener) {
    const el = opener
    queueMicrotask(() => {
      if (!menu) el.focus({ preventScroll: true })
    })
    opener = null
  }
  if (menu === 'reparto') {
    $('#reparto').hidden = true
    $('#hud').hidden = false
  }
  menu = id
  required = lock
  keys = {}
  drag = null
  challenge?.dispose?.()
  challenge = null
  $('#panel').hidden = !menu
  $('#close').hidden = lock
  for (let q of ['map', 'help', 'journal', 'story', 'trial', 'chronicle', 'album']) {
    const el = $('#' + q)
    if (el) el.hidden = q !== id
  }
  $('#panel').scrollTop = 0
  if (menu) {
    msgUntil = 0
    $('#action').hidden = true
    $('#text').hidden = true
    const v = $('#vision')
    if (v) v.hidden = true
  }
  if (id === 'map') drawMap()
}
function panel(id) {
  if (!required) modal(menu === id ? '' : id)
}
function button(area, label, onclick, primary = false) {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = onclick
  if (primary) b.className = 'primary'
  area.append(b)
  return b
}
function story(tag, title, body, actions, lock = false) {
  modal('story', lock)
  const a = $('#story')
  a.innerHTML =
    '<h2>' + title + '</h2><div class="eyebrow">' + tag + '</div>' + body + '<div class="choices"></div>'
  actions.forEach(([label, cb], i) => button(a.lastElementChild, label, cb, !i))
}

let court,
  stepDelay = 0
function patio() {
  story(
    'Acto III  ·  Al fondo del pozo',
    'El patio de las mareas',
    VECINOS.pozo.patioIntro,
    [
      [
        'Bajar al pozo',
        () => {
          court ??= courtyard({
            player,
            texture: surface[0],
            noise: surface[1],
            getTexture,
            envMap,
            tone,
            onMemory: showVision,
            onTide: () => sfx.bellChime(440),
            finish: () => {
              const v = $('#vision')
              if (v) v.hidden = true
              resume()
              promise()
            },
          })
          court.reset()
          mode = 'court'
          document.body.classList.add('paving')
          modal()
          stepDelay = 0
          $('#mapBtn').hidden = $('#book').hidden = true
          $('header small').textContent = 'El patio de las mareas'
          $('aside').textContent = 'Flechas  Caminar　·　E  Marea'
          $('#arrow').hidden = true
        },
      ],
      ['Volver', () => modal()],
    ],
  )
}
function stepCourt(k) {
  let dir = {
    w: [0, -1],
    arrowup: [0, -1],
    s: [0, 1],
    arrowdown: [0, 1],
    d: [1, 0],
    arrowright: [1, 0],
    a: [-1, 0],
    arrowleft: [-1, 0],
  }[k]
  if (dir) {
    court.input(...dir)
    stepDelay = 0.28
  }
}

function trialAt(id) {
  modal('trial')
  challenge = trial({
    id,
    area: $('#trial'),
    tone,
    art,
    sfx,
    won() {
      found.add(id)
      manual = null
      persist()
      const sInfo = SONIDOS[id]
      const artHtml = sInfo ? storyArtHTML(sInfo.arte, sInfo.estampa) : ''
      const prose = sInfo?.victoria?.length
        ? sInfo.victoria.map((pText) => '<p>' + pText + '</p>').join('')
        : '<p>' + sites[id][3] + '</p>'
      story(
        'Sonido ' + found.size + ' de 5',
        sites[id][2],
        artHtml + prose + '<p><b>' + objective() + '</b></p>',
        [
          ['Seguir', () => modal()],
          ['Cuaderno', journal],
        ],
      )
    },
  })
  if (id > 0 && id <= 5) {
    portraits ??= gallery(gl, { ensureChapterModels })
    $('#trial').prepend(portraits.cameo(id))
  }
}

function promise() {
  let actions = [
    ['Hacer llover', () => complete('lluvia')],
    ['Soltar el río', () => complete('rio')],
  ]
  const extra = stamps() === 3 && visits.size === 4
  if (extra) actions.push(['Sembrar las voces', () => complete('memoria')])
  story(
    'Acto III  ·  El pozo',
    '¿Quién guarda los nombres?',
    VECINOS.pozo.eleccionBase + (extra ? VECINOS.pozo.eleccionExtra : VECINOS.pozo.eleccionPista),
    actions,
  )
}

function complete(choice) {
  ending = choice
  done = choice === 'lluvia'
  manual = null
  persist()
  chronicle.markCompleted('cap-01-aldea-del-agua', choice)
  for (let i = 0; i < 11; i++) tone(notes[i > 5 ? 10 - i : i], 2, i * 0.24)
  finale()
}

function finale() {
  const fin = FINALES[ending]
  const title = fin.titulo
  const artHtml = storyArtHTML(fin.arte, fin.epigrafe, true)
  const paragraphs = fin.parrafos.map((pText) => '<p>' + pText + '</p>').join('')
  const nextEp = getNextEpoch('cap-01-aldea-del-agua')
  const actions = [['Seguir explorando', () => modal()]]
  if (nextEp) {
    actions.push(['Continuar a ' + nextEp.era + ' →', () => enterChapter(nextEp.slug)])
  }
  actions.push(['Portada', cover])
  story(
    'Fin  ·  El oficio del agua',
    title,
    artHtml +
      paragraphs +
      '<p><b>' +
      totals.reduce((n, v) => n + v, 0) +
      ' / 24 luces</b> en la travesía　·　' +
      stamps() +
      ' / 3 encantos　·　' +
      visits.size +
      ' / 4 relatos</p><p>Vuelve al pozo para elegir otro destino.</p>',
    actions,
  )
}

async function enterChapter(slug) {
  if (!slug) return
  postcardMode?.leave?.()
  if (activeChapter?.active && activeChapter.slug === slug && mode === 'village') {
    modal()
    return
  }
  const chMeta = CHRONICLE_CHAPTERS.find((c) => c.slug === slug) || CHRONICLE_CHAPTERS[0]
  if (slug === 'cap-01-aldea-del-agua') {
    if (activeChapter?.active) {
      activeChapter.leave?.()
      activeChapter = null
    }
    chronicle.setCurrent(slug)
    lastAudioMode = ''
    syncAudioMode()
    if (!free(p.x, p.z)) {
      if (
        returning &&
        Number.isFinite(returning[0]) &&
        Number.isFinite(returning[1]) &&
        free(returning[0], returning[1])
      ) {
        p.set(returning[0], 0, returning[1])
        yaw = returning[2] || 0
      } else {
        p.set(0, 0, 23.8)
        yaw = 0
      }
      player.root.rotation.y = yaw
    }
    resume()
    epochCurtain.play({ era: chMeta.era, title: chMeta.title, subtitle: chMeta.subtitle }).catch(() => {})
    return
  }
  const mod = getChapterModule(slug)
  if (!mod || typeof mod.enter !== 'function') {
    chronicle.setCurrent('cap-01-aldea-del-agua')
    resume()
    return
  }
  await epochCurtain.play({
    era: chMeta.era,
    title: chMeta.title,
    subtitle: chMeta.subtitle,
    onMidpoint: async () => {
      if (activeChapter?.active && activeChapter.slug !== slug) {
        activeChapter.leave?.()
        activeChapter = null
      }
      if (magic.active) magic.leave()
      await ensureChapterModels(slug)
      activeChapter = mod
      chronicle.setCurrent(slug)
      modal()
      mod.enter()
    },
  })
}

function openChronicle() {
  if (required) return
  modal('chronicle')
  sfx.pageTurn()
  const box = $('#chronicle')
  const st = chronicle.getState()
  const activeSlug = activeChapter?.active ? activeChapter.slug : st.current
  const cap1Done = !!ending || !!(st.chapters['cap-01-aldea-del-agua'] && st.chapters['cap-01-aldea-del-agua'].completed)
  box.innerHTML =
    '<h2>Crónica de Macondo</h2>' +
    '<p class="chronicle-lead">Seis épocas acumulativas en homenaje al realismo mágico caribeño. Tu progreso en cada capítulo permanece guardado por separado.</p>' +
    '<div class="chronicle-grid">' +
    CHRONICLE_CHAPTERS.map((ch) => {
      const isCap1 = ch.slug === 'cap-01-aldea-del-agua'
      const completed = isCap1 ? cap1Done : !!(st.chapters[ch.slug] && st.chapters[ch.slug].completed)
      const isCurrent = activeSlug === ch.slug
      const badge = ch.available
        ? completed
          ? 'Completada'
          : isCurrent
            ? 'Época activa'
            : 'Jugable'
        : 'Próxima época'
      return (
        '<div class="epoch-card ' +
        (ch.available ? 'playable' : 'upcoming') +
        '" data-slug="' +
        ch.slug +
        '">' +
        '<div class="epoch-meta"><span class="epoch-era">' +
        ch.era +
        '</span><span class="epoch-badge">' +
        badge +
        '</span></div>' +
        '<h3>' +
        ch.title +
        '</h3>' +
        '<div class="epoch-sub">' +
        ch.subtitle +
        '</div>' +
        '<p>' +
        ch.summary +
        '</p>' +
        '<div class="epoch-motifs">' +
        ch.motifs.map((m) => '<span>' + m + '</span>').join('') +
        '</div>' +
        '<div class="epoch-actions"></div>' +
        '</div>'
      )
    }).join('') +
    '</div>'

  box.querySelectorAll('.epoch-card').forEach((card) => {
    const slug = card.dataset.slug
    const ch = CHRONICLE_CHAPTERS.find((c) => c.slug === slug)
    const actions = card.querySelector('.epoch-actions')
    if (ch && ch.available) {
      const isPlayingNow =
        mode === 'village' &&
        (activeChapter?.active ? activeChapter.slug === slug : slug === 'cap-01-aldea-del-agua')
      const chData = st.chapters[slug]
      const hasProgress =
        slug === 'cap-01-aldea-del-agua'
          ? started
          : Boolean(
              chData &&
                (chData.completed ||
                  chData.encanto ||
                  (Array.isArray(chData.trials) && chData.trials.length > 0)),
            )
      const label = isPlayingNow
        ? 'Seguir en esta época'
        : hasProgress
          ? 'Continuar época'
          : 'Jugar época'
      button(
        actions,
        label,
        () => {
          enterChapter(slug).catch((err) => {
            console.error('[chapter]', err)
            say('No se pudo abrir esta época. Intenta de nuevo.', 4000)
          })
        },
        true,
      )
    } else {
      const b = button(actions, 'En preparación', () => {}, false)
      b.disabled = true
    }
  })
}
const cronicaBtn = $('#cronica')
if (cronicaBtn) cronicaBtn.onclick = openChronicle

const album = createAlbumController({ art, modal, sfx, button })
const epochCurtain = createEpochCurtain()
let lastRenderScene = scene
const postcardMode = createPostcardMode({
  getCanvas: () => gl.domElement,
  getEpochMeta: () => {
    const slug = activeChapter?.active ? activeChapter.slug : chronicle.getState().current
    const ch = CHRONICLE_CHAPTERS.find((c) => c.slug === slug) || CHRONICLE_CHAPTERS[0]
    return { slug: ch.slug, era: ch.era, title: ch.title, subtitle: `${ch.era} · ${ch.title}` }
  },
  onCaptureRequest: (cb) => {
    post.render(lastRenderScene || scene, cam)
    cb(gl.domElement)
  },
  say,
  sfx,
})
const albumBtn = $('#albumBtn')
if (albumBtn) albumBtn.onclick = () => album.open()

const CHAPTER_CAST_EXTRAS = {
  [CAP2_SLUG]: CAP2_REPARTO.map((person) => [
    person.id,
    person.nombreCorto || person.nombre,
    person.lugar,
    person.epigrafe,
  ]),
  [CAP3_SLUG]: CAP3_REPARTO.map((person) => [
    person.id,
    person.nombreCorto || person.nombre,
    person.lugar,
    person.epigrafe,
  ]),
  [CAP4_SLUG]: CAP4_REPARTO.map((person) => [
    person.id,
    person.nombreCorto || person.nombre,
    person.lugar,
    person.epigrafe,
  ]),
  [CAP5_SLUG]: CAP5_REPARTO.map((person) => [
    person.id,
    person.nombre || person.nombreCorto,
    person.lugar,
    person.epigrafe,
  ]),
  [CAP6_SLUG]: CAP6_REPARTO.map((person) => [
    person.id,
    person.nombre || person.nombreCorto,
    person.lugar,
    person.epigrafe,
  ]),
}

let portraits
function castView() {
  portraits ??= gallery(gl, { ensureChapterModels })
  modal('reparto')
  $('#panel').hidden = true
  $('#hud').hidden = true
  $('#cover').hidden = true
  $('#cerrarReparto').textContent = mode === 'cover' ? 'Volver a la portada' : 'Volver al cuaderno'
  portraits.open(activeChapter?.active ? activeChapter.slug : null)
}
$('#rostros').onclick = castView
$('#cerrarReparto').onclick = () => {
  if (mode === 'cover') return cover()
  modal()
  journal()
}

function guideTo(i) {
  const next = manual === i ? null : i
  modal()
  if (magic.active) magic.leave()
  manual = next
}

let journalSection = 0
function journal() {
  if (mode !== 'village' || required) return
  if (menu === 'journal') return modal()
  if (activeChapter?.active && typeof activeChapter.renderJournal === 'function') {
    modal('journal')
    sfx.pageTurn()
    activeChapter.renderJournal($('#journal'))
    return
  }
  if (menu !== 'reparto' && manual !== null)
    journalSection = manual === 0 ? 3 : manual < 6 ? 0 : manual >= 10 ? 1 : 2
  modal('journal')
  sfx.pageTurn()
  const j = $('#journal')
  const unlockedStamps = ESTAMPAS.filter((e) => (e.tipo === 'sonido' ? found.has(e.id) : visits.has(e.id)))
  const hasAnyArt = ESTAMPAS.some((e) => art[e.arte])
  const stampsHTML = hasAnyArt
    ? '<div class="stamps"><div class="eyebrow">Estampas de la memoria · ' +
      unlockedStamps.length +
      ' / ' +
      ESTAMPAS.length +
      '</div><div class="stamps-grid">' +
      ESTAMPAS.map((e) => {
        const on = e.tipo === 'sonido' ? found.has(e.id) : visits.has(e.id)
        const src = art[e.arte]
        return (
          '<figure class="stamp ' +
          (on ? 'unlocked' : 'locked') +
          '">' +
          (src ? '<img src="' + src + '" alt="">' : '') +
          '<figcaption>' +
          (on ? e.titulo : 'Por descubrir') +
          '</figcaption></figure>'
        )
      }).join('') +
      '</div></div>'
    : ''

  j.innerHTML =
    '<h2>Cuaderno de viaje</h2><div class="spread"><div><div class="eyebrow">' +
    checkpoint() +
    '</div><p><strong class="objective">' +
    objective() +
    '.</strong>' +
    (ending
      ? 'Vuelve al pozo para cambiar el final.'
      : stage === 3
        ? 'Las luces del río esperan en la plaza.'
        : ready()
          ? 'Viaja al embarcadero. Cada tramo superado queda guardado.'
          : 'Tu madre ha olvidado tu nombre. Reúne cinco sonidos y resuelve un encanto para seguir la corriente en canoa.') +
    '</p><div class="links"></div>' +
    stampsHTML +
    '</div><div><div class="sections" role="group" aria-label="Secciones del cuaderno"></div><div id="destinations" aria-live="polite"></div></div></div>'

  const links = $('#journal .links'),
    choices = $('#journal .sections'),
    list = $('#destinations')
  button(links, 'Ver habitantes en 3D', castView)
  button(links, 'Ver mapa', () => modal('map'))
  button(links, 'Crónica de épocas', openChronicle)
  button(links, 'Álbum de Estampas', () => album.open())
  if (manual !== null)
    button(links, 'Volver a la guía automática', () => {
      manual = null
      modal()
    })
  const groups = [
    ['Sonidos', found.size, 5, [1, 2, 3, 4, 5]],
    ['Encantos', stamps(), 3, [10, 11, 12]],
    ['Afueras', visits.size, 4, [6, 7, 8, 9]],
    ['Ciénaga', stage, 3, [0]],
  ]
  groups.forEach(([label, n, total], index) => {
    const b = button(choices, label, () => select(index))
    b.innerHTML += '<b>' + n + ' / ' + total + '</b>'
    b.setAttribute('aria-controls', 'destinations')
  })
  function select(index) {
    journalSection = index
    Array.from(choices.children).forEach((b, k) => b.setAttribute('aria-pressed', k === index))
    list.replaceChildren()
    if (index === 3) {
      const detail = document.createElement('p')
      detail.innerHTML = reaches.map((a, i) => a + ' · ' + (totals[i] ?? '—') + ' / 8').join('<br>')
      list.append(detail)
    }
    for (const i of groups[index][3]) {
      const row = document.createElement('div')
      row.className = 'row'
      const name = target(i)[2],
        check =
          i === 0 ? !!ending : i < 6 ? found.has(i) : i < 10 ? visits.has(i) : magic.completed(i - 10)
      const text =
        i === 0 ? 'El destino de los nombres' : i >= 10 ? benefits[i - 10] : i >= 6 ? rewards[i - 6] : ''
      row.innerHTML =
        '<span class="' +
        (check ? 'checked' : '') +
        '">' +
        (check ? '✓ ' : '') +
        name +
        (text ? '<span class="note">' + text + '</span>' : '') +
        '</span>'
      const b = button(row, manual === i ? 'Quitar' : 'Guiarme', () => guideTo(i))
      b.setAttribute('aria-label', b.textContent + ' · ' + name)
      if (manual === i) b.className = 'active'
      list.append(row)
    }
  }
  select(journalSection)
}

function perks() {
  return {
    warn: visits.has(6),
    wide: magic.completed(0),
    slow: magic.completed(1),
    hp: 3 + Number(magic.completed(2)) + Number(visits.has(7)) + (assist ? 3 : 0),
    need: assist ? 2 : 5 - Number(visits.has(9)),
  }
}

function riverInfo(training) {
  practice = training
  practiceStage = 0
  const b = perks()
  story(
    training ? 'Práctica libre' : 'Acto II  ·  Tramo ' + (stage + 1) + ' de 3',
    reaches[training ? 0 : stage],
    '<p>El río lleva los nombres a la ciénaga. Pasa bajo <b>' +
      b.need +
      ' de los 8 arcos dorados</b> antes de terminar cada tramo. Esquiva las rocas rojas. Tienes ' +
      b.hp +
      ' puntos de resistencia.</p><p><b>A / D</b> para dirigir. <b>W</b> acelera y <b>S</b> frena. La corriente te lleva. Puedes usar las flechas.</p><p>' +
      (training
        ? 'La práctica no cambia la historia.'
        : 'Cada tramo ganado se guarda. La canoa se repara al empezar el siguiente.') +
      '</p>',
    [
      ['Zarpar', sail],
      [
        assist ? 'Usar reto normal' : 'Activar travesía fácil',
        () => {
          assist = !assist
          riverInfo(training)
        },
      ],
      [
        'Volver',
        () => {
          if (mode === 'cover') cover()
          else modal()
        },
      ],
    ],
    mode === 'cover',
  )
}

function sail() {
  mode = 'river'
  document.body.classList.add('rowing')
  modal()
  msgUntil = 0
  keys = {}
  $('#cover').hidden = true
  $('#hud').hidden = false
  $('#book').hidden = $('#mapBtn').hidden = true
  $('#exit').hidden = true
  $('#course').hidden = false
  const index = practice ? practiceStage : stage
  channel.prepare(index, perks())
  $('header small').textContent = practice ? 'Práctica libre' : 'La ciénaga'
  $('aside').textContent = 'A / D  Dirigir　·　S  Frenar　·　W  Acelerar'
  $('#chapter').textContent = index + 1 + ' / 3　' + reaches[index]
  $('#task').textContent = 'Cruza ' + perks().need + ' arcos'
  $('#arrow').hidden = true
  $('#action').hidden = true
  tone(392)
  tone(587, 1, 0.22)
}

function result({ win, count, hp, time }) {
  const i = practice ? practiceStage : stage
  if (win) {
    if (practice) practiceStage++
    else {
      totals[i] = count
      stage++
      manual = null
      persist()
    }
    sfx.solveFanfare()
  } else tone(110, 0.91)
  const last = win && i === 2,
    exit = practice ? cover : resume
  let acts = last
    ? [[practice ? 'Regresar a portada' : 'Volver al pueblo', exit]]
    : [
        [win ? 'Siguiente tramo' : 'Reintentar', sail],
        [practice ? 'Salir' : 'Volver al pueblo', exit],
      ]
  if (!win && !assist)
    acts.push([
      'Probar en fácil',
      () => {
        assist = true
        sail()
      },
    ])
  story(
    reaches[i],
    win
      ? last
        ? 'La orilla de los nombres'
        : 'Tramo superado'
      : hp <= 0
        ? 'La canoa hizo agua'
        : 'Faltaron luces',
    '<p>' +
      count +
      ' / 8 luces　·　' +
      time.toFixed(1) +
      ' s</p><p>' +
      (last
        ? practice
          ? 'Completaste los tres tramos de práctica.'
          : 'Una voz te llama desde el fondo del río. Lleva las luces al pozo y abre el último cauce.'
        : win
          ? 'El río dobla hacia el siguiente tramo. Te espera «' + reaches[i + 1] + '».'
          : 'Frena con S antes de las curvas. Necesitas ' +
            perks().need +
            ' arcos y llegar con la canoa a flote.') +
      '</p>',
    acts,
    true,
  )
}

function triggerMemoryCall() {
  const inside = magic.active || Boolean(activeChapter?.inEncanto)
  if (mode !== 'village' || menu || inside) return
  memoryWaveAge = 0.34
  memoryRing.position.set(p.x, p.z > 16.35 && p.z < 25.7 ? 0.22 : 0.11, p.z)
  memoryRing.visible = true
  memoryRingMat.uniforms.uProgress.value = 0.14
  memorySparks.visible = true
  sfx.memoryPulse()
  livingWorld.pulse(p.x, p.z, clock)
  if (performance.now() > msgUntil) {
    say(frasePulso(memoryPulseCount++), 3400)
  }
}

function act() {
  if (!menu && mode === 'court') {
    court.input(0, 0)
    return
  }
  if (menu || mode !== 'village') return
  if (activeChapter?.active) {
    activeChapter.act(p)
    return
  }
  if (magic.act()) {
    persist()
    return
  }
  if (near < 0) {
    const closeNeighbor = npcs.slice(9).some(({ root }) => root.position.distanceToSquared(p) < 16)
    if (closeNeighbor) {
      sfx.uiClick()
      say(saludoVecino(neighborChatCount++), 5200)
    } else {
      say('Sigue el rastro de luz o pulsa Espacio para llamar la memoria. Abre el cuaderno con J.')
    }
    return
  }
  if (near >= 6) {
    let first = !visits.has(near)
    visits.add(near)
    if (manual === near) manual = null
    persist()
    for (let j = 0; j < 4; j++) tone(notes[(near + j) % 6], 1.9, j * 0.22)
    if (near === 8 && ready() && stage < 3) {
      riverInfo(false)
      return
    }
    const af = AFUERAS[near - 6]
    const artHtml = af ? storyArtHTML(af.arte, af.estampa) : ''
    const prose = af?.relato?.length
      ? af.relato.map((t) => '<p>' + t + '</p>').join('')
      : '<p>' + encounters[near][3] + '</p>'
    story(
      first ? 'Relato encontrado' : 'Las afueras',
      encounters[near][2],
      artHtml +
        prose +
        '<p><b>' +
        rewards[near - 6] +
        '</b> ' +
        (near === 8 && stage < 3 ? 'Necesitas cinco sonidos y un encanto.' : '') +
        '</p>',
      near === 8
        ? [
            ['Práctica libre', () => riverInfo(true)],
            ['Volver', () => modal()],
          ]
        : [
            ['Seguir', () => modal()],
            ['Cuaderno', journal],
          ],
    )
    return
  }
  if (!near) {
    if (ending) promise()
    else if (stage === 3) patio()
    else
      story(
        'Plaza mayor',
        'El pozo de las voces',
        VECINOS.pozo.antes +
          '<p>' +
          objective() +
          '. Busca las mariposas y entra en las casas de puertas luminosas. Luego visita el embarcadero al este.</p>',
        [
          ['Cuaderno', journal],
          ['Volver', () => modal()],
        ],
      )
    return
  }
  if (!found.has(near)) {
    trialAt(near)
    return
  }
  tone(notes[near], 1.7)
  say(revisitaSonido(near, revisitCounts[near]++))
}

// Preload vintage illustrated Macondo map if present in ART
let mapImg = null
if (art.mapa_macondo) {
  mapImg = new Image()
  mapImg.onload = () => {
    if (menu === 'map') drawMap()
  }
  mapImg.src = art.mapa_macondo
}

function drawMap() {
  if (activeChapter?.active && typeof activeChapter.drawMap === 'function') {
    activeChapter.drawMap($('#atlas'), p)
    return
  }
  let c = $('#atlas').getContext('2d')
  c.clearRect(0, 0, 1200, 1100)
  const hasIllustrated = Boolean(mapImg && mapImg.complete && mapImg.naturalWidth > 0)
  if (hasIllustrated) {
    c.drawImage(mapImg, 0, 0, 1200, 1100)
  }
  c.save()
  c.scale(2, 2)
  c.translate(300, 275)
  c.scale(4.38, 4.38)
  if (!hasIllustrated) {
    c.fillStyle = '#ead1a0'
    for (let x of bridges) c.fillRect(x - 2, -60, 4, 120)
    for (let z of [-47, 0, 47]) c.fillRect(-65, z - 2, 130, 4)
    c.fillStyle = '#56a39b'
    c.fillRect(-66, 17, 132, 8)
    c.fillStyle = '#955533'
    for (let x of bridges) c.fillRect(x - 1.5, 16, 3, 10)
  }
  houses.forEach(([x, z], i) => {
    c.fillStyle = hasIllustrated
      ? ['rgba(11,121,120,0.82)', 'rgba(178,107,14,0.82)', 'rgba(182,54,96,0.82)'][i % 3]
      : ['#0b7978', '#b26b0e', '#b63660'][i % 3]
    c.fillRect(x - 3, z - 2, 6, 4)
    if (hasIllustrated) {
      c.strokeStyle = 'rgba(255,245,223,0.75)'
      c.lineWidth = 0.35
      c.strokeRect(x - 3, z - 2, 6, 4)
    }
    if (magic.completed(i)) {
      c.fillStyle = '#fff6c5'
      c.font = 'bold 3.5px Georgia'
      c.textAlign = 'center'
      c.fillText('✦', x, z + 1.18)
    }
  })
  c.textAlign = 'center'
  const places = $('#places')
  places.replaceChildren()
  const destination = choose()
  const onMap = destination
    ? encounters.findIndex(([x, z]) => x === destination[0] && z === destination[1])
    : -1
  const labels = [
    [0, 0],
    [-14, 14],
    [13, 6],
    [-14, -6],
    [16, -10],
    [0, -22],
    [0, -47],
    [-43, 0],
    [43, 14],
    [0, 47],
  ]
  c.textBaseline = 'middle'
  c.font = '700 5.4px "Source Sans 3", sans-serif'
  encounters.forEach(([x, z, name], i) => {
    const num = i + 1,
      visited = found.has(i) || visits.has(i)
    const b = button(places, '', () => guideTo(i))
    b.innerHTML =
      '<b>' +
      num +
      '</b>' +
      name +
      '<span>' +
      (manual === i ? 'Quitar' : onMap === i ? 'Destino' : visited ? 'Visitado' : '') +
      '</span>'
    const [lx, lz] = labels[i]
    c.save()
    c.translate(lx, lz)
    if (onMap === i) {
      c.rotate(pi / 4)
      c.fillStyle = '#ffcb37'
      c.strokeStyle = '#50391c'
      c.lineWidth = 0.6
      c.fillRect(-4.5, -4.5, 9, 9)
      c.strokeRect(-4.5, -4.5, 9, 9)
      c.rotate(-pi / 4)
    } else {
      c.fillStyle = visited ? '#115b52' : '#703724'
      c.strokeStyle = '#fff5df'
      c.lineWidth = 0.45
      c.beginPath()
      c.arc(0, 0, 4.6, 0, 2 * pi)
      c.fill()
      if (hasIllustrated) c.stroke()
    }
    c.fillStyle = onMap === i ? '#153934' : '#fff5df'
    c.fillText(String(num), 0, 0.15)
    c.restore()
  })
  if (destination && onMap === -1) {
    c.save()
    c.translate(...destination.slice(0, 2))
    c.rotate(pi / 4)
    c.fillStyle = '#ffcb37'
    c.strokeStyle = '#50391c'
    c.lineWidth = 0.6
    c.fillRect(-3, -3, 6, 6)
    c.strokeRect(-3, -3, 6, 6)
    c.restore()
  }
  // Exact #111d29 (rgb(17,29,41)) player chevron drawn last on top!
  c.translate(magic.position.x, magic.position.z)
  c.scale(2, 2)
  c.rotate(-yaw)
  c.lineWidth = 0.55
  c.strokeStyle = '#fff5df'
  c.fillStyle = '#111d29'
  c.beginPath()
  c.moveTo(0, -1.55)
  c.lineTo(1.1, 1)
  c.lineTo(0, 0.6)
  c.lineTo(-1.1, 1)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
}

function cover() {
  postcardMode?.leave?.()
  if (activeChapter?.active) {
    activeChapter.leave?.()
    activeChapter = null
  }
  if (magic.active) magic.leave()
  document.body.classList.remove('rowing', 'paving')
  mode = 'cover'
  modal()
  $('#cover').hidden = false
  $('#hud').hidden = true
  $('#start span').textContent = started ? 'Continuar' : 'Empezar'
  if (started) $('#intro').textContent = checkpoint() + '  ·  ' + objective()
  else
    $('#intro').textContent =
      'El río se ha llevado los nombres del pueblo. Esta mañana tu madre te ha preguntado cómo te llamas.'
  channel.preview()
  keys = {}
}

function resume() {
  if (chronicle.getState().current !== 'cap-01-aldea-del-agua') {
    chronicle.setCurrent('cap-01-aldea-del-agua')
  }
  const fresh = !started
  mode = 'village'
  practice = false
  modal()
  msgUntil = 0
  keys = {}
  document.body.classList.remove('rowing', 'paving')
  $('#cover').hidden = true
  $('#hud').hidden = false
  $('#course').hidden = true
  $('#book').hidden = $('#mapBtn').hidden = false
  $('header small').textContent = 'El oficio del agua'
  $('aside').textContent = worldKeys
  started = true
  persist()
  if (fresh) say('Sigue las luces hasta las lavanderas. Busca a Elena junto al río y pulsa E.', 7000)
  tone(294)
  tone(440, 0.82, 0.2)
}

function pause() {
  if (required || mode === 'cover') return
  if (menu) {
    modal()
    return
  }
  modal('help')
  const help = $('#help')
  help.innerHTML =
    '<h2>Pausa</h2><div class="eyebrow">' +
    (activeChapter?.active ? activeChapter.meta?.subtitle || 'Época II' : 'El oficio del agua') +
    '</div>' +
    (mode === 'court'
      ? '<p>Pisa los relojes dorados y pulsa E para intercambiar las plataformas. Recoge cuatro recuerdos y sal por la puerta.</p>'
      : mode === 'river'
        ? '<p>Dirige la canoa con A y D. Mantén S para frenar o W para acelerar. Pasa por los arcos dorados y evita las rocas rojas.</p>'
        : '<dl class="keys"><dt>WASD o flechas</dt><dd>Caminar</dd><dt>Mayús</dt><dd>Correr</dd><dt>Arrastra o usa Q y F</dt><dd>Girar la vista</dd><dt>Rueda del ratón</dt><dd>Acercar o alejar</dd><dt>R</dt><dd>Mirar al norte</dd><dt>E</dt><dd>Interactuar</dd><dt>Espacio o V</dt><dd>Llamar la memoria</dd><dt>J · M</dt><dd>Cuaderno · Mapa</dd><dt>G</dt><dd>Activar u ocultar el rastro</dd><dt>Esc</dt><dd>Salir de casa o de una prueba</dd></dl>') +
    '<p class="note">' +
    (storage
      ? 'Se guardan los sonidos, los encantos y cada tramo completado en este navegador.'
      : 'El navegador ha bloqueado el guardado local. Esta partida dura hasta cerrar la página.') +
    '</p><div class="choices"></div>'
  const row = help.lastElementChild
  button(row, 'Seguir', () => modal(), true)
  const qBtn = button(row, '', () => {
    quality = quality === 'high' ? 'standard' : 'high'
    post.setQuality(quality)
    try {
      localStorage.setItem('macondo-quality', quality)
    } catch {}
    redraw = true
    updateQBtn()
    sfx.uiClick()
  })
  qBtn.className = 'quality-btn'
  function updateQBtn() {
    qBtn.innerHTML =
      'Calidad visual: <span class="badge">' + (quality === 'high' ? 'Alta' : 'Estándar') + '</span>'
  }
  updateQBtn()

  if (mode === 'court') {
    button(row, 'Reiniciar patio', () => {
      court.reset()
      modal()
    })
    button(row, 'Volver al pueblo', resume)
  } else if (mode === 'river') {
    button(row, 'Reiniciar tramo', sail)
    button(row, practice ? 'Portada' : 'Regresar al pueblo', practice ? cover : resume)
  } else if (activeChapter?.active) {
    button(
      row,
      activeChapter.slug === CAP2_SLUG ? 'Volver al arco de la feria' : 'Volver al inicio de la época',
      () => {
        if (activeChapter.inEncanto) activeChapter.leaveEncanto?.()
        activeChapter.enter?.()
        modal()
      },
    )
    button(row, 'Portada', cover)
    button(row, 'Crónica de épocas', openChronicle)
    button(row, 'Álbum de Estampas', () => album.open())
  } else {
    button(row, 'Volver al puente', () => {
      magic.leave()
      p.set(0, 0, 23.8)
      yaw = 0
      zoom = 1
      lift = 0
      player.root.rotation.y = 0
      manual = null
      modal()
      persist()
    })
    button(row, 'Portada', cover)
    button(row, 'Crónica de épocas', openChronicle)
    button(row, 'Álbum de Estampas', () => album.open())
    const resetButton = button(row, 'Nueva partida', () => {
      story(
        'Nueva partida',
        '¿Empezar de nuevo?',
        '<p>Se borrarán los sonidos, los encantos, los relatos y los tramos de esta partida.</p>',
        [
          ['Conservar mi partida', () => modal()],
          [
            'Borrar y empezar',
            () => {
              magic.reset()
              found.clear()
              visits.clear()
              done = false
              stage = 0
              ending = ''
              assist = false
              totals = []
              started = false
              manual = null
              p.set(0, 0, 23.8)
              yaw = 0
              zoom = 1
              lift = 0
              player.root.rotation.y = 0
              resume()
            },
          ],
        ],
      )
    })
    resetButton.className = 'reset'
  }
}

let drag = null
$('#start').onclick = resume
$('#practice').onclick = () => riverInfo(true)
$('#exit').onclick = magic.leave
$('#book').onclick = journal
$('#helpBtn').onclick = pause
$('#mapBtn').onclick = () => panel('map')
$('#close').onclick = () => {
  if (!required) modal()
}
$('#sound').setAttribute('aria-pressed', sound)
$('#sound').onclick = () => {
  sound = !sound
  $('#sound').setAttribute('aria-pressed', sound)
  audio.setEnabled(sound)
  wake()
  tone(392)
  if (mode === 'village') persist()
}
$('#action').onclick = act

onkeydown = (e) => {
  let k = e.key.toLowerCase()
  if (k === 'tab' && menu) {
    const region = menu === 'reparto' ? $('#reparto') : $('#panel')
    const items = [...region.querySelectorAll('button:not(:disabled)')].filter(
      (b) => b.getClientRects().length,
    )
    if (
      items.length &&
      (e.shiftKey
        ? document.activeElement === items[0] || !items.includes(document.activeElement)
        : document.activeElement === items.at(-1))
    ) {
      e.preventDefault()
      ;(e.shiftKey ? items.at(-1) : items[0]).focus()
    }
    return
  }
  if (k === ' ' && e.target instanceof HTMLButtonElement) return
  if (!menu && mode !== 'cover' && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k))
    e.preventDefault()
  if (e.repeat) return
  wake()
  if (menu === 'reparto') {
    if (k === 'arrowright' || k === 'arrowleft') e.preventDefault()
    if (k === 'escape' || k === 'j') $('#cerrarReparto').click()
    if (k === 'q' || k === 'f') portraits.rotate(k === 'q' ? -0.35 : 0.35)
    if (k === 'arrowright' || k === 'arrowleft') portraits.step(k === 'arrowright' ? 1 : -1)
    return
  }
  if (menu) {
    if (k === 'escape' && !required) {
      modal()
      return
    }
    if (k === 'e' && menu === 'story') {
      e.preventDefault()
      $('#story .choices button')?.click()
      return
    }
    if (menu === 'trial' && challenge?.key(k)) {
      e.preventDefault()
      return
    }
    if (!required && k === 'j' && menu === 'map') {
      journal()
      return
    }
    if (!required && k === 'm' && menu === 'journal') {
      modal('map')
      return
    }
    if (
      (k === 'j' && menu === 'journal') ||
      (k === 'm' && menu === 'map') ||
      (k === 'h' && menu === 'help')
    )
      modal()
    return
  }
  if (mode === 'cover') {
    if (k === 'enter' && document.activeElement === document.body) resume()
    return
  }
  const inside = magic.active || Boolean(activeChapter?.inEncanto)
  if (k === 'escape' && postcardMode?.active) {
    postcardMode.leave()
    return
  }
  if (k === 'p' && mode === 'village') {
    postcardMode.toggle()
    return
  }
  if (k === 'escape' && magic.active) magic.leave()
  else if (k === 'escape' && activeChapter?.inEncanto) activeChapter.leaveEncanto?.()
  else if (k === 'escape' || k === 'h') pause()
  else if (k === 'm' && mode === 'village') panel('map')
  else if (k === 'j') journal()
  else if (k === 'g' && mode === 'village' && !activeChapter?.active)
    say(path.toggle() ? 'Guía encendida' : 'Guía apagada', 1500)
  else if ((k === ' ' || k === 'v') && mode === 'village' && !inside) triggerMemoryCall()
  else if (k === 'e') act()
  else if (k === 'r') {
    yaw = 0
    zoom = 1
  } else {
    keys[k] = true
    if (mode === 'court') stepCourt(k)
  }
}
onkeyup = (e) => (keys[e.key.toLowerCase()] = false)
onblur = () => {
  keys = {}
  drag = null
  if ((mode === 'river' || mode === 'court') && !menu) pause()
}
onpagehide = () => {
  if (mode === 'village') persist()
}
addEventListener('pointerdown', wake)
gl.domElement.onpointerdown = (e) => {
  drag = e.clientX
  gl.domElement.setPointerCapture(e.pointerId)
}
gl.domElement.onpointermove = (e) => {
  const inside = magic.active || Boolean(activeChapter?.inEncanto)
  if (drag != null && !menu && !inside && mode === 'village') {
    yaw -= (e.clientX - drag) * 0.006
    drag = e.clientX
  }
}
gl.domElement.onlostpointercapture = () => (drag = null)
onwheel = (e) => {
  if (!menu && mode === 'village') zoom = max(0.6, min(1.7, zoom + e.deltaY * 0.001))
}
for (let b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys[b.dataset.key] = true
    if (mode === 'court') stepCourt(b.dataset.key)
  }
  b.onlostpointercapture = () => (keys[b.dataset.key] = false)
}

function free(x, z) {
  if (activeChapter?.active) return Boolean(activeChapter.free(x, z))
  if (magic.active) return magic.free(x, z)
  if (abs(x) > 65 || abs(z) > 60 || (z > 16.45 && z < 25.6 && !bridges.some((b) => abs(x - b) < 1.08)))
    return false
  return !walls.some(([a, b, w, d]) => abs(x - a) < w && abs(z - b) < d)
}

onresize = () => {
  redraw = true
  const pr = min(devicePixelRatio, 1.55, Math.sqrt(2048000 / (innerWidth * innerHeight)))
  gl.setPixelRatio(pr)
  gl.setSize(innerWidth, innerHeight)
  post.resize(innerWidth, innerHeight, pr)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
onresize()

let prev = performance.now(),
  nextBird = 0,
  lift = 0
const down = (a, b) => +(keys[a] || keys[b] || false)
if (returning && Number.isFinite(returning[0]) && Number.isFinite(returning[1]) && free(...returning)) {
  p.set(returning[0], 0, returning[1])
  yaw = returning[2] || 0
}
cover()
if (location.hash === '#rostros') castView()

let clock = 0,
  nextBar = 0,
  bar = 0
const tmpSunColor = new T.Color(),
  tmpSkyColor = new T.Color(),
  tmpFogColor = new T.Color(),
  moteDummy = new T.Object3D()

function updateAtmosphere(t) {
  // Dynamic progressive Caribbean lighting across Act I -> Golden Hour -> Endings
  const progress = min(1, (found.size + stamps() * 0.6) / 6)
  if (ending === 'rio') {
    sky.material.color.setHex(0x464190)
    sun.color.setHex(0xffad82)
    sun.intensity = 1.48
    hemi.intensity = 0.88
    scene.fog.color.setHex(0x2d325c)
    scene.fog.density = 0.0068
    horizonGlow.material.uniforms.uColor.value.setHex(0xffa463)
    horizonGlow.material.uniforms.uStrength.value = 0.24
    uLanternGlow.value = 1.45
    beamMat.uniforms.uStrength.value = 0.04
  } else if (ending === 'memoria') {
    sky.material.color.setHex(0xffc0c8)
    sun.color.setHex(0xffb5c4)
    sun.intensity = 1.78
    hemi.intensity = 1.02
    scene.fog.color.setHex(0xc49da4)
    scene.fog.density = 0.0056
    horizonGlow.material.uniforms.uColor.value.setHex(0xffb0c2)
    horizonGlow.material.uniforms.uStrength.value = 0.24
    uLanternGlow.value = 0.95
    beamMat.uniforms.uStrength.value = 0.14
  } else if (ending === 'lluvia') {
    sky.material.color.setHex(0xffe9be)
    sun.color.setHex(0xffe19c)
    sun.intensity = 1.88
    hemi.intensity = 1.08
    scene.fog.color.setHex(0xb8c0ab)
    scene.fog.density = 0.0058
    horizonGlow.material.uniforms.uColor.value.setHex(0xffe08a)
    horizonGlow.material.uniforms.uStrength.value = 0.26
    uLanternGlow.value = 0.85
    beamMat.uniforms.uStrength.value = 0.17
  } else if (magic.completed(1)) {
    // Casa de las Horas solved -> luminous golden-blue dusk
    sky.material.color.setHex(0xe8d9dc)
    sun.color.setHex(0xffc996)
    sun.intensity = 1.66
    hemi.intensity = 0.92
    scene.fog.color.setHex(0x8899ad)
    scene.fog.density = 0.0058
    horizonGlow.material.uniforms.uColor.value.setHex(0xffb56b)
    horizonGlow.material.uniforms.uStrength.value = 0.24
    uLanternGlow.value = 1.2
    beamMat.uniforms.uStrength.value = 0.13
  } else {
    tmpSkyColor.setHex(0xfff0d8).lerp(tmpSunColor.setHex(0xffdca8), progress * 0.55)
    sky.material.color.copy(tmpSkyColor)
    tmpSunColor.setHex(0xffe1b5).lerp(tmpFogColor.setHex(0xffc475), progress * 0.65)
    sun.color.copy(tmpSunColor)
    sun.intensity = 1.7 + progress * 0.18
    hemi.intensity = 0.94 - progress * 0.08
    tmpFogColor.setHex(0x8fa9a7).lerp(new T.Color(0xc5a887), progress * 0.58)
    scene.fog.color.copy(tmpFogColor)
    scene.fog.density = 0.0052
    horizonGlow.material.uniforms.uColor.value.setHex(0xffc06a)
    horizonGlow.material.uniforms.uStrength.value = 0.14 + progress * 0.09
    uLanternGlow.value = 0.62 + progress * 0.62
    beamMat.uniforms.uStrength.value = 0.11 + progress * 0.05
  }

  for (let i = 0; i < lanternHalos.length; i++) {
    const h = lanternHalos[i]
    h.material.opacity = min(0.68, (0.14 + uLanternGlow.value * 0.26) * (0.9 + 0.1 * sin(t * 2.4 + i)))
  }
}

const chapterCtx = {
  scene,
  cam,
  player,
  p,
  contact,
  sky,
  sun,
  hemi,
  post,
  prop,
  hasModel,
  getTexture,
  inhabitant,
  envMap,
  art,
  audio,
  sfx,
  tone,
  say,
  modal,
  story,
  storyArtHTML,
  journal,
  openChronicle,
  openAlbum: (era) => album.open(era),
  enterChapter: (slug) => enterChapter(slug),
  castView,
  chronicle,
  walls,
  bridges,
  worldKeys,
  getYaw: () => yaw,
  setYaw: (v) => {
    yaw = v
  },
  setPose: (x, z, y = 0) => {
    p.set(x, 0, z)
    yaw = y
    zoom = 1
    lift = 0
    player.root.rotation.y = y
  },
  setChallenge: (c) => {
    challenge = c
  },
  redrawMap: () => {
    if (menu === 'map') drawMap()
  },
  onEnter: () => {
    mode = 'village'
    practice = false
    keys = {}
    msgUntil = 0
    near = -1
    lift = 0
    zoom = 1
    redraw = true
    path.route(p, null, clock)
    wings.forEach((o) => (o.visible = false))
    rain.visible = false
    endingMotes.visible = false
    sunbeams.visible = false
  },
  onLeave: () => {
    keys = {}
    msgUntil = 0
    near = -1
    lift = 0
    lastAudioMode = ''
    redraw = true
    sunbeams.visible = true
  },
  restoreAtmosphere: () => {
    updateAtmosphere(clock)
  },
}

const cap2 = createCap2Chapter(chapterCtx)
registerChapterModule(CAP2_SLUG, cap2)
const cap3 = createCap3Chapter(chapterCtx)
registerChapterModule(CAP3_SLUG, cap3)
const cap4 = createCap4Chapter(chapterCtx)
registerChapterModule(CAP4_SLUG, cap4)
const cap5 = createCap5Chapter(chapterCtx)
registerChapterModule(CAP5_SLUG, cap5)
const cap6 = createCap6Chapter(chapterCtx)
registerChapterModule(CAP6_SLUG, cap6)

function tick(now) {
  if (firstFrameMs === null) firstFrameMs = performance.now()
  let dt = max(0, min(0.07, (now - prev) * 0.001))
  prev = now
  if (menu === 'reparto') {
    portraits.render(calm.matches ? 0 : now * 0.001, cam.aspect)
    requestAnimationFrame(tick)
    return
  }
  if (menu) {
    challenge?.tick(dt)
    if (menu && !redraw) {
      requestAnimationFrame(tick)
      return
    }
    redraw = false
    dt = 0
  }
  clock += dt
  let t = clock
  uTime.value = t
  beamMat.uniforms.uTime.value = t

  const visionEl = $('#vision')
  if (visionEl && !visionEl.hidden && now > visionUntil) visionEl.hidden = true

  const inside = magic.active || Boolean(activeChapter?.inEncanto)
  syncAudioMode()
  if (sound && !menu) {
    audio.updateAmbient({ mode, x: p.x, z: p.z, rain: activeChapter?.active ? false : done, inside, t })
    if (!audioAssets.musica_pueblo && t >= nextBar) {
      const pattern = [196, 294, 392, 440, 330, 294, 247, 294, 164.81, 247, 330, 392, 494, 440, 294, 247]
      let f = pattern[bar % 16]
      if (bar % 4 === 0) tone(f / 2, 3.3, 0, 0.036)
      tone(f, 1.42, 0, 0.013)
      tone(f * 2, 0.71, 0.083, 0.0055)
      bar++
      nextBar = t + (mode === 'river' ? 0.29 : 0.62)
    }
  }

  let f = down('w', 'arrowup') - down('s', 'arrowdown'),
    r = down('d', 'arrowright') - down('a', 'arrowleft')

  if (mode === 'court') {
    if (!menu) {
      stepDelay -= dt
      if (stepDelay <= 0 && (r || f)) {
        court.input(r || 0, r ? 0 : -f)
        stepDelay = 0.21
      }
    }
    if (mode === 'court') {
      $('#task').textContent = court.progress === 4 ? 'Cruza la puerta' : 'Recoge los recuerdos'
      $('#chapter').textContent = 'Acto III  ·  El pozo'
      $('#count').textContent = court.progress + ' / 4'
      $('#target').textContent = court.message
      $('#action').hidden = !!menu || !court.reach()
      $('#action').textContent = 'E   ·   Cambiar marea'
      court.draw(dt, cam.aspect)
      post.setMood({ bloom: 0.32, threshold: 0.9, exposure: 1.06, vignette: 0.22, warmth: 0.04 })
      post.render(court.s, court.cam)
    }
    requestAnimationFrame(tick)
    return
  }

  if (mode !== 'village') {
    if (mode === 'river') {
      if (!menu) channel.step(dt, r, f)
      let { count, hp, percent, meters } = channel.stats
      $('#count').textContent = count + ' / 8'
      $('#progress').style.width = percent * 100 + '%'
      $('#health').textContent = '♥'.repeat(Math.max(0, hp))
      $('#target').textContent = meters + ' m de 240 m  ·  Evita las rocas rojas'
      $('#text').hidden = now > msgUntil || !!menu
    }
    post.setMood({ bloom: 0.28, threshold: 0.94, exposure: 1.02, vignette: 0.17, warmth: 0.06 })
    post.render(channel.frame(t, mode === 'cover'), cam)
    requestAnimationFrame(tick)
    return
  }

  if (now - lastSave > 2300 && !menu) {
    persist()
    lastSave = now
  }

  if (!inside) yaw += (down('q') - down('f')) * dt * 1.8

  // Exact logical movement speed preserved (`4 * dt`, shift `7 * dt`)
  let speed = ((keys.shift ? 7 : 4) * dt) / Math.max(1, Math.hypot(f, r)),
    dx = inside ? r * speed : (r * cos(yaw) - f * sin(yaw)) * speed,
    dz = inside ? -f * speed : (-f * cos(yaw) - r * sin(yaw)) * speed

  if (!menu && (f || r)) {
    if (free(p.x + dx, p.z)) p.x += dx
    if (free(p.x, p.z + dz)) p.z += dz
    const targetRot = atan2(-dx, -dz)
    player.root.rotation.y = dt > 0 ? angleLerp(player.root.rotation.y, targetRot, min(1, dt * 14)) : targetRot
    walk += speed * 3.15
    if (walk > step) {
      const surf = inside ? 'indoor' : p.z > 16.35 && p.z < 25.7 ? 'bridge' : 'dirt'
      sfx.footstep(surf)
      step = walk + pi
    }
  } else walk = step = 0

  p.y = (inside ? 0.025 : p.z > 16.35 && p.z < 25.7 ? 0.135 : 0.025) + abs(sin(walk)) * 0.057
  player.legs.forEach((l, i) => {
    let phase = walk + pi * i
    l.rotation.x = walk ? 0.43 * sin(phase) + 0.084 : 0
    player.knees[i].rotation.x = walk ? -0.59 * max(0, cos(phase)) - 0.08 : 0
    player.elbows[i].rotation.x = walk ? 0.33 - 0.19 * sin(phase) : 0.17
    player.torso.rotation.y = walk ? 0.073 * sin(walk) : 0.022 * sin(t * 1.6)
    player.blink(t)
    player.head.rotation.y = -player.torso.rotation.y
    player.arms[i].rotation.x = -l.rotation.x * 0.75 + 0.032 * sin(t * 2)
  })

  // Update Memory Call wave + rising golden acoustic-memory motes
  let memoryWave = 0
  if (memoryWaveAge < 2.5) {
    memoryWaveAge += dt
    const u = min(1, memoryWaveAge / 2.4)
    memoryRingMat.uniforms.uProgress.value = u
    memoryRing.visible = u < 1
    memorySparks.visible = u < 1
    if (u < 1) {
      const rad = u * 27
      for (let i = 0; i < memorySparkCount; i++) {
        const ang = (i / memorySparkCount) * pi * 2 + u * 1.4
        const rOff = rad * (0.78 + (i % 3) * 0.11)
        const liftY = 0.25 + (1 - (i % 4) * 0.14) * sin(u * pi) * 2.1 + 0.18 * sin(t * 7 + i)
        moteDummy.position.set(
          memoryRing.position.x + cos(ang) * rOff,
          liftY,
          memoryRing.position.z + sin(ang) * rOff,
        )
        moteDummy.rotation.set(t * 3 + i, t * 2.2, 0)
        moteDummy.scale.setScalar(sin(u * pi) * (0.85 + (i % 3) * 0.3))
        moteDummy.updateMatrix()
        memorySparks.setMatrixAt(i, moteDummy.matrix)
      }
      memorySparks.instanceMatrix.needsUpdate = true
    }
    memoryWave = 1 - u
  } else {
    memoryRing.visible = false
    memorySparks.visible = false
  }

  if (!inside) {
    let dist = 7.55 * zoom,
      tx = sin(yaw),
      tz = cos(yaw)
    let slope = 0
    if (!activeChapter?.active) {
      for (let i = 0.35; i < dist + 0.2; i += 0.21) {
        let x = p.x + i * tx,
          z = p.z + i * tz
        function clear(h) {
          slope = max(slope, (h - 1.18) / i)
        }
        if (houses.some(([a, b]) => abs(x - a) < 3.82 && abs(z - b) < 3.75)) clear(4.95)
        if (abs(x) < 1.55 && abs(z) < 1.2) clear(3.48)
        if (trees.some(([a, b]) => abs(x - a) < 0.56 && abs(z - b) < 0.56)) clear(6)
        for (let k of [1, 4, 5])
          if (abs(x - sites[k][0]) < 2 && abs(z - sites[k][1]) < (k === 5 ? 1.52 : 0.3))
            clear(k === 5 ? 3.6 : 2.55)
      }
    }
    let angle = min(0.59, max(0, Math.atan(slope) - 0.29))
    lift += (angle - lift) * (1 - Math.exp(-dt * 10))
    let pitch = 0.29 + lift
    dist *= cos(pitch) / 0.954
    cam.position.set(p.x + tx * dist, 1.35 + sin(pitch) * 7.91 * zoom, p.z + tz * dist)
    cam.lookAt(p.x, 1.28 + min(1.34, dist * 0.21) * (1 - lift * 0.7), p.z)
    sky.position.copy(cam.position)
    sky.position.y -= 4
    water.material.uniforms.clock.value = t

    if (!activeChapter?.active) {
      livingWorld.update(t, dt, { p, found, visits, ending, memoryWave })

      // Yellow butterflies swirl toward routeTarget briefly during Memory Call!
      const swirl = memoryWave > 0.05 && routeTarget
      wings.forEach((o, j) => {
        let i = j % 6,
          [x, z] = sites[i],
          a = t * (0.7 + j * 0.006) + j * 2.73
        if (swirl && j < 18) {
          const blend = sin(memoryWave * pi)
          const dirX = routeTarget[0] - p.x
          const dirZ = routeTarget[1] - p.z
          const len = Math.max(1, Math.hypot(dirX, dirZ))
          const ahead = 2.4 + (j / 18) * min(12, len * 0.65)
          o.visible = true
          o.position.set(
            p.x + (dirX / len) * ahead + sin(a * 2.1 + j) * (1.2 - blend * 0.4),
            1.45 + sin(2 * a + j) * 0.45 + (j % 4) * 0.26,
            p.z + (dirZ / len) * ahead + cos(a * 2.1 + j) * (1.2 - blend * 0.4),
          )
        } else {
          o.visible = Math.hypot(x - p.x, z - p.z) < 29 && (i ? !found.has(i) : found.size === 5 || j < 13)
          o.position.set(
            x + sin(a) * (1 + (j % 3) * 0.39),
            1.85 + sin(2 * a) * 0.44 + (j % 4) * 0.32,
            z + cos(a) * 1.34,
          )
        }
        o.rotation.y = a
        o.rotation.x = 0.27 * sin(a)
        o.children.forEach((m) => (m.rotation.z = Math.sign(m.position.x) * sin(t * 18 + j) * 1.08))
      })

      // Update drifting flamboyán petals
      for (let i = 0; i < petalCount; i++) {
        const pd = petalData[i]
        if (pd.onRiver) {
          const px = ((pd.x + t * pd.speed + 65) % 130) - 65
          const pz = pd.z + sin(t * 0.9 + pd.phase) * 0.32
          moteDummy.position.set(px, -0.105, pz)
          moteDummy.rotation.set(-pi / 2, t * 0.6 + pd.phase, 0)
          moteDummy.scale.setScalar(1)
        } else {
          const fall = (t * pd.speed + pd.phase) % 1
          moteDummy.position.set(
            pd.x + sin(t * 1.1 + pd.phase) * 0.7,
            0.12 + (1 - fall) * 4.4,
            pd.z + cos(t * 0.8 + pd.phase) * 0.6,
          )
          moteDummy.rotation.set(t * 1.7 + pd.phase, t * 1.2, pd.phase)
          moteDummy.scale.setScalar(sin(fall * pi) * 0.9 + 0.1)
        }
        moteDummy.updateMatrix()
        petalsMesh.setMatrixAt(i, moteDummy.matrix)
      }
      petalsMesh.instanceMatrix.needsUpdate = true

      rain.visible = done
      if (done) {
        drops.forEach(([x, y, z], i) =>
          rain.setMatrixAt(i, base.matrix.makeScale(1, 3, 1).setPosition(x, (y + t * 1.75) % 12, z)),
        )
        rain.instanceMatrix.needsUpdate = true
      }

      // Bespoke ending particles ('rio' twilight fireflies / 'memoria' rising pink-gold blossoms)
      endingMotes.visible = ending === 'rio' || ending === 'memoria'
      if (endingMotes.visible) {
        endingMotes.material.color.setHex(ending === 'rio' ? 0xffd76b : 0xff94b4)
        for (let i = 0; i < 120; i++) {
          const a = i * 2.39996 + t * 0.25
          if (ending === 'rio') {
            const rx = -55 + ((i * 9.7) % 110)
            const rz = 16.2 + (i % 2 ? 9.5 : 0) + sin(t + i) * 1.8
            const ry = 0.65 + (i % 7) * 0.42 + sin(t * 1.9 + i) * 0.35
            moteDummy.position.set(rx, ry, rz)
            moteDummy.scale.setScalar(0.6 + 0.5 * sin(t * 3.2 + i))
          } else {
            const corner = [
              [-9, -9],
              [9, -9],
              [-9, 9],
              [9, 9],
            ][i % 4]
            const life = (t * 0.28 + i * 0.17) % 1
            moteDummy.position.set(
              corner[0] + cos(a) * (1.2 + life * 4.5),
              0.3 + life * 5.8,
              corner[1] + sin(a) * (1.2 + life * 4.5),
            )
            moteDummy.scale.setScalar(sin(life * pi) * 1.1)
          }
          moteDummy.rotation.set(t + i, t * 0.8, 0)
          moteDummy.updateMatrix()
          endingMotes.setMatrixAt(i, moteDummy.matrix)
        }
        endingMotes.instanceMatrix.needsUpdate = true
      }

      near = encounters.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 3.35)
    }
  }

  let renderTargetScene = scene
  if (activeChapter?.active) {
    const cf = activeChapter.update(t, dt, p, yaw) || {}
    const chInside = Boolean(cf.inside || activeChapter.inEncanto)
    routeTarget = cf.target || null
    $('#chapter').textContent = cf.chapterLabel || activeChapter.meta?.subtitle || ''
    $('#target').textContent = chInside
      ? 'Acércate y pulsa E'
      : routeTarget
        ? routeTarget[2] +
          '  ·  ' +
          Math.round(Math.hypot(routeTarget[0] - p.x, routeTarget[1] - p.z)) +
          ' m'
        : 'J  ·  Cuaderno'
    $('#arrow').hidden = chInside || !routeTarget
    if (routeTarget && !chInside)
      $('#arrow').style.transform =
        'rotate(' + (Math.atan2(routeTarget[0] - p.x, p.z - routeTarget[1]) + yaw) + 'rad)'
    $('#action').hidden = !!menu || !cf.prompt
    $('#action').textContent = cf.prompt ? 'E   ·   ' + cf.prompt : ''
    $('#text').hidden = now > msgUntil || !!menu
    $('#task').textContent = cf.task || ''
    $('#count').textContent = cf.count || ''
    if (!chInside) contact.position.set(p.x, p.z > 16.35 && p.z < 25.7 ? 0.135 : 0.019, p.z)
    renderTargetScene = cf.renderScene || scene
  } else {
    const world = magic.update(t),
      prompt = magic.label()
    if (!magic.active) {
      updateAtmosphere(t)
      routeTarget = choose()
      path.route(p, routeTarget, t)
      post.setMood({
        bloom: ending === 'rio' ? 0.32 : 0.22,
        threshold: ending === 'rio' ? 0.88 : 1.04,
        exposure: ending === 'rio' ? 1.0 : 0.98,
        vignette: 0.16,
        warmth: 0.06,
      })
    } else {
      post.setMood({ bloom: 0.28, threshold: 0.92, exposure: 1.02, vignette: 0.2, warmth: 0.05 })
    }

    $('#chapter').textContent = magic.active ? 'Encantos de las casas' : checkpoint()
    $('#target').textContent = magic.active
      ? 'Acércate y pulsa E'
      : routeTarget
        ? routeTarget[2] +
          '  ·  ' +
          Math.round(Math.hypot(routeTarget[0] - p.x, routeTarget[1] - p.z)) +
          ' m'
        : 'J  ·  Cuaderno'
    $('#arrow').hidden = magic.active || !routeTarget
    if (routeTarget)
      $('#arrow').style.transform =
        'rotate(' + (Math.atan2(routeTarget[0] - p.x, p.z - routeTarget[1]) + yaw) + 'rad)'
    $('#action').hidden = !!menu || (!prompt && (magic.active || near < 0))
    $('#action').textContent =
      'E   ·   ' +
      (prompt ||
        (near === 0 && stage === 3
          ? 'Abrir el cauce'
          : near === 8 && ready() && stage < 3
            ? 'Embarcar'
            : encounters[near]?.[2] || ''))
    $('#text').hidden = now > msgUntil || !!menu
    $('#task').textContent = magic.active ? magic.goal : objective()
    $('#count').textContent = magic.active
      ? magic.score
      : stage === 3
        ? ''
        : ready()
          ? stage + ' / 3'
          : found.size + ' / 5'
    if (!magic.active) contact.position.set(p.x, p.z > 16.35 && p.z < 25.7 ? 0.135 : 0.019, p.z)
    renderTargetScene = world
  }
  cam.updateMatrixWorld()
  focus.value.copy(p)
  focus.value.y += 1
  focus.value.applyMatrix4(cam.matrixWorldInverse)
  lastRenderScene = renderTargetScene
  post.render(renderTargetScene, cam)
  requestAnimationFrame(tick)
}

if (typeof window !== 'undefined') {
  window.__MACONDO_TELEMETRY__ = {
    mode: _bundle && _bundle.manifest ? 'modular' : 'offline',
    bootStartMs: (_bundle && _bundle.bootStartMs) || performance.now(),
    getFirstFrameMs: () => firstFrameMs,
    getRenderInfo: () => {
      const s = post.getLastSceneStats ? post.getLastSceneStats() : null
      return {
        calls: s ? s.calls : gl.info.render.calls,
        triangles: s ? s.triangles : gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      }
    },
    getActiveChapter: () => chronicle.getState().current,
    getChronicle: () => chronicle.getState(),
    getPlayerPos: () => ({ x: p.x, y: p.y, z: p.z, yaw }),
    getCap2State: () => cap2.getState(),
    getCap3State: () => cap3.getState(),
    getCap4State: () => cap4.getState(),
    getCap5State: () => cap5.getState(),
    getCap6State: () => cap6.getState(),
    getChapterState: (slug) => getChapterModule(slug)?.getState?.() || null,
    selectChapter: (slug) => enterChapter(slug),
    openChronicle,
    openAlbum: (era) => album.open(era),
    getAlbumLastPostcard: () => album.getLastPostcardDataUrl(),
    getPostalLastPostcard: () => postcardMode.getLastPostcardDataUrl(),
    getPostcardMode: () => postcardMode.active,
    getNextEpoch,
    getReverbLevel: () => audio.getReverbLevel(),
    audio: {
      getReverbLevel: () => audio.getReverbLevel(),
    },
    registerChapterModule,
    registerChapterAssets({ models, assets: extraAssets, art: extraArt, audio: extraAudio } = {}) {
      if (models) registerModels(models)
      if (extraAssets) Object.assign(assets, extraAssets)
      if (extraArt) Object.assign(art, extraArt)
      if (extraAudio) {
        Object.assign(audioAssets, extraAudio)
        audio.registerTracks(extraAudio)
      }
    },
  }
}

requestAnimationFrame(tick)
