// Escena 3D de la Época IV — El tiempo detenido y los talleres (Barrio Occidental de los Talleres).
// Código original bajo licencia GPL-3.0; arte y ambientación originales bajo CC BY-SA 4.0.

import * as T from 'three'

const { sin, cos, abs, atan2, hypot, min, max, PI } = Math

// Generador determinista (Mulberry32) para polvo dorado, cartas flotantes y variaciones sin azar no reproducible.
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
  if (!p) return [-20, 12]
  if (Array.isArray(p)) return [p[0] ?? -20, p[1] ?? 12]
  return [p.x ?? -20, p.z ?? 12]
}

// Textura radial cálida para halos de faroles, brasero y chispas de la tarde sepia.
function createGlowTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 96
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, 'rgba(255,252,235,1)')
  g.addColorStop(0.16, 'rgba(255,232,175,0.84)')
  g.addColorStop(0.42, 'rgba(244,176,84,0.34)')
  g.addColorStop(0.72, 'rgba(210,120,42,0.08)')
  g.addColorStop(1, 'rgba(210,120,42,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Textura procedural de losas coloniales de piedra sepia y ladrillo terracota para el patio de talleres.
function createCourtyardPaverTexture() {
  const size = 512
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const c = cv.getContext('2d')

  c.fillStyle = '#9c7853'
  c.fillRect(0, 0, size, size)

  const tile = 64
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * (tile / 2)
    for (let col = -1; col < 9; col++) {
      const x = col * tile + offset
      const y = row * tile
      const v = ((row * 31 + col * 17) & 15) - 7
      const isTerracotta = (row + col) % 5 === 0
      const r = isTerracotta ? 164 + v : 178 + v
      const g = isTerracotta ? 112 + v : 144 + v
      const b = isTerracotta ? 74 + v : 104 + v
      c.fillStyle = `rgb(${r},${g},${b})`
      c.fillRect(x + 2, y + 2, tile - 4, tile - 4)

      c.strokeStyle = 'rgba(72, 46, 26, 0.34)'
      c.lineWidth = 2
      c.strokeRect(x + 1, y + 1, tile - 2, tile - 2)
    }
  }

  // Polvo mineral y pátina soleada de tarde detenida
  for (let i = 0; i < 1600; i++) {
    const px = (i * 197.3) % size
    const py = (i * 319.7) % size
    c.fillStyle = i % 3 === 0 ? 'rgba(255, 228, 178, 0.08)' : 'rgba(64, 38, 18, 0.07)'
    c.fillRect(px, py, 3, 3)
  }

  const tex = new T.CanvasTexture(cv)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 16)
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Textura procedural para la esfera de latón y números romanos simbólicos del Reloj de la Plaza.
function createClockDialTexture() {
  const size = 256
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const c = cv.getContext('2d')
  const cx = size / 2
  const cy = size / 2

  const g = c.createRadialGradient(cx, cy, 12, cx, cy, 122)
  g.addColorStop(0, '#f8e6be')
  g.addColorStop(0.76, '#e2c287')
  g.addColorStop(1, '#b58844')
  c.fillStyle = g
  c.beginPath()
  c.arc(cx, cy, 122, 0, PI * 2)
  c.fill()

  c.strokeStyle = '#6c4519'
  c.lineWidth = 7
  c.beginPath()
  c.arc(cx, cy, 118, 0, PI * 2)
  c.stroke()

  c.strokeStyle = '#8d5b20'
  c.lineWidth = 2.5
  c.beginPath()
  c.arc(cx, cy, 94, 0, PI * 2)
  c.stroke()

  // 12 marcas horarias doradas y oscuras (sin texto legible, solo marcas geométricas de relojería)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 - PI / 2
    const major = i % 3 === 0
    const r0 = major ? 80 : 88
    const r1 = 108
    c.strokeStyle = major ? '#3b200b' : '#633c16'
    c.lineWidth = major ? 6 : 3.2
    c.beginPath()
    c.moveTo(cx + cos(a) * r0, cy + sin(a) * r0)
    c.lineTo(cx + cos(a) * r1, cy + sin(a) * r1)
    c.stroke()
  }

  // Roseta interior solar grabada
  c.strokeStyle = 'rgba(130, 82, 26, 0.55)'
  c.lineWidth = 2
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2
    c.beginPath()
    c.moveTo(cx + cos(a) * 18, cy + sin(a) * 18)
    c.lineTo(cx + cos(a) * 52, cy + sin(a) * 52)
    c.stroke()
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function mountCap4Scene({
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
  root.name = 'cap-04-tiempo-detenido'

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
        // Respaldo escultórico si el modelo no está cargado aún
      }
    }
    const g = fallbackBuilder()
    g.position.set(x, y, z)
    g.rotation.y = ry
    g.scale.setScalar(scale)
    parent.add(g)
    return g
  }

  // --- 1. Instantánea fiel del ambiente y escena de Cap. 1 para restaurarlo 100% en dispose() ---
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

  // Ocultar limpiamente la aldea base de Cap. 1 (evita superposición con casas en (-23,-6)/(-23,13.8) y río en z=18)
  // conservando luces, viajero, sombra de contacto y onda de memoria.
  const hiddenCap1Objects = []
  if (scene && Array.isArray(scene.children)) {
    for (const child of scene.children) {
      if (!child || child === root) continue
      if (child.isLight) continue
      if (child === player?.root || child.name === 'viajero') continue
      if (child === contact) continue
      // Detección segura de contact (Plane 1.22x0.84), memoryRing (Plane 54x54) y memorySparks (InstancedMesh 32)
      const params = child.geometry?.parameters
      if (child.isMesh && params && abs((params.width || 0) - 1.22) < 0.05 && abs((params.height || 0) - 0.84) < 0.05) {
        continue
      }
      if (child.isMesh && params && abs((params.width || 0) - 54) < 0.5 && abs((params.height || 0) - 54) < 0.5) {
        continue
      }
      if (child.isInstancedMesh && child.count === 32) continue

      hiddenCap1Objects.push([child, child.visible])
      child.visible = false
    }
  }

  // --- 2. Atmósfera de tarde detenida ámbar-sepia exclusiva de Época IV ---
  const fogColor = new T.Color(0x8a5d34)
  if (scene) {
    scene.background = fogColor.clone()
    scene.fog = new T.FogExp2(0x8a5d34, 0.0076)
    scene.add(root)
  }
  if (sun) {
    sun.color.setHex(0xffbe70)
    sun.intensity = 1.34
    sun.position.set(-56, 22, 18)
  }
  if (hemi) {
    hemi.color.setHex(0xefc184)
    hemi.groundColor.setHex(0x6b4324)
    hemi.intensity = 0.84
  }
  if (sky) {
    sky.visible = false
  }
  if (typeof post?.setMood === 'function') {
    post.setMood({ bloom: 0.34, threshold: 0.94, exposure: 1.01, vignette: 0.32, warmth: 0.22 })
  }

  // --- 3. Cúpula de tarde detenida ámbar-sepia + Sierra lejana brumosa (fusión continua con la niebla) ---
  const skyUniforms = {
    uTime: { value: 0 },
    uAwaken: { value: 0 },
    uFogColor: { value: fogColor.clone() },
  }
  const sepiaDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(168, 48, 28)),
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
          uniform float uAwaken;
          uniform vec3 uFogColor;
          varying vec3 vDir;
          void main() {
            float y = vDir.y;
            // Fusión exacta con uFogColor en el horizonte (y <= 0.06) para evitar cualquier corte cielo/suelo
            vec3 horizon = uFogColor;
            vec3 warmLow = mix(uFogColor * 1.16, vec3(0.42, 0.22, 0.08), 0.35 - uAwaken * 0.12);
            vec3 warmMid = mix(vec3(0.28, 0.14, 0.06), vec3(0.32, 0.18, 0.09), uAwaken * 0.4);
            vec3 zenith  = mix(vec3(0.08, 0.045, 0.025), vec3(0.10, 0.07, 0.06), uAwaken * 0.45);

            vec3 col = horizon;
            if (y > 0.0) {
              float t0 = smoothstep(0.02, 0.12, y);
              float t1 = smoothstep(0.08, 0.32, y);
              float t2 = smoothstep(0.28, 0.80, y);
              col = mix(horizon, warmLow, t0);
              col = mix(col, warmMid, t1);
              col = mix(col, zenith, t2);
            }

            // Sol detenido al poniente-suroeste proyectando bruma de miel (suavizado cerca del horizonte)
            vec3 sunDir = normalize(vec3(-56.0, 22.0, 18.0));
            float sunAmt = max(0.0, dot(vDir, sunDir));
            float aboveHoriz = smoothstep(-0.02, 0.10, y);
            col += vec3(0.46, 0.24, 0.06) * pow(sunAmt, 4.5) * 0.42 * aboveHoriz;
            col += vec3(0.75, 0.50, 0.18) * pow(sunAmt, 36.0) * 0.48 * aboveHoriz;

            // Cirros quietos que apenas se deslizan cuando el reloj y la fuente despiertan
            float band = smoothstep(0.08, 0.22, y) * smoothstep(0.56, 0.18, y);
            float drift = uTime * (0.008 + uAwaken * 0.032);
            float wisp = sin(vDir.x * 10.0 + drift) * cos(vDir.z * 8.0 - drift * 0.7);
            wisp = smoothstep(0.22, 0.86, wisp * 0.5 + 0.5);
            col = mix(col, vec3(0.58, 0.36, 0.14), band * wisp * 0.22);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  )
  sepiaDome.position.set(-14, 0, 8)
  sepiaDome.renderOrder = -20
  root.add(sepiaDome)

  // Horizonte brumoso de lomas sepia rodeando el barrio de talleres
  {
    const segs = 96
    const radius = 112
    const verts = []
    const cols = []
    const idxs = []
    const cBase = new T.Color(0x4b2f1b)
    const cPeak = new T.Color(0x8a5d35)
    for (let r = 0; r <= 2; r++) {
      const v = r / 2
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * PI * 2
        const ridge = 7.5 + 9.5 * (0.5 + 0.5 * sin(a * 4 + 0.6)) * (0.55 + 0.45 * cos(a * 7 - 1.1))
        const y = -2.5 + ridge * v
        verts.push(-14 + cos(a) * radius, y, 8 + sin(a) * radius)
        const cTmp = cBase.clone().lerp(cPeak, v)
        cols.push(cTmp.r, cTmp.g, cTmp.b)
      }
    }
    const stride = segs + 1
    for (let r = 0; r < 2; r++) {
      for (let s = 0; s < segs; s++) {
        const a = r * stride + s
        idxs.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
      }
    }
    const ridgeGeo = trackGeo(new T.BufferGeometry())
    ridgeGeo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    ridgeGeo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    ridgeGeo.setIndex(idxs)
    ridgeGeo.computeVertexNormals()
    const ridgeMesh = new T.Mesh(
      ridgeGeo,
      trackMat(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, fog: true, side: T.DoubleSide })),
    )
    root.add(ridgeMesh)
  }

  // --- 4. Materiales compartidos de Época IV (todos registrados para dispose) ---
  const rng = makeRng(20260417)
  const glowTex = trackTex(createGlowTexture())
  const paverTex = trackTex(createCourtyardPaverTexture())
  const dialTex = trackTex(createClockDialTexture())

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

  const mCedar = trackMat(new T.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.78, metalness: 0.06 }))
  const mDarkWood = trackMat(new T.MeshStandardMaterial({ color: 0x3a2114, roughness: 0.84, metalness: 0.08 }))
  const mAdobe = trackMat(new T.MeshStandardMaterial({ color: 0xd9b382, roughness: 0.9, metalness: 0.02 }))
  const mAdobeWarm = trackMat(new T.MeshStandardMaterial({ color: 0xc98b54, roughness: 0.88, metalness: 0.03 }))
  const mTerracotta = trackMat(new T.MeshStandardMaterial({ color: 0x9b462b, roughness: 0.82, metalness: 0.04 }))
  const mStone = trackMat(new T.MeshStandardMaterial({ color: 0xa48e72, roughness: 0.88, metalness: 0.04 }))
  const mDarkStone = trackMat(new T.MeshStandardMaterial({ color: 0x5d4c3e, roughness: 0.86, metalness: 0.06 }))
  const mBrass = trackMat(new T.MeshStandardMaterial({ color: 0xd9a23b, roughness: 0.26, metalness: 0.86 }))
  const mGold = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffd25a,
      emissive: 0x9a5b08,
      emissiveIntensity: 0.42,
      roughness: 0.2,
      metalness: 0.9,
    }),
  )
  const mIron = trackMat(new T.MeshStandardMaterial({ color: 0x2d2b2e, roughness: 0.44, metalness: 0.78 }))
  const mPaper = trackMat(new T.MeshStandardMaterial({ color: 0xf4e3be, roughness: 0.92, metalness: 0.01, side: T.DoubleSide }))
  const mWaxRed = trackMat(new T.MeshStandardMaterial({ color: 0x9e251e, roughness: 0.42, metalness: 0.08 }))
  const mFoliage = trackMat(new T.MeshStandardMaterial({ color: 0x546936, roughness: 0.86, metalness: 0.02 }))
  const mBougain = trackMat(new T.MeshStandardMaterial({ color: 0xb83b4a, roughness: 0.82, metalness: 0.02 }))
  const mLanternAmber = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffdc8a,
      emissive: 0xff9e2c,
      emissiveIntensity: 1.85,
      roughness: 0.22,
      metalness: 0.05,
    }),
  )
  const mEmberGlow = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffa838,
      emissive: 0xff5a12,
      emissiveIntensity: 1.6,
      roughness: 0.35,
      metalness: 0.1,
    }),
  )
  const mGlassCase = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfff0d0,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.34,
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

  // --- 5. Suelo continuo del Barrio de los Talleres (x ∈ [-58, 30], z ∈ [-36, 52]) + horizonte continuo ---
  const horizonEarth = new T.Mesh(
    trackGeo(new T.PlaneGeometry(340, 340)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0x9e7850,
        roughness: 0.96,
        metalness: 0.02,
      }),
    ),
  )
  horizonEarth.rotation.x = -PI / 2
  horizonEarth.position.set(-14, -0.025, 8)
  horizonEarth.receiveShadow = true
  root.add(horizonEarth)

  const courtyardFloor = new T.Mesh(
    trackGeo(new T.PlaneGeometry(124, 124)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0xe6cda6,
        map: paverTex,
        roughness: 0.9,
        metalness: 0.04,
      }),
    ),
  )
  courtyardFloor.rotation.x = -PI / 2
  courtyardFloor.position.set(-14, 0, 8)
  courtyardFloor.receiveShadow = true
  root.add(courtyardFloor)

  // Senderos de piedra labrada uniendo spawn (-20,12) con todos los talleres y la fuente central
  const walkwayTex = cloneSurfaceTex('stony_dirt_path', 2, 10, true)
  const walkwayMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xcbb08a,
      map: walkwayTex || null,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
  const addWalkway = (x1, z1, x2, z2, width = 3.4) => {
    const len = hypot(x2 - x1, z2 - z1)
    const mesh = new T.Mesh(trackGeo(new T.PlaneGeometry(width, len)), walkwayMat)
    mesh.rotation.x = -PI / 2
    mesh.rotation.z = -atan2(x2 - x1, -(z2 - z1))
    mesh.position.set((x1 + x2) / 2, 0.018, (z1 + z2) / 2)
    mesh.receiveShadow = true
    root.add(mesh)
  }
  addWalkway(-20, 14, -20, -28, 4.2) // Gran eje norte-sur: Spawn → Fuente → Reloj
  addWalkway(-20, -6, -34, -18, 3.0) // Fuente → Taller de la Platería
  addWalkway(-20, -6, -42, 0, 3.4) // Fuente → Patio de la Platería Secreta
  addWalkway(-20, 12, -34, 18, 3.0) // Spawn → Corredor de las Cartas
  addWalkway(-34, 16, -40, 2, 2.6) // Corredor de las Cartas → Platería Secreta
  addWalkway(-34, -16, -40, -2, 2.6) // Platería → Patio Secreto
  addWalkway(-20, -6, -8, 4, 2.6) // Fuente → Prensa de la Imprenta

  // --- 6. Arquitectura colonial del barrio (corredor_arcos_solar + tapias, tejados y macetas) ---
  const buildFallbackArchway = () => {
    const g = new T.Group()
    // Base y 3 columnas coloniales con 2 arcos de medio punto y alero de teja
    const plinth = new T.Mesh(trackGeo(new T.BoxGeometry(8.2, 0.28, 2.4)), mStone)
    plinth.position.y = 0.14
    g.add(plinth)

    const colGeo = trackGeo(new T.BoxGeometry(0.46, 3.1, 0.46))
    for (const cx of [-3.6, 0, 3.6]) {
      const col = new T.Mesh(colGeo, mAdobe)
      col.position.set(cx, 1.72, 0.82)
      const cap = new T.Mesh(trackGeo(new T.BoxGeometry(0.62, 0.18, 0.62)), mStone)
      cap.position.set(cx, 3.28, 0.82)
      g.add(col, cap)
    }
    for (const ax of [-1.8, 1.8]) {
      const arch = new T.Mesh(trackGeo(new T.TorusGeometry(1.62, 0.22, 8, 20, PI)), mAdobeWarm)
      arch.position.set(ax, 3.16, 0.82)
      g.add(arch)
    }
    // Muro trasero del corredor con zócalo terracota
    const backWall = new T.Mesh(trackGeo(new T.BoxGeometry(8.1, 4.1, 0.34)), mAdobe)
    backWall.position.set(0, 2.15, -0.95)
    const dado = new T.Mesh(trackGeo(new T.BoxGeometry(8.14, 1.05, 0.38)), mTerracotta)
    dado.position.set(0, 0.62, -0.95)
    // Vigas de cedro y tejado inclinado de barro
    const beam = new T.Mesh(trackGeo(new T.BoxGeometry(8.4, 0.26, 0.34)), mCedar)
    beam.position.set(0, 4.18, 0.82)
    const roof = new T.Mesh(trackGeo(new T.BoxGeometry(8.6, 0.24, 3.2)), mTerracotta)
    roof.position.set(0, 4.55, 0)
    roof.rotation.x = 0.22
    g.add(backWall, dado, beam, roof)
    return g
  }

  // Galerías de arcos coloniales enmarcando un claustro porticado continuo alrededor del patio y el reloj
  // (100% fuera de las rutas caminables de estaciones y pruebas)
  const archPlacements = [
    [-34, 22.0, PI], // Respaldo de sombra tras el Corredor de las Cartas
    [-46.5, -10.5, PI / 2], // Ala oeste norte flanqueando el Patio Secreto
    [-46.5, 10.5, PI / 2], // Ala oeste sur flanqueando el Patio Secreto
    [-41.2, -24.8, PI / 3], // Esquina noroeste tras la Platería
    [-32.6, -32.5, 0], // Claustro norte-oeste enmarcando la Torre del Reloj
    [-26.8, -32.5, 0], // Claustro norte-centro-oeste flanqueando el Reloj
    [-13.2, -32.5, 0], // Claustro norte-centro-este flanqueando el Reloj
    [-7.4, -32.5, 0], // Claustro norte-este continuando la arquería
    [-1.8, -32.5, 0], // Remate noreste del claustro
    [-2.0, -24.5, -PI / 2], // Ala derecha del claustro (norte)
    [-2.0, -18.5, -PI / 2], // Ala derecha del claustro (centro-norte)
    [-2.0, -12.5, -PI / 2], // Ala derecha del claustro (centro)
    [-2.0, -6.5, -PI / 2], // Ala derecha del claustro (frente a la fuente)
    [6.5, -14.0, -PI / 2], // Galería oriental exterior norte
    [6.5, 12.0, -PI / 2], // Galería oriental exterior sur
  ]
  for (const [ax, az, ary] of archPlacements) {
    placePropSafe(root, 'corredor_arcos_solar', ax, 0, az, 1, ary, buildFallbackArchway)
  }

  // Muros perimetrales bajos con bardas de teja y jardineras de trinitarias en las esquinas del barrio
  const buildCornerHouse = (hx, hz, ry, w = 7.4, d = 5.2) => {
    const hg = new T.Group()
    hg.position.set(hx, 0, hz)
    hg.rotation.y = ry
    const body = new T.Mesh(trackGeo(new T.BoxGeometry(w, 3.8, d)), mAdobe)
    body.position.y = 1.9
    const zoc = new T.Mesh(trackGeo(new T.BoxGeometry(w + 0.12, 0.9, d + 0.12)), mTerracotta)
    zoc.position.y = 0.45
    const roof = new T.Mesh(trackGeo(new T.ConeGeometry(max(w, d) * 0.78, 1.85, 4)), mTerracotta)
    roof.rotation.y = PI / 4
    roof.position.y = 4.72
    // Postigos cerrados de madera oscura
    for (const sx of [-w * 0.24, w * 0.24]) {
      const shutter = new T.Mesh(trackGeo(new T.BoxGeometry(1.05, 1.55, 0.12)), mDarkWood)
      shutter.position.set(sx, 2.05, d / 2 + 0.06)
      hg.add(shutter)
    }
    hg.add(body, zoc, roof)
    root.add(hg)
  }
  buildCornerHouse(-46, -25, 0.35)
  buildCornerHouse(-47, 25, -0.3)
  buildCornerHouse(-18, 30, PI)
  buildCornerHouse(12, -26, -0.4)
  buildCornerHouse(12, 26, -2.5)

  // Árboles de patio (almendros / trinitarias en macetones de piedra) y faroles de forja
  const lanternHalos = []
  const postPoleGeo = trackGeo(new T.CylinderGeometry(0.06, 0.085, 3.2, 8))
  const postGlassGeo = trackGeo(new T.CylinderGeometry(0.13, 0.1, 0.28, 6))
  const lanternCoords = [
    [-25.5, 6.0],
    [-14.5, 6.0],
    [-25.5, -16.0],
    [-14.5, -16.0],
    [-38.5, -6.5],
    [-38.5, 6.5],
    [-26.0, 18.0],
    [-12.0, -25.0],
  ]
  for (let i = 0; i < lanternCoords.length; i++) {
    const [lx, lz] = lanternCoords[i]
    const lg = new T.Group()
    lg.position.set(lx, 0, lz)
    const base = new T.Mesh(trackGeo(new T.CylinderGeometry(0.24, 0.3, 0.45, 8)), mStone)
    base.position.y = 0.22
    const pole = new T.Mesh(postPoleGeo, mIron)
    pole.position.y = 1.8
    const cap = new T.Mesh(trackGeo(new T.ConeGeometry(0.24, 0.2, 6)), mIron)
    cap.position.y = 3.56
    const bulb = new T.Mesh(postGlassGeo, mLanternAmber)
    bulb.position.y = 3.32
    lg.add(base, pole, cap, bulb)
    lanternHalos.push(addHalo(lg, 0, 3.32, 0, 0xffbd58, 2.2, 0.46))
    root.add(lg)
  }

  // Macetones de barro (maceta_terracota_begonia) con trinitarias magenta-terracota a lo largo del claustro y senderos
  const mBougainBright = trackMat(
    new T.MeshStandardMaterial({ color: 0xd93872, roughness: 0.72, metalness: 0.02 }),
  )
  const planterCoords = [
    [-27, 10],
    [-13, 10],
    [-25.4, -19.5],
    [-14.6, -19.5],
    [-38, 12],
    [-38, -11],
    [-24.2, -29.8],
    [-15.8, -29.8],
    [-30.0, -29.8],
    [-10.0, -29.8],
    [-4.6, -21.5],
    [-4.6, -15.5],
    [-4.6, -9.5],
    [-4.6, -3.2],
  ]
  const potGeoFallback = trackGeo(new T.CylinderGeometry(0.46, 0.32, 0.62, 10))
  const bushGeo = trackGeo(new T.DodecahedronGeometry(0.56, 1))
  const bloomGeoA = trackGeo(new T.DodecahedronGeometry(0.3, 0))
  const bloomGeoB = trackGeo(new T.DodecahedronGeometry(0.24, 0))
  for (let i = 0; i < planterCoords.length; i++) {
    const [px, pz] = planterCoords[i]
    const pg = new T.Group()
    pg.position.set(px, 0, pz)
    if (typeof prop === 'function' && checkModel('maceta_terracota_begonia')) {
      prop(pg, 'maceta_terracota_begonia', 0, 0, 0, 1.32, i * 0.9)
    } else {
      const pot = new T.Mesh(potGeoFallback, mTerracotta)
      pot.position.y = 0.31
      pg.add(pot)
    }
    const bush = new T.Mesh(bushGeo, mFoliage)
    bush.position.y = 0.86
    bush.scale.set(1.05, 0.88, 1.05)
    const bloomA = new T.Mesh(bloomGeoA, mBougain)
    bloomA.position.set(0.26, 1.18, 0.16)
    const bloomB = new T.Mesh(bloomGeoB, mBougainBright)
    bloomB.position.set(-0.24, 1.14, -0.14)
    const bloomC = new T.Mesh(bloomGeoB, mBougain)
    bloomC.position.set(0.04, 1.32, -0.22)
    pg.add(bush, bloomA, bloomB, bloomC)
    root.add(pg)
  }

  // Palmas caribeñas altas e inclinadas + plataneras enmarcando el claustro y la torre del reloj
  const palmPlacements = [
    ['palma_caribena_alta', -35.8, -30.5, 1.12, 0.4],
    ['palma_caribena_inclinada', -24.8, -34.2, 1.04, 2.2],
    ['palma_caribena_inclinada', -15.2, -34.2, 1.06, -0.85],
    ['palma_caribena_alta', -4.2, -30.5, 1.14, 1.5],
    ['palma_caribena_alta', -40.8, -21.2, 1.06, 0.9],
    ['palma_caribena_inclinada', -38.8, -9.2, 0.98, 1.85],
    ['palma_caribena_alta', -39.5, 13.0, 1.06, 2.7],
    ['palma_caribena_inclinada', -0.4, -21.5, 1.04, -1.9],
    ['palma_caribena_alta', -0.4, -9.5, 1.1, 0.65],
    ['palma_caribena_inclinada', -4.8, 1.5, 0.96, -2.4],
  ]
  const palmTrunkGeo = trackGeo(new T.CylinderGeometry(0.14, 0.22, 6.2, 7))
  const palmCrownGeo = trackGeo(new T.DodecahedronGeometry(1.75, 1))
  for (const [modelId, px, pz, sc, ry] of palmPlacements) {
    placePropSafe(root, modelId, px, 0, pz, sc, ry, () => {
      const g = new T.Group()
      const tr = new T.Mesh(palmTrunkGeo, mDarkWood)
      tr.position.y = 3.1
      const cr = new T.Mesh(palmCrownGeo, mFoliage)
      cr.position.y = 6.3
      cr.scale.set(1.2, 0.55, 1.2)
      g.add(tr, cr)
      return g
    })
  }
  for (const [bx, bz, ry] of [
    [-35.2, -28.8, 0.5],
    [-4.8, -28.6, -0.7],
  ]) {
    if (typeof prop === 'function' && checkModel('platanera_macolla_racimo')) {
      prop(root, 'platanera_macolla_racimo', bx, 0, bz, 1.08, ry)
    }
  }

  // Bancas coloniales caribeñas (banca_plaza_caribena) a lo largo del perímetro del patio
  const benchPlacements = [
    [-13.8, -6.0, -PI / 2],
    [-13.8, 3.2, -PI / 2],
    [-10.8, -29.4, 0],
    [-29.2, -29.4, 0],
    [-36.5, 8.5, PI / 2],
  ]
  for (const [bx, bz, bry] of benchPlacements) {
    if (typeof prop === 'function' && checkModel('banca_plaza_caribena')) {
      prop(root, 'banca_plaza_caribena', bx, 0, bz, 1, bry)
    }
  }

  // Haces diagonales de luz solar ámbar cayendo sobre el patio detenido
  const shaftMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uStrength: { value: 0.14 } },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uStrength;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.7);
          float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.1, vUv.y);
          float shimmer = 0.85 + 0.15 * sin(uTime * 0.7 + vUv.x * 12.56);
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.42), edge * vert * shimmer * uStrength);
        }
      `,
    }),
  )
  for (const [sx, sy, sz, rt, rb, h] of [
    [-22, 6.2, -5, 1.4, 3.4, 14],
    [-33, 5.8, -16, 1.1, 2.8, 13],
    [-33, 5.5, 17, 1.1, 2.7, 12],
    [-20, 6.8, -26, 1.2, 3.0, 14],
  ]) {
    const beam = new T.Mesh(trackGeo(new T.CylinderGeometry(rt, rb, h, 16, 1, true)), shaftMat)
    beam.position.set(sx, sy, sz)
    beam.rotation.set(-0.18, 0, -0.46)
    root.add(beam)
  }

  // --- 7. Estación 1 · Taller de la Platería en (-34, -18) + peces_oro_vitrina ---
  const plateriaGroup = new T.Group()
  plateriaGroup.name = 'estacion-plateria-peces'
  plateriaGroup.position.set(-34, 0, -18)
  plateriaGroup.rotation.y = 0.48
  root.add(plateriaGroup)

  placePropSafe(plateriaGroup, 'taller_plateria_yunque', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const bench = new T.Mesh(trackGeo(new T.BoxGeometry(2.6, 0.14, 1.15)), mCedar)
    bench.position.y = 0.88
    for (const lx of [-1.1, 1.1]) {
      for (const lz of [-0.45, 0.45]) {
        const leg = new T.Mesh(trackGeo(new T.BoxGeometry(0.12, 0.86, 0.12)), mDarkWood)
        leg.position.set(lx, 0.43, lz)
        g.add(leg)
      }
    }
    // Yunque de hierro sobre tocón de madera
    const stump = new T.Mesh(trackGeo(new T.CylinderGeometry(0.28, 0.34, 0.65, 10)), mDarkWood)
    stump.position.set(0.62, 0.325, 0.68)
    const anvilBase = new T.Mesh(trackGeo(new T.BoxGeometry(0.46, 0.24, 0.24)), mIron)
    anvilBase.position.set(0.62, 0.77, 0.68)
    const anvilHorn = new T.Mesh(trackGeo(new T.ConeGeometry(0.12, 0.34, 8)), mIron)
    anvilHorn.rotation.z = -PI / 2
    anvilHorn.position.set(0.95, 0.82, 0.68)
    // Brasero de carbón encendido
    const brazier = new T.Mesh(trackGeo(new T.CylinderGeometry(0.36, 0.26, 0.42, 12)), mIron)
    brazier.position.set(-0.66, 1.12, 0)
    const coals = new T.Mesh(trackGeo(new T.DodecahedronGeometry(0.26, 1)), mEmberGlow)
    coals.scale.set(1, 0.45, 1)
    coals.position.set(-0.66, 1.32, 0)
    // Hilos y martillo de latón
    const coil = new T.Mesh(trackGeo(new T.TorusGeometry(0.14, 0.025, 8, 18)), mGold)
    coil.rotation.x = PI / 2
    coil.position.set(0.18, 0.98, -0.1)
    g.add(bench, stump, anvilBase, anvilHorn, brazier, coals, coil)
    return g
  })

  // Vitrina de peces de oro junto al taller (peces_oro_vitrina)
  placePropSafe(root, 'peces_oro_vitrina', -37.8, 0, -16.4, 1, 0.68, () => {
    const g = new T.Group()
    const base = new T.Mesh(trackGeo(new T.BoxGeometry(1.5, 0.85, 0.8)), mCedar)
    base.position.y = 0.425
    const glass = new T.Mesh(trackGeo(new T.BoxGeometry(1.42, 0.92, 0.72)), mGlassCase)
    glass.position.y = 1.31
    const cap = new T.Mesh(trackGeo(new T.BoxGeometry(1.56, 0.1, 0.86)), mDarkWood)
    cap.position.y = 1.82
    // Dos hileras de pececitos de oro visibles dentro de la vitrina
    for (let row = 0; row < 2; row++) {
      for (let i = -2; i <= 2; i++) {
        const body = new T.Mesh(trackGeo(new T.SphereGeometry(0.06, 8, 6)), mGold)
        body.scale.set(1.8, 0.75, 0.48)
        body.position.set(i * 0.24, 1.08 + row * 0.34, 0)
        g.add(body)
      }
    }
    g.add(base, glass, cap)
    return g
  })

  const forgeLight = new T.PointLight(0xff8f2b, 1.65, 14, 1.55)
  forgeLight.position.set(-0.5, 1.85, 0.4)
  plateriaGroup.add(forgeLight)
  const forgeHalo = addHalo(plateriaGroup, -0.62, 1.45, 0.0, 0xff9f38, 2.1, 0.48)

  // Payoff 3D #1 (cap4_peces resuelto): resplandor de fragua fundida + 7 peces de filigrana orbitando + chispas
  const pecesPayoff = new T.Group()
  pecesPayoff.visible = false
  plateriaGroup.add(pecesPayoff)

  const buildTinyGoldFish = () => {
    const fg = new T.Group()
    const body = new T.Mesh(trackGeo(new T.SphereGeometry(0.09, 10, 8)), mGold)
    body.scale.set(1.9, 0.82, 0.42)
    const tail = new T.Mesh(trackGeo(new T.ConeGeometry(0.075, 0.16, 4)), mGold)
    tail.rotation.z = PI / 2
    tail.position.x = -0.18
    const fin = new T.Mesh(trackGeo(new T.ConeGeometry(0.045, 0.09, 4)), mBrass)
    fin.position.set(0.02, 0.08, 0)
    fg.add(body, tail, fin)
    return fg
  }

  const orbitingFish = []
  for (let i = 0; i < 7; i++) {
    const f = buildTinyGoldFish()
    addHalo(f, 0, 0, 0, 0xffd768, 0.62, 0.48)
    pecesPayoff.add(f)
    orbitingFish.push({
      mesh: f,
      angle: (i / 7) * PI * 2,
      radius: 1.25 + (i % 2) * 0.28,
      baseY: 1.95 + (i % 3) * 0.22,
      speed: 0.95 + (i % 3) * 0.14,
    })
  }

  const emberCount = 28
  const emberMesh = new T.InstancedMesh(
    trackGeo(new T.OctahedronGeometry(0.055, 0)),
    trackMat(new T.MeshBasicMaterial({ color: 0xffc654, transparent: true, opacity: 0.92 })),
    emberCount,
  )
  emberMesh.frustumCulled = false
  pecesPayoff.add(emberMesh)
  const emberSeeds = Array.from({ length: emberCount }, (_, i) => ({
    a: (i / emberCount) * PI * 2 + rng() * 0.4,
    r: 0.22 + rng() * 0.85,
    spd: 0.45 + rng() * 0.45,
    ph: rng(),
  }))

  // --- 8. Estación 2 · Corredor de las Cartas en (-34, 18) ---
  const cartasGroup = new T.Group()
  cartasGroup.name = 'estacion-cartas-correo'
  cartasGroup.position.set(-34, 0, 18)
  cartasGroup.rotation.y = 0.22
  root.add(cartasGroup)

  placePropSafe(cartasGroup, 'banca_cartas_correo', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const seat = new T.Mesh(trackGeo(new T.BoxGeometry(2.4, 0.1, 0.72)), mCedar)
    seat.position.y = 0.52
    const back = new T.Mesh(trackGeo(new T.BoxGeometry(2.4, 0.62, 0.08)), mCedar)
    back.position.set(0, 0.88, -0.32)
    back.rotation.x = -0.14
    for (const lx of [-1.02, 1.02]) {
      const leg = new T.Mesh(trackGeo(new T.BoxGeometry(0.1, 0.52, 0.64)), mDarkWood)
      leg.position.set(lx, 0.26, 0)
      const arm = new T.Mesh(trackGeo(new T.BoxGeometry(0.1, 0.28, 0.64)), mDarkWood)
      arm.position.set(lx, 0.68, 0)
      g.add(leg, arm)
    }
    // Fajos de cartas selladas con lacre rojo sobre la banca
    for (let i = 0; i < 4; i++) {
      const bundle = new T.Mesh(trackGeo(new T.BoxGeometry(0.36, 0.14, 0.24)), mPaper)
      bundle.position.set(-0.68 + i * 0.44, 0.64 + (i % 2) * 0.05, 0.02)
      bundle.rotation.y = (i - 1.5) * 0.16
      const seal = new T.Mesh(trackGeo(new T.CylinderGeometry(0.036, 0.036, 0.02, 10)), mWaxRed)
      seal.position.set(-0.68 + i * 0.44, 0.72 + (i % 2) * 0.05, 0.02)
      g.add(bundle, seal)
    }
    // Farol postal de latón al costado derecho
    const lampPost = new T.Mesh(trackGeo(new T.CylinderGeometry(0.04, 0.06, 1.85, 8)), mBrass)
    lampPost.position.set(1.42, 0.92, -0.18)
    const lampBulb = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.09, 0.24, 6)), mLanternAmber)
    lampBulb.position.set(1.42, 1.94, -0.18)
    g.add(seat, back, lampPost, lampBulb)
    return g
  })

  const cartasLight = new T.PointLight(0xffbe68, 1.45, 13, 1.6)
  cartasLight.position.set(1.2, 2.15, -0.2)
  cartasGroup.add(cartasLight)
  const cartasHalo = addHalo(cartasGroup, 1.38, 1.96, -0.18, 0xffca6b, 1.85, 0.46)

  // Payoff 3D #2 (cap4_cartas resuelto): espiral de 14 sobres sellados revoloteando con lacre carmesí
  const cartasPayoff = new T.Group()
  cartasPayoff.visible = false
  cartasGroup.add(cartasPayoff)

  const flutterLetters = []
  const envGeo = trackGeo(new T.BoxGeometry(0.32, 0.015, 0.22))
  const sealGeo = trackGeo(new T.CylinderGeometry(0.034, 0.034, 0.022, 8))
  for (let i = 0; i < 14; i++) {
    const lg = new T.Group()
    const env = new T.Mesh(envGeo, mPaper)
    const seal = new T.Mesh(sealGeo, mWaxRed)
    seal.position.y = 0.012
    lg.add(env, seal)
    if (i % 3 === 0) addHalo(lg, 0, 0.04, 0, 0xffd888, 0.56, 0.4)
    cartasPayoff.add(lg)
    flutterLetters.push({
      mesh: lg,
      angle: (i / 14) * PI * 2,
      radius: 0.9 + (i % 4) * 0.34,
      baseY: 1.25 + (i % 5) * 0.38,
      speed: 0.72 + (i % 3) * 0.16,
      phase: i * 0.85,
    })
  }

  // --- 9. Estación 3 · Torre del Reloj Detenido en (-20, -28) ---
  const relojGroup = new T.Group()
  relojGroup.name = 'estacion-reloj-detenido'
  relojGroup.position.set(-20, 0, -28)
  root.add(relojGroup)

  const relojDais = new T.Mesh(trackGeo(new T.CylinderGeometry(2.3, 2.55, 0.18, 8)), mStone)
  relojDais.position.y = 0.09
  relojDais.receiveShadow = true
  relojGroup.add(relojDais)

  placePropSafe(relojGroup, 'reloj_plaza_detenido', 0, 0.16, 0, 1, 0, () => {
    const g = new T.Group()
    const plinth = new T.Mesh(trackGeo(new T.BoxGeometry(2.2, 1.4, 2.2)), mDarkStone)
    plinth.position.y = 0.7
    const shaft = new T.Mesh(trackGeo(new T.BoxGeometry(1.72, 3.8, 1.72)), mAdobe)
    shaft.position.y = 3.3
    const cornice = new T.Mesh(trackGeo(new T.BoxGeometry(2.1, 0.24, 2.1)), mStone)
    cornice.position.y = 5.25
    const cap = new T.Mesh(trackGeo(new T.ConeGeometry(1.45, 1.45, 4)), mTerracotta)
    cap.rotation.y = PI / 4
    cap.position.y = 6.08
    const finial = new T.Mesh(trackGeo(new T.CylinderGeometry(0.14, 0.12, 0.34, 6)), mLanternAmber)
    finial.position.y = 6.96
    // Marco frontal del reloj
    const bezel = new T.Mesh(trackGeo(new T.TorusGeometry(0.76, 0.075, 10, 28)), mBrass)
    bezel.position.set(0, 4.18, 0.9)
    const face = new T.Mesh(
      trackGeo(new T.CircleGeometry(0.72, 28)),
      trackMat(new T.MeshStandardMaterial({ map: dialTex, roughness: 0.45, metalness: 0.22 })),
    )
    face.position.set(0, 4.18, 0.91)
    g.add(plinth, shaft, cornice, cap, finial, bezel, face)
    return g
  })

  // Payoff 3D #3 (cap4_reloj resuelto): manecillas, péndulo monumental y rueda dentada exterior
  // visibles sobre la fachada sur (+Z) de la torre (2.04 m de ancho → z=1.06 despeja la malla GLB); empiezan inmóviles.
  const clockMechanism = new T.Group()
  clockMechanism.position.set(0, 0.16, 1.06)
  relojGroup.add(clockMechanism)

  // Aro frontal y manecillas (siempre visibles frente al reloj)
  const dialOverlayBezel = new T.Mesh(trackGeo(new T.TorusGeometry(0.74, 0.045, 8, 28)), mBrass)
  dialOverlayBezel.position.set(0, 4.18, 0.06)
  const minuteHandPivot = new T.Group()
  minuteHandPivot.position.set(0, 4.18, 0.1)
  const minuteHand = new T.Mesh(trackGeo(new T.BoxGeometry(0.055, 0.56, 0.03)), mIron)
  minuteHand.position.y = 0.24
  minuteHandPivot.add(minuteHand)
  minuteHandPivot.rotation.z = -0.62 // detenido inicialmente

  const hourHandPivot = new T.Group()
  hourHandPivot.position.set(0, 4.18, 0.12)
  const hourHand = new T.Mesh(trackGeo(new T.BoxGeometry(0.075, 0.38, 0.03)), mGold)
  hourHand.position.y = 0.16
  hourHandPivot.add(hourHand)
  hourHandPivot.rotation.z = 1.35 // detenido inicialmente

  // Péndulo monumental visible en el nicho inferior de la torre
  const pendulumPivot = new T.Group()
  pendulumPivot.position.set(0, 3.22, 0.14)
  const pendRod = new T.Mesh(trackGeo(new T.CylinderGeometry(0.032, 0.032, 1.55, 8)), mBrass)
  pendRod.position.y = -0.78
  const pendBob = new T.Mesh(trackGeo(new T.CylinderGeometry(0.28, 0.28, 0.08, 20)), mGold)
  pendBob.rotation.x = PI / 2
  pendBob.position.y = -1.58
  pendulumPivot.add(pendRod, pendBob)

  // Rueda dentada exterior de bronce
  const clockGear = new T.Group()
  clockGear.position.set(0, 2.75, 0.08)
  clockGear.add(new T.Mesh(trackGeo(new T.TorusGeometry(0.42, 0.045, 8, 24)), mBrass))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    const tooth = new T.Mesh(trackGeo(new T.BoxGeometry(0.09, 0.16, 0.05)), mGold)
    tooth.position.set(cos(a) * 0.47, sin(a) * 0.47, 0)
    tooth.rotation.z = a - PI / 2
    clockGear.add(tooth)
  }

  clockMechanism.add(dialOverlayBezel, minuteHandPivot, hourHandPivot, pendulumPivot, clockGear)

  const clockChimeRingUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const clockChimeRing = new T.Mesh(
    trackGeo(new T.PlaneGeometry(5.6, 5.6)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: clockChimeRingUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            float r = length(vUv * 2.0 - 1.0);
            float p1 = fract(uTime * 0.48);
            float p2 = fract(uTime * 0.48 + 0.5);
            float ring1 = exp(-pow((r - p1) * 14.0, 2.0)) * (1.0 - p1);
            float ring2 = exp(-pow((r - p2) * 14.0, 2.0)) * (1.0 - p2);
            float a = (ring1 + ring2) * smoothstep(1.0, 0.72, r) * uAlpha * 0.72;
            if (a < 0.008) discard;
            gl_FragColor = vec4(1.0, 0.84, 0.42, a);
          }
        `,
      }),
    ),
  )
  clockChimeRing.position.set(0, 4.18, 1.12)
  clockChimeRing.visible = false
  relojGroup.add(clockChimeRing)

  const clockLight = new T.PointLight(0xffca6a, 1.4, 16, 1.5)
  clockLight.position.set(0, 4.4, 2.0)
  relojGroup.add(clockLight)
  const clockHalo = addHalo(relojGroup, 0, 4.2, 1.15, 0xffd274, 2.2, 0.36)

  // --- 10. Hito ambiental · Prensa de Imprenta en (-8, 4) (prensa_imprenta_volantes) ---
  const pressGroup = new T.Group()
  pressGroup.name = 'hito-prensa-imprenta'
  pressGroup.position.set(-8, 0, 4)
  pressGroup.rotation.y = -0.68
  root.add(pressGroup)

  const pressDeck = new T.Mesh(trackGeo(new T.BoxGeometry(3.2, 0.14, 2.6)), mDarkWood)
  pressDeck.position.y = 0.07
  pressDeck.receiveShadow = true
  pressGroup.add(pressDeck)

  placePropSafe(pressGroup, 'prensa_imprenta_volantes', 0, 0.14, 0, 1, 0, () => {
    const g = new T.Group()
    const frameL = new T.Mesh(trackGeo(new T.BoxGeometry(0.18, 1.72, 0.22)), mIron)
    frameL.position.set(-0.75, 0.86, 0)
    const frameR = frameL.clone()
    frameR.position.x = 0.75
    const crossBar = new T.Mesh(trackGeo(new T.BoxGeometry(1.75, 0.2, 0.28)), mIron)
    crossBar.position.y = 1.66
    const bed = new T.Mesh(trackGeo(new T.BoxGeometry(1.55, 0.16, 1.1)), mCedar)
    bed.position.y = 0.86
    const flywheel = new T.Mesh(trackGeo(new T.TorusGeometry(0.46, 0.05, 8, 24)), mBrass)
    flywheel.rotation.y = PI / 2
    flywheel.position.set(0.95, 1.15, 0)
    const stack = new T.Mesh(trackGeo(new T.BoxGeometry(0.54, 0.28, 0.42)), mPaper)
    stack.position.set(-0.35, 1.08, 0.16)
    g.add(frameL, frameR, crossBar, bed, flywheel, stack)
    return g
  })
  addHalo(pressGroup, 0.4, 1.8, 0.4, 0xffc468, 1.65, 0.36)

  // --- 11. Encanto · Patio de la Platería Secreta en (-44, 0) (puerta mirando al este +X) ---
  const encantoGroup = new T.Group()
  encantoGroup.name = 'encanto-patio-plateria'
  encantoGroup.position.set(-45.4, 0, 0)
  root.add(encantoGroup)

  const shopWalls = new T.Mesh(trackGeo(new T.BoxGeometry(4.6, 3.8, 5.4)), mAdobeWarm)
  shopWalls.position.y = 1.9
  shopWalls.receiveShadow = true
  const shopDado = new T.Mesh(trackGeo(new T.BoxGeometry(4.74, 0.95, 5.54)), mTerracotta)
  shopDado.position.y = 0.475
  const shopCornice = new T.Mesh(trackGeo(new T.BoxGeometry(4.9, 0.24, 5.7)), mStone)
  shopCornice.position.y = 3.85
  const shopRoof = new T.Mesh(trackGeo(new T.ConeGeometry(3.9, 1.85, 4)), mTerracotta)
  shopRoof.rotation.y = PI / 4
  shopRoof.position.y = 4.82
  const shopFinial = new T.Mesh(trackGeo(new T.TorusGeometry(0.32, 0.045, 8, 18)), mGold)
  shopFinial.position.y = 5.95
  encantoGroup.add(shopWalls, shopDado, shopCornice, shopRoof, shopFinial)

  // Arco de piedra y velo de crisol dorado en la cara oriental (+X = 2.34, mundo x = -43.06)
  const portalFrameL = new T.Mesh(trackGeo(new T.BoxGeometry(0.4, 2.85, 0.36)), mStone)
  portalFrameL.position.set(2.34, 1.42, -1.04)
  const portalFrameR = portalFrameL.clone()
  portalFrameR.position.z = 1.04
  const portalArch = new T.Mesh(trackGeo(new T.TorusGeometry(1.04, 0.2, 8, 18, PI)), mStone)
  portalArch.rotation.y = PI / 2
  portalArch.position.set(2.34, 2.66, 0)
  const portalTrim = new T.Mesh(trackGeo(new T.TorusGeometry(0.9, 0.05, 8, 24, PI)), mGold)
  portalTrim.rotation.y = PI / 2
  portalTrim.position.set(2.46, 2.66, 0)
  encantoGroup.add(portalFrameL, portalFrameR, portalArch, portalTrim)

  const portalUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const portalVeil = new T.Mesh(
    trackGeo(new T.PlaneGeometry(1.76, 2.84)),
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
            float a = atan(p.y, p.x);
            float swirl = sin(r * 9.0 - uTime * 2.1 + a * 3.0) * 0.5 + 0.5;
            float ring = smoothstep(0.18, 0.0, abs(r - (0.56 + 0.07 * sin(uTime * 1.4))));
            vec3 ember = vec3(0.56, 0.18, 0.05);
            vec3 honey = vec3(0.95, 0.62, 0.18);
            vec3 gold  = vec3(1.0, 0.88, 0.44);
            vec3 col = mix(ember, honey, swirl * 0.72);
            col = mix(col, gold, clamp(ring * 0.82 + smoothstep(0.46, 0.0, r) * (0.45 + uSolved * 0.4), 0.0, 1.0));
            float edge = smoothstep(1.0, 0.78, abs(vUv.x * 2.0 - 1.0)) * smoothstep(1.0, 0.82, vUv.y);
            gl_FragColor = vec4(col, 0.88 * edge + 0.12);
          }
        `,
      }),
    ),
  )
  portalVeil.rotation.y = PI / 2
  portalVeil.position.set(2.36, 1.52, 0)
  encantoGroup.add(portalVeil)

  const portalLight = new T.PointLight(0xffae3d, 2.2, 15, 1.55)
  portalLight.position.set(3.2, 2.1, 0)
  encantoGroup.add(portalLight)
  const portalHalo = addHalo(encantoGroup, 2.65, 1.85, 0, 0xffbe54, 3.2, 0.52)
  addHalo(encantoGroup, 2.52, 2.62, -1.24, 0xffc65c, 1.35, 0.52)
  addHalo(encantoGroup, 2.52, 2.62, 1.24, 0xffc65c, 1.35, 0.52)

  // --- 12. Hito de Cierre · Fuente del Patio Quieto en (-20, -6) (fuente_patio_quieto) ---
  const fuenteGroup = new T.Group()
  fuenteGroup.name = 'hito-fuente-patio-quieto'
  fuenteGroup.position.set(-20, 0, -6)
  root.add(fuenteGroup)

  const fuenteDais = new T.Mesh(trackGeo(new T.CylinderGeometry(2.75, 2.98, 0.14, 8)), mStone)
  fuenteDais.position.y = 0.07
  fuenteDais.receiveShadow = true
  fuenteGroup.add(fuenteDais)

  placePropSafe(fuenteGroup, 'fuente_patio_quieto', 0, 0.12, 0, 1, 0, () => {
    const g = new T.Group()
    const rim = new T.Mesh(trackGeo(new T.CylinderGeometry(1.78, 1.92, 0.72, 8)), mStone)
    rim.position.y = 0.36
    const basin = new T.Mesh(trackGeo(new T.CylinderGeometry(1.52, 1.52, 0.64, 8)), mDarkStone)
    basin.position.y = 0.44
    const col = new T.Mesh(trackGeo(new T.CylinderGeometry(0.32, 0.46, 1.48, 8)), mStone)
    col.position.y = 1.05
    const bowl = new T.Mesh(trackGeo(new T.CylinderGeometry(0.84, 0.36, 0.34, 8)), mStone)
    bowl.position.y = 1.82
    const lotus = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.24, 1)), mBrass)
    lotus.position.y = 2.18
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2
      const spout = new T.Mesh(trackGeo(new T.CylinderGeometry(0.04, 0.055, 0.38, 8)), mBrass)
      spout.rotation.z = PI / 2
      spout.rotation.y = a
      spout.position.set(cos(a) * 0.44, 1.46, sin(a) * 0.44)
      g.add(spout)
    }
    g.add(rim, basin, col, bowl, lotus)
    return g
  })

  // Espejo de agua de la fuente (empieza quieto sepia; despierta con cáusticas dorado-turquesa en Payoff #4)
  const fountainWaterUniforms = { uTime: { value: 0 }, uAwaken: { value: 0 } }
  const fountainWater = new T.Mesh(
    trackGeo(new T.CircleGeometry(1.12, 24)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        uniforms: fountainWaterUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAwaken;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ripples = sin(r * 22.0 - uTime * (0.4 + uAwaken * 4.2)) * 0.5 + 0.5;
            float glint = pow(ripples, 3.0) * uAwaken;
            vec3 stillCol = vec3(0.28, 0.24, 0.19);
            vec3 liveCol = mix(vec3(0.16, 0.54, 0.56), vec3(0.46, 0.88, 0.90), ripples * 0.7);
            vec3 col = mix(stillCol, liveCol, uAwaken);
            col += vec3(1.0, 0.86, 0.48) * glint * 0.65;
            gl_FragColor = vec4(col, 0.88);
          }
        `,
      }),
    ),
  )
  fountainWater.rotation.x = -PI / 2
  fountainWater.position.y = 0.78
  fuenteGroup.add(fountainWater)

  // Payoff 3D #4 (encantoSolved): 4 chorros de agua arqueados, gotas chispeantes y columna de sol dorado
  const fuentePayoff = new T.Group()
  fuentePayoff.visible = false
  fuenteGroup.add(fuentePayoff)

  const jetUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const jetMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: jetUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float flow = 0.55 + 0.45 * sin(vUv.x * 26.0 - uTime * 9.0);
          vec3 col = mix(vec3(0.54, 0.94, 0.98), vec3(1.0, 0.88, 0.52), 0.35 + 0.35 * flow);
          gl_FragColor = vec4(col, flow * uAlpha * 0.84);
        }
      `,
    }),
  )
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(cos(a) * 0.38, 1.56, sin(a) * 0.38),
      new T.Vector3(cos(a) * 0.78, 2.08, sin(a) * 0.78),
      new T.Vector3(cos(a) * 1.18, 0.92, sin(a) * 1.18),
    ])
    fuentePayoff.add(new T.Mesh(trackGeo(new T.TubeGeometry(curve, 18, 0.032, 6, false)), jetMat))
  }

  // Columna luminosa dorada al despertar la fuente
  const fountainBeamUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const fountainBeam = new T.Mesh(
    trackGeo(new T.CylinderGeometry(0.45, 1.25, 22, 20, 1, true)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: fountainBeamUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            float shimmer = 0.65 + 0.35 * sin(vUv.y * 22.0 - uTime * 3.2 + vUv.x * 12.56);
            float vert = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
            vec3 col = mix(vec3(1.0, 0.84, 0.44), vec3(0.55, 0.95, 0.98), vUv.y * 0.5);
            gl_FragColor = vec4(col, shimmer * vert * uAlpha * 0.52);
          }
        `,
      }),
    ),
  )
  fountainBeam.position.set(0, 12.2, 0)
  fuentePayoff.add(fountainBeam)

  const dropCount = 30
  const dropMesh = new T.InstancedMesh(
    trackGeo(new T.OctahedronGeometry(0.055, 0)),
    trackMat(new T.MeshBasicMaterial({ color: 0xbef9ff, transparent: true, opacity: 0.9 })),
    dropCount,
  )
  dropMesh.frustumCulled = false
  fuentePayoff.add(dropMesh)
  const dropSeeds = Array.from({ length: dropCount }, (_, i) => ({
    a: (i / dropCount) * PI * 2 + rng() * 0.3,
    r: 0.35 + rng() * 1.15,
    spd: 0.42 + rng() * 0.4,
    ph: rng(),
  }))

  const fuenteLight = new T.PointLight(0xffd076, 1.25, 20, 1.45)
  fuenteLight.position.set(0, 2.6, 0)
  fuenteGroup.add(fuenteLight)
  const fuenteHalo = addHalo(fuenteGroup, 0, 2.25, 0, 0xffd87c, 2.2, 0.38)

  // --- 13. Reparto articulado (coronel / El Platero, soledad) + 4 vecinos tranquilos del patio ---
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
    const hat = new T.Mesh(trackGeo(new T.CylinderGeometry(0.15, 0.18, 0.08, 12)), accMat)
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
          // Respaldo articulado
        }
      }
    }
    return createFallbackPerson(x, z, size, coatHex, accentHex)
  }

  // El Platero (coronel) junto al Taller de la Platería (-34, -18), y Soledad junto al Corredor (-34, 18)
  const coronel = spawnPerson('coronel', -31.5, -16.4, 1.03, 'saul', 0xe6dac0, 0x5d3b22)
  coronel.root.rotation.y = 2.45
  const soledad = spawnPerson('soledad', -31.5, 16.0, 0.97, 'elena', 0xb86c36, 0xf2dfc0)
  soledad.root.rotation.y = 0.62

  const villagerDefs = [
    {
      name: 'ines',
      fallback: 'elena',
      coat: 0xb66038,
      accent: 0xf4dcab,
      size: 0.94,
      speed: 0.68,
      pts: [
        [-24.2, -11.5],
        [-15.6, -11.5],
        [-15.6, -1.2],
        [-24.2, -1.2],
      ],
      pauseAt: [0, 2],
      gazeTarget: [-20, -6],
    },
    {
      name: 'tomasa',
      fallback: 'jacinta',
      coat: 0xc98b3e,
      accent: 0x5c361e,
      size: 0.96,
      speed: 0.64,
      pts: [
        [-25.0, -23.0],
        [-15.2, -23.0],
        [-15.2, -18.5],
        [-25.0, -18.5],
      ],
      pauseAt: [0, 1],
      gazeTarget: [-20, -28],
    },
    {
      name: 'alfarera',
      fallback: 'remero',
      coat: 0x7b412e,
      accent: 0xe6b85c,
      size: 0.96,
      speed: 0.66,
      pts: [
        [-13.5, 1.5],
        [-13.5, 8.8],
        [-17.2, 8.8],
        [-17.2, 1.5],
      ],
      pauseAt: [0, 1],
      gazeTarget: [-8, 4],
    },
    {
      name: 'remero',
      fallback: 'saul',
      coat: 0x8f6b47,
      accent: 0xd9b382,
      size: 0.98,
      speed: 0.62,
      pts: [
        [-29.0, 6.5],
        [-36.2, 6.5],
        [-36.2, 11.2],
        [-29.0, 11.2],
      ],
      pauseAt: [1, 2],
      gazeTarget: [-34, 18],
    },
  ]

  const courtyardVillagers = villagerDefs.map((def, idx) => {
    const [sx, sz] = def.pts[0]
    const npc = spawnPerson(def.name, sx, sz, def.size, def.fallback, def.coat, def.accent)
    return {
      npc,
      pts: def.pts,
      idx: 1,
      speed: def.speed,
      pauseAt: def.pauseAt,
      gazeTarget: def.gazeTarget,
      pause: 1.2 + idx * 0.9,
      walk: idx * 1.4,
      yaw: 0,
    }
  })

  // Sombras suaves de contacto bajo el reparto y vecinos de Cap. 4
  const allCap4Npcs = [coronel, soledad, ...courtyardVillagers.map((v) => v.npc)]
  const shadowGeo = trackGeo(new T.PlaneGeometry(1.12, 0.86))
  shadowGeo.rotateX(-PI / 2)
  const shadowMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 st; void main(){ float d = length(st - 0.5); gl_FragColor = vec4(0.10, 0.05, 0.02, 0.48 * (1.0 - smoothstep(0.06, 0.5, d))); }',
    }),
  )
  const npcShadows = new T.InstancedMesh(shadowGeo, shadowMat, allCap4Npcs.length)
  npcShadows.frustumCulled = false
  root.add(npcShadows)

  // --- 14. Partículas ambientales: 110 motas de polvo dorado suspendido + 26 sobres flotantes ---
  const dustCount = 110
  const dustPos = new Float32Array(dustCount * 3)
  const dustPhase = new Float32Array(dustCount)
  const dustSpeed = new Float32Array(dustCount)
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = -52 + rng() * 72
    dustPos[i * 3 + 1] = 0.45 + rng() * 5.2
    dustPos[i * 3 + 2] = -32 + rng() * 62
    dustPhase[i] = rng() * PI * 2
    dustSpeed[i] = 0.22 + rng() * 0.42
  }
  const dustGeo = trackGeo(new T.BufferGeometry())
  dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3))
  dustGeo.setAttribute('aPhase', new T.BufferAttribute(dustPhase, 1))
  dustGeo.setAttribute('aSpeed', new T.BufferAttribute(dustSpeed, 1))
  const dustUniforms = { uTime: { value: 0 } }
  const goldenDust = new T.Points(
    dustGeo,
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: dustUniforms,
        vertexShader: `
          attribute float aPhase;
          attribute float aSpeed;
          uniform float uTime;
          varying float vGlow;
          void main() {
            vec3 pos = position;
            float t = uTime * aSpeed + aPhase;
            pos.x += sin(t * 0.6) * 0.85;
            pos.y += sin(t * 0.95 + aPhase) * 0.32;
            pos.z += cos(t * 0.55) * 0.85;
            vGlow = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 2.0), 2.0);
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp((4.8 + 3.2 * vGlow) * (24.0 / max(4.0, -mv.z)), 2.2, 11.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying float vGlow;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float core = smoothstep(0.5, 0.06, d);
            vec3 col = mix(vec3(0.95, 0.66, 0.24), vec3(1.0, 0.94, 0.68), core);
            float a = core * vGlow * 0.82;
            if (a < 0.02) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    ),
  )
  goldenDust.frustumCulled = false
  root.add(goldenDust)

  // 26 sobres de papel antiguo flotando lentamente en la brisa sepia del barrio
  const driftEnvCount = 26
  const driftEnvMesh = new T.InstancedMesh(
    trackGeo(new T.BoxGeometry(0.26, 0.012, 0.18)),
    mPaper,
    driftEnvCount,
  )
  driftEnvMesh.frustumCulled = false
  root.add(driftEnvMesh)
  const driftEnvSeeds = Array.from({ length: driftEnvCount }, () => ({
    x: -44 + rng() * 44,
    y: 1.4 + rng() * 3.6,
    z: -24 + rng() * 48,
    rx: rng() * PI,
    ry: rng() * PI * 2,
    spd: 0.25 + rng() * 0.35,
    ph: rng() * PI * 2,
  }))

  // --- 15. Colisionadores AABB, estaciones interactivas y nodos de mapa (coordenadas bloqueadas) ---
  const bounds = { minX: -58, maxX: 30, minZ: -36, maxZ: 52 }

  const colliders = [
    { id: 'cap4_peces', cx: -34, cz: -18, w: 3.4, d: 2.6 },
    { id: 'peces_oro_vitrina', cx: -37.8, cz: -16.4, w: 2.0, d: 1.4 },
    { id: 'cap4_cartas', cx: -34, cz: 18, w: 3.2, d: 1.8 },
    { id: 'corredor_sur', cx: -34, cz: 22.0, w: 8.6, d: 2.2 },
    { id: 'cap4_reloj', cx: -20, cz: -28, w: 3.2, d: 3.2 },
    { id: 'cap4_encanto', cx: -45.4, cz: 0, w: 4.8, d: 5.6 },
    { id: 'corredor_oeste_norte', cx: -46.5, cz: -10.5, w: 2.6, d: 8.4 },
    { id: 'corredor_oeste_sur', cx: -46.5, cz: 10.5, w: 2.6, d: 8.4 },
    { id: 'cap4_cierre', cx: -20, cz: -6, w: 3.6, d: 3.6 },
    { id: 'prensa_imprenta', cx: -8, cz: 4, w: 3.2, d: 2.6 },
    { id: 'corredor_este_norte', cx: 6.5, cz: -14.0, w: 2.6, d: 8.4 },
    { id: 'corredor_este_sur', cx: 6.5, cz: 12.0, w: 2.6, d: 8.4 },
    { id: 'corredor_noreste', cx: -8.0, cz: -32.5, w: 8.4, d: 2.6 },
  ]

  const stations = [
    {
      id: 'cap4_peces',
      kind: 'trial',
      x: -34,
      z: -18,
      interactX: -31.2,
      interactZ: -16.2,
      radius: 4.8,
      label: 'Taller de la Platería',
      prompt: 'Forjar peces de oro con El Platero',
      npc: 'coronel',
    },
    {
      id: 'cap4_cartas',
      kind: 'trial',
      x: -34,
      z: 18,
      interactX: -31.8,
      interactZ: 15.6,
      radius: 4.8,
      label: 'Corredor de las Cartas',
      prompt: 'Sellar las cartas con Soledad',
      npc: 'soledad',
    },
    {
      id: 'cap4_reloj',
      kind: 'trial',
      x: -20,
      z: -28,
      interactX: -20,
      interactZ: -24.5,
      radius: 4.6,
      label: 'Torre del Reloj Detenido',
      prompt: 'Engranar el reloj de la plaza',
      npc: 'coronel',
    },
    {
      id: 'cap4_encanto',
      kind: 'encanto',
      x: -44,
      z: 0,
      interactX: -40.8,
      interactZ: 0,
      radius: 5.2,
      label: 'Patio de la Platería Secreta',
      prompt: 'Entrar a La Platería Secreta del Patio',
      npc: 'coronel',
    },
    {
      id: 'cap4_cierre',
      kind: 'epilogue',
      x: -20,
      z: -6,
      interactX: -20,
      interactZ: -2.4,
      radius: 4.8,
      label: 'Fuente del Patio Quieto',
      prompt: 'Contemplar la Fuente del Patio Quieto',
      npc: null,
    },
  ]

  function getMapNodes() {
    return [
      { id: 'prensa_imprenta', kind: 'landmark', x: -8, z: 4, label: 'Prensa de la Imprenta' },
      ...stations.map(({ id, kind, x, z, label }) => ({ id, kind, x, z, label })),
    ]
  }

  function free(x, z, pad = 0.29) {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false
    return !colliders.some((c) => abs(x - c.cx) < c.w / 2 + pad && abs(z - c.cz) < c.d / 2 + pad)
  }

  // --- 16. Bucle de actualización por fotograma (4 payoffs 3D, polvo, sobres y reparto) ---
  const dummy = new T.Object3D()
  let pecesFade = 0
  let cartasFade = 0
  let relojFade = 0
  let encantoFade = 0
  let clockPhase = 0
  let disposed = false

  function update(t = 0, dt = 0, p = null, solvedTrials = null, encantoSolved = false) {
    if (disposed) return
    const step = Number.isFinite(dt) ? max(0, min(0.1, dt)) : 0
    const [px, pz] = readPos(p)

    const pecesOn = hasSolved(solvedTrials, 'cap4_peces')
    const cartasOn = hasSolved(solvedTrials, 'cap4_cartas')
    const relojOn = hasSolved(solvedTrials, 'cap4_reloj')
    const encOn = Boolean(encantoSolved || hasSolved(solvedTrials, 'cap4_encanto'))

    const fadeStep = step > 0 ? min(1, step * 1.45) : 1
    pecesFade += ((pecesOn ? 1 : 0) - pecesFade) * fadeStep
    cartasFade += ((cartasOn ? 1 : 0) - cartasFade) * fadeStep
    relojFade += ((relojOn ? 1 : 0) - relojFade) * fadeStep
    encantoFade += ((encOn ? 1 : 0) - encantoFade) * fadeStep

    const totalAwaken = (pecesFade + cartasFade + relojFade + encantoFade) * 0.25
    skyUniforms.uTime.value = t
    skyUniforms.uAwaken.value = totalAwaken
    shaftMat.uniforms.uTime.value = t
    shaftMat.uniforms.uStrength.value = 0.13 + totalAwaken * 0.08
    dustUniforms.uTime.value = t

    // Parpadeo cálido de faroles y portal de la Platería Secreta
    for (let i = 0; i < lanternHalos.length; i++) {
      lanternHalos[i].material.opacity = 0.42 + 0.08 * sin(t * 2.1 + i * 0.9)
    }
    portalUniforms.uTime.value = t
    portalUniforms.uSolved.value = encantoFade
    portalLight.intensity = 2.0 + 0.32 * sin(t * 2.4) + encantoFade * 0.85
    portalHalo.material.opacity = 0.48 + 0.12 * sin(t * 2.1) + encantoFade * 0.18

    // Payoff 1: Resplandor de fragua fundida + 7 peces de filigrana orbitando + chispas
    forgeLight.intensity = 1.6 + 0.25 * sin(t * 3.4) + pecesFade * 2.2
    forgeHalo.scale.setScalar(2.0 + pecesFade * 1.4 + 0.16 * sin(t * 3.1))
    forgeHalo.material.opacity = 0.46 + pecesFade * 0.34
    pecesPayoff.visible = pecesFade > 0.01
    if (pecesPayoff.visible) {
      for (let i = 0; i < orbitingFish.length; i++) {
        const of = orbitingFish[i]
        const a = t * of.speed + of.angle
        of.mesh.position.set(cos(a) * of.radius, of.baseY + 0.16 * sin(a * 2.0 + i), sin(a) * of.radius * 0.82)
        of.mesh.rotation.y = -a + PI / 2
        of.mesh.rotation.z = 0.12 * sin(t * 4.5 + i)
        of.mesh.scale.setScalar(max(0.01, pecesFade))
      }
      for (let i = 0; i < emberCount; i++) {
        const s = emberSeeds[i]
        const life = (t * s.spd + s.ph) % 1
        const ang = s.a + t * 1.1
        dummy.position.set(-0.62 + cos(ang) * s.r * (0.6 + life * 0.6), 1.32 + life * 2.3, sin(ang) * s.r)
        dummy.rotation.set(t * 2.4 + i, t * 1.8, 0)
        dummy.scale.setScalar(max(0.001, sin(life * PI) * pecesFade))
        dummy.updateMatrix()
        emberMesh.setMatrixAt(i, dummy.matrix)
      }
      emberMesh.instanceMatrix.needsUpdate = true
    }

    // Payoff 2: Sobres sellados revoloteando sobre el Corredor de las Cartas
    cartasLight.intensity = 1.4 + 0.2 * sin(t * 2.3) + cartasFade * 1.5
    cartasHalo.scale.setScalar(1.8 + cartasFade * 1.1 + 0.12 * sin(t * 2.5))
    cartasPayoff.visible = cartasFade > 0.01
    if (cartasPayoff.visible) {
      for (let i = 0; i < flutterLetters.length; i++) {
        const fl = flutterLetters[i]
        const a = t * fl.speed + fl.angle
        fl.mesh.position.set(
          cos(a) * fl.radius,
          fl.baseY + 0.24 * sin(t * 1.8 + fl.phase),
          sin(a) * fl.radius * 0.68,
        )
        fl.mesh.rotation.set(0.32 * sin(t * 2.4 + fl.phase), -a, 0.28 * cos(t * 2.1 + fl.phase))
        fl.mesh.scale.setScalar(max(0.01, cartasFade))
      }
    }

    // Payoff 3: El péndulo, las manecillas y el engranaje del Reloj retoman su compás
    if (relojFade > 0.01) {
      clockPhase += step * relojFade
    }
    pendulumPivot.rotation.z = 0.26 * sin(clockPhase * 2.8) * relojFade
    minuteHandPivot.rotation.z = -0.62 - clockPhase * 0.72
    hourHandPivot.rotation.z = 1.35 - clockPhase * 0.06
    clockGear.rotation.z = clockPhase * 1.15
    clockLight.intensity = 1.35 + relojFade * 2.1 + 0.2 * sin(t * 2.8)
    clockHalo.scale.setScalar(2.1 + relojFade * 1.4)
    clockHalo.material.opacity = 0.34 + relojFade * 0.42
    clockChimeRing.visible = relojFade > 0.01
    if (clockChimeRing.visible) {
      clockChimeRingUniforms.uTime.value = t
      clockChimeRingUniforms.uAlpha.value = relojFade
    }

    // Payoff 4: La Fuente del Patio Quieto despierta con chorros, cáusticas y columna solar
    const fountainAwake = max(encantoFade, (pecesFade + cartasFade + relojFade) * 0.14)
    fountainWaterUniforms.uTime.value = t
    fountainWaterUniforms.uAwaken.value = fountainAwake
    fuenteLight.intensity = 1.2 + encantoFade * 2.5 + 0.2 * sin(t * 2.6)
    fuenteHalo.scale.setScalar(2.1 + encantoFade * 1.9 + 0.16 * sin(t * 2.4))
    fuenteHalo.material.opacity = 0.36 + encantoFade * 0.46
    fuentePayoff.visible = encantoFade > 0.01
    if (fuentePayoff.visible) {
      jetUniforms.uTime.value = t
      jetUniforms.uAlpha.value = encantoFade
      fountainBeamUniforms.uTime.value = t
      fountainBeamUniforms.uAlpha.value = encantoFade
      for (let i = 0; i < dropCount; i++) {
        const ds = dropSeeds[i]
        const life = (t * ds.spd + ds.ph) % 1
        const ang = ds.a + t * 0.55
        dummy.position.set(cos(ang) * ds.r, 0.92 + life * 2.6, sin(ang) * ds.r)
        dummy.rotation.set(t * 2.0 + i, t * 1.6, 0)
        dummy.scale.setScalar(max(0.001, sin(life * PI) * encantoFade))
        dummy.updateMatrix()
        dropMesh.setMatrixAt(i, dummy.matrix)
      }
      dropMesh.instanceMatrix.needsUpdate = true
    }

    // Sobres ambientales flotando perezosamente por el barrio
    for (let i = 0; i < driftEnvCount; i++) {
      const s = driftEnvSeeds[i]
      const tt = t * s.spd + s.ph
      dummy.position.set(s.x + sin(tt * 0.7) * 1.4, s.y + sin(tt * 1.1) * 0.45, s.z + cos(tt * 0.65) * 1.4)
      dummy.rotation.set(s.rx + 0.35 * sin(tt * 1.4), s.ry + tt * 0.4, 0.28 * cos(tt * 1.2))
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      driftEnvMesh.setMatrixAt(i, dummy.matrix)
    }
    driftEnvMesh.instanceMatrix.needsUpdate = true

    // --- Animación expresiva de El Platero (coronel) y Soledad ---
    const animateHost = (npc, baseYaw, phase, workRate) => {
      const { root: n, arms, elbows, head, torso, blink } = npc
      blink(t + phase)
      const dist = hypot(px - n.position.x, pz - n.position.z)
      const near = dist < 5.6
      const desiredYaw = near ? PI + atan2(px - n.position.x, pz - n.position.z) : baseYaw
      n.rotation.y = angleLerp(n.rotation.y, desiredYaw, step > 0 ? min(1, step * 5.2) : 1)
      torso.rotation.z = 0.02 * sin(t * 1.1 + phase)
      head.rotation.y = near ? 0.07 * sin(t * 1.5 + phase) : 0.14 * sin(t * 0.75 + phase)
      head.rotation.x = near ? 0.03 * sin(t * 1.2 + phase) : 0.08
      arms[0].rotation.x = near ? 0.48 : 0.26 + 0.14 * sin(t * 1.8 * workRate + phase)
      elbows[0].rotation.x = near ? 1.15 + 0.18 * sin(t * 3.2 + phase) : 0.62 + 0.22 * sin(t * 2.1 * workRate + phase)
      arms[1].rotation.x = 0.2 + 0.08 * cos(t * 1.2 + phase)
      elbows[1].rotation.x = 0.48 + 0.14 * sin(t * 1.5 + phase)
    }
    animateHost(coronel, 2.45, 0.3, 1.0 + pecesFade * 0.35)
    animateHost(soledad, 0.62, 1.9, 1.0 + cartasFade * 0.35)

    // --- 4 Vecinos paseando sin prisa por los patios de los talleres ---
    for (let i = 0; i < courtyardVillagers.length; i++) {
      const st = courtyardVillagers[i]
      const { npc } = st
      const { root: n, legs, knees, arms, elbows, head, torso, blink } = npc
      blink(t + i * 0.83)

      const nearPlayer = hypot(px - n.position.x, pz - n.position.z) < 4.2
      let moving = false
      if (nearPlayer) {
        const look = PI + atan2(px - n.position.x, pz - n.position.z)
        st.yaw = angleLerp(st.yaw, look, step > 0 ? min(1, step * 6.0) : 1)
      } else if (st.pause > 0) {
        st.pause -= step
        const [gx, gz] = st.gazeTarget
        const lookGaze = PI + atan2(gx - n.position.x, gz - n.position.z)
        st.yaw = angleLerp(st.yaw, lookGaze, step > 0 ? min(1, step * 4.2) : 1)
      } else if (step > 0) {
        const [tx, tz] = st.pts[st.idx]
        const dx = tx - n.position.x
        const dz = tz - n.position.z
        const dist = hypot(dx, dz)
        if (dist < 0.24) {
          if (st.pauseAt.includes(st.idx)) st.pause = 3.2 + (i % 3) * 0.9
          st.idx = (st.idx + 1) % st.pts.length
        } else {
          const mv = min(dist, st.speed * step)
          n.position.x += (dx / dist) * mv
          n.position.z += (dz / dist) * mv
          const moveYaw = atan2(-dx, -dz)
          st.yaw = angleLerp(st.yaw, moveYaw, min(1, step * 6.5))
          st.walk += mv * 3.0
          moving = true
        }
      }

      n.rotation.y = st.yaw
      n.position.y = moving ? abs(sin(st.walk)) * 0.036 : 0
      const gazing = !moving && !nearPlayer
      for (let k = 0; k < 2; k++) {
        const phase = st.walk + PI * k
        legs[k].rotation.x = moving ? 0.32 * sin(phase) + 0.04 : 0
        knees[k].rotation.x = moving ? -0.42 * max(0, cos(phase)) - 0.04 : 0
        if (nearPlayer && k === 0) {
          arms[0].rotation.x = 0.44
          elbows[0].rotation.x = 1.12 + 0.2 * sin(t * 3.4 + i)
        } else {
          arms[k].rotation.x = moving ? -legs[k].rotation.x * 0.68 : 0.12 * sin(t * 1.2 + i + k)
          elbows[k].rotation.x = moving ? 0.26 - 0.12 * sin(phase) : 0.32
        }
      }
      torso.rotation.y = moving ? 0.045 * sin(st.walk) : 0.02 * sin(t * 1.1 + i)
      head.rotation.y = gazing ? 0.12 * sin(t * 0.9 + i) : -torso.rotation.y
      head.rotation.x = gazing ? -0.08 : 0
    }

    // Actualizar sombras de contacto
    for (let i = 0; i < allCap4Npcs.length; i++) {
      const pos = allCap4Npcs[i].root.position
      dummy.position.set(pos.x, 0.026, pos.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      npcShadows.setMatrixAt(i, dummy.matrix)
    }
    npcShadows.instanceMatrix.needsUpdate = true
  }

  // Inicializar estado visual al montar
  update(0, 0, [-20, 12], null, false)

  // --- 17. Limpieza exhaustiva de GPU y restauración íntegra de Cap. 1 ---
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

    for (const [child, prevVis] of hiddenCap1Objects) {
      if (child) child.visible = prevVis
    }
    hiddenCap1Objects.length = 0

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
    spawn: [-20, 12, 0],
    bounds,
    colliders,
    stations,
    getMapNodes,
    free,
    update,
    dispose,
  }
}
