// Escena 3D de la Época V — El tren amarillo y el salitre (Planicie Oriental y Estación).
// Código original bajo licencia GPL-3.0; arte y ambientación originales bajo CC BY-SA 4.0.

import * as T from 'three'

const { sin, cos, abs, atan2, hypot, min, max, PI } = Math

// Generador determinista (Mulberry32) para flores, vapor, postes y vegetación sin ruido aleatorio entre ejecuciones.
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
  if (!p) return [22, 0]
  if (Array.isArray(p)) return [p[0] ?? 22, p[1] ?? 0]
  return [p.x ?? 22, p.z ?? 0]
}

// Textura radial suave para halos de bombillas, faros y reflejos del mediodía.
function createGlowTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 96
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.16, 'rgba(255,248,215,0.85)')
  g.addColorStop(0.42, 'rgba(255,220,130,0.36)')
  g.addColorStop(0.72, 'rgba(255,196,90,0.08)')
  g.addColorStop(1, 'rgba(255,196,90,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Textura procedural de suelo de sabana seca con vetas de salitre cristalino y arena cálida.
function createSaltpeterGroundTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')
  const rng = makeRng(5052026)

  c.fillStyle = '#d4b886'
  c.fillRect(0, 0, 512, 512)

  // Vetas orgánicas de salitre blanquecino y tierra ocre
  for (let i = 0; i < 65; i++) {
    const x = rng() * 512
    const y = rng() * 512
    const r = 18 + rng() * 62
    const g = c.createRadialGradient(x, y, 2, x, y, r)
    if (i % 3 === 0) {
      g.addColorStop(0, 'rgba(246, 238, 218, 0.32)')
      g.addColorStop(1, 'rgba(246, 238, 218, 0)')
    } else {
      g.addColorStop(0, 'rgba(176, 134, 78, 0.24)')
      g.addColorStop(1, 'rgba(176, 134, 78, 0)')
    }
    c.fillStyle = g
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    c.fill()
  }

  // Granulado mineral y chispas diminutas de sal y pétalos caídos
  for (let i = 0; i < 2400; i++) {
    const px = rng() * 512
    const py = rng() * 512
    const pick = i % 11
    c.fillStyle =
      pick === 0
        ? 'rgba(255, 218, 62, 0.45)'
        : pick < 4
          ? 'rgba(252, 247, 234, 0.28)'
          : 'rgba(128, 96, 56, 0.16)'
    c.fillRect(px, py, pick === 0 ? 2.5 : 2, pick === 0 ? 2.5 : 2)
  }

  const tex = new T.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(9, 13)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function mountCap5Scene({
  scene,
  sun,
  hemi,
  sky,
  post,
  prop,
  hasModel,
  getTexture,
  inhabitant,
  player,
  contact,
} = {}) {
  const root = new T.Group()
  root.name = 'cap-05-tren-amarillo'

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
        // Respaldo escultórico si el modelo no puede decodificarse
      }
    }
    const g = fallbackBuilder()
    g.position.set(x, y, z)
    g.rotation.y = ry
    g.scale.setScalar(scale)
    parent.add(g)
    return g
  }

  // --- 1. Instantánea exacta del ambiente previo para restaurarlo 100% en dispose() ---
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

  // Ocultar limpiamente la aldea base de Cap. 1 (evita superposición con casas en x=23 y río en z∈[16.45,25.6])
  // conservando luces, viajero, sombra de contacto y onda/chispas de memoria; se restauran íntegros en dispose().
  const hiddenCap1Objects = []
  if (scene && Array.isArray(scene.children)) {
    for (const child of scene.children) {
      if (!child || child === root) continue
      if (child.isLight) continue
      if (child === player?.root || child.name === 'viajero') continue
      if (child === contact) continue
      const params = child.geometry?.parameters
      if (
        child.isMesh &&
        params &&
        abs((params.width || 0) - 1.22) < 0.05 &&
        abs((params.height || 0) - 0.84) < 0.05
      ) {
        continue
      }
      if (
        child.isMesh &&
        params &&
        abs((params.width || 0) - 54) < 0.5 &&
        abs((params.height || 0) - 54) < 0.5
      ) {
        continue
      }
      if (child.isInstancedMesh && child.count === 32) continue

      hiddenCap1Objects.push([child, child.visible])
      child.visible = false
    }
  }

  // --- 2. Atmósfera de mediodía tropical luminoso + bruma cálida de salitre ---
  if (scene) {
    scene.background = new T.Color(0xe9dcba)
    scene.fog = new T.FogExp2(0xe9dcba, 0.0056)
    scene.add(root)
  }
  if (sun) {
    sun.color.setHex(0xfff4d6)
    sun.intensity = 1.92
    sun.position.set(34, 58, -10)
  }
  if (hemi) {
    hemi.color.setHex(0x8fd6ff)
    hemi.groundColor.setHex(0xdcb876)
    hemi.intensity = 1.04
  }
  if (sky) {
    sky.visible = false
  }
  if (typeof post?.setMood === 'function') {
    post.setMood({ bloom: 0.3, threshold: 0.98, exposure: 1.03, vignette: 0.14, warmth: 0.12 })
  }

  // --- 3. Cúpula de cielo de mediodía caribeño con sol cenital y nubes algodonosas (fog: false) ---
  const skyUniforms = { uTime: { value: 0 } }
  const noonDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(210, 48, 28)),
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
          varying vec3 vDir;
          void main() {
            float y = vDir.y;
            vec3 horizon = vec3(0.914, 0.863, 0.729);  // exacto #e9dcba = scene.fog.color
            vec3 midSky  = vec3(0.320, 0.735, 0.895);  // turquesa caribeño vivo
            vec3 zenith  = vec3(0.115, 0.455, 0.785);  // azul cenital intenso

            vec3 col;
            if (y >= 0.0) {
              float t1 = smoothstep(0.015, 0.21, y);
              float t2 = smoothstep(0.16, 0.68, y);
              col = mix(horizon, midSky, t1);
              col = mix(col, zenith, t2);
            } else {
              col = horizon;
            }

            // Sol tropical casi cenital hacia el este-noreste
            vec3 sunDir = normalize(vec3(0.42, 0.86, -0.18));
            float sunAmt = max(0.0, dot(vDir, sunDir));
            col += vec3(1.0, 0.94, 0.72) * pow(sunAmt, 10.0) * 0.42;
            col += vec3(1.0, 0.99, 0.92) * smoothstep(0.994, 0.9992, sunAmt) * 0.95;

            // Nubes blancas tropicales deslizándose despacio en el horizonte alto
            float band = smoothstep(0.05, 0.22, y) * smoothstep(0.62, 0.22, y);
            float c1 = sin(vDir.x * 7.5 + uTime * 0.032) * cos(vDir.z * 6.2 - uTime * 0.024);
            float c2 = sin((vDir.x - vDir.z) * 11.0 + uTime * 0.02) * 0.5 + 0.5;
            float cloud = smoothstep(0.36, 0.86, (c1 * 0.5 + 0.5) * 0.65 + c2 * 0.35);
            col = mix(col, vec3(0.99, 0.97, 0.92), band * cloud * 0.46);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  )
  noonDome.position.set(46, 0, -8)
  noonDome.renderOrder = -20
  root.add(noonDome)

  // --- 4. Materiales y texturas compartidas (todas rastreadas para dispose) ---
  const rng = makeRng(5502026)
  const glowTex = trackTex(createGlowTexture())
  const saltGroundTex = trackTex(createSaltpeterGroundTexture())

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
      if (base.image && !base.image.complete && base.image.addEventListener) {
        base.image.addEventListener('load', () => {
          c.needsUpdate = true
        })
      }
      return trackTex(c)
    } catch {
      return null
    }
  }

  const mCedar = trackMat(new T.MeshStandardMaterial({ color: 0x6f4325, roughness: 0.8, metalness: 0.05 }))
  const mDarkWood = trackMat(new T.MeshStandardMaterial({ color: 0x422818, roughness: 0.84, metalness: 0.06 }))
  const mSunWood = trackMat(new T.MeshStandardMaterial({ color: 0x9b6b3e, roughness: 0.76, metalness: 0.04 }))
  const mIron = trackMat(new T.MeshStandardMaterial({ color: 0x30363f, roughness: 0.38, metalness: 0.84 }))
  const mRailSteel = trackMat(new T.MeshStandardMaterial({ color: 0x6f7782, roughness: 0.24, metalness: 0.92 }))
  const mBrass = trackMat(new T.MeshStandardMaterial({ color: 0xe2ab3b, roughness: 0.24, metalness: 0.88 }))
  const mCopper = trackMat(new T.MeshStandardMaterial({ color: 0xc26a36, roughness: 0.3, metalness: 0.82 }))
  const mZinc = trackMat(new T.MeshStandardMaterial({ color: 0x8f989e, roughness: 0.48, metalness: 0.62 }))
  const mTrainYellow = trackMat(
    new T.MeshStandardMaterial({ color: 0xf4bd22, roughness: 0.34, metalness: 0.28 }),
  )
  const mTrainOchre = trackMat(
    new T.MeshStandardMaterial({ color: 0xd98f18, roughness: 0.42, metalness: 0.22 }),
  )
  const mCrimsonCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0xa6242a, roughness: 0.86, metalness: 0.02, side: T.DoubleSide }),
  )
  const mCreamCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.88, metalness: 0.02, side: T.DoubleSide }),
  )
  const mGoldCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0xe6a825, roughness: 0.82, metalness: 0.04, side: T.DoubleSide }),
  )
  const mPalmGreen = trackMat(
    new T.MeshStandardMaterial({ color: 0x3b7a3c, roughness: 0.78, metalness: 0.02, side: T.DoubleSide }),
  )
  const mWhitePaint = trackMat(new T.MeshStandardMaterial({ color: 0xf2ebda, roughness: 0.72, metalness: 0.04 }))
  const mRedPaint = trackMat(new T.MeshStandardMaterial({ color: 0xc93126, roughness: 0.6, metalness: 0.08 }))
  const mBallast = trackMat(new T.MeshStandardMaterial({ color: 0x847a6c, roughness: 0.95, metalness: 0.02 }))
  const mWarmLamp = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffb338,
      emissiveIntensity: 1.5,
      roughness: 0.22,
    }),
  )

  const addHalo = (parent, x, y, z, hex, size, opacity = 0.56) => {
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

  // --- 5. Planicie Oriental del Salitre (x ∈ [20, 74], z ∈ [-56, 36]) y caminos de piedra ---
  const dirtNrm = cloneSurfaceTex('stony_dirt_path_nrm', 12, 16, false)
  const dirtRgh = cloneSurfaceTex('stony_dirt_path_rgh', 12, 16, false)
  const plainMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xe8d7b6,
      map: saltGroundTex,
      normalMap: dirtNrm || null,
      roughnessMap: dirtRgh || null,
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
  // Extensión lejana continua de sabana soleada hasta el horizonte fundida con la bruma #e9dcba
  const horizonGround = new T.Mesh(
    trackGeo(new T.CircleGeometry(195, 48)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0xddc599,
        roughness: 0.96,
        metalness: 0.01,
      }),
    ),
  )
  horizonGround.rotation.x = -PI / 2
  horizonGround.position.set(46, -0.02, -8)
  horizonGround.receiveShadow = true
  root.add(horizonGround)

  // Silueta lejana de la Sierra Nevada y lomas caribeñas envueltas en calima diurna (sin borde de mesa flotante)
  const ridgeSegs = 72
  const ridgePos = []
  const ridgeIdx = []
  for (let i = 0; i <= ridgeSegs; i++) {
    const a = (i / ridgeSegs) * PI * 2
    const r = 124 + sin(a * 3.0) * 8 + cos(a * 5.0) * 5
    const h =
      6.5 +
      5.5 * (0.5 + 0.5 * sin(a * 3.0 - 0.6)) +
      4.5 * (0.5 + 0.5 * cos(a * 7.0 + 1.1)) +
      3.5 * (0.5 + 0.5 * sin(a * 11.0))
    const rx = 46 + cos(a) * r
    const rz = -8 + sin(a) * r
    ridgePos.push(rx, -1.2, rz, rx, h, rz)
    if (i < ridgeSegs) {
      const b = i * 2
      ridgeIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
    }
  }
  const ridgeGeo = trackGeo(new T.BufferGeometry())
  ridgeGeo.setAttribute('position', new T.Float32BufferAttribute(ridgePos, 3))
  ridgeGeo.setIndex(ridgeIdx)
  ridgeGeo.computeVertexNormals()
  const ridgeMesh = new T.Mesh(
    ridgeGeo,
    trackMat(
      new T.MeshStandardMaterial({
        color: 0x89a89d,
        roughness: 0.95,
        metalness: 0.0,
        side: T.DoubleSide,
      }),
    ),
  )
  root.add(ridgeMesh)

  const plainFloor = new T.Mesh(trackGeo(new T.PlaneGeometry(66, 102)), plainMat)
  plainFloor.rotation.x = -PI / 2
  plainFloor.position.set(48, 0.016, -9)
  plainFloor.receiveShadow = true
  root.add(plainFloor)

  // Senderos compactados conectando el spawn (22, 0) con los 5 hitos
  const walkwayMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xcab48e,
      map: cloneSurfaceTex('stony_dirt_path', 2, 12, true),
      roughness: 0.88,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  )
  const addWalkway = (x1, z1, x2, z2, width = 3.2) => {
    const len = hypot(x2 - x1, z2 - z1)
    const mesh = new T.Mesh(trackGeo(new T.PlaneGeometry(width, len)), walkwayMat)
    mesh.rotation.x = -PI / 2
    mesh.rotation.z = -atan2(x2 - x1, -(z2 - z1))
    mesh.position.set((x1 + x2) / 2, 0.025, (z1 + z2) / 2)
    mesh.receiveShadow = true
    root.add(mesh)
  }
  addWalkway(20, 0, 54, -4, 3.8) // Eje principal desde el arco hacia el Quiosco de Flores
  addWalkway(32, -1, 43, -23, 3.0) // Ramal norte hacia Semáforo y Maquinista
  addWalkway(43, -23, 55, -20, 3.0) // Semáforo → Andén del Tren Amarillo
  addWalkway(30, 1, 38, 11, 3.0) // Ramal sur hacia Carpa del Cinematógrafo
  addWalkway(38, 11, 51, 16, 2.8) // Carpa → Cabina del Proyector
  addWalkway(53, -22, 53, 16, 3.2) // Paseo paralelo a la estación y vía férrea

  // Portada aireada de la Estación Oriental en (26, 0) mirando al este (enmarca spawn (22, 0) dejando el cielo despejado)
  const welcomeArch = new T.Group()
  welcomeArch.position.set(26, 0, 0)
  welcomeArch.rotation.y = PI / 2
  root.add(welcomeArch)
  for (const sx of [-4.6, 4.6]) {
    const base = new T.Mesh(trackGeo(new T.BoxGeometry(0.72, 0.46, 0.72)), mBallast)
    base.position.set(sx, 0.23, 0)
    const post = new T.Mesh(trackGeo(new T.BoxGeometry(0.32, 4.25, 0.32)), mCedar)
    post.position.set(sx, 2.15, 0)
    const collar = new T.Mesh(trackGeo(new T.BoxGeometry(0.44, 0.12, 0.44)), mBrass)
    collar.position.set(sx, 4.28, 0)
    const lanternGlass = new T.Mesh(trackGeo(new T.CylinderGeometry(0.14, 0.11, 0.32, 8)), mWarmLamp)
    lanternGlass.position.set(sx, 4.54, 0)
    const lanternCap = new T.Mesh(trackGeo(new T.ConeGeometry(0.24, 0.2, 8)), mIron)
    lanternCap.position.set(sx, 4.78, 0)
    const finial = new T.Mesh(trackGeo(new T.SphereGeometry(0.06, 8, 6)), mBrass)
    finial.position.set(sx, 4.92, 0)
    welcomeArch.add(base, post, collar, lanternGlass, lanternCap, finial)
    addHalo(welcomeArch, sx, 4.54, 0, 0xffd570, 1.4, 0.44)
  }
  // Arco ligero calado de hierro forjado y latón elevándose alto sobre el paseo (cero bloque sólido)
  const archPts = []
  for (let i = 0; i <= 16; i++) {
    const u = i / 16
    const ax = -4.6 + u * 9.2
    const ay = 4.2 + sin(u * PI) * 1.15
    archPts.push(new T.Vector3(ax, ay, 0))
  }
  const archCurve = new T.CatmullRomCurve3(archPts)
  const archTube = new T.Mesh(trackGeo(new T.TubeGeometry(archCurve, 28, 0.055, 8, false)), mIron)
  const archTrimPts = archPts.map((pt) => new T.Vector3(pt.x, pt.y + 0.16, 0))
  const archTrimTube = new T.Mesh(
    trackGeo(new T.TubeGeometry(new T.CatmullRomCurve3(archTrimPts), 28, 0.028, 6, false)),
    mBrass,
  )
  const archCrest = new T.Mesh(trackGeo(new T.TorusGeometry(0.24, 0.032, 8, 18)), mBrass)
  archCrest.position.set(0, 5.6, 0)
  welcomeArch.add(archTube, archTrimTube, archCrest)

  // Banderines amarillos y carmesí tendidos desde el arco hacia la estación
  const flagGeo = trackGeo(new T.ConeGeometry(0.18, 0.36, 3))
  flagGeo.rotateX(PI)
  const flagMats = [mGoldCloth, mCreamCloth, mCrimsonCloth, mTrainYellow]
  const swayingFlags = []
  const addBunting = (x1, y1, z1, x2, y2, z2, count = 12) => {
    const pts = []
    for (let i = 0; i <= 14; i++) {
      const u = i / 14
      pts.push(
        new T.Vector3(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u - sin(u * PI) * 0.65, z1 + (z2 - z1) * u),
      )
    }
    const curve = new T.CatmullRomCurve3(pts)
    root.add(new T.Mesh(trackGeo(new T.TubeGeometry(curve, 16, 0.016, 5, false)), mDarkWood))
    for (let i = 1; i < count; i++) {
      const pt = curve.getPoint(i / count)
      const fl = new T.Mesh(flagGeo, flagMats[i % flagMats.length])
      fl.position.set(pt.x, pt.y - 0.18, pt.z)
      fl.rotation.y = atan2(x2 - x1, z2 - z1)
      root.add(fl)
      swayingFlags.push({ mesh: fl, phase: i * 0.58 + x1 * 0.12 })
    }
  }
  addBunting(26, 4.1, -4.6, 34.8, 3.85, -4.8, 10)
  addBunting(34.8, 3.85, -4.8, 44.0, 3.85, -5.2, 10)
  addBunting(44.0, 3.85, -5.2, 54.4, 3.7, -5.6, 11)
  addBunting(26, 4.1, 4.6, 35.2, 3.85, 4.4, 10)
  addBunting(35.2, 3.85, 4.4, 44.0, 3.85, 4.6, 10)
  addBunting(44.0, 3.85, 4.6, 54.4, 3.7, -2.4, 12)
  addBunting(26, 4.1, -4.6, 35, 3.8, -12, 10)
  addBunting(26, 4.1, 4.6, 34, 3.8, 10.5, 10)
  for (const [px, pz] of [
    [35, -12],
    [34, 10.5],
    [34.8, -4.8],
    [44.0, -5.2],
    [35.2, 4.4],
    [44.0, 4.6],
  ]) {
    const pMesh = new T.Mesh(trackGeo(new T.CylinderGeometry(0.06, 0.08, 3.9, 8)), mCedar)
    pMesh.position.set(px, 1.95, pz)
    root.add(pMesh)
  }

  // --- 6. Vía férrea norte-sur a lo largo de x = 60 (balasto, durmientes instanciados y rieles de acero) ---
  const trackGroup = new T.Group()
  trackGroup.name = 'via-ferrea-oriental'
  root.add(trackGroup)

  const trackLen = 98
  const ballast = new T.Mesh(trackGeo(new T.BoxGeometry(4.5, 0.14, trackLen)), mBallast)
  ballast.position.set(60, 0.07, -10)
  ballast.receiveShadow = true
  trackGroup.add(ballast)

  // 116 durmientes de madera curada (InstancedMesh)
  const sleeperCount = 116
  const sleeperGeo = trackGeo(new T.BoxGeometry(2.72, 0.12, 0.24))
  const sleepers = new T.InstancedMesh(sleeperGeo, mDarkWood, sleeperCount)
  const tmpObj = new T.Object3D()
  for (let i = 0; i < sleeperCount; i++) {
    const z = -58 + i * 0.84
    tmpObj.position.set(60, 0.14, z)
    tmpObj.rotation.set(0, (rng() - 0.5) * 0.025, 0)
    tmpObj.scale.setScalar(1)
    tmpObj.updateMatrix()
    sleepers.setMatrixAt(i, tmpObj.matrix)
  }
  sleepers.instanceMatrix.needsUpdate = true
  sleepers.receiveShadow = true
  trackGroup.add(sleepers)

  // Dos rieles paralelos de hierro bruñido al sol (x = 59.15 y x = 60.85)
  const railGeo = trackGeo(new T.BoxGeometry(0.11, 0.15, trackLen))
  for (const rx of [59.15, 60.85]) {
    const rail = new T.Mesh(railGeo, mRailSteel)
    rail.position.set(rx, 0.26, -10)
    rail.castShadow = true
    trackGroup.add(rail)
  }

  // Línea telegráfica con postes de madera y aisladores de cerámica al este de la vía (x = 65)
  const telePoleGeo = trackGeo(new T.CylinderGeometry(0.08, 0.12, 5.6, 8))
  const teleCrossGeo = trackGeo(new T.BoxGeometry(1.25, 0.1, 0.1))
  const teleInsGeo = trackGeo(new T.CylinderGeometry(0.045, 0.055, 0.12, 6))
  const teleZs = [-50, -34, -18, -2, 14, 30]
  for (let i = 0; i < teleZs.length; i++) {
    const tz = teleZs[i]
    const pole = new T.Mesh(telePoleGeo, mCedar)
    pole.position.set(65.2, 2.8, tz)
    const cross = new T.Mesh(teleCrossGeo, mDarkWood)
    cross.position.set(65.2, 5.15, tz)
    trackGroup.add(pole, cross)
    for (const ox of [-0.45, 0.45]) {
      const ins = new T.Mesh(teleInsGeo, mWhitePaint)
      ins.position.set(65.2 + ox, 5.26, tz)
      trackGroup.add(ins)
    }
    if (i < teleZs.length - 1) {
      const nz = teleZs[i + 1]
      for (const ox of [-0.45, 0.45]) {
        const wireCurve = new T.CatmullRomCurve3([
          new T.Vector3(65.2 + ox, 5.28, tz),
          new T.Vector3(65.2 + ox, 4.65, (tz + nz) / 2),
          new T.Vector3(65.2 + ox, 5.28, nz),
        ])
        trackGroup.add(new T.Mesh(trackGeo(new T.TubeGeometry(wireCurve, 10, 0.014, 4, false)), mIron))
      }
    }
  }

  // Dos vagones amarillos acoplados al tren sobre los rieles en x = 60 (z = -10.0 y z = -31.8)
  const buildYellowCoach = (cz) => {
    const cg = new T.Group()
    cg.position.set(60.0, 0.28, cz)
    const frame = new T.Mesh(trackGeo(new T.BoxGeometry(2.38, 0.34, 7.6)), mIron)
    frame.position.y = 0.78
    const body = new T.Mesh(trackGeo(new T.BoxGeometry(2.36, 1.95, 6.9)), mTrainYellow)
    body.position.y = 1.92
    const stripe = new T.Mesh(trackGeo(new T.BoxGeometry(2.42, 0.16, 6.96)), mCrimsonCloth)
    stripe.position.y = 1.38
    const roof = new T.Mesh(trackGeo(new T.BoxGeometry(2.58, 0.24, 7.5)), mDarkWood)
    roof.position.y = 3.02
    const clerestory = new T.Mesh(trackGeo(new T.BoxGeometry(1.45, 0.22, 6.2)), mTrainOchre)
    clerestory.position.y = 3.24
    cg.add(frame, body, stripe, roof, clerestory)
    const winGeo = trackGeo(new T.BoxGeometry(2.44, 0.72, 0.78))
    const winMat = trackMat(
      new T.MeshStandardMaterial({
        color: 0x2a3d4c,
        emissive: 0xffe49a,
        emissiveIntensity: 0.28,
        roughness: 0.18,
        metalness: 0.65,
      }),
    )
    for (const wz of [-2.4, -1.2, 0, 1.2, 2.4]) {
      const win = new T.Mesh(winGeo, winMat)
      win.position.set(0, 2.18, wz)
      cg.add(win)
    }
    const wGeo = trackGeo(new T.CylinderGeometry(0.46, 0.46, 0.16, 14))
    wGeo.rotateZ(PI / 2)
    for (const wx of [-1.02, 1.02]) {
      for (const wz of [-2.7, -1.9, 1.9, 2.7]) {
        const w = new T.Mesh(wGeo, mIron)
        w.position.set(wx, 0.46, wz)
        cg.add(w)
      }
    }
    trackGroup.add(cg)
  }
  buildYellowCoach(-10.0)
  buildYellowCoach(-31.8)

  // Arboleda caribeña densa (palmas, plataneras y flamboyanes reales + mobiliario y carga de estación)
  const trunkGeo = trackGeo(new T.CylinderGeometry(0.16, 0.28, 5.2, 8))
  const frondGeo = trackGeo(new T.ConeGeometry(0.48, 2.65, 4))
  const buildFallbackPalm = (lean = 0.08) => {
    const palm = new T.Group()
    const trunk = new T.Mesh(trunkGeo, mCedar)
    trunk.position.y = 2.55
    trunk.rotation.z = lean
    palm.add(trunk)
    const crown = new T.Group()
    crown.position.set(-lean * 2.4, 5.15, 0)
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * PI * 2
      const frond = new T.Mesh(frondGeo, mPalmGreen)
      frond.rotation.order = 'YXZ'
      frond.rotation.y = a
      frond.rotation.x = 1.15
      frond.position.set(sin(a) * 1.1, -0.15, cos(a) * 1.1)
      crown.add(frond)
    }
    palm.add(crown)
    return palm
  }
  const buildFallbackBanana = () => {
    const g = new T.Group()
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2
      const leaf = new T.Mesh(trackGeo(new T.ConeGeometry(0.42, 1.9, 4)), mPalmGreen)
      leaf.rotation.order = 'YXZ'
      leaf.rotation.y = a
      leaf.rotation.x = 0.85
      leaf.position.set(sin(a) * 0.55, 1.15, cos(a) * 0.55)
      g.add(leaf)
    }
    return g
  }
  const buildFallbackBench = () => {
    const g = new T.Group()
    const seat = new T.Mesh(trackGeo(new T.BoxGeometry(1.85, 0.1, 0.52)), mSunWood)
    seat.position.y = 0.48
    const back = new T.Mesh(trackGeo(new T.BoxGeometry(1.85, 0.45, 0.08)), mCedar)
    back.position.set(0, 0.78, -0.22)
    for (const lx of [-0.75, 0.75]) {
      const leg = new T.Mesh(trackGeo(new T.BoxGeometry(0.1, 0.48, 0.48)), mDarkWood)
      leg.position.set(lx, 0.24, 0)
      g.add(leg)
    }
    g.add(seat, back)
    return g
  }
  const buildFallbackCrate = () => {
    const g = new T.Group()
    const box = new T.Mesh(trackGeo(new T.BoxGeometry(0.85, 0.68, 0.72)), mSunWood)
    box.position.y = 0.34
    g.add(box)
    return g
  }

  // Palmas, plataneras y flamboyanes en flancos del arco, islas centrales y horizonte tras la vía férrea
  const foliageLayout = [
    // Flancos del Arco de Bienvenida (enmarcan la vista inicial desde (22, 0) -> (26.8, 0))
    ['palma_caribena_alta', 26.4, -8.2, 1.05, 0.4, buildFallbackPalm],
    ['platanera_macolla_racimo', 25.6, -6.3, 1.0, 0.9, buildFallbackBanana],
    ['palma_caribena_inclinada', 26.6, 8.0, 1.0, 2.2, buildFallbackPalm],
    ['platanera_macolla_racimo', 25.8, 6.2, 1.0, 1.7, buildFallbackBanana],
    // Isla jardinera norte del paseo central (x∈[34,43], z∈[-12,-6], 100% fuera de rutas)
    ['palma_caribena_inclinada', 38.2, -9.8, 1.02, 1.1, buildFallbackPalm],
    ['platanera_macolla_racimo', 35.8, -10.8, 0.95, 0.3, buildFallbackBanana],
    ['platanera_solar_joven', 40.2, -10.6, 0.96, 2.4, buildFallbackBanana],
    // Isla sur del paseo central (x∈[41,44], z∈[4.6,5.6], 100% fuera de rutas)
    ['platanera_solar_joven', 42.6, 4.8, 0.95, 1.2, buildFallbackBanana],
    // Telón de fondo tropical detrás de los rieles (x∈[64,71], visible al fondo de Cap5_Estacion.png)
    ['palma_caribena_alta', 66.5, -36, 1.12, 0.5, buildFallbackPalm],
    ['flamboyan_plaza_florido', 68.5, -26, 1.08, 0.8, buildFallbackPalm],
    ['palma_caribena_inclinada', 66.2, -17, 1.08, 2.1, buildFallbackPalm],
    ['platanera_macolla_racimo', 64.4, -12, 1.05, 0.7, buildFallbackBanana],
    ['flamboyan_copa_abierta', 69.2, -7, 1.1, 1.5, buildFallbackPalm],
    ['palma_caribena_alta', 66.0, 0, 1.14, 0.2, buildFallbackPalm],
    ['platanera_macolla_racimo', 64.5, 4.5, 1.05, 2.6, buildFallbackBanana],
    ['palma_caribena_joven', 67.4, 10, 1.06, 1.3, buildFallbackPalm],
    ['flamboyan_verde_sombra', 69.0, 17, 1.05, 2.9, buildFallbackPalm],
    ['palma_caribena_inclinada', 66.8, 25, 1.1, 0.9, buildFallbackPalm],
    // Perímetro exterior norte y sur
    ['palma_caribena_alta', 23.0, -25, 1.08, 1.4, buildFallbackPalm],
    ['flamboyan_plaza_florido', 34.0, -35, 1.04, 0.4, buildFallbackPalm],
    ['palma_caribena_alta', 24.5, 20, 1.06, 2.3, buildFallbackPalm],
    ['flamboyan_copa_abierta', 33.5, 25, 1.02, 1.8, buildFallbackPalm],
  ]
  for (const [id, px, pz, sc, ry, fb] of foliageLayout) {
    placePropSafe(root, id, px, 0, pz, sc, ry, fb)
  }

  // Mobiliario colonial de estación, bancas, faroles, macetas floridas y carga de viaje (despejado de rutas)
  const stationProps = [
    // Bancas y faroles flanqueando el paseo central hacia la estación
    ['banca_plaza_caribena', 37.2, -5.2, 1.0, 0, buildFallbackBench],
    ['banca_plaza_caribena', 37.4, 4.6, 1.0, PI, buildFallbackBench],
    ['farol_caribeno', 34.8, -4.8, 1.0, 0, buildFallbackCrate],
    ['farol_caribeno', 35.2, 4.4, 1.0, 0, buildFallbackCrate],
    ['farol_caribeno', 44.0, -5.2, 1.0, 0, buildFallbackCrate],
    ['farol_caribeno', 44.0, 4.6, 1.0, 0, buildFallbackCrate],
    ['farol_caribeno', 53.6, -13.4, 1.0, 0, buildFallbackCrate],
    ['farol_caribeno', 53.6, -26.4, 1.0, 0, buildFallbackCrate],
    // Macetas y urnas de begonias + cercas bajas junto al arco y bancas
    ['urna_begonias_florida', 27.4, -5.6, 1.0, 0.3, buildFallbackCrate],
    ['maceta_terracota_begonia', 27.4, 5.5, 1.0, 0.8, buildFallbackCrate],
    ['urna_begonias_florida', 39.4, -5.1, 0.95, 1.1, buildFallbackCrate],
    ['maceta_terracota_begonia', 39.6, 4.5, 0.95, 0.4, buildFallbackCrate],
    ['cerca_madera_caribena', 26.0, -10.5, 1.0, PI / 2, buildFallbackCrate],
    ['cerca_madera_caribena', 26.0, 10.5, 1.0, PI / 2, buildFallbackCrate],
    ['cerca_madera_caribena', 37.8, -7.2, 0.95, 0, buildFallbackCrate],
    // Equipaje, cajas de cedro, cestos de frutas y tinajas de estación
    ['caja_cedro_oficio', 41.8, -8.4, 1.05, 0.35, buildFallbackCrate],
    ['cesto_palma_frutas', 42.6, -7.5, 1.0, 0.9, buildFallbackCrate],
    ['tinaja_barro', 40.9, -8.8, 1.0, 0.2, buildFallbackCrate],
    ['caja_cedro_oficio', 41.2, 4.5, 1.0, -0.3, buildFallbackCrate],
    ['cesto_palma_frutas', 42.0, 4.2, 0.95, 1.4, buildFallbackCrate],
    ['caja_cedro_oficio', 54.4, -14.6, 1.0, 0.2, buildFallbackCrate],
    ['cesto_palma_frutas', 54.5, -24.8, 1.0, -0.5, buildFallbackCrate],
  ]
  for (const [id, px, pz, sc, ry, fb] of stationProps) {
    placePropSafe(root, id, px, 0, pz, sc, ry, fb)
  }

  // --- 7. Estación 1 · Semáforo de la Vía y Torre de Agua en (44, -24) ---
  const senalesGroup = new T.Group()
  senalesGroup.name = 'estacion-senales-via'
  senalesGroup.position.set(44, 0, -24)
  root.add(senalesGroup)

  // Semáforo ferroviario desplazado +2.2 X, -1.6 Z para dejar al Maquinista limpio en (44, -24)
  const semaforoAnchor = new T.Group()
  semaforoAnchor.position.set(2.2, 0, -1.6)
  senalesGroup.add(semaforoAnchor)

  placePropSafe(semaforoAnchor, 'semaforo_via_ferrea', 0, 0, 0, 1, -0.45, () => {
    const g = new T.Group()
    const plinth = new T.Mesh(trackGeo(new T.BoxGeometry(0.95, 0.42, 0.95)), mBallast)
    plinth.position.y = 0.21
    const mast = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.15, 5.1, 10)), mIron)
    mast.position.y = 2.75
    const cap = new T.Mesh(trackGeo(new T.SphereGeometry(0.17, 10, 8)), mBrass)
    cap.position.y = 5.38
    const box = new T.Mesh(trackGeo(new T.BoxGeometry(0.68, 0.72, 0.52)), mDarkWood)
    box.position.set(-0.62, 0.56, 0.24)
    for (let l = -1; l <= 1; l++) {
      const lev = new T.Mesh(trackGeo(new T.CylinderGeometry(0.025, 0.025, 0.72, 6)), mIron)
      lev.position.set(-0.62 + l * 0.18, 1.12, 0.24)
      lev.rotation.x = l * 0.22
      const knob = new T.Mesh(trackGeo(new T.SphereGeometry(0.055, 8, 6)), l === 0 ? mBrass : mRedPaint)
      knob.position.set(-0.62 + l * 0.18, 1.46, 0.24 + l * 0.15)
      g.add(lev, knob)
    }
    g.add(plinth, mast, cap, box)
    return g
  })

  // Brazo móvil y lámpara verde/roja superpuestos para garantizar Payoff 3D #1 visible incluso con GLB
  const semaforoArmPivot = new T.Group()
  semaforoArmPivot.position.set(0, 4.55, 0.14)
  semaforoAnchor.add(semaforoArmPivot)

  const armBlade = new T.Mesh(trackGeo(new T.BoxGeometry(1.48, 0.26, 0.07)), mRedPaint)
  armBlade.position.set(0.66, 0, 0)
  const armStripe = new T.Mesh(trackGeo(new T.BoxGeometry(0.24, 0.27, 0.08)), mWhitePaint)
  armStripe.position.set(1.05, 0, 0)
  const armHub = new T.Mesh(trackGeo(new T.CylinderGeometry(0.15, 0.15, 0.16, 12)), mBrass)
  armHub.rotation.x = PI / 2
  semaforoArmPivot.add(armBlade, armStripe, armHub)

  const signalLampMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xff5242,
      emissive: 0xff3b29,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  )
  const signalLamp = new T.Mesh(trackGeo(new T.SphereGeometry(0.16, 12, 10)), signalLampMat)
  signalLamp.position.set(0, 4.86, 0.22)
  semaforoAnchor.add(signalLamp)
  const signalHalo = addHalo(semaforoAnchor, 0, 4.86, 0.25, 0xff5242, 2.2, 0.56)
  const signalLight = new T.PointLight(0xff5242, 1.6, 14, 1.6)
  signalLight.position.set(0, 4.85, 0.45)
  semaforoAnchor.add(signalLight)

  // Torre de agua ferroviaria flanqueando los cambios en (50.2, -30.5)
  const waterTowerGroup = new T.Group()
  waterTowerGroup.position.set(50.2, 0, -30.5)
  root.add(waterTowerGroup)

  placePropSafe(waterTowerGroup, 'torre_agua_ferrocarril', 0, 0, 0, 1, 0.22, () => {
    const g = new T.Group()
    const legGeo = trackGeo(new T.BoxGeometry(0.24, 3.6, 0.24))
    for (const lx of [-1.05, 1.05]) {
      for (const lz of [-1.05, 1.05]) {
        const leg = new T.Mesh(legGeo, mDarkWood)
        leg.position.set(lx, 1.8, lz)
        g.add(leg)
      }
    }
    const deck = new T.Mesh(trackGeo(new T.BoxGeometry(2.85, 0.22, 2.85)), mCedar)
    deck.position.y = 3.62
    const tank = new T.Mesh(trackGeo(new T.CylinderGeometry(1.38, 1.44, 2.65, 16)), mSunWood)
    tank.position.y = 5.05
    for (const by of [4.2, 5.05, 5.85]) {
      const band = new T.Mesh(trackGeo(new T.TorusGeometry(1.43, 0.04, 6, 20)), mIron)
      band.rotation.x = PI / 2
      band.position.y = by
      g.add(band)
    }
    const roof = new T.Mesh(trackGeo(new T.ConeGeometry(1.78, 1.25, 16)), mZinc)
    roof.position.y = 6.95
    const spout = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.14, 1.85, 10)), mIron)
    spout.position.set(1.68, 4.15, 0)
    spout.rotation.z = -0.95
    g.add(deck, tank, roof, spout)
    return g
  })

  // Válvula de vapor junto al semáforo (Payoff #1: penacho blanco vivo al resolverse cap5_senales)
  const valveSteamCount = 24
  const steamPuffGeo = trackGeo(new T.IcosahedronGeometry(0.28, 1))
  const valveSteamMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xd9eef8,
      emissiveIntensity: 0.22,
      roughness: 0.92,
      transparent: true,
      opacity: 0.62,
    }),
  )
  const valveSteamMesh = new T.InstancedMesh(steamPuffGeo, valveSteamMat, valveSteamCount)
  valveSteamMesh.frustumCulled = false
  valveSteamMesh.visible = false
  semaforoAnchor.add(valveSteamMesh)
  const valveSteamSeeds = Array.from({ length: valveSteamCount }, (_, i) => ({
    phase: i / valveSteamCount,
    driftX: (rng() - 0.3) * 0.9,
    driftZ: (rng() - 0.5) * 0.7,
    spin: rng() * PI * 2,
  }))

  // --- 8. Estación 2 · Carpa del Cinematógrafo + Proyector de Manivela en (38, 12) ---
  const cineGroup = new T.Group()
  cineGroup.name = 'estacion-carpa-cinematografo'
  cineGroup.position.set(36.2, 0, 15.6)
  cineGroup.rotation.y = 0.24
  root.add(cineGroup)

  placePropSafe(cineGroup, 'carpa_cinematografo', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    // Mástiles y estructura carmesí-crema con marquesina Art-Déco abierta al norte (-Z local)
    const poleGeo = trackGeo(new T.CylinderGeometry(0.085, 0.1, 3.25, 8))
    for (const px of [-3.2, 3.2]) {
      for (const pz of [-2.3, 2.3]) {
        const p = new T.Mesh(poleGeo, mCedar)
        p.position.set(px, 1.62, pz)
        g.add(p)
      }
    }
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * PI * 2
      const a1 = ((i + 1) / 8) * PI * 2
      const verts = new Float32Array([
        0,
        4.75,
        0,
        cos(a0) * 3.65,
        3.12,
        sin(a0) * 2.75,
        cos(a1) * 3.65,
        3.12,
        sin(a1) * 2.75,
      ])
      const sg = trackGeo(new T.BufferGeometry())
      sg.setAttribute('position', new T.BufferAttribute(verts, 3))
      sg.computeVertexNormals()
      g.add(new T.Mesh(sg, i % 2 === 0 ? mCrimsonCloth : mCreamCloth))
    }
    const backWall = new T.Mesh(trackGeo(new T.PlaneGeometry(6.4, 3.1)), mCrimsonCloth)
    backWall.position.set(0, 1.55, 2.3)
    const leftWall = new T.Mesh(trackGeo(new T.PlaneGeometry(4.6, 3.1)), mCrimsonCloth)
    leftWall.rotation.y = PI / 2
    leftWall.position.set(-3.2, 1.55, 0)
    const rightWall = new T.Mesh(trackGeo(new T.PlaneGeometry(4.6, 3.1)), mCrimsonCloth)
    rightWall.rotation.y = -PI / 2
    rightWall.position.set(3.2, 1.55, 0)
    // Marquesina frontal hacia -Z (orientada hacia el jugador en (38, 12))
    const marquee = new T.Mesh(trackGeo(new T.BoxGeometry(6.1, 0.66, 0.24)), mDarkWood)
    marquee.position.set(0, 3.16, -2.42)
    const marqueeFace = new T.Mesh(trackGeo(new T.BoxGeometry(5.85, 0.48, 0.08)), mTrainYellow)
    marqueeFace.position.set(0, 3.16, -2.53)
    const finial = new T.Mesh(trackGeo(new T.ConeGeometry(0.18, 0.56, 8)), mBrass)
    finial.position.set(0, 5.02, 0)
    g.add(backWall, leftWall, rightWall, marquee, marqueeFace, finial)
    return g
  })

  // Proyector de manivela junto a la entrada de la carpa
  placePropSafe(cineGroup, 'proyector_manivela_cine', 2.8, 0, -2.8, 1, -0.55, () => {
    const g = new T.Group()
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * PI * 2
      const leg = new T.Mesh(trackGeo(new T.CylinderGeometry(0.025, 0.032, 1.24, 6)), mDarkWood)
      leg.position.set(cos(a) * 0.26, 0.58, sin(a) * 0.26)
      leg.rotation.z = cos(a) * 0.26
      leg.rotation.x = -sin(a) * 0.26
      g.add(leg)
    }
    const body = new T.Mesh(trackGeo(new T.BoxGeometry(0.42, 0.38, 0.52)), mIron)
    body.position.y = 1.32
    const lens = new T.Mesh(trackGeo(new T.CylinderGeometry(0.08, 0.1, 0.3, 12)), mBrass)
    lens.rotation.x = PI / 2
    lens.position.set(0, 1.34, 0.38)
    for (const [ry, rz] of [
      [1.72, -0.1],
      [1.64, 0.18],
    ]) {
      const reel = new T.Mesh(trackGeo(new T.CylinderGeometry(0.22, 0.22, 0.05, 16)), mBrass)
      reel.rotation.z = PI / 2
      reel.position.set(0, ry, rz)
      g.add(reel)
    }
    const crank = new T.Mesh(trackGeo(new T.BoxGeometry(0.05, 0.24, 0.05)), mCopper)
    crank.position.set(0.25, 1.24, 0)
    g.add(body, lens, crank)
    return g
  })

  // Payoff 3D #2 (cap5_cine resuelto): 16 bombillas de marquesina encendidas en cascada + cono de luz
  const marqueeBulbs = []
  const marqueeHalos = []
  const bulbGeo = trackGeo(new T.SphereGeometry(0.075, 8, 6))
  for (let i = 0; i < 16; i++) {
    const bx = -2.62 + (i / 15) * 5.24
    const by = i % 2 === 0 ? 3.38 : 2.94
    const bMat = trackMat(
      new T.MeshStandardMaterial({
        color: 0xffe8a6,
        emissive: 0xffb833,
        emissiveIntensity: 0.18,
        roughness: 0.25,
      }),
    )
    const bulb = new T.Mesh(bulbGeo, bMat)
    bulb.position.set(bx, by, -2.59)
    cineGroup.add(bulb)
    const h = addHalo(cineGroup, bx, by, -2.66, 0xffd268, 0.85, 0.0)
    marqueeBulbs.push({ mesh: bulb, mat: bMat, phase: i * 0.42 })
    marqueeHalos.push(h)
  }

  const cineLight = new T.PointLight(0xffcb66, 0.5, 16, 1.55)
  cineLight.position.set(0, 2.75, -2.9)
  cineGroup.add(cineLight)

  const cineBeamUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const cineBeam = new T.Mesh(
    trackGeo(new T.ConeGeometry(1.65, 4.4, 22, 1, true)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: cineBeamUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            float flick = 0.84 + 0.16 * sin(uTime * 18.0 + vUv.y * 9.0);
            float fade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
            vec3 col = mix(vec3(1.0, 0.82, 0.40), vec3(1.0, 0.96, 0.82), vUv.y);
            gl_FragColor = vec4(col, fade * flick * uAlpha * 0.34);
          }
        `,
      }),
    ),
  )
  cineBeam.rotation.x = -PI / 2
  cineBeam.position.set(0.3, 1.85, -0.3)
  cineBeam.visible = false
  cineGroup.add(cineBeam)

  // --- 9. Estación 3 · Quiosco de las Flores Amarillas en (56, -4) ---
  const floresGroup = new T.Group()
  floresGroup.name = 'estacion-flores-amarillas'
  floresGroup.position.set(56, 0, -4)
  floresGroup.rotation.y = -PI / 2
  root.add(floresGroup)

  placePropSafe(floresGroup, 'quiosco_flores_amarillas', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const counter = new T.Mesh(trackGeo(new T.CylinderGeometry(1.42, 1.5, 0.96, 8)), mSunWood)
    counter.position.y = 0.48
    const rim = new T.Mesh(trackGeo(new T.CylinderGeometry(1.56, 1.52, 0.12, 8)), mCedar)
    rim.position.y = 0.98
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * PI * 2 + PI / 4
      const p = new T.Mesh(trackGeo(new T.CylinderGeometry(0.065, 0.08, 2.35, 8)), mCedar)
      p.position.set(cos(a) * 1.24, 2.1, sin(a) * 1.24)
      g.add(p)
    }
    const canopy = new T.Mesh(trackGeo(new T.ConeGeometry(2.15, 1.28, 8)), mGoldCloth)
    canopy.position.y = 3.72
    const finial = new T.Mesh(trackGeo(new T.SphereGeometry(0.16, 10, 8)), mBrass)
    finial.position.y = 4.44
    // Cestos rebosantes de flores amarillas alrededor del mostrador
    const flowerMoundMat = trackMat(
      new T.MeshStandardMaterial({
        color: 0xffd52e,
        emissive: 0x8f5b00,
        emissiveIntensity: 0.25,
        roughness: 0.65,
      }),
    )
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2
      const mound = new T.Mesh(trackGeo(new T.DodecahedronGeometry(0.32, 0)), flowerMoundMat)
      mound.position.set(cos(a) * 1.02, 1.18, sin(a) * 1.02)
      g.add(mound)
    }
    g.add(counter, rim, canopy, finial)
    return g
  })

  // Payoff 3D #3 (cap5_flores resuelto): Guirnaldas doradas luminosas colgadas entre quiosco, arco y andén
  const garlandGroup = new T.Group()
  garlandGroup.visible = false
  root.add(garlandGroup)

  const garlandMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe042,
      emissive: 0xffb31a,
      emissiveIntensity: 0.65,
      roughness: 0.45,
    }),
  )
  const garlandClusterGeo = trackGeo(new T.OctahedronGeometry(0.16, 1))
  const garlandSpans = [
    [
      [54.2, 3.25, -5.6],
      [54.2, 3.25, -2.4],
    ],
    [
      [55.6, 3.3, -5.8],
      [55.6, 3.4, -15.5],
    ],
    [
      [55.6, 3.3, -2.2],
      [52.6, 3.4, 13.8],
    ],
    [
      [26.0, 4.15, -4.4],
      [26.0, 4.15, 4.4],
    ],
  ]
  const garlandBlossomPos = []
  for (const [p1, p2] of garlandSpans) {
    const pts = []
    for (let i = 0; i <= 14; i++) {
      const u = i / 14
      const sag = sin(u * PI) * 0.85
      pts.push(
        new T.Vector3(
          p1[0] + (p2[0] - p1[0]) * u,
          p1[1] + (p2[1] - p1[1]) * u - sag,
          p1[2] + (p2[2] - p1[2]) * u,
        ),
      )
    }
    const curve = new T.CatmullRomCurve3(pts)
    garlandGroup.add(new T.Mesh(trackGeo(new T.TubeGeometry(curve, 22, 0.045, 6, false)), mPalmGreen))
    for (let k = 1; k < 14; k++) {
      garlandBlossomPos.push(curve.getPoint(k / 14))
    }
  }
  const garlandBlossoms = new T.InstancedMesh(garlandClusterGeo, garlandMat, garlandBlossomPos.length)
  garlandBlossomPos.forEach((pt, idx) => {
    tmpObj.position.copy(pt)
    tmpObj.rotation.set(idx * 0.7, idx * 1.1, 0)
    tmpObj.scale.setScalar(0.85 + (idx % 3) * 0.22)
    tmpObj.updateMatrix()
    garlandBlossoms.setMatrixAt(idx, tmpObj.matrix)
  })
  garlandBlossoms.instanceMatrix.needsUpdate = true
  garlandGroup.add(garlandBlossoms)

  // --- 10. Encanto · Cabina del Proyector en (54, 18) → La Cabina del Cinematógrafo ---
  const boothGroup = new T.Group()
  boothGroup.name = 'encanto-cabina-proyector'
  boothGroup.position.set(55.2, 0, 19.4)
  boothGroup.rotation.y = -2.35 // Frente (+Z local) orientado hacia (51, 15.2)
  root.add(boothGroup)

  const boothBody = new T.Mesh(trackGeo(new T.BoxGeometry(4.8, 3.6, 3.8)), mCedar)
  boothBody.position.y = 1.8
  boothBody.receiveShadow = true
  const boothBase = new T.Mesh(trackGeo(new T.BoxGeometry(5.1, 0.45, 4.1)), mDarkWood)
  boothBase.position.y = 0.225
  const boothCornice = new T.Mesh(trackGeo(new T.BoxGeometry(5.2, 0.26, 4.2)), mBrass)
  boothCornice.position.y = 3.72
  const boothRoof = new T.Mesh(trackGeo(new T.BoxGeometry(4.95, 0.48, 3.95)), mCrimsonCloth)
  boothRoof.position.y = 4.08
  const boothCrest = new T.Mesh(trackGeo(new T.TorusGeometry(0.44, 0.06, 8, 22)), mBrass)
  boothCrest.position.set(0, 4.7, 1.85)
  boothGroup.add(boothBody, boothBase, boothCornice, boothRoof, boothCrest)

  // Pórtico de terciopelo y latón con cortina luminosa dorada-carmesí
  for (const sx of [-1.05, 1.05]) {
    const col = new T.Mesh(trackGeo(new T.BoxGeometry(0.32, 2.9, 0.34)), mDarkWood)
    col.position.set(sx, 1.45, 1.94)
    const sconce = new T.Mesh(trackGeo(new T.SphereGeometry(0.11, 8, 6)), mWarmLamp)
    sconce.position.set(sx * 1.38, 2.38, 2.02)
    boothGroup.add(col, sconce)
    addHalo(boothGroup, sx * 1.38, 2.38, 2.1, 0xffcc66, 1.3, 0.48)
  }
  const boothLint = new T.Mesh(trackGeo(new T.BoxGeometry(2.55, 0.3, 0.42)), mBrass)
  boothLint.position.set(0, 2.98, 1.95)
  boothGroup.add(boothLint)

  const portalUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const portalDoor = new T.Mesh(
    trackGeo(new T.PlaneGeometry(1.76, 2.75)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        uniforms: portalUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uSolved;
          varying vec2 vUv;
          void main() {
            vec2 p = vec2((vUv.x - 0.5) * 2.0, (vUv.y - 0.5) * 2.4);
            float r = length(p);
            float sweep = 0.5 + 0.5 * sin(vUv.y * 16.0 - uTime * 3.0 + sin(vUv.x * 8.0));
            float flicker = 0.88 + 0.12 * sin(uTime * 14.0);
            vec3 crimson = vec3(0.54, 0.08, 0.12);
            vec3 amber   = vec3(0.98, 0.72, 0.24);
            vec3 cream   = vec3(1.0, 0.94, 0.76);
            vec3 col = mix(crimson, amber, smoothstep(1.15, 0.15, r) * (0.65 + uSolved * 0.3));
            col = mix(col, cream, sweep * smoothstep(0.65, 0.0, r) * (0.45 + uSolved * 0.35));
            gl_FragColor = vec4(col * flicker, 0.92);
          }
        `,
      }),
    ),
  )
  portalDoor.position.set(0, 1.48, 1.96)
  boothGroup.add(portalDoor)
  const portalLight = new T.PointLight(0xffb84d, 1.8, 13, 1.6)
  portalLight.position.set(0, 2.1, 2.7)
  boothGroup.add(portalLight)
  const portalHalo = addHalo(boothGroup, 0, 1.75, 2.35, 0xffc864, 2.9, 0.44)

  // --- 11. Hito de Cierre · Andén del Tren Amarillo + Locomotora en (58, -20) ---
  const platformGroup = new T.Group()
  platformGroup.name = 'hito-anden-tren-amarillo'
  platformGroup.position.set(56.4, 0, -20)
  root.add(platformGroup)

  placePropSafe(platformGroup, 'estacion_anden_madera', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    // Plataforma de tablones de madera elevada (caminable) con cubierta a dos aguas
    const deck = new T.Mesh(trackGeo(new T.BoxGeometry(3.8, 0.22, 13.6)), mSunWood)
    deck.position.y = 0.11
    deck.receiveShadow = true
    g.add(deck)
    for (const pz of [-5.6, -1.9, 1.9, 5.6]) {
      const post = new T.Mesh(trackGeo(new T.BoxGeometry(0.18, 3.4, 0.18)), mCedar)
      post.position.set(-1.55, 1.8, pz)
      g.add(post)
    }
    const roof = new T.Mesh(trackGeo(new T.BoxGeometry(4.4, 0.16, 14.2)), mZinc)
    roof.position.set(-0.15, 3.62, 0)
    roof.rotation.z = -0.14
    const sign = new T.Mesh(trackGeo(new T.BoxGeometry(0.14, 0.56, 4.4)), mTrainYellow)
    sign.position.set(-1.62, 3.12, 0)
    // Banca de espera y campana de estación
    const bench = new T.Mesh(trackGeo(new T.BoxGeometry(0.55, 0.46, 2.4)), mDarkWood)
    bench.position.set(-1.15, 0.45, -3.5)
    const bell = new T.Mesh(trackGeo(new T.ConeGeometry(0.18, 0.28, 12)), mBrass)
    bell.position.set(-1.35, 2.45, 1.9)
    g.add(roof, sign, bench, bell)
    return g
  })

  // Locomotora del Tren Amarillo posada sobre los rieles en x = 60, z = -20.5 mirando al sur (+Z)
  const trainGroup = new T.Group()
  trainGroup.name = 'locomotora-tren-amarillo'
  trainGroup.position.set(60.0, 0.28, -20.5)
  root.add(trainGroup)

  placePropSafe(trainGroup, 'locomotora_tren_amarillo', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    // Bastidor férreo y seis ruedas con radios de bronce
    const chassis = new T.Mesh(trackGeo(new T.BoxGeometry(2.35, 0.45, 8.8)), mIron)
    chassis.position.y = 0.82
    g.add(chassis)
    const wheelGeo = trackGeo(new T.CylinderGeometry(0.56, 0.56, 0.18, 18))
    wheelGeo.rotateZ(PI / 2)
    for (const wx of [-1.05, 1.05]) {
      for (const wz of [-2.9, -1.1, 0.9, 2.8]) {
        const w = new T.Mesh(wheelGeo, mIron)
        w.position.set(wx, 0.56, wz)
        const hub = new T.Mesh(trackGeo(new T.CylinderGeometry(0.16, 0.16, 0.22, 10)), mBrass)
        hub.rotation.z = PI / 2
        hub.position.set(wx, 0.56, wz)
        g.add(w, hub)
      }
    }
    // Caldera cilíndrica amarillo canario con bandas de latón
    const boiler = new T.Mesh(trackGeo(new T.CylinderGeometry(0.95, 0.95, 5.2, 20)), mTrainYellow)
    boiler.rotation.x = PI / 2
    boiler.position.set(0, 1.95, 1.2)
    for (const bz of [-0.6, 0.8, 2.2, 3.4]) {
      const band = new T.Mesh(trackGeo(new T.TorusGeometry(0.97, 0.045, 8, 24)), mBrass)
      band.position.set(0, 1.95, bz)
      g.add(band)
    }
    // Domo de vapor dorado y chimenea negra con corona de latón
    const dome = new T.Mesh(trackGeo(new T.SphereGeometry(0.42, 14, 10)), mBrass)
    dome.position.set(0, 2.95, 0.9)
    const stack = new T.Mesh(trackGeo(new T.CylinderGeometry(0.32, 0.22, 1.25, 14)), mIron)
    stack.position.set(0, 3.32, 3.05)
    const stackRim = new T.Mesh(trackGeo(new T.TorusGeometry(0.32, 0.05, 8, 18)), mBrass)
    stackRim.rotation.x = PI / 2
    stackRim.position.set(0, 3.92, 3.05)
    // Cabina trasera amarilla-ocre con techo curvo y ventanillas
    const cab = new T.Mesh(trackGeo(new T.BoxGeometry(2.42, 2.35, 2.65)), mTrainOchre)
    cab.position.set(0, 2.22, -2.65)
    const cabRoof = new T.Mesh(trackGeo(new T.BoxGeometry(2.68, 0.22, 3.05)), mDarkWood)
    cabRoof.position.set(0, 3.48, -2.65)
    // Mirinaque (cowcatcher) frontal y caja de humo negra
    const smokebox = new T.Mesh(trackGeo(new T.CylinderGeometry(0.96, 0.96, 0.95, 20)), mIron)
    smokebox.rotation.x = PI / 2
    smokebox.position.set(0, 1.95, 3.85)
    const cow = new T.Mesh(trackGeo(new T.ConeGeometry(1.15, 1.35, 3)), mIron)
    cow.rotation.x = PI / 2
    cow.rotation.y = PI
    cow.position.set(0, 0.52, 4.65)
    g.add(boiler, dome, stack, stackRim, cab, cabRoof, smokebox, cow)
    return g
  })

  // Faro frontal y Payoff 3D #4 (encantoSolved): haz dorado del faro barriendo el andén
  const headlampPivot = new T.Group()
  headlampPivot.position.set(0, 2.65, 4.32)
  trainGroup.add(headlampPivot)

  const headlampHousing = new T.Mesh(trackGeo(new T.CylinderGeometry(0.24, 0.28, 0.34, 14)), mBrass)
  headlampHousing.rotation.x = PI / 2
  const headlampLensMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfff5c2,
      emissive: 0xffcf52,
      emissiveIntensity: 0.7,
      roughness: 0.14,
    }),
  )
  const headlampLens = new T.Mesh(trackGeo(new T.CircleGeometry(0.22, 16)), headlampLensMat)
  headlampLens.position.z = 0.18
  headlampPivot.add(headlampHousing, headlampLens)
  const headlampHalo = addHalo(headlampPivot, 0, 0, 0.26, 0xffe485, 2.1, 0.32)

  const headlightBeamUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const headlightBeam = new T.Mesh(
    trackGeo(new T.ConeGeometry(2.85, 16.5, 26, 1, true)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: headlightBeamUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            float dust = 0.8 + 0.2 * sin(vUv.y * 22.0 - uTime * 3.6 + vUv.x * 12.56);
            float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.06, vUv.y);
            vec3 col = mix(vec3(1.0, 0.80, 0.30), vec3(1.0, 0.97, 0.82), vUv.y);
            gl_FragColor = vec4(col, fade * dust * uAlpha * 0.42);
          }
        `,
      }),
    ),
  )
  headlightBeam.rotation.x = -PI / 2
  headlightBeam.position.set(0, -0.55, 8.45)
  headlightBeam.visible = false
  headlampPivot.add(headlightBeam)

  const headlightSpot = new T.PointLight(0xffdc78, 0.4, 24, 1.4)
  headlightSpot.position.set(0, 0.2, 6.2)
  headlampPivot.add(headlightSpot)

  // Penacho continuo de vapor desde la chimenea de la locomotora amarilla (InstancedMesh)
  const trainSteamCount = 38
  const trainSteamMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfbf9f2,
      emissive: 0xffecc2,
      emissiveIntensity: 0.16,
      roughness: 0.95,
      transparent: true,
      opacity: 0.68,
    }),
  )
  const trainSteamMesh = new T.InstancedMesh(steamPuffGeo, trainSteamMat, trainSteamCount)
  trainSteamMesh.frustumCulled = false
  trainGroup.add(trainSteamMesh)
  const trainSteamSeeds = Array.from({ length: trainSteamCount }, (_, i) => ({
    phase: i / trainSteamCount,
    driftX: 0.35 + rng() * 0.9,
    driftZ: (rng() - 0.5) * 0.85,
    scale: 0.65 + rng() * 0.75,
    rot: rng() * PI * 2,
  }))

  // --- 12. Reparto (El Maquinista, La Proyeccionista) + 4 vecinos festivos en la estación ---
  function createFallbackPerson(x, z, size, coatHex, accentHex) {
    const g = new T.Group()
    g.position.set(x, 0, z)
    g.scale.setScalar(size)
    const coatMat = trackMat(new T.MeshStandardMaterial({ color: coatHex, roughness: 0.78 }))
    const accMat = trackMat(new T.MeshStandardMaterial({ color: accentHex, roughness: 0.65 }))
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
    const hat = new T.Mesh(trackGeo(new T.CylinderGeometry(0.16, 0.2, 0.08, 12)), accMat)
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
      const thigh = new T.Mesh(trackGeo(new T.CylinderGeometry(0.06, 0.055, 0.42, 8)), mDarkWood)
      thigh.position.y = -0.21
      const knee = new T.Group()
      knee.position.set(0, -0.42, 0)
      const shin = new T.Mesh(trackGeo(new T.CylinderGeometry(0.05, 0.045, 0.44, 8)), mDarkWood)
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
          // Usa respaldo articulado si falla la carga
        }
      }
    }
    return createFallbackPerson(x, z, size, coatHex, accentHex)
  }

  // Coordenadas exactas del reparto: maquinista en (44, -24), proyeccionista en (38, 12)
  const maquinista = spawnPerson('maquinista', 44, -24, 1.03, 'saul', 0x203554, 0xb83028)
  maquinista.root.rotation.y = 0.72
  const proyeccionista = spawnPerson('proyeccionista', 38, 12, 0.98, 'jacinta', 0xf3e4c6, 0xc2482c)
  proyeccionista.root.rotation.y = 2.45

  const villagerDefs = [
    {
      name: 'elena',
      fallback: 'ines',
      coat: 0x2c7873,
      accent: 0xf4cf68,
      size: 0.95,
      speed: 0.92,
      pts: [
        [51.5, -14.5],
        [52.5, -23.5],
        [49.5, -24.5],
        [49.2, -14.0],
      ],
      pauseAt: [1, 2],
      wonderTarget: [60, -20.5],
    },
    {
      name: 'ines',
      fallback: 'elena',
      coat: 0xb84a32,
      accent: 0xffe27a,
      size: 0.94,
      speed: 0.88,
      pts: [
        [48.5, -2.5],
        [52.0, -7.2],
        [51.2, 1.5],
        [47.5, 2.2],
      ],
      pauseAt: [0, 1],
      wonderTarget: [56, -4],
    },
    {
      name: 'tomasa',
      fallback: 'jacinta',
      coat: 0xd99228,
      accent: 0x24467a,
      size: 0.96,
      speed: 0.86,
      pts: [
        [41.5, 7.5],
        [46.8, 10.2],
        [45.4, 14.5],
        [40.6, 10.5],
      ],
      pauseAt: [2, 3],
      wonderTarget: [36.2, 15.6],
    },
    {
      name: 'remero',
      fallback: 'saul',
      coat: 0x456b7d,
      accent: 0xebb549,
      size: 0.99,
      speed: 0.9,
      pts: [
        [33.5, -1.6],
        [45.2, -2.0],
        [45.0, -14.2],
        [33.2, -14.5],
      ],
      pauseAt: [1],
      wonderTarget: [58, -20],
    },
  ]

  const festivalVillagers = villagerDefs.map((def, idx) => {
    const [sx, sz] = def.pts[0]
    const npc = spawnPerson(def.name, sx, sz, def.size, def.fallback, def.coat, def.accent)
    return {
      npc,
      pts: def.pts,
      idx: 1,
      speed: def.speed,
      pauseAt: def.pauseAt,
      wonderTarget: def.wonderTarget,
      pause: idx * 0.8,
      walk: idx * 1.5,
      yaw: 0,
    }
  })

  // Sombras suaves de contacto bajo todos los personajes de Cap. 5
  const allCap5Npcs = [maquinista, proyeccionista, ...festivalVillagers.map((v) => v.npc)]
  const shadowGeo = trackGeo(new T.PlaneGeometry(1.12, 0.86))
  shadowGeo.rotateX(-PI / 2)
  const shadowMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 st; void main(){ float d = length(st - 0.5); gl_FragColor = vec4(0.14, 0.10, 0.05, 0.36 * (1.0 - smoothstep(0.06, 0.5, d))); }',
    }),
  )
  const npcShadows = new T.InstancedMesh(shadowGeo, shadowMat, allCap5Npcs.length)
  npcShadows.frustumCulled = false
  root.add(npcShadows)

  // --- 13. Lluvia instanciada de flores amarillas doradas (380 pétalos + 220 pétalos caídos en bordes) ---
  const blossomCount = 380
  const blossomGeo = trackGeo(new T.PlaneGeometry(0.22, 0.22))
  const blossomMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xffffff,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.95,
    }),
  )
  const blossomsMesh = new T.InstancedMesh(blossomGeo, blossomMat, blossomCount)
  blossomsMesh.frustumCulled = false
  const blossomColor = new T.Color()
  const blossomPalette = [0xffdf36, 0xffc81a, 0xfff078, 0xf7b916]
  const blossomSeeds = Array.from({ length: blossomCount }, (_, i) => {
    blossomColor.setHex(blossomPalette[i % blossomPalette.length])
    blossomsMesh.setColorAt(i, blossomColor)
    // Concentrar un 45% en el corredor frontal visible desde (22, 0) para una lluvia viva en Cap5_Estacion.png
    const inHeroCorridor = i < 170
    return {
      x: inHeroCorridor ? 24 + rng() * 38 : 18 + rng() * 54,
      y: rng() * (inHeroCorridor ? 9.5 : 14),
      z: inHeroCorridor ? -22 + rng() * 36 : -54 + rng() * 88,
      fallSpeed: 0.72 + rng() * 0.78,
      swayAmp: 0.55 + rng() * 1.15,
      swayFreq: 0.8 + rng() * 1.2,
      phase: rng() * PI * 2,
      spinX: 0.8 + rng() * 2.1,
      spinY: 0.7 + rng() * 1.9,
      scale: 0.8 + rng() * 0.68,
    }
  })
  if (blossomsMesh.instanceColor) blossomsMesh.instanceColor.needsUpdate = true
  root.add(blossomsMesh)

  // Pétalos amarillos caídos alfombrando los bordes del paseo, el quiosco y los durmientes
  const fallenCount = 220
  const fallenMesh = new T.InstancedMesh(blossomGeo, blossomMat, fallenCount)
  fallenMesh.frustumCulled = false
  for (let i = 0; i < fallenCount; i++) {
    blossomColor.setHex(blossomPalette[i % blossomPalette.length])
    fallenMesh.setColorAt(i, blossomColor)
    tmpObj.position.set(25 + rng() * 37, 0.036, -28 + rng() * 48)
    tmpObj.rotation.set(-PI / 2, rng() * PI * 2, 0)
    tmpObj.scale.setScalar(0.75 + rng() * 0.7)
    tmpObj.updateMatrix()
    fallenMesh.setMatrixAt(i, tmpObj.matrix)
  }
  if (fallenMesh.instanceColor) fallenMesh.instanceColor.needsUpdate = true
  root.add(fallenMesh)

  // --- 14. Colisionadores AABB, estaciones bloqueadas y nodos de mapa ---
  const bounds = { minX: 16, maxX: 74, minZ: -56, maxZ: 36 }

  // AABBs cuidadosamente calibrados: todas las rutas desde spawn (22, 0) y cada interactX/Z están 100% libres
  const colliders = [
    { id: 'arco_pilar_norte', cx: 26.0, cz: -4.6, w: 1.2, d: 1.2 },
    { id: 'arco_pilar_sur', cx: 26.0, cz: 4.6, w: 1.2, d: 1.2 },
    { id: 'semaforo_mastil', cx: 46.2, cz: -25.6, w: 1.8, d: 1.8 },
    { id: 'torre_agua', cx: 50.2, cz: -30.5, w: 3.4, d: 3.4 },
    { id: 'carpa_cine_cuerpo', cx: 36.2, cz: 16.4, w: 5.4, d: 3.6 },
    { id: 'quiosco_flores', cx: 56.2, cz: -4.0, w: 2.8, d: 2.8 },
    { id: 'cabina_proyector', cx: 55.4, cz: 19.6, w: 4.8, d: 4.0 },
    { id: 'locomotora_cuerpo', cx: 60.2, cz: -20.5, w: 2.8, d: 9.6 },
  ]

  const stations = [
    {
      id: 'cap5_senales',
      kind: 'trial',
      x: 44,
      z: -24,
      interactX: 42.2,
      interactZ: -22.2,
      radius: 5.0,
      label: 'Semáforo de la Vía',
      prompt: 'Abrir las señales con El Maquinista',
      npc: 'maquinista',
    },
    {
      id: 'cap5_cine',
      kind: 'trial',
      x: 38,
      z: 12,
      interactX: 38.0,
      interactZ: 10.2,
      radius: 5.0,
      label: 'Carpa del Cinematógrafo',
      prompt: 'Girar la manivela con La Proyeccionista',
      npc: 'proyeccionista',
    },
    {
      id: 'cap5_flores',
      kind: 'trial',
      x: 56,
      z: -4,
      interactX: 52.6,
      interactZ: -4.0,
      radius: 5.0,
      label: 'Quiosco de las Flores Amarillas',
      prompt: 'Tejer guirnaldas de flores amarillas',
      npc: 'proyeccionista',
    },
    {
      id: 'cap5_encanto',
      kind: 'encanto',
      x: 54,
      z: 18,
      interactX: 51.0,
      interactZ: 15.2,
      radius: 5.4,
      label: 'Cabina del Proyector',
      prompt: 'Entrar a La Cabina del Cinematógrafo',
      npc: 'proyeccionista',
    },
    {
      id: 'cap5_cierre',
      kind: 'epilogue',
      x: 58,
      z: -20,
      interactX: 54.4,
      interactZ: -20.0,
      radius: 5.8,
      label: 'Andén del Tren Amarillo',
      prompt: 'Acercarse al Tren Amarillo',
      npc: 'maquinista',
    },
  ]

  function getMapNodes() {
    return [
      { id: 'arco_estacion', kind: 'landmark', x: 26, z: 0, label: 'Arco de la Estación Oriental' },
      ...stations.map(({ id, kind, x, z, label }) => ({ id, kind, x, z, label })),
    ]
  }

  function free(x, z, pad = 0.29) {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false
    return !colliders.some((c) => abs(x - c.cx) < c.w / 2 + pad && abs(z - c.cz) < c.d / 2 + pad)
  }

  // --- 15. Bucle de actualización por fotograma (4 payoffs 3D + flores + vapor + NPCs) ---
  const dummy = new T.Object3D()
  const redCol = new T.Color(0xff4233)
  const greenCol = new T.Color(0x36ff88)
  const tmpCol = new T.Color()

  let senalesFade = 0
  let cineFade = 0
  let floresFade = 0
  let encantoFade = 0
  let disposed = false

  function update(t = 0, dt = 0, p = null, solvedTrials = null, encantoSolved = false) {
    if (disposed) return
    const step = Number.isFinite(dt) ? max(0, min(0.1, dt)) : 0
    const [px, pz] = readPos(p)

    skyUniforms.uTime.value = t

    // Banderines al viento del mediodía
    for (let i = 0; i < swayingFlags.length; i++) {
      const sf = swayingFlags[i]
      sf.mesh.rotation.z = 0.16 * sin(t * 2.8 + sf.phase)
    }

    // Portal de la Cabina del Proyector
    portalUniforms.uTime.value = t
    portalUniforms.uSolved.value = encantoFade
    portalLight.intensity = 1.65 + 0.3 * sin(t * 2.4) + encantoFade * 0.75
    portalHalo.material.opacity = 0.42 + 0.12 * sin(t * 2.1) + encantoFade * 0.2

    // --- 4 Transformaciones 3D del mundo según progreso ---
    const senalesOn = hasSolved(solvedTrials, 'cap5_senales')
    const cineOn = hasSolved(solvedTrials, 'cap5_cine')
    const floresOn = hasSolved(solvedTrials, 'cap5_flores')
    const encOn = Boolean(encantoSolved || hasSolved(solvedTrials, 'cap5_encanto'))

    const fadeStep = step > 0 ? min(1, step * 1.6) : 1
    senalesFade += ((senalesOn ? 1 : 0) - senalesFade) * fadeStep
    cineFade += ((cineOn ? 1 : 0) - cineFade) * fadeStep
    floresFade += ((floresOn ? 1 : 0) - floresFade) * fadeStep
    encantoFade += ((encOn ? 1 : 0) - encantoFade) * fadeStep

    // Payoff 1 (cap5_senales): brazo del semáforo sube a vía verde + vapor ascendente de válvula
    semaforoArmPivot.rotation.z = senalesFade * 0.78
    tmpCol.copy(redCol).lerp(greenCol, senalesFade)
    signalLampMat.color.copy(tmpCol)
    signalLampMat.emissive.copy(tmpCol)
    signalLampMat.emissiveIntensity = 1.45 + senalesFade * 1.15 + 0.2 * sin(t * 3.2)
    signalHalo.material.color.copy(tmpCol)
    signalHalo.scale.setScalar(1.9 + senalesFade * 1.05 + 0.15 * sin(t * 3.0))
    signalLight.color.copy(tmpCol)
    signalLight.intensity = 1.35 + senalesFade * 1.35

    valveSteamMesh.visible = senalesFade > 0.02
    if (valveSteamMesh.visible) {
      valveSteamMat.opacity = 0.58 * senalesFade
      for (let i = 0; i < valveSteamCount; i++) {
        const s = valveSteamSeeds[i]
        const life = (t * 0.42 + s.phase) % 1
        const grow = sin(life * PI) * (0.45 + life * 1.45) * senalesFade
        dummy.position.set(
          -0.6 + s.driftX * life * 1.6,
          1.2 + life * 4.4,
          0.25 + s.driftZ * life * 1.2,
        )
        dummy.rotation.set(s.spin + t * 0.5, s.spin * 0.7, 0)
        dummy.scale.setScalar(max(0.001, grow))
        dummy.updateMatrix()
        valveSteamMesh.setMatrixAt(i, dummy.matrix)
      }
      valveSteamMesh.instanceMatrix.needsUpdate = true
    }

    // Payoff 2 (cap5_cine): bombillas de la marquesina se iluminan en secuencia + haz del cinematógrafo
    for (let i = 0; i < marqueeBulbs.length; i++) {
      const mb = marqueeBulbs[i]
      const chase = 0.6 + 0.4 * sin(t * 6.5 - mb.phase)
      mb.mat.emissiveIntensity = 0.16 + cineFade * (1.55 + 1.15 * chase)
      marqueeHalos[i].material.opacity = cineFade * (0.35 + 0.42 * chase)
    }
    cineLight.intensity = 0.45 + cineFade * (2.6 + 0.35 * sin(t * 7.2))
    cineBeam.visible = cineFade > 0.02
    if (cineBeam.visible) {
      cineBeamUniforms.uTime.value = t
      cineBeamUniforms.uAlpha.value = cineFade
    }

    // Payoff 3 (cap5_flores): lluvia de flores amarillas intensificada + guirnaldas radiantes
    garlandGroup.visible = floresFade > 0.02
    if (garlandGroup.visible) {
      garlandMat.emissiveIntensity = 0.55 + 0.35 * sin(t * 2.6) + floresFade * 0.4
    }

    // Lluvia instanciada de 260 pétalos/flores amarillas girando sobre la planicie
    const rainMul = 1 + floresFade * 0.65
    for (let i = 0; i < blossomCount; i++) {
      const b = blossomSeeds[i]
      const yCycle = 13.5 - ((b.y + t * b.fallSpeed * rainMul) % 13.5)
      const driftX = sin(t * b.swayFreq + b.phase) * b.swayAmp + cos(t * 0.35 + i) * 0.35
      const driftZ = cos(t * b.swayFreq * 0.85 + b.phase) * b.swayAmp
      dummy.position.set(b.x + driftX, max(0.06, yCycle), b.z + driftZ)
      dummy.rotation.set(t * b.spinX + b.phase, t * b.spinY, sin(t + b.phase) * 0.8)
      const boost = b.scale * (1 + floresFade * 0.32)
      dummy.scale.set(boost, boost, boost)
      dummy.updateMatrix()
      blossomsMesh.setMatrixAt(i, dummy.matrix)
    }
    blossomsMesh.instanceMatrix.needsUpdate = true

    // Payoff 4 (encantoSolved): faro de la locomotora barre el andén + vapor vigoroso en la chimenea
    const sweepAngle = sin(t * 0.72) * 0.44 - 0.16 // barre hacia el andén oeste (-X) y las vías
    headlampPivot.rotation.y = encantoFade * sweepAngle
    headlampLensMat.emissiveIntensity = 0.65 + encantoFade * 2.2 + 0.15 * sin(t * 4.0)
    headlampHalo.material.opacity = 0.28 + encantoFade * 0.58
    headlampHalo.scale.setScalar(1.9 + encantoFade * 1.45)
    headlightSpot.intensity = 0.35 + encantoFade * 3.1
    headlightBeam.visible = encantoFade > 0.02
    if (headlightBeam.visible) {
      headlightBeamUniforms.uTime.value = t
      headlightBeamUniforms.uAlpha.value = encantoFade
    }

    // Penacho de vapor de la locomotora (continuo; más vigoroso cuando senalesOn o encantoSolved)
    const steamEnergy = 1 + senalesFade * 0.4 + encantoFade * 0.55
    for (let i = 0; i < trainSteamCount; i++) {
      const s = trainSteamSeeds[i]
      const life = (t * 0.28 * steamEnergy + s.phase) % 1
      const sc = sin(life * PI) * (0.42 + life * 1.85) * s.scale * (0.85 + encantoFade * 0.35)
      dummy.position.set(
        s.driftX * life * 3.2 + sin(t * 0.9 + i) * 0.22,
        4.1 + life * 6.2,
        3.05 + s.driftZ * life * 2.4 - life * 1.6,
      )
      dummy.rotation.set(s.rot + t * 0.35, s.rot * 0.6, 0)
      dummy.scale.setScalar(max(0.001, sc))
      dummy.updateMatrix()
      trainSteamMesh.setMatrixAt(i, dummy.matrix)
    }
    trainSteamMesh.instanceMatrix.needsUpdate = true

    // --- Animación expresiva del Maquinista y La Proyeccionista ---
    const animateHost = (npc, baseYaw, phase, gestureMul) => {
      const { root: n, arms, elbows, head, torso, blink } = npc
      blink(t + phase)
      const dist = hypot(px - n.position.x, pz - n.position.z)
      const near = dist < 5.8
      const desiredYaw = near ? PI + atan2(px - n.position.x, pz - n.position.z) : baseYaw
      n.rotation.y = angleLerp(n.rotation.y, desiredYaw, step > 0 ? min(1, step * 5.5) : 1)
      torso.rotation.z = 0.024 * sin(t * 1.3 + phase)
      head.rotation.y = near ? 0.08 * sin(t * 1.6 + phase) : 0.18 * sin(t * 0.9 + phase)
      head.rotation.x = 0.05 * sin(t * 1.1 + phase)
      arms[0].rotation.x = near ? 0.52 : 0.2 + 0.14 * sin(t * 1.6 * gestureMul + phase)
      elbows[0].rotation.x = near ? 1.24 + 0.22 * sin(t * 3.6 + phase) : 0.54 + 0.18 * sin(t * 1.8 + phase)
      arms[1].rotation.x = 0.15 + 0.1 * cos(t * 1.3 + phase)
      elbows[1].rotation.x = 0.4 + 0.16 * sin(t * 1.7 + phase)
    }
    animateHost(maquinista, 0.72, 0.3, 1.0 + senalesFade * 0.35)
    animateHost(proyeccionista, 2.45, 1.9, 1.0 + cineFade * 0.35)

    // --- 4 Vecinos festivos paseando entre el cine, el quiosco de flores y el andén ---
    for (let i = 0; i < festivalVillagers.length; i++) {
      const st = festivalVillagers[i]
      const { npc } = st
      const { root: n, legs, knees, arms, elbows, head, torso, blink } = npc
      blink(t + i * 0.81)

      const nearPlayer = hypot(px - n.position.x, pz - n.position.z) < 4.2
      let moving = false
      if (nearPlayer) {
        const look = PI + atan2(px - n.position.x, pz - n.position.z)
        st.yaw = angleLerp(st.yaw, look, step > 0 ? min(1, step * 6.5) : 1)
      } else if (st.pause > 0) {
        st.pause -= step
        const [wx, wz] = st.wonderTarget
        const lookWonder = PI + atan2(wx - n.position.x, wz - n.position.z)
        st.yaw = angleLerp(st.yaw, lookWonder, step > 0 ? min(1, step * 4.5) : 1)
      } else if (step > 0) {
        const [tx, tz] = st.pts[st.idx]
        const dx = tx - n.position.x
        const dz = tz - n.position.z
        const dist = hypot(dx, dz)
        if (dist < 0.24) {
          if (st.pauseAt.includes(st.idx)) st.pause = 2.6 + (i % 3) * 0.8
          st.idx = (st.idx + 1) % st.pts.length
        } else {
          const mv = min(dist, st.speed * step)
          n.position.x += (dx / dist) * mv
          n.position.z += (dz / dist) * mv
          const moveYaw = atan2(-dx, -dz)
          st.yaw = angleLerp(st.yaw, moveYaw, min(1, step * 7.0))
          st.walk += mv * 3.15
          moving = true
        }
      }

      n.rotation.y = st.yaw
      n.position.y = moving ? abs(sin(st.walk)) * 0.042 : 0
      const wondering = !moving && !nearPlayer
      for (let k = 0; k < 2; k++) {
        const phase = st.walk + PI * k
        legs[k].rotation.x = moving ? 0.35 * sin(phase) + 0.04 : 0
        knees[k].rotation.x = moving ? -0.46 * max(0, cos(phase)) - 0.04 : 0
        if (nearPlayer && k === 0) {
          arms[0].rotation.x = 0.5
          elbows[0].rotation.x = 1.24 + 0.24 * sin(t * 4.0 + i)
        } else if (wondering) {
          arms[k].rotation.x = 0.3 + 0.08 * sin(t * 2.1 + i + k)
          elbows[k].rotation.x = 0.8 + 0.16 * sin(t * 2.5 + i + k)
        } else {
          arms[k].rotation.x = moving ? -legs[k].rotation.x * 0.72 : 0.1 * sin(t * 1.4 + i + k)
          elbows[k].rotation.x = moving ? 0.28 - 0.14 * sin(phase) : 0.24
        }
      }
      torso.rotation.y = moving ? 0.05 * sin(st.walk) : 0.025 * sin(t * 1.3 + i)
      head.rotation.y = wondering ? 0.14 * sin(t * 1.1 + i) : -torso.rotation.y
      head.rotation.x = wondering ? -0.12 : 0
    }

    // Actualizar sombras de contacto de los 6 personajes
    for (let i = 0; i < allCap5Npcs.length; i++) {
      const pos = allCap5Npcs[i].root.position
      dummy.position.set(pos.x, 0.028, pos.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      npcShadows.setMatrixAt(i, dummy.matrix)
    }
    npcShadows.instanceMatrix.needsUpdate = true
  }

  // Inicializar estado visual al montar
  update(0, 0, [22, 0], null, false)

  // --- 16. Limpieza exhaustiva de GPU y restauración exacta del ambiente previo ---
  function dispose() {
    if (disposed) return
    disposed = true

    if (root.parent) root.parent.remove(root)

    for (const [obj, wasVisible] of hiddenCap1Objects) {
      if (obj) obj.visible = wasVisible
    }
    hiddenCap1Objects.length = 0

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
    spawn: [22, 0, -PI / 2],
    bounds,
    colliders,
    stations,
    getMapNodes,
    free,
    update,
    dispose,
  }
}
