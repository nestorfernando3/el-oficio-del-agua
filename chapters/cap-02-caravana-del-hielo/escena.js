// Escena 3D de la Época II — La caravana del hielo y el imán (Explanada Norte de la Feria).
// Código original bajo licencia GPL-3.0; arte y ambientación originales bajo CC BY-SA 4.0.

import * as T from 'three'

const { sin, cos, abs, atan2, hypot, min, max, PI } = Math

// Generador determinista (Mulberry32) para estrellas, luciérnagas y motas sin ruido aleatorio entre ejecuciones.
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
  if (!p) return [0, -24]
  if (Array.isArray(p)) return [p[0] || 0, p[1] ?? -24]
  return [p.x || 0, p.z ?? -24]
}

// Textura radial suave para halos de faroles y chispas crepusculares.
function createGlowTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 96
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.14, 'rgba(255,248,225,0.82)')
  g.addColorStop(0.36, 'rgba(255,220,165,0.34)')
  g.addColorStop(0.68, 'rgba(255,190,120,0.08)')
  g.addColorStop(1, 'rgba(255,190,120,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Carta celeste dorada en lienzo para la proyección luminosa de la Lupa Solar.
function createConstellationTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const c = cv.getContext('2d')
  c.clearRect(0, 0, 512, 512)
  const cx = 256
  const cy = 256

  // Resplandor radial central tenue
  const bg = c.createRadialGradient(cx, cy, 12, cx, cy, 248)
  bg.addColorStop(0, 'rgba(255, 224, 138, 0.34)')
  bg.addColorStop(0.45, 'rgba(240, 174, 68, 0.16)')
  bg.addColorStop(0.84, 'rgba(92, 164, 240, 0.08)')
  bg.addColorStop(1, 'rgba(27, 46, 82, 0)')
  c.fillStyle = bg
  c.fillRect(0, 0, 512, 512)

  // Círculos meridianos concéntricos
  c.strokeStyle = 'rgba(255, 214, 120, 0.72)'
  for (const [r, lw] of [
    [232, 3.0],
    [194, 1.5],
    [136, 2.0],
    [72, 1.4],
  ]) {
    c.lineWidth = lw
    c.beginPath()
    c.arc(cx, cy, r, 0, PI * 2)
    c.stroke()
  }

  // Marcas de grados en el aro exterior
  c.strokeStyle = 'rgba(255, 232, 168, 0.65)'
  c.lineWidth = 1.6
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * PI * 2
    const r0 = i % 3 === 0 ? 212 : 222
    c.beginPath()
    c.moveTo(cx + cos(a) * r0, cy + sin(a) * r0)
    c.lineTo(cx + cos(a) * 234, cy + sin(a) * 234)
    c.stroke()
  }

  // Tres constelaciones originales (La Garúa, La Brújula del Río, La Caracola Austral)
  const constellations = [
    [
      [142, 132],
      [194, 108],
      [252, 136],
      [284, 92],
      [340, 118],
    ],
    [
      [126, 294],
      [186, 272],
      [246, 314],
      [198, 366],
      [134, 344],
    ],
    [
      [320, 240],
      [372, 266],
      [392, 326],
      [344, 370],
      [294, 338],
      [320, 240],
    ],
  ]

  c.strokeStyle = 'rgba(255, 235, 166, 0.88)'
  c.lineWidth = 2.4
  for (const poly of constellations) {
    c.beginPath()
    poly.forEach(([x, y], idx) => (idx === 0 ? c.moveTo(x, y) : c.lineTo(x, y)))
    c.stroke()
    for (const [x, y] of poly) {
      const sg = c.createRadialGradient(x, y, 0, x, y, 13)
      sg.addColorStop(0, 'rgba(255,255,240,1)')
      sg.addColorStop(0.4, 'rgba(255,212,110,0.85)')
      sg.addColorStop(1, 'rgba(255,180,60,0)')
      c.fillStyle = sg
      c.beginPath()
      c.arc(x, y, 13, 0, PI * 2)
      c.fill()
    }
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function mountCap2Scene({
  scene,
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
  root.name = 'cap-02-caravana-del-hielo'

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

  // --- 2. Atmósfera crepuscular exclusiva de Época II (azafrán-cobre → índigo-cobalto) ---
  if (scene) {
    scene.background = new T.Color(0x1b2e52)
    scene.fog = new T.FogExp2(0x2c415c, 0.0068)
    scene.add(root)
  }
  if (sun) {
    sun.color.setHex(0xffa560)
    sun.intensity = 1.28
    sun.position.set(-44, 18, -36)
  }
  if (hemi) {
    hemi.color.setHex(0x6f94d4)
    hemi.groundColor.setHex(0xc47b47)
    hemi.intensity = 0.86
  }
  if (sky) {
    sky.visible = false
  }
  if (typeof post?.setMood === 'function') {
    post.setMood({ bloom: 0.42, threshold: 0.92, exposure: 1.04, vignette: 0.32, warmth: 0.14 })
  }

  // --- 3. Cúpula de cielo crepuscular + Luna creciente + Estrellas (fog: false) ---
  const skyUniforms = { uTime: { value: 0 } }
  const twilightDome = new T.Mesh(
    trackGeo(new T.SphereGeometry(156, 48, 28)),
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
            vec3 horizon = vec3(0.878, 0.482, 0.224);   // #e07b39 azafrán-cobre
            vec3 blush   = vec3(0.710, 0.335, 0.285);   // arrebol cálido crepuscular
            vec3 midSky  = vec3(0.215, 0.295, 0.480);   // transición azul pizarra
            vec3 zenith  = vec3(0.106, 0.180, 0.322);   // #1b2e52 índigo-cobalto
            vec3 below   = vec3(0.110, 0.155, 0.255);

            vec3 col;
            if (y >= 0.0) {
              float t1 = smoothstep(0.0, 0.14, y);
              float t2 = smoothstep(0.10, 0.36, y);
              float t3 = smoothstep(0.32, 0.78, y);
              col = mix(horizon, blush, t1);
              col = mix(col, midSky, t2);
              col = mix(col, zenith, t3);
            } else {
              col = mix(horizon * 0.76, below, smoothstep(0.0, 0.22, -y));
            }

            // Resplandor rasante hacia el poniente-norte (posición del sol cobrizo)
            vec3 sunDir = normalize(vec3(-44.0, 18.0, -36.0));
            float sunAmt = max(0.0, dot(vDir, sunDir));
            col += vec3(0.82, 0.38, 0.12) * pow(sunAmt, 5.5) * 0.46;
            col += vec3(1.05, 0.72, 0.36) * pow(sunAmt, 36.0) * 0.38;

            // Nubes crepusculares tenues con borde cobrizo
            float band = smoothstep(0.03, 0.16, y) * smoothstep(0.46, 0.14, y);
            float wisp = sin(vDir.x * 11.0 + uTime * 0.04) * cos(vDir.z * 9.0 - uTime * 0.03);
            wisp = smoothstep(0.22, 0.85, wisp * 0.5 + 0.5);
            col = mix(col, vec3(0.94, 0.56, 0.30), band * wisp * 0.18);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  )
  twilightDome.renderOrder = -20
  root.add(twilightDome)

  // Luna creciente dorada sobre el noreste de la feria
  const moonMesh = new T.Mesh(
    trackGeo(new T.PlaneGeometry(14, 14)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float dOuter = length(p);
            float dInner = length(p - vec2(0.18, 0.10));
            float crescent = smoothstep(0.42, 0.38, dOuter) * smoothstep(0.32, 0.37, dInner);
            float halo = exp(-dOuter * 2.8) * 0.28;
            vec3 col = vec3(1.0, 0.93, 0.76) * crescent + vec3(0.55, 0.74, 1.0) * halo;
            float alpha = clamp(crescent + halo, 0.0, 1.0);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    ),
  )
  moonMesh.position.set(34, 46, -124)
  moonMesh.lookAt(0, 6, -40)
  root.add(moonMesh)

  // Campo de estrellas crepusculares con centelleo determinista
  const rng = makeRng(20260321)
  const starCount = 260
  const starPos = new Float32Array(starCount * 3)
  const starSize = new Float32Array(starCount)
  const starPhase = new Float32Array(starCount)
  const starCol = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * PI * 2
    const elev = 0.16 + rng() * 0.82 // sobre el horizonte
    const phi = elev * (PI * 0.48)
    const rad = 146
    starPos[i * 3] = cos(phi) * cos(theta) * rad
    starPos[i * 3 + 1] = sin(phi) * rad
    starPos[i * 3 + 2] = cos(phi) * sin(theta) * rad - 24
    starSize[i] = 1.8 + rng() * 3.2
    starPhase[i] = rng() * PI * 2
    const warm = rng() < 0.55
    starCol[i * 3] = warm ? 1.0 : 0.76
    starCol[i * 3 + 1] = warm ? 0.91 : 0.88
    starCol[i * 3 + 2] = warm ? 0.72 : 1.0
  }
  const starGeo = trackGeo(new T.BufferGeometry())
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3))
  starGeo.setAttribute('aSize', new T.BufferAttribute(starSize, 1))
  starGeo.setAttribute('aPhase', new T.BufferAttribute(starPhase, 1))
  starGeo.setAttribute('color', new T.BufferAttribute(starCol, 3))
  const starUniforms = { uTime: { value: 0 } }
  const stars = new T.Points(
    starGeo,
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        vertexColors: true,
        blending: T.AdditiveBlending,
        uniforms: starUniforms,
        vertexShader: `
          attribute float aSize;
          attribute float aPhase;
          uniform float uTime;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vColor = color;
            vTwinkle = 0.55 + 0.45 * sin(uTime * 1.9 + aPhase);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * (165.0 / max(20.0, -mv.z)), 1.5, 6.5);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.08, d) * vTwinkle;
            if (a < 0.02) discard;
            gl_FragColor = vec4(vColor, a);
          }
        `,
      }),
    ),
  )
  stars.frustumCulled = false
  root.add(stars)

  // --- 4. Materiales compartidos propios de Cap. 2 (todos rastreados para dispose) ---
  const glowTex = trackTex(createGlowTexture())
  const constellationTex = trackTex(createConstellationTexture())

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

  const mCedar = trackMat(new T.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.78, metalness: 0.06 }))
  const mDarkWood = trackMat(new T.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.82, metalness: 0.08 }))
  const mStone = trackMat(new T.MeshStandardMaterial({ color: 0x9c8f7d, roughness: 0.88, metalness: 0.04 }))
  const mBlueStone = trackMat(new T.MeshStandardMaterial({ color: 0x4b5873, roughness: 0.82, metalness: 0.06 }))
  const mStuccoNavy = trackMat(new T.MeshStandardMaterial({ color: 0x2c3c5c, roughness: 0.84, metalness: 0.04 }))
  const mRoofClay = trackMat(new T.MeshStandardMaterial({ color: 0x7e3727, roughness: 0.8, metalness: 0.04 }))
  const mBrass = trackMat(new T.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.26, metalness: 0.86 }))
  const mCopper = trackMat(new T.MeshStandardMaterial({ color: 0xb86234, roughness: 0.3, metalness: 0.82 }))
  const mIron = trackMat(new T.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.42, metalness: 0.78 }))
  const mCreamCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0xf0dcb8, roughness: 0.9, metalness: 0.02, side: T.DoubleSide }),
  )
  const mCrimsonCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0xa63829, roughness: 0.88, metalness: 0.02, side: T.DoubleSide }),
  )
  const mIndigoCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0x243b6b, roughness: 0.88, metalness: 0.02, side: T.DoubleSide }),
  )
  const mOchreCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0xd98f2b, roughness: 0.86, metalness: 0.02, side: T.DoubleSide }),
  )
  const mLanternAmber = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0xff9a2e,
      emissiveIntensity: 1.8,
      roughness: 0.25,
      metalness: 0.05,
    }),
  )
  const mLanternTeal = trackMat(
    new T.MeshStandardMaterial({
      color: 0x9cf7ff,
      emissive: 0x2ad9e8,
      emissiveIntensity: 1.5,
      roughness: 0.22,
      metalness: 0.08,
    }),
  )
  const mIceBlock = trackMat(
    new T.MeshStandardMaterial({
      color: 0xbaf8ff,
      emissive: 0x26b7d4,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88,
    }),
  )
  const mGlassLens = trackMat(
    new T.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0xffd47a,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.18,
      transparent: true,
      opacity: 0.72,
    }),
  )

  const addHalo = (parent, x, y, z, hex, size, opacity = 0.62) => {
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

  // --- 5. Explanada Norte de la Feria (z ∈ [-68, -28], x ∈ [-34, 34]) + extensión hasta z = -74 ---
  const plazaDirtTex = cloneSurfaceTex('stony_dirt_path', 12, 9, true)
  const plazaDirtNrm = cloneSurfaceTex('stony_dirt_path_nrm', 12, 9, false)
  const plazaDirtRgh = cloneSurfaceTex('stony_dirt_path_rgh', 12, 9, false)

  const plazaMat = trackMat(
    new T.MeshStandardMaterial({
      color: plazaDirtTex ? 0xd9c7ad : 0x7b6a56,
      map: plazaDirtTex || null,
      normalMap: plazaDirtNrm || null,
      roughnessMap: plazaDirtRgh || null,
      roughness: 0.92,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
  // Superficie continua caminable desde z = -22 hasta z = -74 (ancho 72 m × largo 52 m)
  const plazaFloor = new T.Mesh(trackGeo(new T.PlaneGeometry(72, 52)), plazaMat)
  plazaFloor.rotation.x = -PI / 2
  plazaFloor.position.set(0, 0.016, -48)
  plazaFloor.receiveShadow = true
  root.add(plazaFloor)

  // Senderos radiales de piedra clara conectando el Arco de faroles con los 5 hitos
  const walkwayMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xb7a68d,
      map: cloneSurfaceTex('stony_dirt_path', 2, 10, true),
      roughness: 0.88,
      metalness: 0.04,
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
    mesh.position.set((x1 + x2) / 2, 0.024, (z1 + z2) / 2)
    mesh.receiveShadow = true
    root.add(mesh)
  }
  addWalkway(0, -24, 0, -65, 3.8) // Eje central Arco → Lupa Solar → Astrolabio
  addWalkway(0, -34, 16, -44, 2.8) // Hacia Carro de los Imanes
  addWalkway(0, -34, -15, -45, 2.8) // Hacia Carpa del Hielo
  addWalkway(15, -44, 22, -55, 2.6) // Carro de los Imanes → Pabellón del Alquimista
  addWalkway(0, -54, 21, -55, 2.4) // Lupa Solar → Pabellón del Alquimista

  // Bordillo perimetral de piedra labrada iluminado con faroles enmarcando la Explanada Norte
  const curbH = 0.18
  const curbGeoH = trackGeo(new T.BoxGeometry(1, curbH, 0.65))
  const curbGeoV = trackGeo(new T.BoxGeometry(0.65, curbH, 1))
  const addCurbH = (cx, cz, len) => {
    const m = new T.Mesh(curbGeoH, mStone)
    m.scale.set(len, 1, 1)
    m.position.set(cx, curbH / 2, cz)
    m.receiveShadow = true
    root.add(m)
  }
  const addCurbV = (cx, cz, len) => {
    const m = new T.Mesh(curbGeoV, mStone)
    m.scale.set(1, 1, len)
    m.position.set(cx, curbH / 2, cz)
    m.receiveShadow = true
    root.add(m)
  }
  addCurbH(0, -68.5, 68.6) // Borde norte
  addCurbH(-20.5, -28.0, 27.6) // Borde sur-oeste (deja acceso central abierto de 13.4 m)
  addCurbH(20.5, -28.0, 27.6) // Borde sur-este
  addCurbV(-34.0, -48.25, 41.0) // Borde oeste
  addCurbV(34.0, -48.25, 41.0) // Borde este

  // Postes de faroles cálidos bordeando el perímetro de la Explanada (fuera de toda ruta caminable)
  const postPoleGeo = trackGeo(new T.CylinderGeometry(0.06, 0.085, 3.1, 8))
  const postArmGeo = trackGeo(new T.BoxGeometry(0.55, 0.07, 0.07))
  const postCapGeo = trackGeo(new T.ConeGeometry(0.22, 0.22, 6))
  const postGlassGeo = trackGeo(new T.CylinderGeometry(0.12, 0.1, 0.28, 6))
  const perimeterLanternHalos = []
  const perimeterLanternCoords = [
    [-26, -28.4],
    [-12, -28.4],
    [12, -28.4],
    [26, -28.4],
    [-33.2, -38],
    [-33.2, -52],
    [-33.2, -65],
    [33.2, -38],
    [33.2, -52],
    [33.2, -65],
    [-16, -68],
    [16, -68],
  ]
  for (let i = 0; i < perimeterLanternCoords.length; i++) {
    const [lx, lz] = perimeterLanternCoords[i]
    const lp = new T.Group()
    lp.position.set(lx, 0, lz)
    lp.rotation.y = atan2(-lx, -48 - lz)
    const pole = new T.Mesh(postPoleGeo, mCedar)
    pole.position.y = 1.55
    const arm = new T.Mesh(postArmGeo, mIron)
    arm.position.set(0, 2.95, 0.24)
    const cap = new T.Mesh(postCapGeo, mIron)
    cap.position.set(0, 2.84, 0.46)
    const glass = new T.Mesh(postGlassGeo, i % 4 === 0 ? mLanternTeal : mLanternAmber)
    glass.position.set(0, 2.62, 0.46)
    lp.add(pole, arm, cap, glass)
    const h = addHalo(lp, 0, 2.62, 0.46, i % 4 === 0 ? 0x62ecff : 0xffb347, 2.2, 0.46)
    perimeterLanternHalos.push(h)
    root.add(lp)
  }

  // --- 6. Arco de faroles de la Feria en (0, -32) + halos + guirnaldas festivas ---
  const archGroup = new T.Group()
  archGroup.name = 'arco-faroles-feria'
  archGroup.position.set(0, 0, -32)
  root.add(archGroup)

  placePropSafe(archGroup, 'farol_caravana_arco', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const pillarGeo = trackGeo(new T.BoxGeometry(0.42, 4.35, 0.42))
    const plinthGeo = trackGeo(new T.BoxGeometry(0.76, 0.56, 0.76))
    for (const sx of [-4.4, 4.4]) {
      const plinth = new T.Mesh(plinthGeo, mStone)
      plinth.position.set(sx, 0.28, 0)
      const pillar = new T.Mesh(pillarGeo, mCedar)
      pillar.position.set(sx, 2.2, 0)
      const cap = new T.Mesh(trackGeo(new T.BoxGeometry(0.58, 0.16, 0.58)), mBrass)
      cap.position.set(sx, 4.42, 0)
      g.add(plinth, pillar, cap)
    }
    // Viga arqueada de madera tallada
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.82
      const y = 4.38 + (1 - (x / 4.5) ** 2) * 0.65
      const seg = new T.Mesh(trackGeo(new T.BoxGeometry(0.88, 0.24, 0.26)), mCedar)
      seg.position.set(x, y, 0)
      seg.rotation.z = -x * 0.065
      g.add(seg)
    }
    // Cresta metálica y 5 faroles colgantes de vidrio ámbar-turquesa
    const crest = new T.Mesh(trackGeo(new T.TorusGeometry(0.42, 0.045, 8, 24)), mBrass)
    crest.position.set(0, 5.26, 0)
    g.add(crest)
    const lanGeo = trackGeo(new T.CylinderGeometry(0.15, 0.11, 0.34, 6))
    const hatGeo = trackGeo(new T.ConeGeometry(0.24, 0.18, 6))
    for (let i = -2; i <= 2; i++) {
      const lx = i * 1.65
      const ly = 4.05 + (1 - (lx / 4.5) ** 2) * 0.55
      const cord = new T.Mesh(trackGeo(new T.CylinderGeometry(0.015, 0.015, 0.42, 6)), mIron)
      cord.position.set(lx, ly + 0.22, 0)
      const hat = new T.Mesh(hatGeo, mIron)
      hat.position.set(lx, ly + 0.02, 0)
      const bulb = new T.Mesh(lanGeo, i % 2 === 0 ? mLanternAmber : mLanternTeal)
      bulb.position.set(lx, ly - 0.18, 0)
      g.add(cord, hat, bulb)
    }
    return g
  })

  const archHalos = []
  const archLanternOffsets = [
    [-3.3, 4.18, 0xffb347],
    [-1.65, 4.46, 0x62f0ff],
    [0, 4.62, 0xffc65c],
    [1.65, 4.46, 0x62f0ff],
    [3.3, 4.18, 0xffb347],
  ]
  for (const [lx, ly, hex] of archLanternOffsets) {
    archHalos.push(addHalo(archGroup, lx, ly, 0, hex, 2.55, 0.58))
  }
  const archLight = new T.PointLight(0xffad52, 2.2, 20, 1.55)
  archLight.position.set(0, 4.25, 0.6)
  archGroup.add(archLight)

  // Guirnaldas festivas de banderines desde los pilares del arco hacia ambos lados de la feria
  const buntingGroup = new T.Group()
  root.add(buntingGroup)
  const flagGeo = trackGeo(new T.ConeGeometry(0.18, 0.38, 3))
  flagGeo.rotateX(PI)
  const flagMats = [mOchreCloth, mCrimsonCloth, mIndigoCloth, mCreamCloth, mLanternTeal]
  const buntingFlags = []
  const addBuntingString = (x1, y1, z1, x2, y2, z2, count = 13) => {
    const pts = []
    for (let i = 0; i <= 16; i++) {
      const u = i / 16
      const sag = sin(u * PI) * 0.72
      pts.push(new T.Vector3(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u - sag, z1 + (z2 - z1) * u))
    }
    const curve = new T.CatmullRomCurve3(pts)
    const rope = new T.Mesh(trackGeo(new T.TubeGeometry(curve, 18, 0.018, 5, false)), mDarkWood)
    buntingGroup.add(rope)
    for (let i = 1; i < count; i++) {
      const u = i / count
      const pt = curve.getPoint(u)
      const fl = new T.Mesh(flagGeo, flagMats[i % flagMats.length])
      fl.position.set(pt.x, pt.y - 0.19, pt.z)
      fl.rotation.y = atan2(x2 - x1, z2 - z1)
      buntingGroup.add(fl)
      buntingFlags.push({ mesh: fl, phase: i * 0.63 + x1 * 0.15 })
    }
  }
  // Cuerdas laterales de banderines a buena altura (y >= 3.2 m, nunca interfieren con cámara ni jugador)
  addBuntingString(-4.4, 4.15, -32, -12.0, 3.65, -37.2, 12)
  addBuntingString(4.4, 4.15, -32, 12.0, 3.65, -37.2, 12)
  addBuntingString(-12.0, 3.65, -37.2, -16.5, 4.05, -43.5, 10)
  addBuntingString(12.0, 3.65, -37.2, 16.5, 3.55, -42.0, 10)
  // Postes ligeros de soporte en (±12, -37.2) fuera de las rutas
  for (const sx of [-12.0, 12.0]) {
    const pMesh = new T.Mesh(trackGeo(new T.CylinderGeometry(0.055, 0.075, 3.75, 8)), mCedar)
    pMesh.position.set(sx, 1.875, -37.2)
    buntingGroup.add(pMesh)
  }

  // --- 7. Estación 1 · Carro de los Imanes en (16, -44), rot -0.45 rad ---
  const magnetGroup = new T.Group()
  magnetGroup.name = 'estacion-imanes'
  magnetGroup.position.set(16, 0, -44)
  magnetGroup.rotation.y = -0.45
  root.add(magnetGroup)

  placePropSafe(magnetGroup, 'imanes_lingotes_carro', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const bed = new T.Mesh(trackGeo(new T.BoxGeometry(3.0, 0.24, 1.72)), mCedar)
    bed.position.y = 0.78
    const railF = new T.Mesh(trackGeo(new T.BoxGeometry(3.0, 0.36, 0.1)), mDarkWood)
    railF.position.set(0, 1.05, 0.81)
    const railB = railF.clone()
    railB.position.z = -0.81
    g.add(bed, railF, railB)
    // 4 ruedas radiales
    const wheelGeo = trackGeo(new T.TorusGeometry(0.42, 0.06, 8, 18))
    for (const wx of [-1.02, 1.02]) {
      for (const wz of [-0.9, 0.9]) {
        const w = new T.Mesh(wheelGeo, mDarkWood)
        w.position.set(wx, 0.44, wz)
        const hub = new T.Mesh(trackGeo(new T.CylinderGeometry(0.09, 0.09, 0.14, 10)), mIron)
        hub.rotation.x = PI / 2
        hub.position.set(wx, 0.44, wz)
        g.add(w, hub)
      }
    }
    // Dos grandes imanes de herradura en hierro pavonado + bobinas de cobre
    const horseshoeGeo = trackGeo(new T.TorusGeometry(0.36, 0.09, 10, 20, PI))
    for (const mx of [-0.62, 0.56]) {
      const mag = new T.Mesh(horseshoeGeo, mIron)
      mag.position.set(mx, 1.24, 0)
      const tipL = new T.Mesh(trackGeo(new T.BoxGeometry(0.18, 0.34, 0.18)), mCrimsonCloth)
      tipL.position.set(mx - 0.36, 1.08, 0)
      const tipR = new T.Mesh(trackGeo(new T.BoxGeometry(0.18, 0.34, 0.18)), mBrass)
      tipR.position.set(mx + 0.36, 1.08, 0)
      g.add(mag, tipL, tipR)
    }
    const coil = new T.Mesh(trackGeo(new T.CylinderGeometry(0.22, 0.22, 0.5, 14)), mCopper)
    coil.position.set(0, 1.15, -0.35)
    g.add(coil)
    return g
  })

  // Aro metálico reluciente alrededor del carro + farol cálido de feria
  const magnetRingUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const magnetGlintRing = new T.Mesh(
    trackGeo(new T.RingGeometry(2.15, 2.75, 48)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: magnetRingUniforms,
        vertexShader: `varying vec2 vUv; varying vec3 vPos; void main() { vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uSolved;
          varying vec3 vPos;
          void main() {
            float r = length(vPos.xy);
            float a = atan(vPos.y, vPos.x);
            float band = smoothstep(2.15, 2.38, r) * smoothstep(2.75, 2.48, r);
            float glint = 0.55 + 0.45 * sin(a * 6.0 - uTime * (1.8 + uSolved * 2.2));
            vec3 baseCol = mix(vec3(0.95, 0.72, 0.32), vec3(0.45, 0.80, 1.0), 0.35 + 0.35 * sin(a * 3.0 + uTime));
            float alpha = band * glint * (0.28 + uSolved * 0.46);
            gl_FragColor = vec4(baseCol, alpha);
          }
        `,
      }),
    ),
  )
  magnetGlintRing.rotation.x = -PI / 2
  magnetGlintRing.position.y = 0.042
  magnetGroup.add(magnetGlintRing)

  const magnetLight = new T.PointLight(0xffb554, 1.45, 13, 1.6)
  magnetLight.position.set(-1.3, 2.2, 1.2)
  magnetGroup.add(magnetLight)
  addHalo(magnetGroup, -1.3, 2.1, 1.1, 0xffbd59, 1.65, 0.42)

  // Payoff 3D #1 (cap2_iman resuelto): 5 reliquias férricas orbitando + arcos magnéticos azul-oro
  const magnetPayoff = new T.Group()
  magnetPayoff.visible = false
  magnetGroup.add(magnetPayoff)

  const relicMeshes = []
  const relicConfigs = [
    // 0: Llave de bronce
    () => {
      const g = new T.Group()
      const bow = new T.Mesh(trackGeo(new T.TorusGeometry(0.11, 0.025, 8, 16)), mBrass)
      bow.position.x = -0.14
      const shaft = new T.Mesh(trackGeo(new T.CylinderGeometry(0.02, 0.02, 0.32, 8)), mBrass)
      shaft.rotation.z = PI / 2
      shaft.position.x = 0.05
      const bit = new T.Mesh(trackGeo(new T.BoxGeometry(0.07, 0.08, 0.025)), mBrass)
      bit.position.set(0.16, -0.04, 0)
      g.add(bow, shaft, bit)
      return g
    },
    // 1: Clavo de astillero
    () => {
      const g = new T.Group()
      const body = new T.Mesh(trackGeo(new T.CylinderGeometry(0.032, 0.01, 0.38, 6)), mIron)
      const head = new T.Mesh(trackGeo(new T.BoxGeometry(0.11, 0.04, 0.11)), mIron)
      head.position.y = 0.19
      g.add(body, head)
      return g
    },
    // 2: Aguja de marear
    () => {
      const g = new T.Group()
      const n1 = new T.Mesh(trackGeo(new T.ConeGeometry(0.045, 0.22, 4)), mCopper)
      n1.position.y = 0.11
      const n2 = new T.Mesh(trackGeo(new T.ConeGeometry(0.045, 0.22, 4)), mBrass)
      n2.rotation.x = PI
      n2.position.y = -0.11
      g.add(n1, n2)
      return g
    },
    // 3: Dedal de latón
    () => {
      const g = new T.Group()
      const cup = new T.Mesh(trackGeo(new T.CylinderGeometry(0.07, 0.095, 0.17, 12)), mBrass)
      g.add(cup)
      return g
    },
    // 4: Moneda antigua dorada
    () => {
      const g = new T.Group()
      const coin = new T.Mesh(trackGeo(new T.CylinderGeometry(0.13, 0.13, 0.028, 18)), mBrass)
      coin.rotation.x = PI / 2
      g.add(coin)
      return g
    },
  ]
  for (let i = 0; i < relicConfigs.length; i++) {
    const relic = relicConfigs[i]()
    addHalo(relic, 0, 0, 0, i % 2 === 0 ? 0xffd266 : 0x6cd8ff, 0.72, 0.58)
    magnetPayoff.add(relic)
    relicMeshes.push({
      mesh: relic,
      angle: (i / 5) * PI * 2,
      rx: 1.05 + (i % 2) * 0.34,
      rz: 0.72 + ((i + 1) % 2) * 0.28,
      baseY: 1.85 + (i % 3) * 0.24,
      speed: 1.15 + i * 0.14,
    })
  }

  const magArcUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const magArcMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: magArcUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float pulse = 0.45 + 0.55 * sin(vUv.x * 18.84 - uTime * 5.2);
          vec3 col = mix(vec3(0.32, 0.78, 1.0), vec3(1.0, 0.84, 0.38), 0.5 + 0.5 * sin(vUv.x * 9.42 + uTime * 2.6));
          float endFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          gl_FragColor = vec4(col, pulse * endFade * uAlpha * 0.82);
        }
      `,
    }),
  )
  const magArcs = []
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI
    const r = 1.15 + i * 0.22
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(-cos(a) * 0.78, 1.35, -sin(a) * 0.52),
      new T.Vector3(-cos(a) * r * 0.55, 2.35 + i * 0.18, -sin(a) * r * 0.45),
      new T.Vector3(cos(a) * r * 0.55, 2.45 + i * 0.18, sin(a) * r * 0.45),
      new T.Vector3(cos(a) * 0.78, 1.35, sin(a) * 0.52),
    ])
    const arc = new T.Mesh(trackGeo(new T.TubeGeometry(curve, 26, 0.026, 6, false)), magArcMat)
    magnetPayoff.add(arc)
    magArcs.push(arc)
  }

  // --- 8. Estación 2 · Pedestal de la Lupa Solar en (0, -54), rot 0 ---
  const lupaGroup = new T.Group()
  lupaGroup.name = 'estacion-lupa-solar'
  lupaGroup.position.set(0, 0, -54)
  root.add(lupaGroup)

  // Medallón de piedra labrada bajo la lupa
  const lupaDais = new T.Mesh(trackGeo(new T.CylinderGeometry(2.15, 2.32, 0.12, 16)), mStone)
  lupaDais.position.y = 0.06
  lupaDais.receiveShadow = true
  lupaGroup.add(lupaDais)

  placePropSafe(lupaGroup, 'lupa_solar_pedestal', 0, 0.1, 0, 1, 0, () => {
    const g = new T.Group()
    const col = new T.Mesh(trackGeo(new T.CylinderGeometry(0.45, 0.62, 0.96, 8)), mStone)
    col.position.y = 0.48
    const table = new T.Mesh(trackGeo(new T.CylinderGeometry(0.95, 0.88, 0.14, 12)), mCedar)
    table.position.y = 1.02
    const mapSheet = new T.Mesh(trackGeo(new T.BoxGeometry(1.18, 0.02, 0.88)), mCreamCloth)
    mapSheet.position.y = 1.11
    // Bastidor articulado de bronce y gran lente solar cristalina
    const armL = new T.Mesh(trackGeo(new T.CylinderGeometry(0.035, 0.04, 1.25, 8)), mBrass)
    armL.position.set(-0.72, 1.62, 0)
    const armR = armL.clone()
    armR.position.x = 0.72
    const rim = new T.Mesh(trackGeo(new T.TorusGeometry(0.62, 0.055, 10, 28)), mBrass)
    rim.position.set(0, 2.15, 0)
    rim.rotation.x = 0.46
    const lens = new T.Mesh(trackGeo(new T.CylinderGeometry(0.59, 0.59, 0.06, 24)), mGlassLens)
    lens.position.set(0, 2.15, 0)
    lens.rotation.x = 0.46
    g.add(col, table, mapSheet, armL, armR, rim, lens)
    return g
  })

  // Haz focal dorado siempre presente descendiendo desde la lente hacia la mesa cartográfica
  const lupaBeamUniforms = { uTime: { value: 0 }, uIntensity: { value: 0.42 } }
  const lupaFocalBeam = new T.Mesh(
    trackGeo(new T.CylinderGeometry(0.48, 0.09, 1.28, 22, 1, true)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: lupaBeamUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uIntensity;
          varying vec2 vUv;
          void main() {
            float shimmer = 0.75 + 0.25 * sin(uTime * 3.1 + vUv.y * 14.0);
            float fade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
            vec3 col = mix(vec3(1.0, 0.92, 0.62), vec3(1.0, 0.68, 0.24), vUv.y);
            gl_FragColor = vec4(col, fade * shimmer * uIntensity);
          }
        `,
      }),
    ),
  )
  lupaFocalBeam.position.set(0, 1.72, 0.08)
  lupaGroup.add(lupaFocalBeam)
  const lupaSpotHalo = addHalo(lupaGroup, 0, 1.24, 0.08, 0xffd56e, 1.35, 0.56)

  // Payoff 3D #2 (cap2_lupa resuelto): proyección giratoria de constelación dorada en suelo y aire
  const lupaPayoff = new T.Group()
  lupaPayoff.visible = false
  lupaGroup.add(lupaPayoff)

  const constellationFloorMat = trackMat(
    new T.MeshBasicMaterial({
      map: constellationTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  const constellationFloor = new T.Mesh(trackGeo(new T.PlaneGeometry(8.2, 8.2)), constellationFloorMat)
  constellationFloor.rotation.x = -PI / 2
  constellationFloor.position.y = 0.048
  lupaPayoff.add(constellationFloor)

  const skyConstellation = new T.Group()
  skyConstellation.position.y = 3.15
  lupaPayoff.add(skyConstellation)

  const airDiscMat = trackMat(
    new T.MeshBasicMaterial({
      map: constellationTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  )
  const airConstellationDisc = new T.Mesh(trackGeo(new T.PlaneGeometry(4.6, 4.6)), airDiscMat)
  airConstellationDisc.rotation.x = -PI / 2
  skyConstellation.add(airConstellationDisc)

  // Estrellas 3D doradas y filamentos celestes levitando sobre la lupa
  const airStarMat = trackMat(
    new T.MeshBasicMaterial({ color: 0xffe48c, transparent: true, opacity: 0.92 }),
  )
  const airStarGeo = trackGeo(new T.OctahedronGeometry(0.085, 0))
  const airStarPts = [
    [-1.4, 0.25, -0.9],
    [-0.5, 0.65, -1.2],
    [0.45, 0.4, -0.75],
    [1.35, 0.85, -0.3],
    [0.95, 0.3, 0.95],
    [-0.15, 0.72, 1.15],
    [-1.25, 0.45, 0.65],
  ]
  const lineVerts = []
  for (let i = 0; i < airStarPts.length; i++) {
    const [sx, sy, sz] = airStarPts[i]
    const st = new T.Mesh(airStarGeo, airStarMat)
    st.position.set(sx, sy, sz)
    skyConstellation.add(st)
    const next = airStarPts[(i + 1) % airStarPts.length]
    lineVerts.push(sx, sy, sz, next[0], next[1], next[2])
  }
  const constLineGeo = trackGeo(new T.BufferGeometry())
  constLineGeo.setAttribute('position', new T.Float32BufferAttribute(lineVerts, 3))
  const constLineMat = trackMat(
    new T.LineBasicMaterial({
      color: 0xffd778,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
    }),
  )
  skyConstellation.add(new T.LineSegments(constLineGeo, constLineMat))

  // --- 9. Estación 3 · Carpa del Hielo + Cofre de Hielo en (-16, -46), rot +0.40 rad ---
  const tentGroup = new T.Group()
  tentGroup.name = 'estacion-carpa-hielo'
  tentGroup.position.set(-16, 0, -46)
  tentGroup.rotation.y = 0.4
  root.add(tentGroup)

  placePropSafe(tentGroup, 'carpa_caravana_feria', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    // Mástiles de cedro en esquinas y cumbrera
    const poleGeo = trackGeo(new T.CylinderGeometry(0.08, 0.095, 3.05, 8))
    for (const px of [-3.15, 3.15]) {
      for (const pz of [-2.25, 2.25]) {
        const pMesh = new T.Mesh(poleGeo, mCedar)
        pMesh.position.set(px, 1.52, pz)
        g.add(pMesh)
      }
    }
    const centerPole = new T.Mesh(trackGeo(new T.CylinderGeometry(0.09, 0.11, 4.55, 8)), mCedar)
    centerPole.position.set(0, 2.27, -0.5)
    g.add(centerPole)
    // Techo a cuatro aguas a rayas ocre-carmín e índigo
    const stripeCount = 8
    for (let i = 0; i < stripeCount; i++) {
      const a0 = (i / stripeCount) * PI * 2
      const a1 = ((i + 1) / stripeCount) * PI * 2
      const rX = 3.55
      const rZ = 2.65
      const verts = new Float32Array([
        0,
        4.48,
        0,
        cos(a0) * rX,
        2.88,
        sin(a0) * rZ,
        cos(a1) * rX,
        2.88,
        sin(a1) * rZ,
      ])
      const sg = trackGeo(new T.BufferGeometry())
      sg.setAttribute('position', new T.BufferAttribute(verts, 3))
      sg.computeVertexNormals()
      const mat = i % 3 === 0 ? mCrimsonCloth : i % 3 === 1 ? mOchreCloth : mIndigoCloth
      g.add(new T.Mesh(sg, mat))
    }
    // Paredes traseras y laterales (frente +Z completamente abierto hacia (-13, -43))
    const backWall = new T.Mesh(trackGeo(new T.PlaneGeometry(6.3, 2.9)), mIndigoCloth)
    backWall.position.set(0, 1.45, -2.25)
    const leftWall = new T.Mesh(trackGeo(new T.PlaneGeometry(4.5, 2.9)), mCrimsonCloth)
    leftWall.rotation.y = PI / 2
    leftWall.position.set(-3.15, 1.45, 0)
    const rightWall = new T.Mesh(trackGeo(new T.PlaneGeometry(4.5, 2.9)), mOchreCloth)
    rightWall.rotation.y = -PI / 2
    rightWall.position.set(3.15, 1.45, 0)
    // Cortinajes frontales recogidos a los lados
    for (const sx of [-2.45, 2.45]) {
      const drape = new T.Mesh(trackGeo(new T.BoxGeometry(1.3, 2.85, 0.14)), mCrimsonCloth)
      drape.position.set(sx, 1.42, 2.22)
      g.add(drape)
    }
    // Faldón festoneado y banderín superior
    const valance = new T.Mesh(trackGeo(new T.BoxGeometry(6.6, 0.34, 0.08)), mOchreCloth)
    valance.position.set(0, 2.84, 2.35)
    const finial = new T.Mesh(trackGeo(new T.ConeGeometry(0.18, 0.52, 6)), mBrass)
    finial.position.set(0, 4.72, 0)
    g.add(backWall, leftWall, rightWall, valance, finial)
    return g
  })

  // Cofre de hielo cristalino al interior de la carpa, orientado hacia el frente abierto
  placePropSafe(tentGroup, 'cofre_hielo_cristal', 0, 0, -0.35, 1, 0, () => {
    const g = new T.Group()
    const stand = new T.Mesh(trackGeo(new T.BoxGeometry(2.15, 0.62, 1.38)), mDarkWood)
    stand.position.y = 0.31
    const rim = new T.Mesh(trackGeo(new T.BoxGeometry(2.22, 0.12, 1.44)), mIron)
    rim.position.y = 0.64
    // Tapa abierta hacia atrás
    const lid = new T.Mesh(trackGeo(new T.BoxGeometry(2.15, 0.1, 1.15)), mCedar)
    lid.position.set(0, 1.12, -0.78)
    lid.rotation.x = -1.22
    // Monolito facetado de hielo turquesa-cristal emisivo
    const ice = new T.Mesh(trackGeo(new T.DodecahedronGeometry(0.72, 0)), mIceBlock)
    ice.scale.set(1.22, 0.96, 0.78)
    ice.position.set(0, 1.14, 0.04)
    g.add(stand, rim, lid, ice)
    return g
  })

  // Luz puntual turquesa fría + anillo de niebla helada alrededor del cofre
  const iceLight = new T.PointLight(0x4beeff, 2.25, 17, 1.5)
  iceLight.position.set(0, 1.85, 0.15)
  tentGroup.add(iceLight)
  const iceHalo = addHalo(tentGroup, 0, 1.35, -0.15, 0x70f8ff, 3.1, 0.52)

  const frostRingUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const frostMistRing = new T.Mesh(
    trackGeo(new T.PlaneGeometry(7.6, 6.4)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: frostRingUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uSolved;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            float a = atan(p.y, p.x);
            float ring = smoothstep(1.0, 0.25, r) * (0.45 + 0.55 * sin(r * 9.0 - uTime * 1.4));
            float swirl = 0.5 + 0.5 * sin(a * 4.0 + uTime * 1.1 + r * 5.0);
            vec3 col = mix(vec3(0.32, 0.92, 1.0), vec3(0.86, 0.99, 1.0), swirl);
            float alpha = ring * (0.22 + swirl * 0.16) * (1.0 + uSolved * 0.75);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    ),
  )
  frostMistRing.rotation.x = -PI / 2
  frostMistRing.position.set(0, 0.046, 0.15)
  tentGroup.add(frostMistRing)

  // Payoff 3D #3 (cap2_hielo resuelto): cáusticas prismáticas turquesa-oro + chispas de escarcha ascendentes
  const hieloPayoff = new T.Group()
  hieloPayoff.visible = false
  tentGroup.add(hieloPayoff)

  const causticUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const causticMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: causticUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float w1 = sin(p.x * 11.0 + uTime * 2.1) * cos(p.y * 10.0 - uTime * 1.7);
          float w2 = sin((p.x + p.y) * 9.5 - uTime * 2.6);
          float caustic = pow(clamp(0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4), 0.0, 1.0), 3.0);
          float radial = smoothstep(1.05, 0.12, r);
          vec3 col = mix(vec3(0.26, 0.96, 1.0), vec3(1.0, 0.86, 0.48), clamp(w2 * 0.5 + 0.5, 0.0, 1.0));
          gl_FragColor = vec4(col, caustic * radial * uAlpha * 0.78);
        }
      `,
    }),
  )
  const causticFloor = new T.Mesh(trackGeo(new T.PlaneGeometry(7.2, 5.6)), causticMat)
  causticFloor.rotation.x = -PI / 2
  causticFloor.position.set(0, 0.056, 0.05)
  hieloPayoff.add(causticFloor)

  const causticCanopy = new T.Mesh(trackGeo(new T.CylinderGeometry(2.6, 3.2, 2.4, 24, 1, true)), causticMat)
  causticCanopy.position.set(0, 1.55, -0.1)
  hieloPayoff.add(causticCanopy)

  const frostSparkCount = 28
  const frostSparkGeo = trackGeo(new T.OctahedronGeometry(0.065, 0))
  const frostSparkMat = trackMat(
    new T.MeshBasicMaterial({ color: 0xa6fcff, transparent: true, opacity: 0.9 }),
  )
  const frostSparks = new T.InstancedMesh(frostSparkGeo, frostSparkMat, frostSparkCount)
  frostSparks.frustumCulled = false
  hieloPayoff.add(frostSparks)
  const frostSparkSeeds = Array.from({ length: frostSparkCount }, (_, i) => ({
    angle: (i / frostSparkCount) * PI * 2 + rng() * 0.4,
    radius: 0.45 + rng() * 2.15,
    speed: 0.34 + rng() * 0.32,
    phase: rng(),
  }))

  // --- 10. Encanto · Pabellón del Alquimista + taller_alquimista_mesa en (24, -58), rot -0.60 rad ---
  const alchemistGroup = new T.Group()
  alchemistGroup.name = 'encanto-pabellon-alquimista'
  alchemistGroup.position.set(24, 0, -58)
  alchemistGroup.rotation.y = -0.6
  root.add(alchemistGroup)

  // Cuerpo arquitectónico del Pabellón del Alquimista (6.0 × 4.6 m, puerta frontal hacia +Z local)
  const pavWalls = new T.Mesh(trackGeo(new T.BoxGeometry(5.8, 3.5, 4.4)), mStuccoNavy)
  pavWalls.position.y = 1.75
  pavWalls.receiveShadow = true
  alchemistGroup.add(pavWalls)

  // Zócalo de piedra y esquinas labradas
  const pavBase = new T.Mesh(trackGeo(new T.BoxGeometry(6.1, 0.52, 4.7)), mBlueStone)
  pavBase.position.y = 0.26
  const pavCornice = new T.Mesh(trackGeo(new T.BoxGeometry(6.16, 0.22, 4.76)), mStone)
  pavCornice.position.y = 3.55
  const pavRoof = new T.Mesh(trackGeo(new T.ConeGeometry(4.45, 1.95, 4)), mRoofClay)
  pavRoof.rotation.y = PI / 4
  pavRoof.position.y = 4.55
  const pavFinial = new T.Mesh(trackGeo(new T.TorusGeometry(0.32, 0.045, 8, 18)), mBrass)
  pavFinial.position.y = 5.76
  alchemistGroup.add(pavBase, pavCornice, pavRoof, pavFinial)

  // Arco de piedra y puerta encantada luminosa cobalto-oro en el frente (+Z = 2.22)
  const portalFrameL = new T.Mesh(trackGeo(new T.BoxGeometry(0.38, 2.85, 0.42)), mStone)
  portalFrameL.position.set(-1.05, 1.42, 2.24)
  const portalFrameR = portalFrameL.clone()
  portalFrameR.position.x = 1.05
  const portalArch = new T.Mesh(trackGeo(new T.TorusGeometry(1.05, 0.2, 8, 18, PI)), mStone)
  portalArch.position.set(0, 2.68, 2.24)
  const portalTrim = new T.Mesh(trackGeo(new T.TorusGeometry(0.92, 0.045, 8, 24, PI)), mBrass)
  portalTrim.position.set(0, 2.68, 2.38)
  alchemistGroup.add(portalFrameL, portalFrameR, portalArch, portalTrim)

  const portalUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const portalDoor = new T.Mesh(
    trackGeo(new T.PlaneGeometry(1.76, 2.88)),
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
            float swirl = sin(r * 10.0 - uTime * 2.4 + a * 3.0) * 0.5 + 0.5;
            float ring = smoothstep(0.18, 0.0, abs(r - (0.58 + 0.08 * sin(uTime * 1.5))));
            vec3 cobalt = vec3(0.11, 0.30, 0.84);
            vec3 cyan   = vec3(0.38, 0.84, 1.0);
            vec3 gold   = vec3(1.0, 0.80, 0.32);
            vec3 col = mix(cobalt, cyan, swirl * 0.65);
            col = mix(col, gold, clamp(ring * 0.85 + smoothstep(0.45, 0.0, r) * (0.45 + uSolved * 0.35), 0.0, 1.0));
            float edge = smoothstep(1.0, 0.78, abs(vUv.x * 2.0 - 1.0)) * smoothstep(1.0, 0.82, vUv.y);
            gl_FragColor = vec4(col, 0.88 * edge + 0.12);
          }
        `,
      }),
    ),
  )
  portalDoor.position.set(0, 1.54, 2.26)
  alchemistGroup.add(portalDoor)

  const portalLight = new T.PointLight(0x5c9eff, 2.0, 14, 1.6)
  portalLight.position.set(0, 2.1, 3.0)
  alchemistGroup.add(portalLight)
  const portalHalo = addHalo(alchemistGroup, 0, 1.85, 2.55, 0x6ea8ff, 3.2, 0.48)
  addHalo(alchemistGroup, -1.25, 2.65, 2.45, 0xffc659, 1.45, 0.55)
  addHalo(alchemistGroup, 1.25, 2.65, 2.45, 0xffc659, 1.45, 0.55)

  // Mesa de alquimia exterior junto al pórtico del Pabellón (taller_alquimista_mesa)
  placePropSafe(alchemistGroup, 'taller_alquimista_mesa', -2.25, 0, 2.75, 0.92, 0.18, () => {
    const g = new T.Group()
    const top = new T.Mesh(trackGeo(new T.BoxGeometry(2.3, 0.12, 0.95)), mCedar)
    top.position.y = 0.88
    for (const lx of [-1.0, 1.0]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new T.Mesh(trackGeo(new T.BoxGeometry(0.1, 0.86, 0.1)), mDarkWood)
        leg.position.set(lx, 0.43, lz)
        g.add(leg)
      }
    }
    const alembic = new T.Mesh(trackGeo(new T.SphereGeometry(0.24, 12, 10)), mCopper)
    alembic.position.set(-0.55, 1.16, 0)
    const neck = new T.Mesh(trackGeo(new T.CylinderGeometry(0.04, 0.08, 0.48, 8)), mCopper)
    neck.position.set(-0.42, 1.48, 0)
    neck.rotation.z = -0.55
    const flask = new T.Mesh(trackGeo(new T.SphereGeometry(0.16, 10, 8)), mLanternTeal)
    flask.position.set(0.32, 1.1, 0.1)
    const folio = new T.Mesh(trackGeo(new T.BoxGeometry(0.46, 0.04, 0.34)), mCreamCloth)
    folio.position.set(0.75, 0.96, 0.14)
    g.add(top, alembic, neck, flask, folio)
    return g
  })

  // --- 11. Hito de Cierre · Astrolabio de la Explanada en (0, -65), rot 0 ---
  const astroGroup = new T.Group()
  astroGroup.name = 'hito-astrolabio-explanada'
  astroGroup.position.set(0, 0, -65)
  root.add(astroGroup)

  // Grada octogonal de piedra tallada coronando el extremo norte
  const daisLower = new T.Mesh(trackGeo(new T.CylinderGeometry(2.65, 2.85, 0.14, 8)), mBlueStone)
  daisLower.position.y = 0.07
  daisLower.receiveShadow = true
  const daisUpper = new T.Mesh(trackGeo(new T.CylinderGeometry(1.95, 2.15, 0.14, 8)), mStone)
  daisUpper.position.y = 0.21
  daisUpper.receiveShadow = true
  astroGroup.add(daisLower, daisUpper)

  placePropSafe(astroGroup, 'astrolabio_esfera_armilar', 0, 0.26, 0, 1, 0, () => {
    const g = new T.Group()
    const ped = new T.Mesh(trackGeo(new T.CylinderGeometry(0.54, 0.72, 1.15, 8)), mStone)
    ped.position.y = 0.58
    const collar = new T.Mesh(trackGeo(new T.CylinderGeometry(0.68, 0.62, 0.14, 12)), mBrass)
    collar.position.y = 1.2
    const cradle = new T.Mesh(trackGeo(new T.TorusGeometry(0.95, 0.055, 8, 24, PI)), mBrass)
    cradle.rotation.z = PI
    cradle.position.y = 2.15
    g.add(ped, collar, cradle)
    return g
  })

  // Anillos armilares concéntricos animados + núcleo celeste (siempre vivos; se aceleran al resolver el Encanto)
  const astroRingsPivot = new T.Group()
  astroRingsPivot.position.set(0, 2.42, 0)
  astroGroup.add(astroRingsPivot)

  const ringOuter = new T.Mesh(trackGeo(new T.TorusGeometry(1.06, 0.048, 10, 36)), mBrass)
  const ringMid = new T.Mesh(trackGeo(new T.TorusGeometry(0.84, 0.042, 10, 32)), mBrass)
  ringMid.rotation.x = PI / 3
  const ringInner = new T.Mesh(trackGeo(new T.TorusGeometry(0.62, 0.036, 10, 28)), mCopper)
  ringInner.rotation.y = PI / 4
  const astroCoreMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xfff0be,
      emissive: 0xffb938,
      emissiveIntensity: 1.1,
      roughness: 0.18,
      metalness: 0.25,
    }),
  )
  const astroCore = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.22, 1)), astroCoreMat)
  astroRingsPivot.add(ringOuter, ringMid, ringInner, astroCore)

  const astroLight = new T.PointLight(0xffd068, 1.4, 24, 1.4)
  astroLight.position.set(0, 2.6, 0)
  astroGroup.add(astroLight)
  const astroCoreHalo = addHalo(astroGroup, 0, 2.42, 0, 0xffd870, 2.2, 0.42)

  // Payoff 3D #4 (encantoSolved): rayo celeste vertical hacia el firmamento crepuscular
  const celestialRayUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const celestialRayMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: celestialRayUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float bands = 0.65 + 0.35 * sin(vUv.y * 28.0 - uTime * 3.8 + vUv.x * 12.56);
          float vert = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          vec3 col = mix(vec3(1.0, 0.85, 0.44), vec3(0.52, 0.86, 1.0), vUv.y * 0.72);
          gl_FragColor = vec4(col, bands * vert * uAlpha * 0.62);
        }
      `,
    }),
  )
  const celestialRay = new T.Mesh(trackGeo(new T.CylinderGeometry(0.55, 1.38, 38, 24, 1, true)), celestialRayMat)
  celestialRay.position.set(0, 20.8, 0)
  celestialRay.visible = false
  astroGroup.add(celestialRay)

  const celestialRayCore = new T.Mesh(
    trackGeo(new T.CylinderGeometry(0.18, 0.42, 38, 16, 1, true)),
    celestialRayMat,
  )
  celestialRayCore.position.set(0, 20.8, 0)
  celestialRayCore.visible = false
  astroGroup.add(celestialRayCore)

  // --- 12. Reparto (Melchor, Candelaria) + 4 vecinos curiosos paseando por la feria ---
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

  const melchor = spawnPerson('melchor', 13.5, -42.0, 1.03, 'saul', 0x1d2d54, 0xd49d3c)
  melchor.root.rotation.y = 0.68
  const candelaria = spawnPerson('candelaria', -12.5, -43.5, 0.98, 'jacinta', 0xf2e1c4, 0x2ea8a0)
  candelaria.root.rotation.y = -0.72

  const villagerDefs = [
    {
      name: 'ines',
      fallback: 'elena',
      coat: 0xb64b32,
      accent: 0xf4dcab,
      size: 0.94,
      speed: 0.88,
      pts: [
        [-10.2, -41.5],
        [-11.4, -47.5],
        [-7.6, -49.2],
        [-6.8, -42.5],
      ],
      pauseAt: [0, 1],
      wonderTarget: [-16, -46],
    },
    {
      name: 'tomasa',
      fallback: 'jacinta',
      coat: 0xd99230,
      accent: 0x264478,
      size: 0.96,
      speed: 0.92,
      pts: [
        [-5.2, -35.8],
        [-10.8, -38.8],
        [-9.2, -41.2],
        [-4.2, -38.5],
      ],
      pauseAt: [1, 2],
      wonderTarget: [-16, -46],
    },
    {
      name: 'elena',
      fallback: 'ines',
      coat: 0x286e75,
      accent: 0xf0d295,
      size: 0.95,
      speed: 0.9,
      pts: [
        [10.2, -41.2],
        [11.6, -47.8],
        [7.8, -48.6],
        [7.4, -41.8],
      ],
      pauseAt: [0, 1],
      wonderTarget: [16, -44],
    },
    {
      name: 'alfarera',
      fallback: 'remero',
      coat: 0x7b3e2e,
      accent: 0xe6b450,
      size: 0.97,
      speed: 0.86,
      pts: [
        [3.8, -46.5],
        [4.2, -57.8],
        [-4.2, -57.8],
        [-3.8, -46.5],
      ],
      pauseAt: [1, 2],
      wonderTarget: [0, -54],
    },
  ]

  const fairVillagers = villagerDefs.map((def, idx) => {
    const [sx, sz] = def.pts[0]
    const npc = spawnPerson(def.name, sx, sz, def.size, def.fallback, def.coat, def.accent)
    return {
      npc,
      pts: def.pts,
      idx: 1,
      speed: def.speed,
      pauseAt: def.pauseAt,
      wonderTarget: def.wonderTarget,
      pause: idx * 0.9,
      walk: idx * 1.4,
      yaw: 0,
    }
  })

  // Sombras suaves de contacto bajo Melchor, Candelaria y los 4 vecinos de la feria
  const allCap2Npcs = [melchor, candelaria, ...fairVillagers.map((v) => v.npc)]
  const shadowGeo = trackGeo(new T.PlaneGeometry(1.12, 0.86))
  shadowGeo.rotateX(-PI / 2)
  const shadowMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 st; void main(){ float d = length(st - 0.5); gl_FragColor = vec4(0.04, 0.05, 0.10, 0.46 * (1.0 - smoothstep(0.06, 0.5, d))); }',
    }),
  )
  const npcShadows = new T.InstancedMesh(shadowGeo, shadowMat, allCap2Npcs.length)
  npcShadows.frustumCulled = false
  root.add(npcShadows)

  // --- 13. Partículas crepusculares: 90 luciérnagas doradas + 48 motas turquesa de escarcha ---
  const fireflyCount = 90
  const ffPos = new Float32Array(fireflyCount * 3)
  const ffPhase = new Float32Array(fireflyCount)
  const ffSpeed = new Float32Array(fireflyCount)
  for (let i = 0; i < fireflyCount; i++) {
    ffPos[i * 3] = (rng() - 0.5) * 62
    ffPos[i * 3 + 1] = 0.55 + rng() * 4.1
    ffPos[i * 3 + 2] = -25 - rng() * 45
    ffPhase[i] = rng() * PI * 2
    ffSpeed[i] = 0.45 + rng() * 0.75
  }
  const ffGeo = trackGeo(new T.BufferGeometry())
  ffGeo.setAttribute('position', new T.BufferAttribute(ffPos, 3))
  ffGeo.setAttribute('aPhase', new T.BufferAttribute(ffPhase, 1))
  ffGeo.setAttribute('aSpeed', new T.BufferAttribute(ffSpeed, 1))
  const ffUniforms = { uTime: { value: 0 } }
  const fireflies = new T.Points(
    ffGeo,
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: ffUniforms,
        vertexShader: `
          attribute float aPhase;
          attribute float aSpeed;
          uniform float uTime;
          varying float vGlow;
          void main() {
            vec3 pos = position;
            float t = uTime * aSpeed + aPhase;
            pos.x += sin(t * 0.85) * 1.15;
            pos.y += sin(t * 1.35 + aPhase) * 0.42;
            pos.z += cos(t * 0.72) * 1.15;
            vGlow = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (2.0 + aSpeed) + aPhase * 2.1), 2.0);
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp((5.5 + 3.5 * vGlow) * (24.0 / max(4.0, -mv.z)), 2.5, 13.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying float vGlow;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float core = smoothstep(0.5, 0.05, d);
            vec3 col = mix(vec3(1.0, 0.62, 0.20), vec3(1.0, 0.94, 0.56), core);
            float a = core * vGlow * 0.92;
            if (a < 0.02) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    ),
  )
  fireflies.frustumCulled = false
  root.add(fireflies)

  const iceMoteCount = 48
  const imPos = new Float32Array(iceMoteCount * 3)
  const imPhase = new Float32Array(iceMoteCount)
  const imSpeed = new Float32Array(iceMoteCount)
  for (let i = 0; i < iceMoteCount; i++) {
    const a = rng() * PI * 2
    const r = 0.8 + rng() * 5.2
    imPos[i * 3] = -16 + cos(a) * r
    imPos[i * 3 + 1] = 0.35 + rng() * 3.35
    imPos[i * 3 + 2] = -46 + sin(a) * r
    imPhase[i] = rng() * PI * 2
    imSpeed[i] = 0.38 + rng() * 0.64
  }
  const imGeo = trackGeo(new T.BufferGeometry())
  imGeo.setAttribute('position', new T.BufferAttribute(imPos, 3))
  imGeo.setAttribute('aPhase', new T.BufferAttribute(imPhase, 1))
  imGeo.setAttribute('aSpeed', new T.BufferAttribute(imSpeed, 1))
  const imUniforms = { uTime: { value: 0 }, uBoost: { value: 0 } }
  const iceMotes = new T.Points(
    imGeo,
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: imUniforms,
        vertexShader: `
          attribute float aPhase;
          attribute float aSpeed;
          uniform float uTime;
          uniform float uBoost;
          varying float vSpark;
          void main() {
            vec3 pos = position;
            float t = uTime * aSpeed + aPhase;
            pos.x += cos(t * 0.9) * 0.48;
            pos.y = 0.35 + mod(pos.y + uTime * (0.22 + uBoost * 0.25) + aPhase, 3.6);
            pos.z += sin(t * 0.85) * 0.48;
            vSpark = 0.4 + 0.6 * abs(sin(uTime * 2.8 + aPhase * 3.0));
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp((4.8 + 3.2 * vSpark + uBoost * 2.0) * (24.0 / max(4.0, -mv.z)), 2.2, 12.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uBoost;
          varying float vSpark;
          void main() {
            vec2 p = gl_PointCoord - 0.5;
            float d = length(p);
            float glint = smoothstep(0.5, 0.04, d);
            vec3 col = mix(vec3(0.36, 0.94, 1.0), vec3(0.92, 0.99, 1.0), glint);
            float a = glint * vSpark * (0.78 + uBoost * 0.22);
            if (a < 0.02) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    ),
  )
  iceMotes.frustumCulled = false
  root.add(iceMotes)

  // --- 14. Colisionadores AABB, estaciones interactivas y nodos de mapa (spec.md §2) ---
  const bounds = { minX: -65, maxX: 65, minZ: -74, maxZ: 60 }

  // AABBs exactos (cx, cz, w, d) dejando todas las rutas desde (0, -24) 100% despejadas
  const colliders = [
    { id: 'arco_pilar_oeste', cx: -4.8, cz: -32, w: 1.4, d: 1.4 },
    { id: 'arco_pilar_este', cx: 4.8, cz: -32, w: 1.4, d: 1.4 },
    { id: 'cap2_iman', cx: 16, cz: -44, w: 4.6, d: 3.0 },
    { id: 'cap2_lupa', cx: 0, cz: -54, w: 3.2, d: 3.2 },
    // Paredes laterales y fondo de la Carpa del Hielo (frente abierto hacia (-13, -43))
    { id: 'carpa_pared_oeste', cx: -19.2, cz: -47.0, w: 1.2, d: 3.8 },
    { id: 'carpa_pared_fondo', cx: -16.6, cz: -48.6, w: 4.8, d: 1.2 },
    { id: 'carpa_esquina_este', cx: -13.4, cz: -47.6, w: 1.2, d: 2.2 },
    { id: 'cofre_hielo', cx: -16.4, cz: -46.5, w: 2.2, d: 1.6 },
    { id: 'cap2_encanto', cx: 24, cz: -58, w: 6.2, d: 4.8 },
    { id: 'cap2_astrolabio', cx: 0, cz: -65, w: 2.8, d: 2.8 },
  ]

  const stations = [
    {
      id: 'cap2_iman',
      kind: 'trial',
      x: 16,
      z: -44,
      interactX: 13.8,
      interactZ: -42.2,
      radius: 4.5,
      label: 'Carro de los Imanes',
      prompt: 'Probar los imanes con Melchor',
      npc: 'melchor',
    },
    {
      id: 'cap2_lupa',
      kind: 'trial',
      x: 0,
      z: -54,
      interactX: 0,
      interactZ: -51.0,
      radius: 4.2,
      label: 'Pedestal de la Lupa Solar',
      prompt: 'Enfocar la lupa solar',
      npc: 'candelaria',
    },
    {
      id: 'cap2_hielo',
      kind: 'trial',
      x: -16,
      z: -46,
      interactX: -13.0,
      interactZ: -43.0,
      radius: 4.9,
      label: 'Carpa del Hielo',
      prompt: 'Acercarse al bloque de hielo',
      npc: 'candelaria',
    },
    {
      id: 'cap2_encanto',
      kind: 'encanto',
      x: 24,
      z: -58,
      interactX: 20.8,
      interactZ: -54.2,
      radius: 5.4,
      label: 'Pabellón del Alquimista',
      prompt: 'Entrar al Gabinete del Astrolabio',
      npc: 'melchor',
    },
    {
      id: 'cap2_astrolabio',
      kind: 'epilogue',
      x: 0,
      z: -65,
      interactX: 0,
      interactZ: -61.8,
      radius: 4.4,
      label: 'Astrolabio de la Explanada',
      prompt: 'Contemplar el Astrolabio',
      npc: null,
    },
  ]

  function getMapNodes() {
    return [
      { id: 'arco_feria', kind: 'landmark', x: 0, z: -32, label: 'Arco de faroles de la Feria' },
      ...stations.map(({ id, kind, x, z, label }) => ({ id, kind, x, z, label })),
    ]
  }

  function free(x, z, pad = 0.29) {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false
    return !colliders.some((c) => abs(x - c.cx) < c.w / 2 + pad && abs(z - c.cz) < c.d / 2 + pad)
  }

  // --- 15. Bucle de actualización por fotograma (animaciones, NPCs y 4 payoffs 3D) ---
  const dummy = new T.Object3D()
  let imanFade = 0
  let lupaFade = 0
  let hieloFade = 0
  let encantoFade = 0
  let disposed = false

  function update(t = 0, dt = 0, p = null, solvedSet = null, encantoSolved = false) {
    if (disposed) return
    const step = Number.isFinite(dt) ? max(0, min(0.1, dt)) : 0
    const [px, pz] = readPos(p)

    // Cúpula crepuscular, estrellas y partículas
    skyUniforms.uTime.value = t
    starUniforms.uTime.value = t
    ffUniforms.uTime.value = t
    imUniforms.uTime.value = t

    // Parpadeo cálido de faroles y banderines al viento de marzo
    for (let i = 0; i < archHalos.length; i++) {
      const pulse = 0.88 + 0.12 * sin(t * 2.6 + i * 1.1)
      archHalos[i].material.opacity = 0.56 * pulse
      archHalos[i].scale.setScalar(2.55 * (0.96 + 0.05 * pulse))
    }
    archLight.intensity = 2.1 + 0.22 * sin(t * 3.1)

    for (let i = 0; i < perimeterLanternHalos.length; i++) {
      perimeterLanternHalos[i].material.opacity = 0.42 + 0.08 * sin(t * 2.1 + i * 0.8)
    }
    for (let i = 0; i < buntingFlags.length; i++) {
      const bf = buntingFlags[i]
      bf.mesh.rotation.z = 0.14 * sin(t * 2.4 + bf.phase)
    }

    // Portal encantado del Pabellón del Alquimista
    portalUniforms.uTime.value = t
    portalUniforms.uSolved.value = encantoFade
    portalLight.intensity = 1.9 + 0.35 * sin(t * 2.2) + encantoFade * 0.65
    portalHalo.material.opacity = 0.44 + 0.12 * sin(t * 2.0)

    // --- 4 Transformaciones 3D del mundo según progreso ---
    const imanOn = hasSolved(solvedSet, 'cap2_iman')
    const lupaOn = hasSolved(solvedSet, 'cap2_lupa')
    const hieloOn = hasSolved(solvedSet, 'cap2_hielo')
    const encOn = Boolean(encantoSolved || hasSolved(solvedSet, 'cap2_encanto'))

    const fadeStep = step > 0 ? min(1, step * 1.4) : 1
    imanFade += ((imanOn ? 1 : 0) - imanFade) * fadeStep
    lupaFade += ((lupaOn ? 1 : 0) - lupaFade) * fadeStep
    hieloFade += ((hieloOn ? 1 : 0) - hieloFade) * fadeStep
    encantoFade += ((encOn ? 1 : 0) - encantoFade) * fadeStep

    // Payoff 1: 5 reliquias férricas orbitando y arcos magnéticos azul-oro sobre el Carro de Imanes
    magnetRingUniforms.uTime.value = t
    magnetRingUniforms.uSolved.value = imanFade
    magnetPayoff.visible = imanFade > 0.01
    if (magnetPayoff.visible) {
      magArcUniforms.uTime.value = t
      magArcUniforms.uAlpha.value = imanFade
      for (let i = 0; i < relicMeshes.length; i++) {
        const rm = relicMeshes[i]
        const a = t * rm.speed + rm.angle
        rm.mesh.position.set(
          cos(a) * rm.rx,
          rm.baseY + 0.22 * sin(a * 1.7 + i),
          sin(a) * rm.rz,
        )
        rm.mesh.rotation.set(a * 0.9, a * 1.3, 0.35 * sin(a))
        rm.mesh.scale.setScalar(max(0.01, imanFade))
      }
      for (let i = 0; i < magArcs.length; i++) {
        magArcs[i].rotation.y = t * (0.45 + i * 0.18) * (i % 2 === 0 ? 1 : -1)
      }
    }

    // Payoff 2: Constelación dorada rotatoria proyectada por la Lupa Solar en suelo y aire
    lupaBeamUniforms.uTime.value = t
    lupaBeamUniforms.uIntensity.value = 0.42 + lupaFade * 0.48
    lupaSpotHalo.material.opacity = 0.52 + 0.14 * sin(t * 3.2) + lupaFade * 0.3
    lupaPayoff.visible = lupaFade > 0.01
    if (lupaPayoff.visible) {
      constellationFloorMat.opacity = lupaFade * (0.66 + 0.1 * sin(t * 1.8))
      constellationFloor.rotation.z = t * 0.14
      airDiscMat.opacity = lupaFade * (0.58 + 0.12 * cos(t * 2.1))
      constLineMat.opacity = lupaFade * 0.72
      airStarMat.opacity = lupaFade * 0.92
      skyConstellation.rotation.y = -t * 0.28
      skyConstellation.position.y = 3.05 + 0.18 * sin(t * 1.2)
      skyConstellation.scale.setScalar(max(0.01, 0.65 + 0.35 * lupaFade))
    }

    // Payoff 3: Cáusticas prismáticas turquesa-oro y chispas de escarcha en la Carpa del Hielo
    frostRingUniforms.uTime.value = t
    frostRingUniforms.uSolved.value = hieloFade
    imUniforms.uBoost.value = hieloFade
    iceLight.intensity = 2.2 + 0.25 * sin(t * 2.4) + hieloFade * 1.35
    iceHalo.material.opacity = 0.5 + 0.12 * sin(t * 2.1) + hieloFade * 0.26
    hieloPayoff.visible = hieloFade > 0.01
    if (hieloPayoff.visible) {
      causticUniforms.uTime.value = t
      causticUniforms.uAlpha.value = hieloFade
      for (let i = 0; i < frostSparkCount; i++) {
        const s = frostSparkSeeds[i]
        const life = (t * s.speed + s.phase) % 1
        const ang = s.angle + t * 0.65
        const rad = s.radius * (0.72 + 0.35 * sin(life * PI))
        dummy.position.set(cos(ang) * rad, 0.65 + life * 2.9, -0.2 + sin(ang) * rad * 0.78)
        dummy.rotation.set(t * 2.0 + i, t * 1.5, 0)
        dummy.scale.setScalar(max(0.001, sin(life * PI) * (0.85 + 0.4 * hieloFade) * hieloFade))
        dummy.updateMatrix()
        frostSparks.setMatrixAt(i, dummy.matrix)
      }
      frostSparks.instanceMatrix.needsUpdate = true
    }

    // Payoff 4: Anillos armilares del Astrolabio + rayo celeste vertical hacia el crepúsculo
    const spinMul = 1 + encantoFade * 3.6
    ringOuter.rotation.y = t * 0.26 * spinMul
    ringOuter.rotation.z = 0.18 * sin(t * 0.5 * spinMul)
    ringMid.rotation.x = PI / 3 + t * 0.38 * spinMul
    ringMid.rotation.y = -t * 0.24 * spinMul
    ringInner.rotation.z = t * 0.52 * spinMul
    ringInner.rotation.x = t * 0.29 * spinMul
    astroCore.rotation.y = t * 1.2 * spinMul
    astroCoreMat.emissiveIntensity = 1.05 + 0.22 * sin(t * 2.5) + encantoFade * 1.45
    astroLight.intensity = 1.35 + encantoFade * 2.3 + 0.2 * sin(t * 2.8)
    astroCoreHalo.scale.setScalar(2.1 + encantoFade * 1.9 + 0.18 * sin(t * 2.4))
    astroCoreHalo.material.opacity = 0.4 + encantoFade * 0.42

    const showRay = encantoFade > 0.01
    celestialRay.visible = showRay
    celestialRayCore.visible = showRay
    if (showRay) {
      celestialRayUniforms.uTime.value = t
      celestialRayUniforms.uAlpha.value = encantoFade
    }

    // --- Animación expresiva de Melchor y Candelaria ---
    const animateHost = (npc, baseYaw, phase, gestureMul) => {
      const { root: n, arms, elbows, head, torso, blink } = npc
      blink(t + phase)
      const dist = hypot(px - n.position.x, pz - n.position.z)
      const near = dist < 5.8
      const desiredYaw = near ? PI + atan2(px - n.position.x, pz - n.position.z) : baseYaw
      n.rotation.y = angleLerp(n.rotation.y, desiredYaw, step > 0 ? min(1, step * 5.5) : 1)
      torso.rotation.z = 0.025 * sin(t * 1.25 + phase)
      head.rotation.y = near ? 0.08 * sin(t * 1.6 + phase) : 0.18 * sin(t * 0.85 + phase)
      head.rotation.x = 0.05 * sin(t * 1.1 + phase)
      arms[0].rotation.x = near ? 0.54 : 0.22 + 0.14 * sin(t * 1.6 * gestureMul + phase)
      elbows[0].rotation.x = near ? 1.28 + 0.22 * sin(t * 3.8 + phase) : 0.56 + 0.18 * sin(t * 1.9 + phase)
      arms[1].rotation.x = 0.16 + 0.1 * cos(t * 1.3 + phase)
      elbows[1].rotation.x = 0.42 + 0.16 * sin(t * 1.7 + phase)
    }
    animateHost(melchor, 0.68, 0.4, 1.0 + imanFade * 0.35)
    animateHost(candelaria, -0.72, 2.1, 1.0 + hieloFade * 0.35)

    // --- 4 Vecinos curiosos recorriendo la feria crepuscular y maravillándose ---
    for (let i = 0; i < fairVillagers.length; i++) {
      const st = fairVillagers[i]
      const { npc } = st
      const { root: n, legs, knees, arms, elbows, head, torso, blink } = npc
      blink(t + i * 0.77)

      const nearPlayer = hypot(px - n.position.x, pz - n.position.z) < 4.4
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
          if (st.pauseAt.includes(st.idx)) st.pause = 2.8 + (i % 3) * 0.85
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
          // Gesto de asombro frente a la Carpa del Hielo o el Carro de los Imanes
          arms[k].rotation.x = 0.32 + 0.08 * sin(t * 2.1 + i + k)
          elbows[k].rotation.x = 0.82 + 0.16 * sin(t * 2.5 + i + k)
        } else {
          arms[k].rotation.x = moving ? -legs[k].rotation.x * 0.72 : 0.1 * sin(t * 1.4 + i + k)
          elbows[k].rotation.x = moving ? 0.28 - 0.14 * sin(phase) : 0.24
        }
      }
      torso.rotation.y = moving ? 0.05 * sin(st.walk) : 0.025 * sin(t * 1.3 + i)
      head.rotation.y = wondering ? 0.14 * sin(t * 1.1 + i) : -torso.rotation.y
      head.rotation.x = wondering ? -0.14 : 0
    }

    // Actualizar sombras de contacto de todos los personajes de Cap. 2
    for (let i = 0; i < allCap2Npcs.length; i++) {
      const pos = allCap2Npcs[i].root.position
      dummy.position.set(pos.x, 0.028, pos.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      npcShadows.setMatrixAt(i, dummy.matrix)
    }
    npcShadows.instanceMatrix.needsUpdate = true
  }

  // Inicializar sombras y estado inicial al montar
  update(0, 0, [0, -24], null, false)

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
    spawn: [0, -24, 0],
    bounds,
    colliders,
    stations,
    getMapNodes,
    free,
    update,
    dispose,
  }
}
