// Escena 3D de la Época III — La vigilia de los nombres (Plaza y callejones bajo la luna del insomnio).
// Código original bajo licencia GPL-3.0; arte y ambientación originales bajo CC BY-SA 4.0.

import * as T from 'three'

const { sin, cos, abs, atan2, hypot, min, max, PI } = Math

// Generador determinista (Mulberry32) para estrellas, polillas lunares, letreros y rocío.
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
  if (!p) return [0, 12]
  if (Array.isArray(p)) return [p[0] || 0, p[1] ?? 12]
  return [p.x || 0, p.z ?? 12]
}

// Textura radial suave para halos de faroles nocturnos y destellos lunares.
function createGlowTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 96
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.16, 'rgba(246,244,255,0.82)')
  g.addColorStop(0.42, 'rgba(182,210,255,0.32)')
  g.addColorStop(0.72, 'rgba(128,162,235,0.08)')
  g.addColorStop(1, 'rgba(128,162,235,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Textura atlas 4x3 de letreros caligráficos de la vigilia para las papeletas colgantes.
function createNameplateAtlasTexture() {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 384
  const c = cv.getContext('2d')
  const words = [
    'AGUA',
    'RÍO',
    'POZO',
    'PAN',
    'CASA',
    'SOMBRA',
    'LUNA',
    'SUEÑO',
    'VELA',
    'BRISA',
    'BARRO',
    'NOMBRE',
  ]
  const cw = 128
  const ch = 128
  for (let i = 0; i < words.length; i++) {
    const col = i % 4
    const row = Math.floor(i / 4)
    const x = col * cw
    const y = row * ch

    // Papel de algodón marfil envejecido con borde entintado
    const pg = c.createLinearGradient(x, y, x, y + ch)
    pg.addColorStop(0, '#f4e9cf')
    pg.addColorStop(1, '#e1d0ab')
    c.fillStyle = pg
    c.fillRect(x + 4, y + 6, cw - 8, ch - 12)

    c.strokeStyle = '#6c5234'
    c.lineWidth = 3
    c.strokeRect(x + 10, y + 12, cw - 20, ch - 24)

    // Ojal del cordel arriba
    c.fillStyle = '#3b2c20'
    c.beginPath()
    c.arc(x + cw / 2, y + 21, 4.5, 0, PI * 2)
    c.fill()

    // Renglones finos de cuaderno
    c.strokeStyle = 'rgba(72, 92, 134, 0.25)'
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(x + 18, y + 52)
    c.lineTo(x + cw - 18, y + 52)
    c.moveTo(x + 18, y + 84)
    c.lineTo(x + cw - 18, y + 84)
    c.stroke()

    // Palabra en tinta de nogal oscura
    c.fillStyle = '#251a14'
    c.font = '700 22px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(words[i], x + cw / 2, y + 68)

    // Pequeña marca inferior caligráfica
    c.fillStyle = '#8b5d2b'
    c.fillRect(x + cw / 2 - 18, y + 96, 36, 2.5)
  }

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Textura de pizarra de tiza para la Pizarra Mayor de la Plaza.
function createPlazaBoardTexture() {
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 384
  const c = cv.getContext('2d')

  const g = c.createLinearGradient(0, 0, 0, 384)
  g.addColorStop(0, '#182436')
  g.addColorStop(1, '#111a28')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 384)

  // Polvo tenue de tiza
  for (let i = 0; i < 420; i++) {
    const px = (i * 97.3) % 512
    const py = (i * 151.7) % 384
    c.fillStyle = i % 2 === 0 ? 'rgba(220,234,255,0.04)' : 'rgba(255,228,176,0.03)'
    c.fillRect(px, py, 6, 3)
  }

  c.strokeStyle = 'rgba(244, 224, 178, 0.72)'
  c.lineWidth = 4
  c.strokeRect(18, 18, 476, 348)

  c.fillStyle = '#f8e9c6'
  c.font = '700 26px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('VIGILIA DE LOS NOMBRES', 256, 62)

  c.strokeStyle = 'rgba(248, 220, 152, 0.45)'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(64, 86)
  c.lineTo(448, 86)
  c.stroke()

  const entries = [
    'AGUA · lo que calma la sed del caserío',
    'POZO · el espejo hondo de la plaza',
    'PAN · el calor que despierta los hornos',
    'BOTICA · hierbas para sostener el recuerdo',
    'SUEÑO · la orilla mansa que vuelve al alba',
  ]
  c.textAlign = 'left'
  c.font = 'italic 19px Georgia, serif'
  entries.forEach((line, idx) => {
    c.fillStyle = idx % 2 === 0 ? 'rgba(240, 244, 255, 0.88)' : 'rgba(255, 224, 156, 0.88)'
    c.fillText(line, 52, 134 + idx * 44)
  })

  const tex = new T.CanvasTexture(cv)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function mountCap3Scene({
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
  root.name = 'cap-03-vigilia-de-los-nombres'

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

  // Ocultar limpiamente la aldea base de Cap. 1 (evita superposición con casas en (23,-23), (6.6,-6) y río)
  // conservando luces, viajero, sombra de contacto y onda de memoria para restaurar todo en dispose().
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

  // --- 2. Atmósfera nocturna lunar-índigo exclusiva de Época III (horizonte medianoche sin costura) ---
  const insomniaFog = new T.FogExp2(0x18263d, 0.0102)
  const fogColorBase = new T.Color(0x18263d)
  const fogColorClear = new T.Color(0x253752)
  const bgColorBase = new T.Color(0x18263d)
  const bgColorClear = new T.Color(0x1e304d)
  const sunColorBase = new T.Color(0xc4dbff)
  const sunColorClear = new T.Color(0xffe1b5)

  if (scene) {
    scene.background = bgColorBase.clone()
    scene.fog = insomniaFog
    scene.add(root)
  }
  if (sun) {
    sun.color.copy(sunColorBase)
    sun.intensity = 1.14
    sun.position.set(-30, 32, -44)
  }
  if (hemi) {
    hemi.color.setHex(0x7398de)
    hemi.groundColor.setHex(0x473a50)
    hemi.intensity = 0.88
  }
  if (sky) {
    sky.visible = false
  }
  if (typeof post?.setMood === 'function') {
    post.setMood({ bloom: 0.44, threshold: 0.88, exposure: 1.05, vignette: 0.3, warmth: 0.06 })
  }

  // --- 3. Cúpula de cielo lunar-índigo + Luna llena plateada + Estrellas (fog: false) ---
  const skyUniforms = { uTime: { value: 0 }, uClear: { value: 0 } }
  const lunarDome = new T.Mesh(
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
          uniform float uClear;
          varying vec3 vDir;
          void main() {
            float y = vDir.y;
            vec3 horizonInsom = vec3(0.094, 0.149, 0.239); // #18263d índigo medianoche fundido con la niebla
            vec3 horizonClear = vec3(0.145, 0.216, 0.322); // #253752 preludio del alba
            vec3 midInsom     = vec3(0.098, 0.162, 0.295);
            vec3 midClear     = vec3(0.148, 0.232, 0.405);
            vec3 zenithInsom  = vec3(0.048, 0.084, 0.185);
            vec3 zenithClear  = vec3(0.072, 0.128, 0.265);
            vec3 below        = vec3(0.086, 0.138, 0.222);

            vec3 horizon = mix(horizonInsom, horizonClear, uClear);
            vec3 midSky  = mix(midInsom, midClear, uClear);
            vec3 zenith  = mix(zenithInsom, zenithClear, uClear);

            vec3 col;
            if (y >= 0.0) {
              float t1 = smoothstep(0.0, 0.24, y);
              float t2 = smoothstep(0.20, 0.78, y);
              col = mix(horizon, midSky, t1);
              col = mix(col, zenith, t2);
            } else {
              col = mix(horizon * 0.72, below, smoothstep(0.0, 0.25, -y));
            }

            // Halo lunar plateado en el norte
            vec3 moonDir = normalize(vec3(18.0, 52.0, -118.0));
            float mAmt = max(0.0, dot(vDir, moonDir));
            col += vec3(0.55, 0.72, 0.98) * pow(mAmt, 7.0) * 0.34;
            col += vec3(0.88, 0.94, 1.00) * pow(mAmt, 42.0) * 0.36;

            // Velos de neblina lunar que se disipan al resolver el Encanto
            float band = smoothstep(0.02, 0.18, y) * smoothstep(0.45, 0.12, y);
            float wisp = sin(vDir.x * 9.0 + uTime * 0.06) * cos(vDir.z * 8.0 - uTime * 0.04);
            wisp = smoothstep(0.20, 0.85, wisp * 0.5 + 0.5);
            vec3 mistCol = mix(vec3(0.48, 0.62, 0.86), vec3(0.95, 0.78, 0.48), uClear * 0.65);
            col = mix(col, mistCol, band * wisp * mix(0.22, 0.14, uClear));

            // Tenue arrebol dorado del alba incipiente cuando se levanta la bruma del insomnio
            float dawnGlow = smoothstep(0.28, 0.0, abs(y - 0.06)) * smoothstep(-0.2, 0.85, -vDir.z);
            col += vec3(0.56, 0.42, 0.22) * dawnGlow * uClear * 0.28;

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  )
  lunarDome.renderOrder = -20
  root.add(lunarDome)

  // Luna llena plateada luminosa presidiendo la vigilia
  const moonMesh = new T.Mesh(
    trackGeo(new T.PlaneGeometry(18, 18)),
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
            float d = length(p);
            float disc = smoothstep(0.36, 0.31, d);
            float crater = 0.92 + 0.08 * sin(p.x * 16.0) * cos(p.y * 14.0);
            float halo = exp(-d * 2.6) * 0.42;
            vec3 col = vec3(0.96, 0.97, 1.0) * disc * crater + vec3(0.58, 0.76, 1.0) * halo;
            float alpha = clamp(disc + halo, 0.0, 1.0);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    ),
  )
  moonMesh.position.set(18, 52, -118)
  moonMesh.lookAt(0, 4, -8)
  root.add(moonMesh)

  // Campo de 240 estrellas nocturnas con centelleo determinista
  const rng = makeRng(20260719)
  const starCount = 240
  const starPos = new Float32Array(starCount * 3)
  const starSize = new Float32Array(starCount)
  const starPhase = new Float32Array(starCount)
  const starCol = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const theta = rng() * PI * 2
    const elev = 0.14 + rng() * 0.84
    const phi = elev * (PI * 0.48)
    const rad = 145
    starPos[i * 3] = cos(phi) * cos(theta) * rad
    starPos[i * 3 + 1] = sin(phi) * rad
    starPos[i * 3 + 2] = cos(phi) * sin(theta) * rad - 8
    starSize[i] = 1.7 + rng() * 3.1
    starPhase[i] = rng() * PI * 2
    const warm = rng() < 0.35
    starCol[i * 3] = warm ? 1.0 : 0.78
    starCol[i * 3 + 1] = warm ? 0.92 : 0.89
    starCol[i * 3 + 2] = warm ? 0.76 : 1.0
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
            vTwinkle = 0.52 + 0.48 * sin(uTime * 1.75 + aPhase);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * (162.0 / max(20.0, -mv.z)), 1.5, 6.2);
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

  // Silueta nocturna de la Sierra Nevada en dos planos índigo-lunar (~1.2k tris, 100% dispuestos en dispose)
  const buildLunarMountainRing = ({ radius, baseY, minH, maxH, segs, rings, lowHex, midHex, peakHex, freq, seedOff }) => {
    const positions = []
    const colors = []
    const indices = []
    const cLow = new T.Color(lowHex)
    const cMid = new T.Color(midHex)
    const cPeak = new T.Color(peakHex)
    const tmpC = new T.Color()

    const ridgeHeight = (a) => {
      const h1 = 0.5 + 0.5 * sin(a * freq + seedOff)
      const h2 = 0.5 + 0.5 * sin(a * (freq * 2.13) - seedOff * 1.6 + 0.7)
      const h3 = 0.5 + 0.5 * cos(a * (freq * 4.21) + seedOff * 0.5)
      const profile = (h1 * 0.52 + h2 * 0.32 + h3 * 0.16) ** 1.15
      const valley = 1 - 0.2 * Math.exp(-(cos(a) ** 2) * 7)
      return minH + (maxH - minH) * profile * valley
    }

    for (let r = 0; r <= rings; r++) {
      const v = r / rings
      const rad = radius + (1 - v) * 10
      const smoothV = v * v * (3 - 2 * v)
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * PI * 2
        const y = baseY + ridgeHeight(a) * smoothV
        const wobble = (1 - v) * 2.2 * sin(a * 7 + seedOff)
        positions.push((rad + wobble) * sin(a), y, (rad + wobble) * cos(a) - 6)

        // Sutil filo plateado en las crestas orientadas hacia la luna al norte
        const moonFacing = 0.5 + 0.5 * max(0, 0.16 * sin(a) - 0.96 * cos(a))
        if (v < 0.55) {
          tmpC.copy(cLow).lerp(cMid, v / 0.55)
        } else {
          tmpC.copy(cMid).lerp(cPeak, ((v - 0.55) / 0.45) * (0.55 + 0.45 * moonFacing))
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
    const geo = trackGeo(new T.BufferGeometry())
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(
      geo,
      trackMat(
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.96,
          metalness: 0.0,
          envMapIntensity: 0.12,
          fog: false,
          side: T.DoubleSide,
        }),
      ),
    )
    mesh.renderOrder = -12
    root.add(mesh)
    return mesh
  }

  buildLunarMountainRing({
    radius: 92,
    baseY: -3.2,
    minH: 7.0,
    maxH: 18.5,
    segs: 72,
    rings: 4,
    lowHex: 0x18263d,
    midHex: 0x121e35,
    peakHex: 0x203457,
    freq: 4,
    seedOff: 0.9,
  })
  buildLunarMountainRing({
    radius: 112,
    baseY: -4.0,
    minH: 14.0,
    maxH: 31.0,
    segs: 80,
    rings: 4,
    lowHex: 0x18263d,
    midHex: 0x182745,
    peakHex: 0x2c446c,
    freq: 3,
    seedOff: 2.4,
  })

  // --- 4. Materiales y texturas propios de Cap. 3 (todos rastreados para dispose) ---
  const glowTex = trackTex(createGlowTexture())
  const nameplateTex = trackTex(createNameplateAtlasTexture())
  const plazaBoardTex = trackTex(createPlazaBoardTexture())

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

  const mCedar = trackMat(new T.MeshStandardMaterial({ color: 0x4d3121, roughness: 0.78, metalness: 0.06 }))
  const mDarkWood = trackMat(new T.MeshStandardMaterial({ color: 0x2d1e18, roughness: 0.84, metalness: 0.08 }))
  const mSlate = trackMat(new T.MeshStandardMaterial({ color: 0x24324d, roughness: 0.84, metalness: 0.06 }))
  const mStone = trackMat(new T.MeshStandardMaterial({ color: 0x7a8396, roughness: 0.88, metalness: 0.04 }))
  const mBrass = trackMat(new T.MeshStandardMaterial({ color: 0xdca746, roughness: 0.28, metalness: 0.84 }))
  const mSilver = trackMat(new T.MeshStandardMaterial({ color: 0xcbd8ec, roughness: 0.24, metalness: 0.88 }))
  const mIron = trackMat(new T.MeshStandardMaterial({ color: 0x29303e, roughness: 0.45, metalness: 0.76 }))
  const mParchment = trackMat(
    new T.MeshStandardMaterial({ color: 0xf1e2be, roughness: 0.88, metalness: 0.02, side: T.DoubleSide }),
  )
  const mIndigoCloth = trackMat(
    new T.MeshStandardMaterial({ color: 0x21355e, roughness: 0.88, metalness: 0.02, side: T.DoubleSide }),
  )
  const mLanternWarm = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe2a0,
      emissive: 0xffa838,
      emissiveIntensity: 1.75,
      roughness: 0.22,
      metalness: 0.04,
    }),
  )
  const mLanternMoon = trackMat(
    new T.MeshStandardMaterial({
      color: 0xd6ecff,
      emissive: 0x6cb8ff,
      emissiveIntensity: 1.45,
      roughness: 0.22,
      metalness: 0.06,
    }),
  )
  const mElixirTeal = trackMat(
    new T.MeshStandardMaterial({
      color: 0x9ef7ea,
      emissive: 0x35d6c5,
      emissiveIntensity: 1.15,
      roughness: 0.16,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
    }),
  )
  const mElixirAmber = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffd78c,
      emissive: 0xf09d38,
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
    }),
  )
  const mPlazaBoardFace = trackMat(
    new T.MeshStandardMaterial({
      map: plazaBoardTex,
      roughness: 0.82,
      metalness: 0.04,
      emissive: 0x2c4266,
      emissiveIntensity: 0.28,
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

  // --- 5. Suelo lunar continuo de la plaza y callejones (x ∈ [-52, 52], z ∈ [-35, 35]) + caserío nocturno ---
  const groundTex = cloneSurfaceTex('stony_dirt_path', 18, 16, true)
  const groundNrm = cloneSurfaceTex('stony_dirt_path_nrm', 18, 16, false)
  const groundRgh = cloneSurfaceTex('stony_dirt_path_rgh', 18, 16, false)

  const groundMat = trackMat(
    new T.MeshStandardMaterial({
      color: groundTex ? 0x4b5872 : 0x233049,
      map: groundTex || null,
      normalMap: groundNrm || null,
      roughnessMap: groundRgh || null,
      roughness: 0.94,
      metalness: 0.02,
    }),
  )
  const groundPlane = new T.Mesh(trackGeo(new T.PlaneGeometry(240, 240)), groundMat)
  groundPlane.rotation.x = -PI / 2
  groundPlane.position.set(0, -0.01, -6)
  groundPlane.receiveShadow = true
  root.add(groundPlane)

  // Explanada empedrada central de la plaza nocturna
  const plazaApron = new T.Mesh(
    trackGeo(new T.CircleGeometry(18.5, 40)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0x8a95ad,
        map: cloneSurfaceTex('stony_dirt_path', 6, 6, true),
        roughness: 0.9,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  )
  plazaApron.rotation.x = -PI / 2
  plazaApron.position.set(0, 0.012, -10)
  plazaApron.receiveShadow = true
  root.add(plazaApron)

  // Senderos nocturnos iluminados por luna conectando spawn, arco, plaza y los 5 hitos
  const pathMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xa6b2c9,
      map: cloneSurfaceTex('stony_dirt_path', 2, 10, true),
      roughness: 0.88,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      transparent: true,
      opacity: 0.82,
    }),
  )
  const addWalkway = (x1, z1, x2, z2, width = 2.8) => {
    const len = hypot(x2 - x1, z2 - z1)
    const mesh = new T.Mesh(trackGeo(new T.PlaneGeometry(width, len)), pathMat)
    mesh.rotation.x = -PI / 2
    mesh.rotation.z = -atan2(x2 - x1, -(z2 - z1))
    mesh.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2)
    mesh.receiveShadow = true
    root.add(mesh)
  }
  addWalkway(0, 15, 0, -28, 3.4) // Eje central Spawn -> Arco -> Pozo -> Pizarra Mayor -> Telar del Sueño
  addWalkway(0, -14, 14, -14, 2.6) // Plaza -> Mesa de Tintas y Etiquetas
  addWalkway(0, -14, -14, -14, 2.6) // Plaza -> Botica Nocturna
  addWalkway(14, -14, 22, -20, 2.4) // Mesa de Tintas -> Archivo de las Velas
  addWalkway(-24, -4, 24, -4, 2.4) // Callejón transversal de la plaza

  // Medallón lunar tallado en piedra y latón con espejo de agua rasante en (0, 0) (altura <= 0.08 m, vista despejada)
  const medallionGroup = new T.Group()
  medallionGroup.position.set(0, 0, 0)
  const medStone = new T.Mesh(trackGeo(new T.CylinderGeometry(1.26, 1.34, 0.062, 36)), mSlate)
  medStone.position.y = 0.031
  const medRimOuter = new T.Mesh(trackGeo(new T.TorusGeometry(1.22, 0.022, 8, 40)), mBrass)
  medRimOuter.rotation.x = PI / 2
  medRimOuter.position.y = 0.066
  const medRimInner = new T.Mesh(trackGeo(new T.TorusGeometry(0.98, 0.016, 8, 36)), mBrass)
  medRimInner.rotation.x = PI / 2
  medRimInner.position.y = 0.068
  const medWater = new T.Mesh(
    trackGeo(new T.CircleGeometry(0.97, 36)),
    trackMat(
      new T.MeshStandardMaterial({
        color: 0x1b3659,
        emissive: 0x3d6ea8,
        emissiveIntensity: 0.62,
        roughness: 0.08,
        metalness: 0.35,
      }),
    ),
  )
  medWater.rotation.x = -PI / 2
  medWater.position.y = 0.064
  // Media luna dorada incrustada al ras del espejo de agua
  const medCrescent = new T.Mesh(trackGeo(new T.RingGeometry(0.36, 0.46, 28, 1, -PI * 0.65, PI * 1.3)), mBrass)
  medCrescent.rotation.x = -PI / 2
  medCrescent.position.y = 0.072
  medallionGroup.add(medStone, medRimOuter, medRimInner, medWater, medCrescent)
  addHalo(medallionGroup, 0, 0.16, 0, 0x8ec4ff, 2.1, 0.36)
  addHalo(medallionGroup, 0, 0.14, 0, 0xffd27a, 1.3, 0.24)
  root.add(medallionGroup)

  // Casas caribeñas nocturnas en el perímetro de la plaza (100% fuera de rutas y estaciones)
  const houseModels = ['casa_caribena_rio', 'casa_caribena_horas', 'casa_caribena_primavera']
  const nightHouseSpecs = [
    [-26, -24, 0.25],
    [-26, -6, 1.57],
    [-26, 12, 1.45],
    [28, -4, -1.57],
    [28, 12, -1.45],
    [-14, 21, PI],
    [14, 21, PI],
    [-14, -33, 0],
    [14, -33, 0],
  ]
  const mNightWall = trackMat(new T.MeshStandardMaterial({ color: 0x3e4b66, roughness: 0.88 }))
  const mNightRoof = trackMat(new T.MeshStandardMaterial({ color: 0x4c2924, roughness: 0.84 }))
  const mWindowGlow = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0xffa83c,
      emissiveIntensity: 1.35,
      roughness: 0.3,
    }),
  )
  for (let i = 0; i < nightHouseSpecs.length; i++) {
    const [hx, hz, hry] = nightHouseSpecs[i]
    const hGroup = new T.Group()
    hGroup.position.set(hx, 0, hz)
    hGroup.rotation.y = hry
    root.add(hGroup)
    placePropSafe(hGroup, houseModels[i % houseModels.length], 0, 0, 0, 1, 0, () => {
      const g = new T.Group()
      const body = new T.Mesh(trackGeo(new T.BoxGeometry(6.2, 3.2, 4.4)), mNightWall)
      body.position.y = 1.6
      const roof = new T.Mesh(trackGeo(new T.ConeGeometry(4.6, 1.6, 4)), mNightRoof)
      roof.position.y = 4.0
      roof.rotation.y = PI / 4
      const winL = new T.Mesh(trackGeo(new T.PlaneGeometry(0.95, 1.15)), mWindowGlow)
      winL.position.set(-1.5, 1.75, 2.22)
      const winR = winL.clone()
      winR.position.x = 1.5
      g.add(body, roof, winL, winR)
      return g
    })
    addHalo(hGroup, 0, 2.1, 2.5, 0xffbe5c, 2.6, 0.32)
  }

  // Palmas caribeñas nocturnas enmarcando la plaza y el horizonte lunar lejano
  const nightTreeCoords = [
    [-19, -21],
    [-19, -1],
    [-19, 13],
    [19, -1],
    [19, 13],
    [-8, -32],
    [8, -32],
    [-34, -14],
    [34, -14],
    [-8, 19],
    [8, 19],
    // Línea perimetral de palmeras lejanas suavizando el horizonte caribeño
    [-46, -34],
    [-34, -40],
    [-20, -43],
    [-6, -45],
    [6, -45],
    [20, -43],
    [34, -40],
    [46, -34],
    [-48, -18],
    [-48, 0],
    [-46, 18],
    [48, -18],
    [48, 0],
    [46, 18],
    [-32, 32],
    [0, 34],
    [32, 32],
  ]
  const mNightFoliage = trackMat(new T.MeshStandardMaterial({ color: 0x1b333a, roughness: 0.9 }))
  const mNightTrunk = trackMat(new T.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.9 }))
  const treeKinds = ['palma_caribena_alta', 'flamboyan_verde_sombra', 'palma_caribena_inclinada']
  for (let i = 0; i < nightTreeCoords.length; i++) {
    const [tx, tz] = nightTreeCoords[i]
    const isFarRim = i >= 11
    const treeId = isFarRim ? (i % 3 === 0 ? 'palma_caribena_inclinada' : 'palma_caribena_alta') : treeKinds[i % 2]
    const treeScale = isFarRim ? 1.05 + (i % 3) * 0.14 : 0.92
    placePropSafe(root, treeId, tx, 0, tz, treeScale, i * 1.3, () => {
      const g = new T.Group()
      const tr = new T.Mesh(trackGeo(new T.CylinderGeometry(0.18, 0.28, 4.6, 7)), mNightTrunk)
      tr.position.y = 2.3
      const cr = new T.Mesh(trackGeo(new T.DodecahedronGeometry(1.7, 0)), mNightFoliage)
      cr.position.y = 4.9
      g.add(tr, cr)
      return g
    })
  }

  // --- 6. Arco de los Letreros (letrero_vigilia_arco) en (0, 4) — marco inicial frente al spawn (0, 12) ---
  const archGroup = new T.Group()
  archGroup.name = 'arco-vigilia-letreros'
  archGroup.position.set(0, 0, 4)
  root.add(archGroup)

  placePropSafe(archGroup, 'letrero_vigilia_arco', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const pillarGeo = trackGeo(new T.BoxGeometry(0.38, 4.3, 0.38))
    const plinthGeo = trackGeo(new T.BoxGeometry(0.72, 0.5, 0.72))
    for (const sx of [-4.2, 4.2]) {
      const pl = new T.Mesh(plinthGeo, mStone)
      pl.position.set(sx, 0.25, 0)
      const piMesh = new T.Mesh(pillarGeo, mCedar)
      piMesh.position.set(sx, 2.15, 0)
      const cap = new T.Mesh(trackGeo(new T.BoxGeometry(0.56, 0.16, 0.56)), mBrass)
      cap.position.set(sx, 4.36, 0)
      g.add(pl, piMesh, cap)
    }
    // Viga transversal tallada + tablón central de bienvenida
    const beam = new T.Mesh(trackGeo(new T.BoxGeometry(9.1, 0.26, 0.26)), mCedar)
    beam.position.set(0, 4.36, 0)
    const signBoard = new T.Mesh(trackGeo(new T.BoxGeometry(3.2, 0.62, 0.12)), mSlate)
    signBoard.position.set(0, 4.76, 0)
    const signTrim = new T.Mesh(trackGeo(new T.BoxGeometry(3.34, 0.72, 0.08)), mBrass)
    signTrim.position.set(0, 4.76, -0.02)
    g.add(beam, signBoard, signTrim)

    // 4 faroles suspendidos del arco (ámbar y azul lunar alternados)
    const lanGeo = trackGeo(new T.CylinderGeometry(0.14, 0.11, 0.32, 6))
    const hatGeo = trackGeo(new T.ConeGeometry(0.22, 0.16, 6))
    for (let i = 0; i < 4; i++) {
      const lx = -3.0 + i * 2.0
      const hat = new T.Mesh(hatGeo, mIron)
      hat.position.set(lx, 4.02, 0)
      const bulb = new T.Mesh(lanGeo, i % 2 === 0 ? mLanternWarm : mLanternMoon)
      bulb.position.set(lx, 3.82, 0)
      g.add(hat, bulb)
    }
    return g
  })

  const archHalos = [
    addHalo(archGroup, -3.0, 3.85, 0, 0xffbe5a, 2.5, 0.58),
    addHalo(archGroup, -1.0, 3.85, 0, 0x82ccff, 2.3, 0.52),
    addHalo(archGroup, 1.0, 3.85, 0, 0x82ccff, 2.3, 0.52),
    addHalo(archGroup, 3.0, 3.85, 0, 0xffbe5a, 2.5, 0.58),
  ]
  const archLight = new T.PointLight(0xffba66, 2.1, 18, 1.5)
  archLight.position.set(0, 4.0, 0.6)
  archGroup.add(archLight)

  // --- 7. Faroles del insomnio (farol_luna_insomnio) en esquinas despejadas de plaza y callejones ---
  const streetLanternHalos = []
  const streetLanternCoords = [
    [-4.4, -2.5, 0],
    [4.4, -2.5, PI],
    [-10.8, -10.5, 0.6],
    [10.8, -10.5, -0.6],
    [-10.4, -18.5, 1.1],
    [10.4, -18.5, -1.1],
    [-4.8, -26.2, 0.35],
    [18.6, -18.4, -2.2],
  ]
  const poleGeo = trackGeo(new T.CylinderGeometry(0.055, 0.08, 3.25, 8))
  const armGeo = trackGeo(new T.BoxGeometry(0.56, 0.065, 0.065))
  const capGeo = trackGeo(new T.ConeGeometry(0.22, 0.2, 6))
  const glassGeo = trackGeo(new T.CylinderGeometry(0.13, 0.1, 0.3, 6))

  for (let i = 0; i < streetLanternCoords.length; i++) {
    const [lx, lz, ry] = streetLanternCoords[i]
    const lg = new T.Group()
    lg.position.set(lx, 0, lz)
    root.add(lg)
    const isWarm = i % 2 === 0
    placePropSafe(lg, 'farol_luna_insomnio', 0, 0, 0, 1, ry, () => {
      const g = new T.Group()
      const base = new T.Mesh(trackGeo(new T.CylinderGeometry(0.22, 0.28, 0.32, 8)), mStone)
      base.position.y = 0.16
      const pole = new T.Mesh(poleGeo, mIron)
      pole.position.y = 1.72
      const arm = new T.Mesh(armGeo, mIron)
      arm.position.set(0, 3.16, 0.24)
      const cap = new T.Mesh(capGeo, mBrass)
      cap.position.set(0, 3.04, 0.46)
      const glass = new T.Mesh(glassGeo, isWarm ? mLanternWarm : mLanternMoon)
      glass.position.set(0, 2.82, 0.46)
      g.add(base, pole, arm, cap, glass)
      return g
    })
    const hx = sin(ry) * 0.44
    const hz = cos(ry) * 0.44
    streetLanternHalos.push(addHalo(lg, hx, 2.86, hz, isWarm ? 0xffbe5e : 0x7ac7ff, 2.25, 0.48))
  }

  // --- 8. Estación 1 · Mesa de Tintas y Etiquetas (14, -14) + Payoff 1 (tinta dorada viva) ---
  const etiquetasGroup = new T.Group()
  etiquetasGroup.name = 'estacion-etiquetas'
  etiquetasGroup.position.set(15.3, 0, -15.3)
  etiquetasGroup.rotation.y = -0.76
  root.add(etiquetasGroup)

  placePropSafe(etiquetasGroup, 'mesa_tintas_etiquetas', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const top = new T.Mesh(trackGeo(new T.BoxGeometry(2.35, 0.12, 1.18)), mCedar)
    top.position.y = 0.86
    g.add(top)
    const legGeo = trackGeo(new T.BoxGeometry(0.11, 0.84, 0.11))
    for (const lx of [-1.04, 1.04]) {
      for (const lz of [-0.46, 0.46]) {
        const leg = new T.Mesh(legGeo, mDarkWood)
        leg.position.set(lx, 0.42, lz)
        g.add(leg)
      }
    }
    // Tintero, pilas de etiquetas de algodón y farol de escribano
    const inkwell = new T.Mesh(trackGeo(new T.CylinderGeometry(0.08, 0.1, 0.14, 10)), mSlate)
    inkwell.position.set(-0.45, 0.99, 0.1)
    const stack = new T.Mesh(trackGeo(new T.BoxGeometry(0.46, 0.08, 0.34)), mParchment)
    stack.position.set(0.18, 0.96, 0.06)
    const lampBase = new T.Mesh(trackGeo(new T.CylinderGeometry(0.11, 0.14, 0.08, 10)), mBrass)
    lampBase.position.set(0.84, 0.96, -0.22)
    const lampGlass = new T.Mesh(trackGeo(new T.CylinderGeometry(0.09, 0.08, 0.24, 8)), mLanternWarm)
    lampGlass.position.set(0.84, 1.12, -0.22)
    // Bastidor posterior con rótulos colgados
    for (const px of [-1.05, 1.05]) {
      const post = new T.Mesh(trackGeo(new T.CylinderGeometry(0.04, 0.05, 1.45, 8)), mCedar)
      post.position.set(px, 1.56, -0.5)
      g.add(post)
    }
    const bar = new T.Mesh(trackGeo(new T.CylinderGeometry(0.03, 0.03, 2.24, 8)), mBrass)
    bar.rotation.z = PI / 2
    bar.position.set(0, 2.24, -0.5)
    g.add(inkwell, stack, lampBase, lampGlass, bar)
    return g
  })

  const etiquetasLight = new T.PointLight(0xffb852, 1.9, 15, 1.5)
  etiquetasLight.position.set(0, 2.25, 0.5)
  etiquetasGroup.add(etiquetasLight)
  const etiquetasHalo = addHalo(etiquetasGroup, 0.84, 1.18, -0.22, 0xffc662, 1.85, 0.58)

  // Payoff 1 (cap3_etiquetas): 6 etiquetas doradas levitando alrededor de la mesa + halo de tinta cálida
  const etiquetasPayoff = new T.Group()
  etiquetasPayoff.visible = false
  etiquetasGroup.add(etiquetasPayoff)

  const floatingGoldTagGeo = trackGeo(new T.PlaneGeometry(0.34, 0.24))
  const floatingGoldTagMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe9aa,
      emissive: 0xffb338,
      emissiveIntensity: 1.4,
      roughness: 0.35,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.94,
    }),
  )
  const goldOrbitTags = []
  for (let i = 0; i < 6; i++) {
    const m = new T.Mesh(floatingGoldTagGeo, floatingGoldTagMat)
    etiquetasPayoff.add(m)
    goldOrbitTags.push({
      mesh: m,
      angle: (i / 6) * PI * 2,
      rx: 1.35 + (i % 2) * 0.26,
      rz: 1.05 + (i % 3) * 0.16,
      baseY: 1.55 + (i % 3) * 0.28,
      speed: 0.52 + (i % 2) * 0.16,
    })
  }
  const inkRingUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const inkRing = new T.Mesh(
    trackGeo(new T.RingGeometry(1.75, 2.3, 40)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: inkRingUniforms,
        vertexShader: `varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec3 vPos;
          void main() {
            float ang = atan(vPos.y, vPos.x);
            float pulse = 0.62 + 0.38 * sin(ang * 6.0 - uTime * 2.6);
            vec3 col = mix(vec3(1.0, 0.72, 0.26), vec3(1.0, 0.94, 0.68), pulse);
            gl_FragColor = vec4(col, pulse * uAlpha * 0.65);
          }
        `,
      }),
    ),
  )
  inkRing.rotation.x = -PI / 2
  inkRing.position.set(0, 0.04, 0)
  etiquetasPayoff.add(inkRing)

  // --- 9. Estación 2 · Botica Nocturna (-14, -14) + Payoff 2 (bruma se vuelve rocío iridiscente) ---
  const boticaGroup = new T.Group()
  boticaGroup.name = 'estacion-botica'
  boticaGroup.position.set(-15.3, 0, -15.3)
  boticaGroup.rotation.y = 0.76
  root.add(boticaGroup)

  placePropSafe(boticaGroup, 'botica_nocturna_puesto', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const counter = new T.Mesh(trackGeo(new T.BoxGeometry(2.7, 1.02, 1.1)), mCedar)
    counter.position.y = 0.51
    const counterTop = new T.Mesh(trackGeo(new T.BoxGeometry(2.86, 0.1, 1.24)), mDarkWood)
    counterTop.position.y = 1.06
    g.add(counter, counterTop)
    // Postes y toldo índigo de la botica nocturna
    for (const px of [-1.28, 1.28]) {
      for (const pz of [-0.46, 0.46]) {
        const post = new T.Mesh(trackGeo(new T.CylinderGeometry(0.05, 0.06, 2.75, 8)), mCedar)
        post.position.set(px, 1.42, pz)
        g.add(post)
      }
    }
    const awning = new T.Mesh(trackGeo(new T.BoxGeometry(3.05, 0.12, 1.55)), mIndigoCloth)
    awning.position.set(0, 2.82, 0.05)
    awning.rotation.x = 0.16
    g.add(awning)
    // Frascos luminosos y alambique de latón sobre el mostrador
    const flaskGeo = trackGeo(new T.SphereGeometry(0.13, 12, 10))
    for (let i = 0; i < 4; i++) {
      const fl = new T.Mesh(flaskGeo, i % 2 === 0 ? mElixirTeal : mElixirAmber)
      fl.position.set(-0.9 + i * 0.45, 1.22, 0.08)
      g.add(fl)
    }
    const alembic = new T.Mesh(trackGeo(new T.CylinderGeometry(0.14, 0.22, 0.48, 12)), mBrass)
    alembic.position.set(0.86, 1.35, -0.08)
    g.add(alembic)
    return g
  })

  const boticaLight = new T.PointLight(0x6de8dd, 2.0, 15, 1.5)
  boticaLight.position.set(0, 2.1, 0.65)
  boticaGroup.add(boticaLight)
  const boticaHalo = addHalo(boticaGroup, 0, 1.65, 0.35, 0x62f2e0, 2.2, 0.5)

  // Niebla baja de insomnio alrededor de la botica (se desvanece cuando cap3_botica queda resuelta)
  const boticaMistUniforms = { uTime: { value: 0 }, uCleared: { value: 0 } }
  const boticaMistDisc = new T.Mesh(
    trackGeo(new T.CircleGeometry(4.4, 36)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: boticaMistUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uCleared;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ang = atan(p.y, p.x);
            float swirl = 0.5 + 0.5 * sin(ang * 3.0 - uTime * 0.7 + r * 5.0);
            float edge = smoothstep(1.0, 0.22, r);
            // Niebla índigo pesada -> halo de rocío iridiscente limpio
            vec3 mistCol = vec3(0.30, 0.40, 0.64);
            vec3 dewCol  = mix(vec3(0.36, 0.94, 0.86), vec3(0.96, 0.85, 0.54), swirl);
            vec3 col = mix(mistCol, dewCol, uCleared);
            float ring = exp(-pow((r - 0.72) * 8.0, 2.0)) * uCleared;
            float alpha = mix(edge * (0.28 + 0.14 * swirl), (edge * 0.16 + ring * 0.52), uCleared);
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    ),
  )
  boticaMistDisc.rotation.x = -PI / 2
  boticaMistDisc.position.set(0.7, 0.05, 0.8)
  boticaGroup.add(boticaMistDisc)

  // Payoff 2 (cap3_botica): 42 gotas de rocío iridiscente ascendiendo en espiral
  const dewCount = 42
  const dewGeo = trackGeo(new T.OctahedronGeometry(0.065, 0))
  const dewMat = trackMat(
    new T.MeshBasicMaterial({
      color: 0xaefcf0,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const dewSparks = new T.InstancedMesh(dewGeo, dewMat, dewCount)
  dewSparks.visible = false
  boticaGroup.add(dewSparks)
  const dewSeeds = Array.from({ length: dewCount }, (_, i) => ({
    angle: (i / dewCount) * PI * 2,
    radius: 0.85 + ((i * 37) % 100) * 0.025,
    speed: 0.28 + (i % 5) * 0.08,
    phase: (i * 0.23) % 1,
  }))

  // --- 10. Estación 3 · Telar de los Sonidos Dormidos (0, -28) + Altar del Olvido (3.8, -27.6) ---
  const loomGroup = new T.Group()
  loomGroup.name = 'estacion-sonidos-dormidos'
  loomGroup.position.set(0, 0, -28)
  root.add(loomGroup)

  placePropSafe(loomGroup, 'telar_memoria_bastidor', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    // Bastidor alto de madera y hebras tensadas
    for (const px of [-1.25, 1.25]) {
      const post = new T.Mesh(trackGeo(new T.BoxGeometry(0.18, 3.1, 0.22)), mCedar)
      post.position.set(px, 1.55, 0)
      const foot = new T.Mesh(trackGeo(new T.BoxGeometry(0.32, 0.2, 0.95)), mDarkWood)
      foot.position.set(px, 0.1, 0)
      g.add(post, foot)
    }
    const topBar = new T.Mesh(trackGeo(new T.BoxGeometry(2.85, 0.2, 0.24)), mCedar)
    topBar.position.set(0, 3.06, 0)
    const lowBar = new T.Mesh(trackGeo(new T.BoxGeometry(2.6, 0.16, 0.18)), mDarkWood)
    lowBar.position.set(0, 0.72, 0)
    g.add(topBar, lowBar)
    // Hilos tensados de la memoria
    const threadGeo = trackGeo(new T.CylinderGeometry(0.012, 0.012, 2.25, 6))
    for (let i = -4; i <= 4; i++) {
      const th = new T.Mesh(threadGeo, i % 2 === 0 ? mSilver : mBrass)
      th.position.set(i * 0.24, 1.88, -0.05)
      g.add(th)
    }
    return g
  })

  // Péndulo plateado animado + 5 campanillas de agua sobre el telar (Payoff 3)
  const pendulumPivot = new T.Group()
  pendulumPivot.position.set(0, 2.95, 0.18)
  loomGroup.add(pendulumPivot)
  const pendRod = new T.Mesh(trackGeo(new T.CylinderGeometry(0.018, 0.018, 1.65, 8)), mSilver)
  pendRod.position.y = -0.82
  const pendBobMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xdbe9ff,
      emissive: 0x6ea8ff,
      emissiveIntensity: 0.7,
      roughness: 0.18,
      metalness: 0.85,
    }),
  )
  const pendBob = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.18, 1)), pendBobMat)
  pendBob.position.y = -1.68
  pendulumPivot.add(pendRod, pendBob)

  const chimeBellMat = trackMat(
    new T.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: 0x7cb4ff,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.82,
    }),
  )
  const chimeBells = []
  const chimeGeo = trackGeo(new T.CylinderGeometry(0.04, 0.055, 0.34, 8))
  for (let i = -2; i <= 2; i++) {
    const bell = new T.Mesh(chimeGeo, chimeBellMat)
    bell.position.set(i * 0.46, 2.74, 0.22)
    loomGroup.add(bell)
    chimeBells.push(bell)
  }

  const loomLight = new T.PointLight(0x88baff, 1.8, 16, 1.5)
  loomLight.position.set(0, 2.4, 0.9)
  loomGroup.add(loomLight)
  const loomHalo = addHalo(loomGroup, 0, 1.55, 0.25, 0x8cc8ff, 2.2, 0.45)

  // Ondas sonoras doradas del sueño (Payoff 3: cap3_sonidos_dormidos)
  const sleepWaveUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const sleepWaveDisc = new T.Mesh(
    trackGeo(new T.CircleGeometry(4.6, 44)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: sleepWaveUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uAlpha;
          varying vec2 vUv;
          void main() {
            float r = length(vUv * 2.0 - 1.0);
            if (r > 1.0) discard;
            float w = fract(r * 3.0 - uTime * 0.42);
            float ring = exp(-pow((w - 0.5) * 11.0, 2.0));
            float env = smoothstep(0.08, 0.25, r) * smoothstep(1.0, 0.55, r);
            vec3 col = mix(vec3(1.0, 0.78, 0.36), vec3(0.68, 0.92, 1.0), r * 0.55);
            float a = ring * env * uAlpha * 0.75;
            if (a < 0.01) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    ),
  )
  sleepWaveDisc.rotation.x = -PI / 2
  sleepWaveDisc.position.set(0, 0.05, 0.4)
  sleepWaveDisc.visible = false
  loomGroup.add(sleepWaveDisc)

  // Altar del Olvido y Reloj (altar_olvido_reloj) flanqueando el Telar en (3.8, -27.6)
  const altarGroup = new T.Group()
  altarGroup.name = 'altar-olvido-reloj'
  altarGroup.position.set(3.8, 0, -27.6)
  altarGroup.rotation.y = -0.38
  root.add(altarGroup)

  placePropSafe(altarGroup, 'altar_olvido_reloj', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const plinth = new T.Mesh(trackGeo(new T.CylinderGeometry(0.62, 0.78, 0.96, 8)), mStone)
    plinth.position.y = 0.48
    const column = new T.Mesh(trackGeo(new T.BoxGeometry(0.68, 1.4, 0.46)), mCedar)
    column.position.y = 1.62
    const dialRim = new T.Mesh(trackGeo(new T.TorusGeometry(0.38, 0.05, 8, 22)), mBrass)
    dialRim.position.set(0, 1.92, 0.24)
    const dialFace = new T.Mesh(trackGeo(new T.CircleGeometry(0.35, 20)), mParchment)
    dialFace.position.set(0, 1.92, 0.25)
    const crown = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.18, 0)), mLanternMoon)
    crown.position.set(0, 2.58, 0)
    g.add(plinth, column, dialRim, dialFace, crown)
    return g
  })
  addHalo(altarGroup, 0, 2.55, 0.1, 0x86c5ff, 1.75, 0.46)

  // --- 11. Estación 4 · Archivo de las Velas (24, -22) -> portal hacia La Sala de los Letreros Vivos ---
  // Pabellón nocturno de cedro e índigo en (24, -22) orientado al suroeste hacia (21.2, -19.6).
  const archivoGroup = new T.Group()
  archivoGroup.name = 'estacion-encanto-archivo'
  archivoGroup.position.set(24, 0, -22)
  archivoGroup.rotation.y = -0.68
  root.add(archivoGroup)

  // Cuerpo abovedado del Archivo de las Velas
  const archBody = new T.Mesh(trackGeo(new T.BoxGeometry(4.4, 3.6, 3.4)), mSlate)
  archBody.position.set(0, 1.8, -0.35)
  const archRoof = new T.Mesh(trackGeo(new T.ConeGeometry(3.45, 1.45, 4)), mDarkWood)
  archRoof.position.set(0, 4.3, -0.35)
  archRoof.rotation.y = PI / 4
  archivoGroup.add(archBody, archRoof)

  // Marco tallado de cedro y latón + 2 candelabros laterales en la fachada frontal
  for (const sx of [-1.25, 1.25]) {
    const jamb = new T.Mesh(trackGeo(new T.BoxGeometry(0.24, 2.95, 0.28)), mCedar)
    jamb.position.set(sx, 1.48, 1.38)
    const sconce = new T.Mesh(trackGeo(new T.CylinderGeometry(0.09, 0.07, 0.24, 8)), mLanternWarm)
    sconce.position.set(sx * 1.18, 2.1, 1.62)
    archivoGroup.add(jamb, sconce)
    addHalo(archivoGroup, sx * 1.18, 2.15, 1.66, 0xffbe54, 1.6, 0.56)
  }
  const lintel = new T.Mesh(trackGeo(new T.BoxGeometry(2.92, 0.34, 0.34)), mCedar)
  lintel.position.set(0, 3.04, 1.38)
  const archCrest = new T.Mesh(trackGeo(new T.TorusGeometry(0.32, 0.04, 8, 20)), mBrass)
  archCrest.position.set(0, 3.45, 1.42)
  archivoGroup.add(lintel, archCrest)

  const portalUniforms = { uTime: { value: 0 }, uSolved: { value: 0 } }
  const portalVeil = new T.Mesh(
    trackGeo(new T.PlaneGeometry(2.2, 2.75)),
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: portalUniforms,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime;
          uniform float uSolved;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5;
            float r = length(p * vec2(1.15, 0.9));
            float wave = 0.5 + 0.5 * sin(r * 16.0 - uTime * 2.5 + atan(p.y, p.x) * 3.0);
            float edge = smoothstep(0.55, 0.14, r);
            vec3 colBase = mix(vec3(0.32, 0.56, 0.98), vec3(1.0, 0.78, 0.34), wave * 0.65);
            vec3 colDone = mix(vec3(1.0, 0.85, 0.42), vec3(0.54, 0.95, 0.92), wave * 0.55);
            vec3 col = mix(colBase, colDone, uSolved);
            float a = edge * (0.48 + 0.24 * wave + uSolved * 0.16);
            if (a < 0.01) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    ),
  )
  portalVeil.position.set(0, 1.45, 1.54)
  archivoGroup.add(portalVeil)

  const portalLight = new T.PointLight(0xffb858, 2.2, 16, 1.5)
  portalLight.position.set(0, 2.1, 2.4)
  archivoGroup.add(portalLight)
  const portalHalo = addHalo(archivoGroup, 0, 1.65, 1.7, 0xffca68, 2.6, 0.44)

  // --- 12. Estación 5 · Pizarra Mayor de la Plaza (0, -10) + Payoff 4 (se levanta la bruma) ---
  const pizarraGroup = new T.Group()
  pizarraGroup.name = 'estacion-pizarra-mayor'
  pizarraGroup.position.set(0, 0, -10)
  root.add(pizarraGroup)

  placePropSafe(pizarraGroup, 'pizarra_nombres_plaza', 0, 0, 0, 1, 0, () => {
    const g = new T.Group()
    const base = new T.Mesh(trackGeo(new T.BoxGeometry(2.6, 0.36, 0.92)), mStone)
    base.position.y = 0.18
    for (const sx of [-1.18, 1.18]) {
      const post = new T.Mesh(trackGeo(new T.BoxGeometry(0.18, 2.95, 0.18)), mCedar)
      post.position.set(sx, 1.62, 0)
      g.add(post)
    }
    const frame = new T.Mesh(trackGeo(new T.BoxGeometry(2.38, 1.72, 0.16)), mDarkWood)
    frame.position.set(0, 1.88, 0)
    const faceFront = new T.Mesh(trackGeo(new T.PlaneGeometry(2.14, 1.5)), mPlazaBoardFace)
    faceFront.position.set(0, 1.88, 0.09)
    const faceBack = new T.Mesh(trackGeo(new T.PlaneGeometry(2.14, 1.5)), mPlazaBoardFace)
    faceBack.position.set(0, 1.88, -0.09)
    faceBack.rotation.y = PI
    const roof = new T.Mesh(trackGeo(new T.BoxGeometry(2.86, 0.16, 0.82)), mCedar)
    roof.position.set(0, 3.06, 0)
    const crest = new T.Mesh(trackGeo(new T.OctahedronGeometry(0.18, 0)), mBrass)
    crest.position.set(0, 3.36, 0)
    g.add(base, frame, faceFront, faceBack, roof, crest)
    return g
  })

  const pizarraLight = new T.PointLight(0x98c2ff, 1.65, 16, 1.5)
  pizarraLight.position.set(0, 2.8, 0.95)
  pizarraGroup.add(pizarraLight)
  const pizarraHalo = addHalo(pizarraGroup, 0, 2.85, 0.25, 0x9ac8ff, 2.2, 0.42)

  // Payoff 4 (encantoSolved): haz sereno del alba sobre la Pizarra Mayor mientras se despeja la niebla
  const dawnBeamUniforms = { uTime: { value: 0 }, uAlpha: { value: 0 } }
  const dawnBeamMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: dawnBeamUniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float bands = 0.68 + 0.32 * sin(vUv.y * 22.0 - uTime * 2.6 + vUv.x * 12.56);
          float vert = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          vec3 col = mix(vec3(1.0, 0.84, 0.46), vec3(0.62, 0.90, 1.0), vUv.y * 0.68);
          gl_FragColor = vec4(col, bands * vert * uAlpha * 0.56);
        }
      `,
    }),
  )
  const dawnBeam = new T.Mesh(trackGeo(new T.CylinderGeometry(0.55, 1.45, 34, 22, 1, true)), dawnBeamMat)
  dawnBeam.position.set(0, 18.5, 0)
  dawnBeam.visible = false
  pizarraGroup.add(dawnBeam)

  // --- 13. Cuerdas de letreros colgantes con shader de brisa nocturna (96 papeletas instanciadas) ---
  const ropeGroup = new T.Group()
  root.add(ropeGroup)
  const tagAnchors = []
  const addTagLine = (x1, y1, z1, x2, y2, z2, count = 12) => {
    const pts = []
    for (let i = 0; i <= 14; i++) {
      const u = i / 14
      const sag = sin(u * PI) * 0.56
      pts.push(new T.Vector3(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u - sag, z1 + (z2 - z1) * u))
    }
    const curve = new T.CatmullRomCurve3(pts)
    const rope = new T.Mesh(trackGeo(new T.TubeGeometry(curve, 16, 0.015, 5, false)), mDarkWood)
    ropeGroup.add(rope)
    const lineYaw = atan2(x2 - x1, z2 - z1)
    for (let i = 1; i < count; i++) {
      const u = i / count
      const pt = curve.getPoint(u)
      tagAnchors.push({
        x: pt.x,
        y: pt.y - 0.19,
        z: pt.z,
        yaw: lineYaw + PI * 0.5,
        phase: tagAnchors.length * 0.57 + x1 * 0.13,
        cell: tagAnchors.length % 12,
      })
    }
  }

  // Cuerdas tendidas a altura holgada (y >= 3.3 m) sobre los callejones y la plaza
  addTagLine(-4.2, 4.1, 4, -10.5, 3.6, -2.5, 11)
  addTagLine(4.2, 4.1, 4, 10.5, 3.6, -2.5, 11)
  addTagLine(-4.4, 3.4, -2.5, 4.4, 3.4, -2.5, 10)
  addTagLine(-10.8, 3.4, -10.5, -3.0, 3.6, -10.0, 10)
  addTagLine(3.0, 3.6, -10.0, 10.8, 3.4, -10.5, 10)
  addTagLine(10.8, 3.4, -10.5, 15.2, 3.4, -15.0, 10)
  addTagLine(-10.8, 3.4, -10.5, -15.2, 3.4, -15.0, 10)
  addTagLine(10.4, 3.4, -18.5, 22.0, 3.6, -20.0, 12)
  addTagLine(-4.8, 3.4, -26.2, 4.2, 3.4, -27.2, 12)

  // Geometría espalda-con-espalda (2 caras FrontSide a ±0.008 m, cara trasera girada PI) para lectura derecha desde ambos lados
  const tagCount = tagAnchors.length
  const buildDoubleFrontTagGeo = () => {
    const front = new T.PlaneGeometry(0.32, 0.38, 1, 2)
    front.translate(0, -0.19, 0.008)
    const back = new T.PlaneGeometry(0.32, 0.38, 1, 2)
    back.rotateY(PI)
    back.translate(0, -0.19, -0.008)

    const fp = front.attributes.position.array
    const bp = back.attributes.position.array
    const pos = new Float32Array(fp.length + bp.length)
    pos.set(fp, 0)
    pos.set(bp, fp.length)

    const fn = front.attributes.normal.array
    const bn = back.attributes.normal.array
    const nrm = new Float32Array(fn.length + bn.length)
    nrm.set(fn, 0)
    nrm.set(bn, fn.length)

    const fu = front.attributes.uv.array
    const bu = back.attributes.uv.array
    const uvs = new Float32Array(fu.length + bu.length)
    uvs.set(fu, 0)
    uvs.set(bu, fu.length)

    const fi = front.index.array
    const bi = back.index.array
    const vOff = front.attributes.position.count
    const idx = new Uint16Array(fi.length + bi.length)
    idx.set(fi, 0)
    for (let k = 0; k < bi.length; k++) idx[fi.length + k] = bi[k] + vOff

    front.dispose()
    back.dispose()

    const merged = new T.BufferGeometry()
    merged.setAttribute('position', new T.BufferAttribute(pos, 3))
    merged.setAttribute('normal', new T.BufferAttribute(nrm, 3))
    merged.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    merged.setIndex(new T.BufferAttribute(idx, 1))
    return merged
  }
  const tagGeo = trackGeo(buildDoubleFrontTagGeo())
  const tagCellAttr = new Float32Array(tagCount)
  const tagPhaseAttr = new Float32Array(tagCount)
  for (let i = 0; i < tagCount; i++) {
    tagCellAttr[i] = tagAnchors[i].cell
    tagPhaseAttr[i] = tagAnchors[i].phase
  }
  tagGeo.setAttribute('aCell', new T.InstancedBufferAttribute(tagCellAttr, 1))
  tagGeo.setAttribute('aPhase', new T.InstancedBufferAttribute(tagPhaseAttr, 1))

  const tagUniforms = {
    uTime: { value: 0 },
    uGoldGlow: { value: 0 },
    uMap: { value: nameplateTex },
  }
  const tagMat = trackMat(
    new T.ShaderMaterial({
      uniforms: tagUniforms,
      side: T.FrontSide,
      vertexShader: `
        attribute float aCell;
        attribute float aPhase;
        uniform float uTime;
        varying vec2 vAtlasUv;
        varying float vFlex;
        varying float vPhase;
        void main() {
          float col = mod(aCell, 4.0);
          float row = floor(aCell / 4.0);
          vAtlasUv = vec2((col + uv.x) * 0.25, 1.0 - (row + (1.0 - uv.y)) / 3.0);
          vPhase = aPhase;

          vec3 pos = position;
          // Desplazamiento suave por brisa nocturna mayor en el borde inferior de la papeleta
          float drop = clamp(-pos.y / 0.38, 0.0, 1.0);
          vFlex = drop;
          float sway = sin(uTime * 2.1 + aPhase) * 0.075 + cos(uTime * 1.3 + aPhase * 1.7) * 0.035;
          pos.z += sway * drop;
          pos.x += sin(uTime * 1.65 + aPhase * 1.2) * 0.025 * drop;

          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uGoldGlow;
        varying vec2 vAtlasUv;
        varying float vFlex;
        varying float vPhase;
        void main() {
          vec4 tex = texture2D(uMap, vAtlasUv);
          // Luz lunar fría por defecto -> resplandor ámbar-dorado al resolver cap3_etiquetas
          vec3 moonTint = tex.rgb * vec3(0.76, 0.84, 0.98);
          float shimmer = 0.88 + 0.12 * sin(uTime * 2.8 + vPhase);
          vec3 goldTint = tex.rgb * vec3(1.18, 0.96, 0.64) + vec3(0.32, 0.21, 0.04) * shimmer;
          vec3 col = mix(moonTint, goldTint, uGoldGlow);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  )
  const hangingTags = new T.InstancedMesh(tagGeo, tagMat, tagCount)
  const tagDummy = new T.Object3D()
  for (let i = 0; i < tagCount; i++) {
    const a = tagAnchors[i]
    tagDummy.position.set(a.x, a.y + 0.19, a.z)
    tagDummy.rotation.set(0, a.yaw, 0)
    tagDummy.scale.setScalar(1)
    tagDummy.updateMatrix()
    hangingTags.setMatrixAt(i, tagDummy.matrix)
  }
  hangingTags.instanceMatrix.needsUpdate = true
  hangingTags.frustumCulled = false
  root.add(hangingTags)

  // --- 14. Reparto (Amparo en (-14,-14), Mateo en (14,-14)) + 4 vecinos insomnes ---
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
          // Usa respaldo articulado si falla la carga
        }
      }
    }
    return createFallbackPerson(x, z, size, coatHex, accentHex)
  }

  // Amparo (boticaria) exactamente en (-14, -14) y Mateo (escribano) exactamente en (14, -14)
  const amparo = spawnPerson('amparo', -14, -14, 0.98, 'jacinta', 0x263c6b, 0xf2e3c2)
  amparo.root.rotation.y = -0.78
  const mateo = spawnPerson('mateo', 14, -14, 1.0, 'saul', 0x354358, 0xdca746)
  mateo.root.rotation.y = 0.78

  // 4 vecinos insomnes recorriendo la plaza y leyendo letreros
  const villagerDefs = [
    {
      name: 'elena',
      fallback: 'ines',
      coat: 0x295f6b,
      accent: 0xf0d7a2,
      size: 0.95,
      speed: 0.78,
      pts: [
        [-2.8, -6.0],
        [-3.2, -13.2],
        [-9.2, -13.2],
        [-9.0, -10.0],
      ],
      pauseAt: [1, 2],
      readTarget: [-14, -14],
    },
    {
      name: 'ines',
      fallback: 'elena',
      coat: 0x8f4534,
      accent: 0xf4dfb4,
      size: 0.94,
      speed: 0.82,
      pts: [
        [2.8, -6.2],
        [3.4, -13.4],
        [9.4, -13.4],
        [9.2, -9.8],
      ],
      pauseAt: [1, 2],
      readTarget: [14, -14],
    },
    {
      name: 'tomasa',
      fallback: 'jacinta',
      coat: 0xb87e2d,
      accent: 0x273f6e,
      size: 0.96,
      speed: 0.74,
      pts: [
        [-3.4, 2.2],
        [-2.8, -4.4],
        [3.2, -4.4],
        [3.4, 2.2],
      ],
      pauseAt: [1, 2],
      readTarget: [0, -10],
    },
    {
      name: 'remero',
      fallback: 'saul',
      coat: 0x3b4d6b,
      accent: 0xe2bc6d,
      size: 0.99,
      speed: 0.8,
      pts: [
        [-3.4, -19.5],
        [-3.4, -25.4],
        [3.4, -25.4],
        [3.4, -19.5],
      ],
      pauseAt: [1, 2],
      readTarget: [0, -28],
    },
  ]

  const sleeplessVillagers = villagerDefs.map((def, idx) => {
    const [sx, sz] = def.pts[0]
    const npc = spawnPerson(def.name, sx, sz, def.size, def.fallback, def.coat, def.accent)
    return {
      npc,
      pts: def.pts,
      idx: 1,
      speed: def.speed,
      pauseAt: def.pauseAt,
      readTarget: def.readTarget,
      pause: idx * 0.85,
      walk: idx * 1.3,
      yaw: 0,
    }
  })

  // Sombras suaves de contacto bajo Amparo, Mateo y los 4 vecinos insomnes
  const allCap3Npcs = [amparo, mateo, ...sleeplessVillagers.map((v) => v.npc)]
  const shadowGeo = trackGeo(new T.PlaneGeometry(1.12, 0.86))
  shadowGeo.rotateX(-PI / 2)
  const shadowMat = trackMat(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 st; void main(){ float d = length(st - 0.5); gl_FragColor = vec4(0.03, 0.05, 0.12, 0.44 * (1.0 - smoothstep(0.06, 0.5, d))); }',
    }),
  )
  const npcShadows = new T.InstancedMesh(shadowGeo, shadowMat, allCap3Npcs.length)
  npcShadows.frustumCulled = false
  root.add(npcShadows)

  // --- 15. Partículas nocturnas: 110 polillas y luciérnagas lunares sobre la plaza ---
  const mothCount = 110
  const mPos = new Float32Array(mothCount * 3)
  const mPhase = new Float32Array(mothCount)
  const mSpeed = new Float32Array(mothCount)
  const mTint = new Float32Array(mothCount)
  for (let i = 0; i < mothCount; i++) {
    mPos[i * 3] = (rng() - 0.5) * 66
    mPos[i * 3 + 1] = 0.65 + rng() * 4.4
    mPos[i * 3 + 2] = -31 + rng() * 50
    mPhase[i] = rng() * PI * 2
    mSpeed[i] = 0.42 + rng() * 0.72
    mTint[i] = rng()
  }
  const mGeo = trackGeo(new T.BufferGeometry())
  mGeo.setAttribute('position', new T.BufferAttribute(mPos, 3))
  mGeo.setAttribute('aPhase', new T.BufferAttribute(mPhase, 1))
  mGeo.setAttribute('aSpeed', new T.BufferAttribute(mSpeed, 1))
  mGeo.setAttribute('aTint', new T.BufferAttribute(mTint, 1))
  const mothUniforms = { uTime: { value: 0 }, uWarmth: { value: 0 } }
  const lunarMoths = new T.Points(
    mGeo,
    trackMat(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: mothUniforms,
        vertexShader: `
          attribute float aPhase;
          attribute float aSpeed;
          attribute float aTint;
          uniform float uTime;
          varying float vGlow;
          varying float vTint;
          void main() {
            vec3 pos = position;
            float t = uTime * aSpeed + aPhase;
            pos.x += sin(t * 0.92) * 1.1;
            pos.y += sin(t * 1.45 + aPhase) * 0.44;
            pos.z += cos(t * 0.78) * 1.1;
            vGlow = 0.32 + 0.68 * pow(0.5 + 0.5 * sin(uTime * (2.2 + aSpeed) + aPhase * 2.0), 2.0);
            vTint = aTint;
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = clamp((5.2 + 3.6 * vGlow) * (24.0 / max(4.0, -mv.z)), 2.4, 13.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uWarmth;
          varying float vGlow;
          varying float vTint;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float core = smoothstep(0.5, 0.05, d);
            vec3 moonCol = mix(vec3(0.58, 0.82, 1.0), vec3(0.95, 0.98, 1.0), core);
            vec3 amberCol = mix(vec3(1.0, 0.70, 0.28), vec3(1.0, 0.95, 0.68), core);
            float warmMix = clamp(step(0.52, vTint) * 0.75 + uWarmth * 0.45, 0.0, 1.0);
            vec3 col = mix(moonCol, amberCol, warmMix);
            float a = core * vGlow * 0.9;
            if (a < 0.02) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    ),
  )
  lunarMoths.frustumCulled = false
  root.add(lunarMoths)

  // --- 16. Límites, colisionadores AABB, estaciones interactivas y nodos del mapa ---
  const bounds = { minX: -52, maxX: 52, minZ: -35, maxZ: 35 }

  // AABBs exactos manteniendo despejadas las rutas desde (0, 12) hacia los 5 hitos
  const colliders = [
    { id: 'pozo_central', cx: 0, cz: 0, w: 1.8, d: 1.8 },
    { id: 'arco_vigilia_oeste', cx: -4.2, cz: 4, w: 1.0, d: 1.0 },
    { id: 'arco_vigilia_este', cx: 4.2, cz: 4, w: 1.0, d: 1.0 },
    { id: 'cap3_cierre', cx: 0, cz: -10, w: 2.5, d: 1.2 },
    { id: 'cap3_etiquetas_mesa', cx: 15.4, cz: -15.4, w: 2.2, d: 1.8 },
    { id: 'cap3_botica_puesto', cx: -15.4, cz: -15.4, w: 2.4, d: 2.0 },
    { id: 'cap3_sonidos_telar', cx: 0, cz: -28, w: 2.7, d: 1.5 },
    { id: 'altar_olvido_reloj', cx: 3.8, cz: -27.6, w: 1.5, d: 1.5 },
    { id: 'cap3_encanto_archivo', cx: 24.4, cz: -22.4, w: 4.2, d: 3.4 },
    ...nightHouseSpecs.map(([hx, hz], idx) => ({
      id: 'casa_vigilia_' + idx,
      cx: hx,
      cz: hz,
      w: 6.4,
      d: 4.6,
    })),
  ]

  const stations = [
    {
      id: 'cap3_etiquetas',
      kind: 'trial',
      x: 14,
      z: -14,
      interactX: 12.6,
      interactZ: -12.6,
      radius: 4.5,
      label: 'Mesa de Tintas y Etiquetas',
      prompt: 'Rotular los nombres con Mateo',
      npc: 'mateo',
    },
    {
      id: 'cap3_botica',
      kind: 'trial',
      x: -14,
      z: -14,
      interactX: -12.6,
      interactZ: -12.6,
      radius: 4.5,
      label: 'Botica Nocturna',
      prompt: 'Preparar el brebaje con Amparo',
      npc: 'amparo',
    },
    {
      id: 'cap3_sonidos_dormidos',
      kind: 'trial',
      x: 0,
      z: -28,
      interactX: 0,
      interactZ: -25.4,
      radius: 4.6,
      label: 'Telar de los Sonidos Dormidos',
      prompt: 'Tejer los sonidos del sueño',
      npc: 'amparo',
    },
    {
      id: 'cap3_encanto',
      kind: 'encanto',
      x: 24,
      z: -22,
      interactX: 22.0,
      interactZ: -18.5,
      radius: 5.6,
      label: 'Archivo de las Velas',
      prompt: 'Entrar a La Sala de los Letreros Vivos',
      npc: 'mateo',
    },
    {
      id: 'cap3_cierre',
      kind: 'epilogue',
      x: 0,
      z: -10,
      interactX: 0,
      interactZ: -7.6,
      radius: 4.5,
      label: 'Pizarra Mayor de la Plaza',
      prompt: 'Consultar la Pizarra Mayor',
      npc: null,
    },
  ]

  function getMapNodes() {
    return [
      { id: 'arco_vigilia', kind: 'landmark', x: 0, z: 4, label: 'Arco de los Letreros' },
      ...stations.map(({ id, kind, x, z, label }) => ({ id, kind, x, z, label })),
    ]
  }

  function free(x, z, pad = 0.29) {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false
    return !colliders.some((c) => abs(x - c.cx) < c.w / 2 + pad && abs(z - c.cz) < c.d / 2 + pad)
  }

  // --- 17. Bucle por fotograma (animaciones, NPCs y 4 transformaciones 3D del mundo) ---
  const dummy = new T.Object3D()
  const tmpColor = new T.Color()
  let etiquetasFade = 0
  let boticaFade = 0
  let suenoFade = 0
  let encantoFade = 0
  let disposed = false

  function update(t = 0, dt = 0, p = null, solvedTrials = null, encantoSolved = false) {
    if (disposed) return
    const step = Number.isFinite(dt) ? max(0, min(0.1, dt)) : 0
    const [px, pz] = readPos(p)

    // --- 4 Transformaciones 3D del mundo según progreso ---
    const etiquetasOn = hasSolved(solvedTrials, 'cap3_etiquetas')
    const boticaOn = hasSolved(solvedTrials, 'cap3_botica')
    const suenoOn = hasSolved(solvedTrials, 'cap3_sonidos_dormidos')
    const encOn = Boolean(encantoSolved || hasSolved(solvedTrials, 'cap3_encanto'))

    const fadeStep = step > 0 ? min(1, step * 1.45) : 1
    etiquetasFade += ((etiquetasOn ? 1 : 0) - etiquetasFade) * fadeStep
    boticaFade += ((boticaOn ? 1 : 0) - boticaFade) * fadeStep
    suenoFade += ((suenoOn ? 1 : 0) - suenoFade) * fadeStep
    encantoFade += ((encOn ? 1 : 0) - encantoFade) * fadeStep

    // Cielo, estrellas, polillas y letreros meciendo al viento
    skyUniforms.uTime.value = t
    skyUniforms.uClear.value = encantoFade
    starUniforms.uTime.value = t
    mothUniforms.uTime.value = t
    mothUniforms.uWarmth.value = min(1, (etiquetasFade + suenoFade + encantoFade) * 0.4)
    tagUniforms.uTime.value = t
    tagUniforms.uGoldGlow.value = etiquetasFade

    // Parpadeo vivo de faroles del arco y callejones
    for (let i = 0; i < archHalos.length; i++) {
      const pulse = 0.88 + 0.12 * sin(t * 2.4 + i * 1.15)
      archHalos[i].material.opacity = (0.52 + etiquetasFade * 0.16) * pulse
      archHalos[i].scale.setScalar(2.4 * (0.96 + 0.05 * pulse))
    }
    archLight.intensity = 2.0 + 0.2 * sin(t * 2.9) + etiquetasFade * 0.55

    for (let i = 0; i < streetLanternHalos.length; i++) {
      streetLanternHalos[i].material.opacity = 0.44 + 0.08 * sin(t * 2.0 + i * 0.85)
    }

    // Payoff 1 (cap3_etiquetas): los letreros se iluminan en oro + 6 etiquetas orbitando la mesa de Mateo
    etiquetasLight.intensity = 1.85 + etiquetasFade * 1.3 + 0.18 * sin(t * 2.6)
    etiquetasHalo.material.opacity = 0.54 + etiquetasFade * 0.26
    etiquetasPayoff.visible = etiquetasFade > 0.01
    if (etiquetasPayoff.visible) {
      inkRingUniforms.uTime.value = t
      inkRingUniforms.uAlpha.value = etiquetasFade
      for (let i = 0; i < goldOrbitTags.length; i++) {
        const gt = goldOrbitTags[i]
        const a = t * gt.speed + gt.angle
        gt.mesh.position.set(cos(a) * gt.rx, gt.baseY + 0.18 * sin(a * 1.6 + i), sin(a) * gt.rz)
        gt.mesh.rotation.set(0.16 * sin(a), -a + PI / 2, 0.12 * cos(a))
        gt.mesh.scale.setScalar(max(0.01, etiquetasFade))
      }
    }

    // Payoff 2 (cap3_botica): la niebla de la botica se despeja y asciende rocío iridiscente
    boticaMistUniforms.uTime.value = t
    boticaMistUniforms.uCleared.value = boticaFade
    boticaLight.intensity = 1.9 + boticaFade * 1.25 + 0.2 * sin(t * 2.3)
    boticaHalo.material.opacity = 0.46 + boticaFade * 0.3
    dewSparks.visible = boticaFade > 0.01
    if (dewSparks.visible) {
      for (let i = 0; i < dewCount; i++) {
        const s = dewSeeds[i]
        const life = (t * s.speed + s.phase) % 1
        const ang = s.angle + t * 0.55
        const rad = s.radius * (0.75 + 0.28 * sin(life * PI))
        dummy.position.set(0.4 + cos(ang) * rad, 0.35 + life * 2.8, 0.4 + sin(ang) * rad)
        dummy.rotation.set(t * 1.8 + i, t * 1.2, 0)
        dummy.scale.setScalar(max(0.001, sin(life * PI) * (0.8 + 0.45 * boticaFade) * boticaFade))
        dummy.updateMatrix()
        dewSparks.setMatrixAt(i, dummy.matrix)
      }
      dewSparks.instanceMatrix.needsUpdate = true
    }

    // Payoff 3 (cap3_sonidos_dormidos): péndulo sereno, campanillas cálidas y ondas de arrullo
    const pendAmp = 0.28 + suenoFade * 0.12
    pendulumPivot.rotation.z = sin(t * (1.75 - suenoFade * 0.35)) * pendAmp
    tmpColor.setHex(0x7cb4ff).lerp(new T.Color(0xffb848), suenoFade)
    chimeBellMat.emissive.copy(tmpColor)
    chimeBellMat.emissiveIntensity = 0.52 + suenoFade * 1.18 + 0.14 * sin(t * 2.8)
    pendBobMat.emissive.copy(tmpColor)
    pendBobMat.emissiveIntensity = 0.65 + suenoFade * 1.05
    for (let i = 0; i < chimeBells.length; i++) {
      chimeBells[i].rotation.z = sin(t * 2.2 + i * 0.9) * (0.06 + suenoFade * 0.08)
    }
    loomLight.color.setHex(0x88baff).lerp(new T.Color(0xffc970), suenoFade)
    loomLight.intensity = 1.75 + suenoFade * 1.55 + 0.18 * sin(t * 2.4)
    loomHalo.material.color.setHex(suenoFade > 0.5 ? 0xffd27a : 0x8cc8ff)
    loomHalo.scale.setScalar(2.1 + suenoFade * 1.15 + 0.14 * sin(t * 2.2))
    sleepWaveDisc.visible = suenoFade > 0.01
    if (sleepWaveDisc.visible) {
      sleepWaveUniforms.uTime.value = t
      sleepWaveUniforms.uAlpha.value = suenoFade
    }

    // Payoff 4 (encantoSolved): se levanta la neblina del insomnio sobre todo el pueblo + haz en la Pizarra Mayor
    portalUniforms.uTime.value = t
    portalUniforms.uSolved.value = encantoFade
    portalLight.intensity = 2.0 + 0.3 * sin(t * 2.1) + encantoFade * 0.8
    portalHalo.material.opacity = 0.42 + 0.12 * sin(t * 2.0) + encantoFade * 0.22

    insomniaFog.density = 0.0102 - encantoFade * 0.0052
    insomniaFog.color.copy(fogColorBase).lerp(fogColorClear, encantoFade)
    if (scene?.background?.copy) {
      scene.background.copy(bgColorBase).lerp(bgColorClear, encantoFade)
    }
    if (sun) {
      sun.color.copy(sunColorBase).lerp(sunColorClear, encantoFade * 0.62)
      sun.intensity = 1.14 + encantoFade * 0.26
    }

    pizarraLight.color.setHex(0x98c2ff).lerp(new T.Color(0xffd278), encantoFade)
    pizarraLight.intensity = 1.6 + encantoFade * 1.75 + 0.18 * sin(t * 2.4)
    pizarraHalo.material.color.setHex(encantoFade > 0.45 ? 0xffd880 : 0x9ac8ff)
    pizarraHalo.scale.setScalar(2.1 + encantoFade * 1.5 + 0.15 * sin(t * 2.2))
    pizarraHalo.material.opacity = 0.4 + encantoFade * 0.38
    mPlazaBoardFace.emissiveIntensity = 0.26 + encantoFade * 0.46

    const showDawn = encantoFade > 0.01
    dawnBeam.visible = showDawn
    if (showDawn) {
      dawnBeamUniforms.uTime.value = t
      dawnBeamUniforms.uAlpha.value = encantoFade
    }

    // --- Animación expresiva de Amparo y Mateo ---
    const animateHost = (npc, baseYaw, phase, gestureMul) => {
      const { root: n, arms, elbows, head, torso, blink } = npc
      blink(t + phase)
      const dist = hypot(px - n.position.x, pz - n.position.z)
      const near = dist < 5.6
      const desiredYaw = near ? PI + atan2(px - n.position.x, pz - n.position.z) : baseYaw
      n.rotation.y = angleLerp(n.rotation.y, desiredYaw, step > 0 ? min(1, step * 5.2) : 1)
      torso.rotation.z = 0.022 * sin(t * 1.15 + phase)
      head.rotation.y = near ? 0.08 * sin(t * 1.5 + phase) : 0.18 * sin(t * 0.8 + phase)
      head.rotation.x = 0.04 * sin(t * 1.05 + phase)
      arms[0].rotation.x = near ? 0.5 : 0.2 + 0.12 * sin(t * 1.5 * gestureMul + phase)
      elbows[0].rotation.x = near ? 1.2 + 0.2 * sin(t * 3.4 + phase) : 0.54 + 0.16 * sin(t * 1.8 + phase)
      arms[1].rotation.x = 0.15 + 0.09 * cos(t * 1.2 + phase)
      elbows[1].rotation.x = 0.4 + 0.14 * sin(t * 1.6 + phase)
    }
    animateHost(amparo, -0.78, 0.6, 1.0 + boticaFade * 0.35)
    animateHost(mateo, 0.78, 2.3, 1.0 + etiquetasFade * 0.35)

    // --- 4 Vecinos insomnes recorriendo la plaza y leyendo letreros ---
    for (let i = 0; i < sleeplessVillagers.length; i++) {
      const st = sleeplessVillagers[i]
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
        const [rx, rz] = st.readTarget
        const lookRead = PI + atan2(rx - n.position.x, rz - n.position.z)
        st.yaw = angleLerp(st.yaw, lookRead, step > 0 ? min(1, step * 4.2) : 1)
      } else if (step > 0) {
        const [tx, tz] = st.pts[st.idx]
        const dx = tx - n.position.x
        const dz = tz - n.position.z
        const dist = hypot(dx, dz)
        if (dist < 0.24) {
          if (st.pauseAt.includes(st.idx)) st.pause = 3.0 + (i % 3) * 0.8
          st.idx = (st.idx + 1) % st.pts.length
        } else {
          const calmSpeed = st.speed * (1 - suenoFade * 0.35)
          const mv = min(dist, calmSpeed * step)
          n.position.x += (dx / dist) * mv
          n.position.z += (dz / dist) * mv
          const moveYaw = atan2(-dx, -dz)
          st.yaw = angleLerp(st.yaw, moveYaw, min(1, step * 6.5))
          st.walk += mv * 3.0
          moving = true
        }
      }

      n.rotation.y = st.yaw
      n.position.y = moving ? abs(sin(st.walk)) * 0.038 : 0
      const reading = !moving && !nearPlayer
      for (let k = 0; k < 2; k++) {
        const phase = st.walk + PI * k
        legs[k].rotation.x = moving ? 0.32 * sin(phase) + 0.04 : 0
        knees[k].rotation.x = moving ? -0.44 * max(0, cos(phase)) - 0.04 : 0
        if (nearPlayer && k === 0) {
          arms[0].rotation.x = 0.48
          elbows[0].rotation.x = 1.18 + 0.2 * sin(t * 3.6 + i)
        } else if (reading) {
          arms[k].rotation.x = 0.28 + 0.07 * sin(t * 1.9 + i + k)
          elbows[k].rotation.x = 0.72 + 0.14 * sin(t * 2.2 + i + k)
        } else {
          arms[k].rotation.x = moving ? -legs[k].rotation.x * 0.68 : 0.08 * sin(t * 1.3 + i + k)
          elbows[k].rotation.x = moving ? 0.26 - 0.12 * sin(phase) : 0.22
        }
      }
      torso.rotation.y = moving ? 0.045 * sin(st.walk) : 0.02 * sin(t * 1.2 + i)
      head.rotation.y = reading ? 0.16 * sin(t * 1.0 + i) : -torso.rotation.y
      head.rotation.x = reading ? -0.15 : 0
    }

    // Actualizar sombras de contacto de todos los personajes
    for (let i = 0; i < allCap3Npcs.length; i++) {
      const pos = allCap3Npcs[i].root.position
      dummy.position.set(pos.x, 0.026, pos.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      npcShadows.setMatrixAt(i, dummy.matrix)
    }
    npcShadows.instanceMatrix.needsUpdate = true
  }

  // Inicializar estado visual al montar
  update(0, 0, [0, 12], null, false)

  // --- 18. Limpieza exhaustiva de GPU y restauración verbatim de Cap. 1 ---
  function dispose() {
    if (disposed) return
    disposed = true

    if (root.parent) root.parent.remove(root)

    for (const [child, wasVis] of hiddenCap1Objects) {
      if (child) child.visible = wasVis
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
    spawn: [0, 12, 0],
    bounds,
    colliders,
    stations,
    getMapNodes,
    free,
    update,
    dispose,
  }
}
