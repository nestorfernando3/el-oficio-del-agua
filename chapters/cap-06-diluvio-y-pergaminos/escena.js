// Escena 3D de la Época VI — El diluvio y los pergaminos (Gran Epílogo de Macondo).
// Código original bajo licencia GPL-3.0; arte, shaders y ambientación originales bajo CC BY-SA 4.0.

import * as T from 'three'

const { sin, cos, abs, atan2, hypot, min, max, PI } = Math

// Generador determinista (Mulberry32) para lluvia, charcos, folios y estrellas sin ruido aleatorio.
function makeRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function angleLerp(cur, target, alpha) {
  const diff = ((target - cur + PI * 3) % (PI * 2)) - PI
  return cur + diff * alpha
}

function hasSolved(solvedSet, id) {
  if (!solvedSet) return false
  if (typeof solvedSet.has === 'function') return solvedSet.has(id)
  if (Array.isArray(solvedSet)) return solvedSet.includes(id)
  return Boolean(solvedSet[id])
}

function readPos(p) {
  if (!p) return [0, 32]
  if (Array.isArray(p)) return [p[0] || 0, p[1] ?? 32]
  return [p.x || 0, p.z ?? 32]
}

function createGlowTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 96
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.16, 'rgba(255,246,214,0.85)')
  g.addColorStop(0.42, 'rgba(255,204,120,0.34)')
  g.addColorStop(0.72, 'rgba(255,168,84,0.08)')
  g.addColorStop(1, 'rgba(255,168,84,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function createParchmentPageTexture() {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 320
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 256, 320)
  g.addColorStop(0, '#f4e3bc')
  g.addColorStop(0.5, '#ebd29d')
  g.addColorStop(1, '#dcba7c')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 320)

  // Doble marco caligráfico dorado-sepia
  c.strokeStyle = 'rgba(130, 82, 34, 0.72)'
  c.lineWidth = 4
  c.strokeRect(14, 14, 228, 292)
  c.strokeStyle = 'rgba(202, 148, 56, 0.75)'
  c.lineWidth = 2
  c.strokeRect(22, 22, 212, 276)

  // Sello solar superior
  c.strokeStyle = 'rgba(168, 108, 36, 0.85)'
  c.lineWidth = 2.4
  c.beginPath()
  c.arc(128, 66, 22, 0, PI * 2)
  c.stroke()
  c.beginPath()
  c.arc(128, 66, 10, 0, PI * 2)
  c.stroke()

  // Renglones estilizados de manuscrito
  c.strokeStyle = 'rgba(78, 49, 24, 0.72)'
  c.lineWidth = 3
  for (let row = 0; row < 10; row++) {
    const y = 110 + row * 17
    c.beginPath()
    c.moveTo(38, y)
    for (let x = 44; x <= 216; x += 12) {
      const wave = sin(x * 0.14 + row * 1.3) * 2.2
      c.lineTo(x, y + wave)
    }
    c.stroke()
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function mountCap6Scene({
  scene,
  cam,
  sun,
  hemi,
  sky,
  post,
  prop,
  hasModel,
  getTexture,
  inhabitant,
} = {}) {
  const root = new T.Group()
  root.name = 'cap-06-diluvio-y-pergaminos'

  const ownedGeos = []
  const ownedMats = []
  const ownedTexs = []
  const trackGeo = (g) => (ownedGeos.push(g), g)
  const trackMat = (m) => (ownedMats.push(m), m)
  const trackTex = (tx) => (ownedTexs.push(tx), tx)

  const checkModel = (id, part) => {
    if (typeof hasModel !== 'function') return false
    try {
      return Boolean(part ? hasModel(id, part) : hasModel(id))
    } catch {
      return false
    }
  }

  const placePropSafe = (parent, id, x, y, z, scale, ry, fallbackBuilder) => {
    if (typeof prop === 'function' && checkModel(id)) {
      try {
        return prop(parent, id, x, y, z, scale, ry)
      } catch {
        // Respaldo escultórico si el GLB no está disponible
      }
    }
    const g = fallbackBuilder()
    g.position.set(x, y, z)
    g.rotation.y = ry
    g.scale.setScalar(scale)
    parent.add(g)
    return g
  }

  // --- 1. Instantánea fiel del ambiente de Cap. 1 para restaurarlo 100% en dispose() ---
  const prevBackground = scene?.background ? scene.background.clone() : null
  const prevFog = scene?.fog || null
  const prevFogState = prevFog
    ? {
        color: prevFog.color ? prevFog.color.clone() : null,
        density: prevFog.density,
        near: prevFog.near,
        far: prevFog.far,
      }
    : null
  const prevSun = sun
    ? {
        color: sun.color.clone(),
        intensity: sun.intensity,
        position: sun.position.clone(),
      }
    : null
  const prevHemi = hemi
    ? {
        color: hemi.color.clone(),
        groundColor: hemi.groundColor.clone(),
        intensity: hemi.intensity,
      }
    : null
  const prevSky = sky
    ? {
        visible: sky.visible,
        color: sky.material?.color ? sky.material.color.clone() : null,
        childrenVis: sky.children.map((ch) => ch.visible),
      }
    : null
  const prevPostMood =
    typeof post?.getMood === 'function'
      ? { ...post.getMood() }
      : { bloom: 0.22, threshold: 1.04, exposure: 0.98, vignette: 0.16, warmth: 0.06 }

  // --- 2. Atmósfera inicial: diluvio caribeño plata-turquesa que se abrirá hacia atardecer de oro ---
  const bgStorm = new T.Color(0x182b36)
  const bgGolden = new T.Color(0x4b3b42)
  const fogStorm = new T.Color(0x27424d)
  const fogGolden = new T.Color(0x765c4a)
  const sunStorm = new T.Color(0xa6c8de)
  const sunGolden = new T.Color(0xffb562)
  const hemiSkyStorm = new T.Color(0x6d98ad)
  const hemiSkyGolden = new T.Color(0xaed0ea)
  const hemiGroundStorm = new T.Color(0x283a40)
  const hemiGroundGolden = new T.Color(0xc2864d)
  const tmpColor = new T.Color()

  if (scene) {
    scene.background = bgStorm.clone()
    scene.fog = new T.FogExp2(fogStorm.getHex(), 0.0086)
    scene.add(root)
  }
  if (sun) {
    sun.color.copy(sunStorm)
    sun.intensity = 0.98
    sun.position.set(-40, 26, -32)
  }
  if (hemi) {
    hemi.color.copy(hemiSkyStorm)
    hemi.groundColor.copy(hemiGroundStorm)
    hemi.intensity = 0.88
  }
  if (sky) {
    sky.visible = false
  }
  if (typeof post?.setMood === 'function') {
    post.setMood({ bloom: 0.34, threshold: 0.94, exposure: 0.98, vignette: 0.34, warmth: -0.04 })
  }

  // --- 3. Cúpula de cielo del Diluvio (nubes monzónicas plata-turquesa -> claro de oro al atardecer) ---
  const skyUniforms = {
    uTime: { value: 0 },
    uRainCalm: { value: 0 },
    uWindClear: { value: 0 },
    uFogColor: { value: fogStorm.clone() },
  }
  const monsoonDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(162, 48, 28)),
    trackMat(
      new T.ShaderMaterial({
        side: T.BackSide,
        fog: false,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uRainCalm;
          uniform float uWindClear;
          uniform vec3 uFogColor;
          varying vec3 vDir;

          float cloudPattern(vec3 d, float t) {
            float a = sin(d.x * 7.2 + t * 0.16) * cos(d.z * 6.8 - t * 0.11);
            float b = sin((d.x - d.z) * 12.5 - t * 0.22) * cos((d.x + d.z) * 9.4 + t * 0.14);
            return clamp(0.5 + 0.32 * a + 0.22 * b, 0.0, 1.0);
          }

          void main() {
            float y = vDir.y;

            // Paleta monzónica plata-pizarra-turquesa
            vec3 stormHoriz  = vec3(0.24, 0.39, 0.44);
            vec3 stormMid    = vec3(0.14, 0.25, 0.33);
            vec3 stormZenith = vec3(0.07, 0.13, 0.20);

            // Paleta de escampada dorada (cuando el viento final abre las nubes)
            vec3 goldHoriz   = vec3(0.95, 0.62, 0.31);
            vec3 goldBlush   = vec3(0.76, 0.42, 0.34);
            vec3 goldZenith  = vec3(0.18, 0.34, 0.50);

            vec3 horiz = mix(stormHoriz, goldHoriz, uWindClear);
            vec3 mid   = mix(stormMid, goldBlush, uWindClear * 0.85);
            vec3 zen   = mix(stormZenith, goldZenith, uWindClear);

            vec3 col;
            if (y >= 0.0) {
              float t1 = smoothstep(0.0, 0.22, y);
              float t2 = smoothstep(0.16, 0.64, y);
              col = mix(horiz, mid, t1);
              col = mix(col, zen, t2);
            } else {
              col = uFogColor;
            }

            // Bandas de nubes cargadas que se parten con el viento final
            float clouds = cloudPattern(vDir, uTime);
            float cloudBand = smoothstep(0.06, 0.28, y) * smoothstep(0.95, 0.28, y);
            float cover = mix(0.72, 0.26, uWindClear) * mix(1.0, 0.82, uRainCalm);
            vec3 cloudDark = mix(vec3(0.06, 0.12, 0.16), vec3(0.38, 0.25, 0.27), uWindClear);
            vec3 cloudRim  = mix(vec3(0.32, 0.48, 0.54), vec3(0.96, 0.72, 0.36), uWindClear);
            col = mix(col, mix(cloudDark, cloudRim, smoothstep(0.45, 0.88, clouds)), cloudBand * cover * clouds);

            // Resplandor solar rompiendo las nubes en el poniente
            vec3 sunDir = normalize(vec3(-40.0, 22.0, -34.0));
            float sunAmt = max(0.0, dot(vDir, sunDir));
            float breakGlow = (0.14 + uRainCalm * 0.12 + uWindClear * 0.92);
            col += vec3(0.95, 0.68, 0.34) * pow(sunAmt, 4.5) * 0.44 * breakGlow * smoothstep(0.02, 0.18, y);
            col += vec3(1.0, 0.90, 0.64) * pow(sunAmt, 26.0) * 0.52 * uWindClear * smoothstep(0.02, 0.18, y);

            // Destello distante muy sutil de relámpago de calor antes de que el viento despeje
            float flashWave = pow(max(0.0, sin(uTime * 0.55) * sin(uTime * 2.13 + 1.4)), 14.0);
            col += vec3(0.55, 0.78, 0.90) * flashWave * (1.0 - uWindClear) * (1.0 - uRainCalm * 0.5) * 0.14 * cloudBand;

            // Fundido exacto del horizonte inferior con el color lineal de la niebla (cero corte entre suelo y cielo)
            float horizonFog = smoothstep(0.0, 0.14, y);
            col = mix(uFogColor, col, horizonFog);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  )
  monsoonDome.renderOrder = -20
  root.add(monsoonDome)

  // --- 4. Materiales compartidos propios de Cap. 6 ---
  const glowTex = trackTex(createGlowTexture())
  const pageTex = trackTex(createParchmentPageTexture())
  const rng = makeRng(20260606)

  const cloneSurfaceTex = (id, rx, ry, srgb = true) => {
    if (typeof getTexture !== 'function') return null
    try {
      const base = getTexture(id)
      if (!base) return null
      const c = base.clone()
      c.wrapS = c.wrapT = T.RepeatWrapping
      c.repeat.set(rx, ry)
      c.anisotropy = 4
      if (srgb) c.colorSpace = T.SRGBColorSpace
      c.needsUpdate = true
      return trackTex(c)
    } catch {
      return null
    }
  }

  const mWetCedar = trackMat(
    new T.MeshStandardMaterial({
      color: 0x5c3a22,
      map: cloneSurfaceTex('wood_table_worn', 2, 2, true),
      roughness: 0.46,
      metalness: 0.08,
    }),
  )
  const mDarkTimber = trackMat(new T.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.54, metalness: 0.08 }))
  const mWetStone = trackMat(new T.MeshStandardMaterial({ color: 0x53636d, roughness: 0.52, metalness: 0.1 }))
  const mCarvedStone = trackMat(new T.MeshStandardMaterial({ color: 0x6f7a80, roughness: 0.62, metalness: 0.08 }))
  const mBronze = trackMat(new T.MeshStandardMaterial({ color: 0xb98236, roughness: 0.3, metalness: 0.84 }))
  const mBrightGold = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf0c258,
      emissive: 0x73490e,
      emissiveIntensity: 0.32,
      roughness: 0.24,
      metalness: 0.88,
    }),
  )
  const mIron = trackMat(new T.MeshStandardMaterial({ color: 0x2c363f, roughness: 0.42, metalness: 0.78 }))
  const mParchment = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf4e4be,
      map: pageTex,
      emissive: 0x6b4512,
      emissiveIntensity: 0.28,
      roughness: 0.72,
      metalness: 0.04,
      side: T.DoubleSide,
    }),
  )
  const mStormGlass = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffd888,
      emissive: 0xff9e32,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.08,
    }),
  )
  const mSanctuaryRoof = trackMat(new T.MeshStandardMaterial({ color: 0x2f434e, roughness: 0.64, metalness: 0.14 }))
  const mCanvasTarp = trackMat(
    new T.MeshStandardMaterial({ color: 0x455e68, roughness: 0.84, metalness: 0.04, side: T.DoubleSide }),
  )

  const addHalo = (parent, x, y, z, hex, size, opacity = 0.55) => {
    const sp = new T.Sprite(
      trackMat(
        new T.SpriteMaterial({
          map: glowTex,
          color: hex,
          blending: T.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity,
        }),
      ),
    )
    sp.position.set(x, y, z)
    sp.scale.setScalar(size)
    parent.add(sp)
    return sp
  }

  // --- 5. Faroles de tormenta en bronce (`farol_tormenta_bronce`) y su sistema de encendido (Payoff #1) ---
  const beaconHalos = []
  const beaconLights = []
  const buildLanternFallback = () => {
    const g = new T.Group()
    const base = new T.Mesh(trackGeo(new T.CylinderGeometry(0.2, 0.28, 0.34, 8)), mWetStone)
    base.position.y = 0.17
    const post = new T.Mesh(trackGeo(new T.CylinderGeometry(0.065, 0.085, 2.55, 8)), mIron)
    post.position.y = 1.55
    const collar = new T.Mesh(trackGeo(new T.CylinderGeometry(0.14, 0.12, 0.14, 8)), mBronze)
    collar.position.y = 2.75
    const cage = new T.Mesh(trackGeo(new T.CylinderGeometry(0.18, 0.14, 0.44, 6)), mStormGlass)
    cage.position.y = 3.04
    const cap = new T.Mesh(trackGeo(new T.ConeGeometry(0.28, 0.24, 6)), mBronze)
    cap.position.y = 3.36
    g.add(base, post, collar, cage, cap)
    return g
  }

  const beaconSpecs = [
    { x: -2.55, z: 25.8, ry: 0.35, light: true },
    { x: 2.55, z: 25.8, ry: -0.35, light: true },
    { x: -2.65, z: 16.2, ry: 0.4, light: true },
    { x: 2.65, z: 16.2, ry: -0.4, light: false },
    { x: -2.85, z: 12.0, ry: PI / 2, light: true },
    { x: 2.85, z: 12.0, ry: -PI / 2, light: false },
    { x: -3.6, z: 5.5, ry: 0.5, light: false },
    { x: 3.6, z: 5.5, ry: -0.5, light: true },
    { x: -4.0, z: -3.2, ry: 0.6, light: false },
    { x: 4.0, z: -3.2, ry: -0.6, light: true },
    { x: -4.0, z: -9.4, ry: 2.4, light: false },
    { x: 4.0, z: -9.4, ry: -2.4, light: false },
    { x: 13.0, z: -14.2, ry: -0.6, light: true },
    { x: -13.0, z: -14.2, ry: 0.6, light: true },
    { x: -3.5, z: -26.2, ry: 0.3, light: true },
    { x: 3.5, z: -26.2, ry: -0.3, light: false },
  ]

  for (let i = 0; i < beaconSpecs.length; i++) {
    const b = beaconSpecs[i]
    const g = new T.Group()
    g.position.set(b.x, 0, b.z)
    root.add(g)
    placePropSafe(g, 'farol_tormenta_bronce', 0, 0, 0, 1, b.ry, buildLanternFallback)
    // Altura calibrada al núcleo de llama real de farol_tormenta_bronce.glb (bbox y ∈ [0, 2.58], llama y ≈ 1.96)
    const halo = addHalo(g, 0, 1.96, 0, 0xffbe58, 2.35, 0.48)
    beaconHalos.push({ sprite: halo, phase: i * 0.7 })
    if (b.light) {
      const pl = new T.PointLight(0xffae4a, 1.55, 16, 1.55)
      pl.position.set(0, 2.05, 0)
      g.add(pl)
      beaconLights.push(pl)
    }
  }

  // --- 6. Pasarelas elevadas de tablas (`pasarela_lluvia_tablas`), entablado caminable y compuertas en (0, 12) ---
  const buildWalkwayFallback = () => {
    const g = new T.Group()
    const beamGeo = trackGeo(new T.BoxGeometry(5.2, 0.14, 0.18))
    for (const bz of [-0.72, 0.72]) {
      const beam = new T.Mesh(beamGeo, mDarkTimber)
      beam.position.set(0, 0.48, bz)
      g.add(beam)
    }
    const plankGeo = trackGeo(new T.BoxGeometry(0.32, 0.08, 1.72))
    for (let i = -7; i <= 7; i++) {
      const plank = new T.Mesh(plankGeo, mWetCedar)
      plank.position.set(i * 0.36, 0.58, 0)
      plank.receiveShadow = true
      g.add(plank)
    }
    return g
  }

  // Pasarelas elevadas `pasarela_lluvia_tablas` (5.94m en X × 2.10m en Z) bordeando las riberas inundadas
  // y los flancos de la plaza (cero solapamiento con puente, casas ni rutas caminables)
  const elevatedWalkwayCoords = [
    [-6.4, 17.45, 0, 0.94],
    [6.4, 17.45, 0, 0.94],
    [-11.0, -12.2, 0, 0.85],
    [11.0, -12.2, 0, 0.85],
  ]
  for (const [wx, wz, wry, wsc] of elevatedWalkwayCoords) {
    placePropSafe(root, 'pasarela_lluvia_tablas', wx, 0, wz, wsc, wry, buildWalkwayFallback)
  }

  // Entablado bajo a ras de suelo (y = 0.04 m) sobre la calle mayor anegada para caminar con fluidez sin tropiezos
  const duckboardPlankGeo = trackGeo(new T.BoxGeometry(2.35, 0.045, 0.34))
  const duckboardSpans = [
    [0, 26.2, 31.4],
    [0, 5.2, 15.8],
    [0, -15.4, -8.8],
  ]
  for (const [cx, z0, z1] of duckboardSpans) {
    for (let z = z0; z <= z1; z += 0.44) {
      const pl = new T.Mesh(duckboardPlankGeo, mWetCedar)
      pl.position.set(cx, 0.026, z)
      pl.receiveShadow = true
      root.add(pl)
    }
  }

  // Estación 1: Compuertas de los diques flanqueando la pasarela en (0, 12) — eje central libre para caminar
  const diquesGroup = new T.Group()
  diquesGroup.name = 'estacion-diques'
  diquesGroup.position.set(0, 0, 12)
  root.add(diquesGroup)

  const sluiceWheels = []
  for (const sx of [-2.15, 2.15]) {
    const pier = new T.Group()
    pier.position.set(sx, 0, 0)
    const postL = new T.Mesh(trackGeo(new T.BoxGeometry(0.24, 1.85, 0.24)), mDarkTimber)
    postL.position.set(0, 0.92, -0.42)
    const postR = postL.clone()
    postR.position.z = 0.42
    const cross = new T.Mesh(trackGeo(new T.BoxGeometry(0.32, 0.2, 1.24)), mWetCedar)
    cross.position.set(0, 1.78, 0)
    const gateBoard = new T.Mesh(trackGeo(new T.BoxGeometry(0.14, 0.92, 0.74)), mWetCedar)
    gateBoard.position.set(0, 0.56, 0)
    const wheel = new T.Mesh(trackGeo(new T.TorusGeometry(0.32, 0.045, 8, 18)), mBronze)
    wheel.position.set(0, 1.48, 0)
    wheel.rotation.y = PI / 2
    const spokeA = new T.Mesh(trackGeo(new T.BoxGeometry(0.05, 0.6, 0.05)), mBronze)
    const spokeB = new T.Mesh(trackGeo(new T.BoxGeometry(0.05, 0.05, 0.6)), mBronze)
    wheel.add(spokeA, spokeB)
    sluiceWheels.push(wheel)
    pier.add(postL, postR, cross, gateBoard, wheel)
    diquesGroup.add(pier)
  }

  // Payoff #1: cintas luminosas de drenaje fluyendo limpias desde los diques hacia el río sur
  const drainUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const drainMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: drainUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float flow = 0.55 + 0.45 * sin(vUv.y * 24.0 - uTime * 4.5);
          float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float endFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
          vec3 col = mix(vec3(0.32, 0.82, 0.88), vec3(0.98, 0.84, 0.48), flow * 0.45);
          float a = flow * edge * endFade * uAlpha * 0.62;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
        }
      `,
    }),
  )
  const drainRibbons = new T.Group()
  for (const dx of [-2.15, 2.15]) {
    const rib = new T.Mesh(trackGeo(new T.PlaneGeometry(0.85, 7.6)), drainMat)
    rib.rotation.x = -PI / 2
    rib.position.set(dx, 0.05, 2.6)
    drainRibbons.add(rib)
  }
  drainRibbons.visible = false
  diquesGroup.add(drainRibbons)

  // --- 7. Barcas de refugio del diluvio (`barca_refugio_diluvio`) ---
  const buildBoatFallback = () => {
    const g = new T.Group()
    const hull = new T.Mesh(trackGeo(new T.CylinderGeometry(0.62, 0.44, 3.2, 8)), mWetCedar)
    hull.rotation.z = PI / 2
    hull.scale.set(0.56, 1, 1.15)
    hull.position.y = 0.26
    const rim = new T.Mesh(trackGeo(new T.TorusGeometry(0.95, 0.07, 6, 14)), mDarkTimber)
    rim.rotation.x = PI / 2
    rim.scale.set(1.55, 0.65, 1)
    rim.position.y = 0.52
    const bench = new T.Mesh(trackGeo(new T.BoxGeometry(0.32, 0.08, 1.05)), mWetCedar)
    bench.position.set(0, 0.44, 0)
    const canopyArch = new T.Mesh(trackGeo(new T.TorusGeometry(0.58, 0.035, 6, 14, PI)), mBronze)
    canopyArch.position.set(-0.5, 0.54, 0)
    canopyArch.rotation.y = PI / 2
    const tarp = new T.Mesh(trackGeo(new T.CylinderGeometry(0.6, 0.6, 1.25, 10, 1, true, 0, PI)), mCanvasTarp)
    tarp.rotation.z = PI / 2
    tarp.position.set(-0.5, 0.54, 0)
    g.add(hull, rim, bench, canopyArch, tarp)
    return g
  }

  const refugeBoats = []
  const boatPlacements = [
    // Flotando directamente sobre el río crecido a ambos lados del puente central (visibles en Cap6_Diluvio.png)
    [-5.6, -0.14, 20.6, 0.22],
    [5.9, -0.14, 19.8, -0.28],
    [-12.2, -0.14, 22.2, 0.12],
  ]
  for (let i = 0; i < boatPlacements.length; i++) {
    const [bx, by, bz, bry] = boatPlacements[i]
    const bGroup = new T.Group()
    bGroup.position.set(bx, by, bz)
    root.add(bGroup)
    placePropSafe(bGroup, 'barca_refugio_diluvio', 0, 0, 0, 1, bry, buildBoatFallback)
    refugeBoats.push({ group: bGroup, baseY: by, phase: i * 1.9 })
  }

  // --- 8. Estación 2 · Mesa de los Pergaminos en (16, -12) (`mesa_pergaminos_luz` + `estanteria_manuscritos`) ---
  const scrollGroup = new T.Group()
  scrollGroup.name = 'estacion-pergaminos'
  scrollGroup.position.set(16, 0, -12)
  root.add(scrollGroup)

  const buildScrollTableFallback = () => {
    const g = new T.Group()
    const top = new T.Mesh(trackGeo(new T.BoxGeometry(2.15, 0.14, 1.25)), mWetCedar)
    top.position.y = 0.94
    g.add(top)
    const legGeo = trackGeo(new T.BoxGeometry(0.12, 0.94, 0.12))
    for (const lx of [-0.92, 0.92]) {
      for (const lz of [-0.48, 0.48]) {
        const leg = new T.Mesh(legGeo, mDarkTimber)
        leg.position.set(lx, 0.47, lz)
        g.add(leg)
      }
    }
    const openSheet = new T.Mesh(trackGeo(new T.PlaneGeometry(1.18, 0.78)), mParchment)
    openSheet.rotation.x = -PI / 2
    openSheet.position.set(0, 1.03, 0.04)
    const ringOuter = new T.Mesh(trackGeo(new T.TorusGeometry(0.32, 0.025, 8, 24)), mBrightGold)
    ringOuter.rotation.x = PI / 2
    ringOuter.position.set(0, 1.06, 0.04)
    const ringInner = new T.Mesh(trackGeo(new T.TorusGeometry(0.18, 0.022, 8, 20)), mBronze)
    ringInner.rotation.x = PI / 2
    ringInner.position.set(0, 1.07, 0.04)
    const lampBase = new T.Mesh(trackGeo(new T.CylinderGeometry(0.1, 0.14, 0.18, 10)), mBronze)
    lampBase.position.set(0.74, 1.09, -0.3)
    const lampBulb = new T.Mesh(trackGeo(new T.SphereGeometry(0.11, 10, 8)), mStormGlass)
    lampBulb.position.set(0.74, 1.28, -0.3)
    g.add(openSheet, ringOuter, ringInner, lampBase, lampBulb)
    return g
  }

  const buildBookshelfFallback = () => {
    const g = new T.Group()
    const frame = new T.Mesh(trackGeo(new T.BoxGeometry(2.3, 2.75, 0.56)), mDarkTimber)
    frame.position.y = 1.38
    g.add(frame)
    for (let s = 0; s < 4; s++) {
      const shelf = new T.Mesh(trackGeo(new T.BoxGeometry(2.14, 0.08, 0.48)), mWetCedar)
      shelf.position.set(0, 0.48 + s * 0.62, 0.05)
      g.add(shelf)
      for (let r = -3; r <= 3; r++) {
        const scroll = new T.Mesh(trackGeo(new T.CylinderGeometry(0.055, 0.055, 0.34, 8)), mParchment)
        scroll.rotation.x = PI / 2
        scroll.position.set(r * 0.28, 0.6 + s * 0.62, 0.14)
        g.add(scroll)
      }
    }
    return g
  }

  placePropSafe(scrollGroup, 'mesa_pergaminos_luz', 0, 0, -0.2, 1, -0.28, buildScrollTableFallback)
  placePropSafe(scrollGroup, 'estanteria_manuscritos', 0.4, 0, -1.75, 1, 0, buildBookshelfFallback)

  // Toldo ligero de madera protegiendo los pergaminos de la lluvia
  const scrollCanopy = new T.Group()
  for (const px of [-1.7, 1.7]) {
    for (const pz of [-2.1, 0.85]) {
      const post = new T.Mesh(trackGeo(new T.CylinderGeometry(0.06, 0.075, 3.05, 8)), mDarkTimber)
      post.position.set(px, 1.52, pz)
      scrollCanopy.add(post)
    }
  }
  const canopyRoof = new T.Mesh(trackGeo(new T.BoxGeometry(3.85, 0.12, 3.35)), mSanctuaryRoof)
  canopyRoof.position.set(0, 3.08, -0.62)
  canopyRoof.rotation.x = 0.09
  scrollCanopy.add(canopyRoof)
  scrollGroup.add(scrollCanopy)

  const scrollLampLight = new T.PointLight(0xffbe5c, 1.8, 12, 1.55)
  scrollLampLight.position.set(0.4, 1.9, -0.2)
  scrollGroup.add(scrollLampLight)
  const scrollHalo = addHalo(scrollGroup, 0.4, 1.75, -0.2, 0xffd072, 2.2, 0.46)

  // Payoff #2 (`cap6_pergaminos`): 12 manuscritos luminosos levitando sobre la plaza y la mesa
  const floatingScrollsGroup = new T.Group()
  floatingScrollsGroup.visible = false
  root.add(floatingScrollsGroup)
  const floatPageGeo = trackGeo(new T.PlaneGeometry(0.56, 0.72, 4, 4))
  // Curvatura suave de hoja suspendida en el aire
  const fPos = floatPageGeo.attributes.position
  for (let i = 0; i < fPos.count; i++) {
    const px = fPos.getX(i)
    const py = fPos.getY(i)
    fPos.setZ(i, sin(px * 4.5) * 0.06 + cos(py * 3.5) * 0.03)
  }
  floatPageGeo.computeVertexNormals()

  const floatingPageMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfff0c6,
      map: pageTex,
      emissive: 0xffb84a,
      emissiveIntensity: 0.92,
      roughness: 0.45,
      metalness: 0.05,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.94,
    }),
  )
  const floatingManuscripts = []
  for (let i = 0; i < 12; i++) {
    const m = new T.Mesh(floatPageGeo, floatingPageMat)
    const aroundPlaza = i >= 5
    const cx = aroundPlaza ? 0 : 16
    const cz = aroundPlaza ? -6 : -12
    const rad = aroundPlaza ? 5.2 + (i % 4) * 2.1 : 1.5 + (i % 3) * 0.65
    const baseY = aroundPlaza ? 3.2 + (i % 3) * 1.1 : 2.1 + (i % 3) * 0.65
    const h = addHalo(m, 0, 0, 0, 0xffd47a, 1.35, 0.48)
    floatingScrollsGroup.add(m)
    floatingManuscripts.push({
      mesh: m,
      halo: h,
      cx,
      cz,
      rad,
      baseY,
      angle: (i / 12) * PI * 2,
      speed: (aroundPlaza ? 0.28 : 0.62) * (i % 2 === 0 ? 1 : -1),
    })
  }

  // --- 9. Estación 3 · Veleta del Viento Final en (-16, -12) (`veleta_viento_final`) ---
  const windGroup = new T.Group()
  windGroup.name = 'estacion-viento'
  windGroup.position.set(-16, 0, -12)
  root.add(windGroup)

  let vaneRotor = null
  const buildVaneFallback = () => {
    const g = new T.Group()
    const plinth = new T.Mesh(trackGeo(new T.CylinderGeometry(0.92, 1.12, 0.65, 8)), mWetStone)
    plinth.position.y = 0.32
    const shaft = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.16, 3.65, 10)), mBronze)
    shaft.position.y = 2.4
    const crossA = new T.Mesh(trackGeo(new T.BoxGeometry(1.5, 0.06, 0.06)), mIron)
    crossA.position.y = 3.45
    const crossB = new T.Mesh(trackGeo(new T.BoxGeometry(0.06, 0.06, 1.5)), mIron)
    crossB.position.y = 3.45
    const rotor = new T.Group()
    rotor.position.y = 4.25
    const arrowShaft = new T.Mesh(trackGeo(new T.CylinderGeometry(0.035, 0.035, 2.25, 8)), mBrightGold)
    arrowShaft.rotation.z = PI / 2
    const arrowTip = new T.Mesh(trackGeo(new T.ConeGeometry(0.16, 0.44, 6)), mBrightGold)
    arrowTip.rotation.z = -PI / 2
    arrowTip.position.x = 1.22
    const fin = new T.Mesh(trackGeo(new T.BoxGeometry(0.58, 0.36, 0.04)), mBronze)
    fin.position.x = -0.92
    rotor.add(arrowShaft, arrowTip, fin)
    vaneRotor = rotor
    g.add(plinth, shaft, crossA, crossB, rotor)
    return g
  }

  const vaneMount = placePropSafe(windGroup, 'veleta_viento_final', 0, 0, 0, 1, 0.35, buildVaneFallback)

  // Payoff #3 (`cap6_viento`): espiral dorada ascendente abriendo las nubes del diluvio
  const windSpiralGroup = new T.Group()
  windSpiralGroup.visible = false
  windGroup.add(windSpiralGroup)

  const windSpiralUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const windSpiralMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: windSpiralUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float wave = 0.55 + 0.45 * sin(vUv.x * 28.0 - uTime * 5.2);
          float fadeEnds = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          vec3 col = mix(vec3(1.0, 0.78, 0.36), vec3(0.75, 0.95, 1.0), vUv.x * 0.42);
          float a = wave * fadeEnds * uAlpha * 0.78;
          if (a < 0.01) discard;
          gl_FragColor = vec4(col * 1.25, a);
        }
      `,
    }),
  )

  const windHelices = []
  for (let h = 0; h < 3; h++) {
    const pts = []
    for (let s = 0; s <= 36; s++) {
      const u = s / 36
      const ang = u * PI * 5.2 + (h * PI * 2) / 3
      const rad = 0.85 + u * 4.8
      pts.push(new T.Vector3(cos(ang) * rad, 1.0 + u * 16.5, sin(ang) * rad))
    }
    const curve = new T.CatmullRomCurve3(pts)
    const tube = new T.Mesh(trackGeo(new T.TubeGeometry(curve, 64, 0.085, 6, false)), windSpiralMat)
    windSpiralGroup.add(tube)
    windHelices.push(tube)
  }
  const windHalo = addHalo(windGroup, 0, 4.3, 0, 0xffd170, 2.8, 0.35)

  // --- 10. Estación 4 · Santuario de los Manuscritos en (0, -30) -> El Cuarto de los Pergaminos ---
  const sanctuaryGroup = new T.Group()
  sanctuaryGroup.name = 'estacion-encanto-santuario'
  sanctuaryGroup.position.set(0, 0, -30)
  root.add(sanctuaryGroup)

  const sBase = new T.Mesh(trackGeo(new T.CylinderGeometry(3.85, 4.15, 0.46, 16)), mWetStone)
  sBase.position.y = 0.23
  const sWall = new T.Mesh(trackGeo(new T.CylinderGeometry(3.45, 3.55, 3.85, 16)), mCarvedStone)
  sWall.position.y = 2.38
  const sDome = new T.Mesh(trackGeo(new T.SphereGeometry(3.6, 20, 12, 0, PI * 2, 0, PI * 0.52)), mSanctuaryRoof)
  sDome.position.y = 4.25
  const sFinial = new T.Mesh(trackGeo(new T.TorusGeometry(0.55, 0.06, 8, 22)), mBrightGold)
  sFinial.position.y = 8.15
  const sOculus = new T.Mesh(trackGeo(new T.CylinderGeometry(0.72, 0.78, 0.25, 16)), mBronze)
  sOculus.position.y = 7.75
  sanctuaryGroup.add(sBase, sWall, sDome, sOculus, sFinial)

  // Estanterías exteriores flanqueando el pórtico del Santuario
  placePropSafe(sanctuaryGroup, 'estanteria_manuscritos', -2.75, 0.2, 2.35, 0.85, 0.42, buildBookshelfFallback)
  placePropSafe(sanctuaryGroup, 'estanteria_manuscritos', 2.75, 0.2, 2.35, 0.85, -0.42, buildBookshelfFallback)

  // Pórtico sur luminoso de entrada al Cuarto de los Pergaminos
  const archFrameL = new T.Mesh(trackGeo(new T.BoxGeometry(0.32, 3.15, 0.56)), mWetCedar)
  archFrameL.position.set(-1.18, 1.8, 3.35)
  const archFrameR = archFrameL.clone()
  archFrameR.position.x = 1.18
  const archLintel = new T.Mesh(trackGeo(new T.BoxGeometry(2.85, 0.34, 0.68)), mBronze)
  archLintel.position.set(0, 3.45, 3.35)
  sanctuaryGroup.add(archFrameL, archFrameR, archLintel)

  const portalUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const portalDoor = new T.Mesh(
    trackGeo(new T.PlaneGeometry(2.05, 2.95)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: portalUniforms,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uSolved;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - vec2(0.5, 0.48);
            float d = length(p * vec2(1.2, 0.9));
            float swirl = 0.5 + 0.5 * sin(d * 18.0 - uTime * 2.6 + atan(p.y, p.x) * 3.0);
            float frame = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                        * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
            vec3 amber = vec3(1.0, 0.78, 0.34);
            vec3 teal  = vec3(0.45, 0.90, 0.96);
            vec3 col = mix(amber, teal, 0.25 + 0.32 * swirl + uSolved * 0.2);
            float a = frame * (0.42 + 0.34 * swirl + uSolved * 0.22);
            if (a < 0.01) discard;
            gl_FragColor = vec4(col * 1.15, a);
          }
        `,
      }),
    ),
  )
  portalDoor.position.set(0, 1.82, 3.55)
  sanctuaryGroup.add(portalDoor)
  const portalLight = new T.PointLight(0xffc966, 2.2, 16, 1.5)
  portalLight.position.set(0, 2.4, 4.1)
  sanctuaryGroup.add(portalLight)
  const portalHalo = addHalo(sanctuaryGroup, 0, 2.1, 3.7, 0xffd074, 3.2, 0.46)

  // --- 11. Estación 5 · Monolito del Círculo del Agua en (0, -6) (`monolito_circulo_agua`) ---
  const monolithGroup = new T.Group()
  monolithGroup.name = 'estacion-cierre-monolito'
  monolithGroup.position.set(0, 0, -6)
  root.add(monolithGroup)

  const buildMonolithFallback = () => {
    const g = new T.Group()
    const base = new T.Mesh(trackGeo(new T.CylinderGeometry(1.05, 1.28, 0.45, 8)), mWetStone)
    base.position.y = 0.22
    const obelisk = new T.Mesh(trackGeo(new T.CylinderGeometry(0.42, 0.68, 2.75, 6)), mCarvedStone)
    obelisk.position.y = 1.78
    const bandA = new T.Mesh(trackGeo(new T.TorusGeometry(0.58, 0.045, 8, 24)), mBronze)
    bandA.rotation.x = PI / 2
    bandA.position.y = 1.35
    const bandB = new T.Mesh(trackGeo(new T.TorusGeometry(0.5, 0.045, 8, 24)), mBrightGold)
    bandB.rotation.x = PI / 2
    bandB.position.y = 2.35
    const crown = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.32, 0)), mBrightGold)
    crown.position.y = 3.45
    g.add(base, obelisk, bandA, bandB, crown)
    return g
  }

  placePropSafe(monolithGroup, 'monolito_circulo_agua', 0, 0, 0, 1, 0, buildMonolithFallback)

  // Payoff #4 (`encantoSolved`): halo dorado de las 6 épocas levitando sobre el Monolito + pilar de luz
  const epochHaloGroup = new T.Group()
  epochHaloGroup.position.set(0, 3.75, 0)
  epochHaloGroup.visible = false
  monolithGroup.add(epochHaloGroup)

  const haloRingOuter = new T.Mesh(trackGeo(new T.TorusGeometry(1.55, 0.048, 10, 48)), mBrightGold)
  haloRingOuter.rotation.x = PI / 2
  const haloRingMid = new T.Mesh(trackGeo(new T.TorusGeometry(1.18, 0.036, 10, 40)), mBrightGold)
  haloRingMid.rotation.x = PI / 3
  const haloRingInner = new T.Mesh(trackGeo(new T.TorusGeometry(0.84, 0.032, 10, 32)), mBronze)
  haloRingInner.rotation.y = PI / 4
  epochHaloGroup.add(haloRingOuter, haloRingMid, haloRingInner)

  // 6 orbes luminosos simbolizando Épocas I..VI (agua, hielo, vigilia, oro, flores amarillas, pergaminos)
  const epochColors = [0x4be3df, 0x8ef2ff, 0x8ea8ff, 0xffc84a, 0xffe44d, 0xffad52]
  const epochOrbs = epochColors.map((hex, idx) => {
    const orbMat = trackMat(
      new T.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.45,
        roughness: 0.16,
        metalness: 0.2,
      }),
    )
    const orb = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.14, 1)), orbMat)
    epochHaloGroup.add(orb)
    return { mesh: orb, angle: (idx / 6) * PI * 2 }
  })

  const monolithBeamUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const monolithBeam = new T.Mesh(
    trackGeo(new T.CylinderGeometry(0.48, 1.32, 42, 24, 1, true)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: monolithBeamUniforms,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            float shimmer = 0.62 + 0.38 * sin(vUv.y * 26.0 - uTime * 3.6 + vUv.x * 12.56);
            float vert = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
            vec3 col = mix(vec3(1.0, 0.82, 0.38), vec3(0.46, 0.92, 0.96), vUv.y * 0.58);
            gl_FragColor = vec4(col, shimmer * vert * uAlpha * 0.64);
          }
        `,
      }),
    ),
  )
  monolithBeam.position.set(0, 22.8, 0)
  monolithBeam.visible = false
  monolithGroup.add(monolithBeam)

  const monolithLight = new T.PointLight(0xffcc62, 1.1, 18, 1.5)
  monolithLight.position.set(0, 3.6, 0)
  monolithGroup.add(monolithLight)
  const monolithHaloSprite = addHalo(monolithGroup, 0, 3.65, 0, 0xffd472, 2.5, 0.38)

  // --- 12. Reparto articulado (El Pregonero en (0,12), La Archivista en (16,-12)) + vecinos bajo aleros ---
  function createFallbackPerson(x, z, size, coatHex, accentHex) {
    const g = new T.Group()
    g.position.set(x, 0, z)
    g.scale.setScalar(size)
    const coatMat = trackMat(new T.MeshStandardMaterial({ color: coatHex, roughness: 0.72 }))
    const accMat = trackMat(new T.MeshStandardMaterial({ color: accentHex, roughness: 0.6 }))
    const skinMat = trackMat(new T.MeshStandardMaterial({ color: 0xc98f68, roughness: 0.72 }))
    const torso = new T.Group()
    torso.position.set(0, 0.93, 0)
    const body = new T.Mesh(trackGeo(new T.CylinderGeometry(0.18, 0.24, 0.58, 10)), coatMat)
    body.position.y = 0.25
    torso.add(body)
    const head = new T.Group()
    head.position.set(0, 0.56, 0)
    const skull = new T.Mesh(trackGeo(new T.SphereGeometry(0.13, 12, 10)), skinMat)
    skull.position.y = 0.14
    const hat = new T.Mesh(trackGeo(new T.CylinderGeometry(0.18, 0.24, 0.08, 12)), accMat)
    hat.position.y = 0.26
    head.add(skull, hat)
    torso.add(head)
    g.add(torso)
    const legs = []
    const knees = []
    const arms = []
    const elbows = []
    for (const k of [-1, 1]) {
      const leg = new T.Group()
      leg.position.set(k * 0.1, 0.88, 0)
      const thigh = new T.Mesh(trackGeo(new T.CylinderGeometry(0.06, 0.055, 0.42, 8)), mDarkTimber)
      thigh.position.y = -0.21
      const knee = new T.Group()
      knee.position.set(0, -0.42, 0)
      const shin = new T.Mesh(trackGeo(new T.CylinderGeometry(0.05, 0.045, 0.44, 8)), mDarkTimber)
      shin.position.y = -0.22
      knee.add(shin)
      leg.add(thigh, knee)
      g.add(leg)
      legs.push(leg)
      knees.push(knee)

      const arm = new T.Group()
      arm.position.set(k * 0.22, 1.36, 0)
      arm.rotation.z = k * 0.1
      const upper = new T.Mesh(trackGeo(new T.CylinderGeometry(0.048, 0.042, 0.3, 8)), coatMat)
      upper.position.y = -0.15
      const elbow = new T.Group()
      elbow.position.set(0, -0.3, 0)
      const fore = new T.Mesh(trackGeo(new T.CylinderGeometry(0.04, 0.036, 0.28, 8)), skinMat)
      fore.position.y = -0.14
      elbow.add(fore)
      arm.add(upper, elbow)
      g.add(arm)
      arms.push(arm)
      elbows.push(elbow)
    }
    root.add(g)
    return { root: g, legs, knees, arms, elbows, head, torso, blink: () => {} }
  }

  function spawnPerson(name, x, z, size, fallbackName, coatHex, accentHex) {
    if (typeof inhabitant === 'function') {
      const target = checkModel(name, 'head')
        ? name
        : fallbackName && checkModel(fallbackName, 'head')
          ? fallbackName
          : null
      if (target) {
        try {
          return inhabitant(root, target, x, z, size)
        } catch {
          // Respaldo articulado si el GLB no está cargado
        }
      }
    }
    return createFallbackPerson(x, z, size, coatHex, accentHex)
  }

  // El Pregonero junto a los diques (0,12) y La Archivista junto a los pergaminos (16,-12)
  const pregonero = spawnPerson('pregonero', 1.55, 11.4, 1.02, 'remero', 0x7a5726, 0xd4a03f)
  pregonero.root.rotation.y = -0.38
  const archivista = spawnPerson('archivista', 14.35, -12.35, 0.98, 'jacinta', 0x354b5a, 0xdba952)
  archivista.root.rotation.y = 0.72

  // 4 vecinos resguardados bajo pequeños aleros de madera junto a la plaza anegada
  const shelterSpecs = [
    { name: 'elena', fallback: 'ines', x: -4.4, z: 8.4, yaw: 0.75, coat: 0x2c6e74, acc: 0xeed192 },
    { name: 'saul', fallback: 'remero', x: 4.4, z: 8.4, yaw: -0.75, coat: 0x614432, acc: 0xd8a84a },
    { name: 'ines', fallback: 'elena', x: -9.8, z: -13.6, yaw: 0.95, coat: 0xa44b34, acc: 0xf1dca7 },
    { name: 'tomasa', fallback: 'jacinta', x: 9.8, z: -14.2, yaw: -0.95, coat: 0xc98a2e, acc: 0x2c4870 },
  ]
  const shelteredTownsfolk = shelterSpecs.map((s) => {
    // Alero ligero de refugio (fuera de toda ruta caminable)
    const awning = new T.Group()
    awning.position.set(s.x, 0, s.z)
    const roof = new T.Mesh(trackGeo(new T.BoxGeometry(1.85, 0.08, 1.45)), mCanvasTarp)
    roof.position.set(0, 2.55, 0)
    roof.rotation.z = s.x < 0 ? -0.14 : 0.14
    const p1 = new T.Mesh(trackGeo(new T.CylinderGeometry(0.045, 0.055, 2.55, 6)), mDarkTimber)
    p1.position.set(s.x < 0 ? -0.78 : 0.78, 1.27, -0.58)
    const p2 = p1.clone()
    p2.position.z = 0.58
    awning.add(roof, p1, p2)
    root.add(awning)

    const npc = spawnPerson(s.name, s.x, s.z, 0.95, s.fallback, s.coat, s.acc)
    npc.root.rotation.y = s.yaw
    return { npc, baseYaw: s.yaw }
  })

  // Sombras suaves de contacto para los 6 personajes de Cap. 6
  const allNpcs = [pregonero, archivista, ...shelteredTownsfolk.map((s) => s.npc)]
  const shadowGeo = trackGeo(new T.PlaneGeometry(1.12, 0.86))
  shadowGeo.rotateX(-PI / 2)
  const shadowMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 st; void main(){ float d = length(st - 0.5); gl_FragColor = vec4(0.03, 0.05, 0.08, 0.44 * (1.0 - smoothstep(0.06, 0.5, d))); }',
    }),
  )
  const npcShadows = new T.InstancedMesh(shadowGeo, shadowMat, allNpcs.length)
  npcShadows.frustumCulled = false
  root.add(npcShadows)

  // --- 13. Charcos reflectantes con ondas de lluvia + lluvia inclinada instanciada + hojas/pergaminos ---
  // 36 charcos con ondas concéntricas en el eje central y plazas
  const puddleUniforms = { uTime: { value: 0 }, uRainCalm: { value: 0 }, uWindClear: { value: 0 } }
  const puddleMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: puddleUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uRainCalm;
        uniform float uWindClear;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float softEdge = smoothstep(1.0, 0.35, r);
          float r1 = sin((length(p - vec2(0.24, -0.18)) * 18.0) - uTime * 5.2);
          float r2 = sin((length(p + vec2(0.28, 0.22)) * 22.0) - uTime * 4.4 + 2.1);
          float ripple = smoothstep(0.55, 0.96, max(r1, r2)) * mix(0.65, 0.22, uRainCalm);
          vec3 stormReflect = vec3(0.36, 0.56, 0.64);
          vec3 goldReflect  = vec3(0.92, 0.72, 0.44);
          vec3 baseCol = mix(stormReflect, goldReflect, uWindClear * 0.78 + uRainCalm * 0.22);
          vec3 col = baseCol + vec3(0.85, 0.94, 0.98) * ripple * 0.45;
          float a = softEdge * (0.42 + ripple * 0.24) * mix(1.0, 0.72, uWindClear);
          gl_FragColor = vec4(col, a);
        }
      `,
    }),
  )
  const puddleGeo = trackGeo(new T.PlaneGeometry(1, 1))
  puddleGeo.rotateX(-PI / 2)
  const puddleCoords = [
    [-2.8, 29.8, 3.6],
    [2.9, 28.6, 3.4],
    [-3.4, 26.8, 3.8],
    [3.5, 26.4, 3.6],
    [-1.9, 15.2, 3.8],
    [2.1, 14.8, 3.6],
    [-2.4, 13.4, 3.4],
    [2.4, 13.2, 3.2],
    [-2.8, 9.2, 3.8],
    [2.6, 8.8, 3.5],
    [-3.2, 3.5, 4.0],
    [3.1, 3.2, 3.6],
    [-3.6, -2.5, 3.6],
    [3.4, -2.8, 3.4],
    [-2.8, -9.2, 3.8],
    [2.8, -9.5, 3.4],
    [-1.6, -15.5, 3.6],
    [1.8, -16.2, 3.2],
    [8.2, -12.4, 3.6],
    [12.4, -14.8, 3.2],
    [-8.4, -12.2, 3.6],
    [-12.6, -14.5, 3.4],
    [-3.2, -25.4, 3.6],
    [3.2, -25.4, 3.6],
    [0.0, -24.2, 4.0],
  ]
  const puddlesMesh = new T.InstancedMesh(puddleGeo, puddleMat, puddleCoords.length)
  const dummy = new T.Object3D()
  for (let i = 0; i < puddleCoords.length; i++) {
    const [x, z, sz] = puddleCoords[i]
    dummy.position.set(x, 0.032, z)
    dummy.rotation.set(0, (i * 1.1) % PI, 0)
    dummy.scale.set(sz, 1, sz * (0.72 + (i % 3) * 0.14))
    dummy.updateMatrix()
    puddlesMesh.setMatrixAt(i, dummy.matrix)
  }
  puddlesMesh.instanceMatrix.needsUpdate = true
  puddlesMesh.frustumCulled = false
  root.add(puddlesMesh)

  // 420 trazos finos instanciados de lluvia plateada inclinada (excluyendo el plano cercano a la cámara)
  const RAIN_COUNT = 420
  const rainGeo = trackGeo(new T.PlaneGeometry(0.024, 1.65))
  const rainMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xd2eef8,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    }),
  )
  const rainMesh = new T.InstancedMesh(rainGeo, rainMat, RAIN_COUNT)
  rainMesh.frustumCulled = false
  root.add(rainMesh)
  const rainDrops = Array.from({ length: RAIN_COUNT }, () => ({
    ox: (rng() - 0.5) * 42,
    oz: (rng() - 0.5) * 42,
    y0: rng() * 20,
    spd: 14.5 + rng() * 6.5,
    yaw: rng() * PI,
    len: 0.82 + rng() * 0.55,
  }))

  // 84 hojas y folios de pergamino girando con el viento
  const LEAF_COUNT = 84
  const leafGeo = trackGeo(new T.PlaneGeometry(0.24, 0.32))
  const leafMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xf4e1b4,
      map: pageTex,
      emissive: 0x6b4b18,
      emissiveIntensity: 0.25,
      roughness: 0.65,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.88,
    }),
  )
  const leavesMesh = new T.InstancedMesh(leafGeo, leafMat, LEAF_COUNT)
  leavesMesh.frustumCulled = false
  root.add(leavesMesh)
  const leafSeeds = Array.from({ length: LEAF_COUNT }, () => ({
    angle: rng() * PI * 2,
    rad: 4 + rng() * 32,
    yBase: 0.8 + rng() * 7.5,
    speed: 0.24 + rng() * 0.44,
    spin: 1.4 + rng() * 2.4,
    phase: rng() * PI * 2,
  }))

  // --- 14. Colisionadores AABB, estaciones interactivas y nodos de mapa ---
  const bounds = { minX: -58, maxX: 58, minZ: -58, maxZ: 58 }

  const colliders = [
    // Pilares laterales de la compuerta de los diques en (0, 12) (eje central libre para caminar)
    { id: 'diques_pilar_oeste', cx: -2.2, cz: 12.0, w: 0.9, d: 1.1 },
    { id: 'diques_pilar_este', cx: 2.2, cz: 12.0, w: 0.9, d: 1.1 },
    // Mesa y estantería de los pergaminos en (16, -12)
    { id: 'cap6_pergaminos', cx: 16.2, cz: -12.8, w: 2.6, d: 2.2 },
    // Veleta del viento final en (-16, -12)
    { id: 'cap6_viento', cx: -16.0, cz: -12.0, w: 2.1, d: 2.1 },
    // Santuario de los Manuscritos en (0, -30) (pórtico sur abierto en (0, -26.8))
    { id: 'cap6_encanto', cx: 0.0, cz: -31.0, w: 6.2, d: 4.8 },
    // Monolito del Círculo del Agua en (0, -6) (compacto para pasar a ambos lados por la avenida)
    { id: 'cap6_cierre', cx: 0.0, cz: -6.0, w: 1.8, d: 1.8 },
  ]

  const stations = [
    {
      id: 'cap6_diques',
      kind: 'trial',
      x: 0,
      z: 12,
      interactX: 0,
      interactZ: 14.2,
      radius: 4.4,
      label: 'Pasarela de los Diques',
      prompt: 'Abrir los diques con El Pregonero',
      npc: 'pregonero',
    },
    {
      id: 'cap6_pergaminos',
      kind: 'trial',
      x: 16,
      z: -12,
      interactX: 13.8,
      interactZ: -12.2,
      radius: 4.6,
      label: 'Mesa de los Pergaminos',
      prompt: 'Descifrar los pergaminos con La Archivista',
      npc: 'archivista',
    },
    {
      id: 'cap6_viento',
      kind: 'trial',
      x: -16,
      z: -12,
      interactX: -13.4,
      interactZ: -12.0,
      radius: 4.6,
      label: 'Veleta del Viento Final',
      prompt: 'Guiar el viento final',
      npc: 'pregonero',
    },
    {
      id: 'cap6_encanto',
      kind: 'encanto',
      x: 0,
      z: -30,
      interactX: 0,
      interactZ: -26.6,
      radius: 5.2,
      label: 'Santuario de los Manuscritos',
      prompt: 'Entrar al Cuarto de los Pergaminos',
      npc: 'archivista',
    },
    {
      id: 'cap6_cierre',
      kind: 'epilogue',
      x: 0,
      z: -6,
      interactX: 0,
      interactZ: -3.4,
      radius: 4.2,
      label: 'Monolito del Círculo del Agua',
      prompt: 'Contemplar el Monolito del Círculo del Agua',
      npc: null,
    },
  ]

  function getMapNodes() {
    return [
      { id: 'puente_diluvio', kind: 'landmark', x: 0, z: 21, label: 'Puente del Diluvio' },
      ...stations.map(({ id, kind, x, z, label }) => ({ id, kind, x, z, label })),
    ]
  }

  function free(x, z, pad = 0.29) {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false
    return !colliders.some((c) => abs(x - c.cx) < c.w / 2 + pad && abs(z - c.cz) < c.d / 2 + pad)
  }

  // --- 15. Bucle de actualización por fotograma (4 transformaciones 3D + clima vivo + NPCs) ---
  let diquesFade = 0
  let pergaminosFade = 0
  let vientoFade = 0
  let encantoFade = 0
  let disposed = false

  function update(t = 0, dt = 0, p = null, solvedSet = null, encantoSolved = false) {
    if (disposed) return
    const step = Number.isFinite(dt) ? max(0, min(0.1, dt)) : 0
    const [px, pz] = readPos(p)

    const diquesOn = hasSolved(solvedSet, 'cap6_diques')
    const pergaminosOn = hasSolved(solvedSet, 'cap6_pergaminos')
    const vientoOn = hasSolved(solvedSet, 'cap6_viento')
    const encOn = Boolean(encantoSolved || hasSolved(solvedSet, 'cap6_encanto'))

    const fadeStep = step > 0 ? min(1, step * 1.35) : 1
    diquesFade += ((diquesOn ? 1 : 0) - diquesFade) * fadeStep
    pergaminosFade += ((pergaminosOn ? 1 : 0) - pergaminosFade) * fadeStep
    vientoFade += ((vientoOn ? 1 : 0) - vientoFade) * fadeStep
    encantoFade += ((encOn ? 1 : 0) - encantoFade) * fadeStep

    // Cúpula de cielo y transición atmosférica (tormenta -> escampada dorada al atardecer)
    skyUniforms.uTime.value = t
    skyUniforms.uRainCalm.value = diquesFade
    skyUniforms.uWindClear.value = vientoFade
    puddleUniforms.uTime.value = t
    puddleUniforms.uRainCalm.value = diquesFade
    puddleUniforms.uWindClear.value = vientoFade

    if (scene?.background?.copy) {
      scene.background.copy(bgStorm).lerp(bgGolden, vientoFade)
    }
    if (scene?.fog) {
      if (scene.fog.color) {
        scene.fog.color.copy(fogStorm).lerp(fogGolden, vientoFade)
        skyUniforms.uFogColor.value.copy(scene.fog.color)
      }
      if (Number.isFinite(scene.fog.density)) {
        scene.fog.density = 0.0086 - diquesFade * 0.0014 - vientoFade * 0.0028
      }
    }
    if (sun) {
      sun.color.copy(sunStorm).lerp(sunGolden, vientoFade)
      sun.intensity = 0.98 + diquesFade * 0.14 + vientoFade * 0.72 + encantoFade * 0.12
    }
    if (hemi) {
      hemi.color.copy(hemiSkyStorm).lerp(hemiSkyGolden, vientoFade)
      hemi.groundColor.copy(hemiGroundStorm).lerp(hemiGroundGolden, vientoFade)
      hemi.intensity = 0.88 + vientoFade * 0.18
    }
    if (typeof post?.setMood === 'function') {
      post.setMood({
        bloom: 0.34 + diquesFade * 0.05 + vientoFade * 0.06 + encantoFade * 0.05,
        threshold: 0.94 - vientoFade * 0.04 - encantoFade * 0.02,
        exposure: 0.98 + diquesFade * 0.03 + vientoFade * 0.06 + encantoFade * 0.02,
        vignette: 0.34 - vientoFade * 0.12,
        warmth: -0.04 + diquesFade * 0.06 + vientoFade * 0.14,
      })
    }

    // Payoff #1 (`cap6_diques`): lluvia suavizada, faroles de bronce encendidos y cintas de drenaje
    mStormGlass.emissiveIntensity = 1.05 + diquesFade * 1.25 + 0.15 * sin(t * 2.6)
    for (let i = 0; i < beaconHalos.length; i++) {
      const bh = beaconHalos[i]
      const flicker = 0.9 + 0.1 * sin(t * 3.0 + bh.phase)
      bh.sprite.material.opacity = (0.36 + diquesFade * 0.42) * flicker
      bh.sprite.scale.setScalar((2.15 + diquesFade * 1.15) * flicker)
    }
    for (let i = 0; i < beaconLights.length; i++) {
      beaconLights[i].intensity = 1.15 + diquesFade * 1.75 + 0.18 * sin(t * 2.8 + i)
    }
    for (let i = 0; i < sluiceWheels.length; i++) {
      sluiceWheels[i].rotation.x = diquesFade * PI * 2 + (diquesFade > 0.05 ? sin(t * 1.4 + i) * 0.08 : 0)
    }
    drainRibbons.visible = diquesFade > 0.01
    if (drainRibbons.visible) {
      drainUniforms.uTime.value = t
      drainUniforms.uAlpha.value = diquesFade
    }

    // Barcas de refugio meciéndose sobre la crecida
    for (let i = 0; i < refugeBoats.length; i++) {
      const rb = refugeBoats[i]
      const calm = 1 - diquesFade * 0.45
      rb.group.position.y = rb.baseY + sin(t * 1.8 + rb.phase) * 0.045 * calm
      rb.group.rotation.z = sin(t * 1.4 + rb.phase) * 0.038 * calm
    }

    // Payoff #2 (`cap6_pergaminos`): manuscritos iluminados orbitando la plaza y la mesa
    scrollLampLight.intensity = 1.65 + pergaminosFade * 1.4 + 0.2 * sin(t * 2.9)
    scrollHalo.scale.setScalar(2.1 + pergaminosFade * 1.25 + 0.14 * sin(t * 2.3))
    floatingScrollsGroup.visible = pergaminosFade > 0.01
    if (floatingScrollsGroup.visible) {
      floatingPageMat.emissiveIntensity = 0.72 + pergaminosFade * 0.65 + 0.14 * sin(t * 2.4)
      for (let i = 0; i < floatingManuscripts.length; i++) {
        const fm = floatingManuscripts[i]
        const ang = fm.angle + t * fm.speed
        fm.mesh.position.set(
          fm.cx + cos(ang) * fm.rad,
          fm.baseY + sin(t * 1.45 + i * 0.9) * 0.34,
          fm.cz + sin(ang) * fm.rad,
        )
        fm.mesh.rotation.set(0.28 * sin(t * 1.2 + i), -ang + PI / 2, 0.18 * cos(t * 1.5 + i))
        fm.mesh.scale.setScalar(max(0.01, pergaminosFade))
        fm.halo.material.opacity = 0.42 * pergaminosFade
      }
    }

    // Payoff #3 (`cap6_viento`): espiral de viento dorado + giro de veleta
    const vaneSpeed = 0.7 + vientoFade * 2.2
    if (vaneRotor) {
      vaneRotor.rotation.y = sin(t * 0.85) * (1 - vientoFade) * 0.6 + t * vaneSpeed * vientoFade
    } else if (vaneMount) {
      vaneMount.rotation.y = 0.35 + sin(t * 0.6) * 0.15 + vientoFade * t * 0.45
    }
    windHalo.scale.setScalar(2.4 + vientoFade * 2.1 + 0.18 * sin(t * 2.7))
    windHalo.material.opacity = 0.28 + vientoFade * 0.48
    windSpiralGroup.visible = vientoFade > 0.01
    if (windSpiralGroup.visible) {
      windSpiralUniforms.uTime.value = t
      windSpiralUniforms.uAlpha.value = vientoFade
      for (let i = 0; i < windHelices.length; i++) {
        windHelices[i].rotation.y = t * (0.85 + i * 0.18)
      }
    }

    // Portal del Santuario de los Manuscritos
    portalUniforms.uTime.value = t
    portalUniforms.uSolved.value = encantoFade
    portalLight.intensity = 2.0 + encantoFade * 1.25 + 0.28 * sin(t * 2.2)
    portalHalo.material.opacity = 0.44 + encantoFade * 0.26 + 0.08 * sin(t * 2.0)

    // Payoff #4 (`encantoSolved`): halo dorado de 6 épocas y pilar de luz sobre el Monolito en (0, -6)
    epochHaloGroup.visible = encantoFade > 0.01
    monolithBeam.visible = encantoFade > 0.01
    monolithLight.intensity = 1.05 + encantoFade * 2.6 + 0.24 * sin(t * 2.6)
    monolithHaloSprite.scale.setScalar(2.3 + encantoFade * 2.2 + 0.18 * sin(t * 2.5))
    monolithHaloSprite.material.opacity = 0.34 + encantoFade * 0.48
    if (epochHaloGroup.visible) {
      const sc = max(0.01, encantoFade)
      epochHaloGroup.scale.setScalar(sc)
      epochHaloGroup.position.y = 3.7 + 0.24 * sin(t * 1.4)
      haloRingOuter.rotation.z = t * 0.55
      haloRingMid.rotation.y = -t * 0.72
      haloRingInner.rotation.x = t * 0.94
      for (let i = 0; i < epochOrbs.length; i++) {
        const eo = epochOrbs[i]
        const a = eo.angle + t * 0.75
        eo.mesh.position.set(cos(a) * 1.55, 0.26 * sin(a * 2 + t * 1.6), sin(a) * 1.55)
        eo.mesh.rotation.y = t * 1.8 + i
      }
      monolithBeamUniforms.uTime.value = t
      monolithBeamUniforms.uAlpha.value = encantoFade
    }

    // Lluvia plateada inclinada instanciada (se suaviza al abrir los diques y despeja con el viento final)
    const rainStrength = max(0.16, 1 - diquesFade * 0.42 - vientoFade * 0.42)
    rainMat.opacity = 0.4 * rainStrength
    tmpColor.setHex(0xd2eef8).lerp(sunGolden, vientoFade * 0.55)
    rainMat.color.copy(tmpColor)
    const slantX = 0.18 + vientoFade * 0.14
    const camX = cam?.position ? cam.position.x : px
    const camZ = cam?.position ? cam.position.z : pz + 6.8
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rd = rainDrops[i]
      const y = ((rd.y0 - t * rd.spd * (0.7 + 0.3 * rainStrength)) % 20 + 20) % 20
      const rx = px + rd.ox + (20 - y) * slantX
      const rz = pz + rd.oz
      // Ocultar cualquier gota cercana al lente o al corredor cámara->viajero para evitar trazos gruesos
      const dCam = hypot(rx - camX, rz - camZ)
      const dPlayer = hypot(rx - px, rz - pz)
      const inCamCorridor = rz > pz + 0.4 && rz < pz + 9.8 && abs(rx - px) < 4.6
      if (dCam < 5.2 || dPlayer < 3.0 || inCamCorridor) {
        dummy.position.set(rx, -10, rz)
        dummy.scale.set(0, 0, 0)
      } else {
        dummy.position.set(rx, y + 0.4, rz)
        dummy.rotation.set(0, rd.yaw, -slantX)
        dummy.scale.set(1, rd.len * (0.55 + 0.45 * rainStrength), 1)
      }
      dummy.updateMatrix()
      rainMesh.setMatrixAt(i, dummy.matrix)
    }
    rainMesh.instanceMatrix.needsUpdate = true

    // Hojas y folios arremolinados en el viento
    const swirlBoost = 1 + pergaminosFade * 0.45 + vientoFade * 1.15
    for (let i = 0; i < LEAF_COUNT; i++) {
      const ls = leafSeeds[i]
      const a = ls.angle + t * ls.speed * swirlBoost
      const rad = ls.rad * (1 - vientoFade * 0.12)
      const ly = ls.yBase + sin(t * 1.3 + ls.phase) * 0.85 + vientoFade * 1.6
      dummy.position.set(cos(a) * rad, ly, -4 + sin(a) * rad)
      dummy.rotation.set(t * ls.spin + ls.phase, a, t * ls.spin * 0.7)
      dummy.scale.setScalar(0.85 + pergaminosFade * 0.35)
      dummy.updateMatrix()
      leavesMesh.setMatrixAt(i, dummy.matrix)
    }
    leavesMesh.instanceMatrix.needsUpdate = true

    // Animación expresiva de El Pregonero y La Archivista
    const animateHost = (npc, baseYaw, phase, liftMul) => {
      const { root: n, arms, elbows, head, torso, blink } = npc
      blink(t + phase)
      const dist = hypot(px - n.position.x, pz - n.position.z)
      const near = dist < 5.6
      const desiredYaw = near ? PI + atan2(px - n.position.x, pz - n.position.z) : baseYaw
      n.rotation.y = angleLerp(n.rotation.y, desiredYaw, step > 0 ? min(1, step * 5.2) : 1)
      torso.rotation.z = 0.025 * sin(t * 1.3 + phase)
      head.rotation.y = near ? 0.08 * sin(t * 1.5 + phase) : 0.16 * sin(t * 0.8 + phase)
      head.rotation.x = vientoFade > 0.5 && !near ? -0.14 : 0.04 * sin(t * 1.1 + phase)
      arms[0].rotation.x = near ? 0.52 : 0.24 + 0.12 * sin(t * 1.5 * liftMul + phase)
      elbows[0].rotation.x = near ? 1.24 + 0.2 * sin(t * 3.6 + phase) : 0.62 + 0.16 * sin(t * 1.8 + phase)
      arms[1].rotation.x = 0.18 + 0.09 * cos(t * 1.2 + phase)
      elbows[1].rotation.x = 0.44 + 0.14 * sin(t * 1.6 + phase)
    }
    animateHost(pregonero, -0.38, 0.5, 1 + diquesFade * 0.35)
    animateHost(archivista, 0.72, 2.2, 1 + pergaminosFade * 0.35)

    // Vecinos resguardados bajo los aleros observando el diluvio y el claro dorado
    for (let i = 0; i < shelteredTownsfolk.length; i++) {
      const st = shelteredTownsfolk[i]
      const { root: n, arms, elbows, head, torso, blink } = st.npc
      blink(t + i * 0.9)
      const near = hypot(px - n.position.x, pz - n.position.z) < 4.5
      const targetYaw = near ? PI + atan2(px - n.position.x, pz - n.position.z) : st.baseYaw
      n.rotation.y = angleLerp(n.rotation.y, targetYaw, step > 0 ? min(1, step * 5.0) : 1)
      torso.rotation.y = 0.03 * sin(t * 1.1 + i)
      head.rotation.y = 0.14 * sin(t * 0.9 + i)
      head.rotation.x = vientoFade > 0.45 ? -0.18 : 0.03 * sin(t * 1.2 + i)
      arms[0].rotation.x = near ? 0.46 : 0.18 + 0.06 * sin(t * 1.4 + i)
      elbows[0].rotation.x = near ? 1.12 + 0.18 * sin(t * 3.4 + i) : 0.56
      arms[1].rotation.x = 0.14
      elbows[1].rotation.x = 0.48
    }

    // Actualizar sombras de contacto de los personajes
    for (let i = 0; i < allNpcs.length; i++) {
      const pos = allNpcs[i].root.position
      dummy.position.set(pos.x, 0.028, pos.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      npcShadows.setMatrixAt(i, dummy.matrix)
    }
    npcShadows.instanceMatrix.needsUpdate = true
  }

  // Inicializar estado visual al montar
  update(0, 0, [0, 32], null, false)

  // --- 16. Limpieza exhaustiva de GPU y restauración verbatim de Cap. 1 ---
  function dispose() {
    if (disposed) return
    disposed = true

    if (root.parent) root.parent.remove(root)

    for (const g of ownedGeos) g.dispose()
    for (const m of ownedMats) m.dispose()
    for (const tx of ownedTexs) tx.dispose()
    ownedGeos.length = 0
    ownedMats.length = 0
    ownedTexs.length = 0

    if (scene) {
      scene.background = prevBackground
      scene.fog = prevFog
      if (prevFog && prevFogState) {
        if (prevFog.color && prevFogState.color) prevFog.color.copy(prevFogState.color)
        if (prevFogState.density !== undefined) prevFog.density = prevFogState.density
        if (prevFogState.near !== undefined) prevFog.near = prevFogState.near
        if (prevFogState.far !== undefined) prevFog.far = prevFogState.far
      }
    }
    if (sun && prevSun) {
      sun.color.copy(prevSun.color)
      sun.intensity = prevSun.intensity
      sun.position.copy(prevSun.position)
    }
    if (hemi && prevHemi) {
      hemi.color.copy(prevHemi.color)
      hemi.groundColor.copy(prevHemi.groundColor)
      hemi.intensity = prevHemi.intensity
    }
    if (sky && prevSky) {
      sky.visible = prevSky.visible
      if (sky.material?.color && prevSky.color) sky.material.color.copy(prevSky.color)
      sky.children.forEach((ch, idx) => {
        if (prevSky.childrenVis[idx] !== undefined) ch.visible = prevSky.childrenVis[idx]
      })
    }
    if (typeof post?.setMood === 'function' && prevPostMood) {
      post.setMood(prevPostMood)
    }
  }

  return {
    root,
    spawn: [0, 32, 0],
    bounds,
    colliders,
    stations,
    getMapNodes,
    free,
    update,
    dispose,
  }
}
