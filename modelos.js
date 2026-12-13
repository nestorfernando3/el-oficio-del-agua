import * as T from 'three'
const _bundleModels =
  typeof globalThis !== 'undefined' && globalThis.__MACONDO_BUNDLE__ && globalThis.__MACONDO_BUNDLE__.MODELOS
    ? globalThis.__MACONDO_BUNDLE__.MODELOS
    : null
const data = Object.assign({}, typeof MODELOS !== 'undefined' ? MODELOS : {}, _bundleModels || {})
const cache = new Map()
const envCache = new WeakMap()

export function registerModels(extra = {}) {
  if (!extra || typeof extra !== 'object') return
  Object.assign(data, extra)
}

export function listModelNames() {
  return Object.keys(data)
}

function decode(encoded, Type) {
  const raw = atob(encoded),
    b = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i)
  return new Type(b.buffer)
}

export function hasModel(name, part) {
  if (!data || !data[name]) return false
  if (!part) return Object.keys(data[name]).length > 0
  return Boolean(data[name][name + '_' + part])
}

export function createEnvMap(gl) {
  if (envCache.has(gl)) return envCache.get(gl)
  const pmrem = new T.PMREMGenerator(gl)
  pmrem.compileEquirectangularShader()
  const envScene = new T.Scene()
  const domeGeo = new T.SphereGeometry(20, 32, 20)
  const domeMat = new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: `varying vec3 vPos; void main() { vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec3 vPos;
      void main() {
        float y = vPos.y;
        vec3 zenith = vec3(0.28, 0.56, 0.78);
        vec3 midSky = vec3(0.76, 0.87, 0.84);
        vec3 horizon = vec3(1.18, 0.90, 0.58);
        vec3 earth = vec3(0.46, 0.29, 0.19);
        vec3 river = vec3(0.14, 0.36, 0.34);
        vec3 col = y >= 0.0
          ? mix(horizon, mix(midSky, zenith, smoothstep(0.18, 0.85, y)), smoothstep(0.0, 0.34, y))
          : mix(horizon * 0.72, mix(earth, river, smoothstep(0.15, 0.75, abs(vPos.x))), smoothstep(0.0, 0.45, -y));
        vec3 sunDir = normalize(vec3(-0.56, 0.58, 0.42));
        float sunAmt = max(0.0, dot(vPos, sunDir));
        col += vec3(1.8, 1.38, 0.82) * pow(sunAmt, 14.0);
        col += vec3(2.8, 2.35, 1.65) * pow(sunAmt, 96.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const dome = new T.Mesh(domeGeo, domeMat)
  envScene.add(dome)
  const envRT = pmrem.fromScene(envScene, 0.035)
  domeGeo.dispose()
  domeMat.dispose()
  pmrem.dispose()
  envCache.set(gl, envRT.texture)
  return envRT.texture
}

export function geometry(name, part) {
  const k = part ? name + '_' + part : name
  if (cache.has(k)) return cache.get(k)
  const entry = data[name]
  const [v, n, c, i, a] = part ? entry[k] : Object.values(entry)[0]
  const g = new T.BufferGeometry()
  g.name = k
  const posArr = Float32Array.from(decode(v, Int16Array), (p) => p / (part === 'head' ? 16000 : 1000))
  const kindArr = decode(a, Uint8Array)
  const rawCol = decode(c, Uint8Array)

  // Eliminate coplanar wood/iron z-fighting on colonial benches by cleanly separating dark iron rails from wood slats & armrests
  if (name === 'banca_plaza_caribena') {
    for (let vi = 0; vi < kindArr.length; vi++) {
      const px = posArr[vi * 3]
      const py = posArr[vi * 3 + 1]
      const pz = posArr[vi * 3 + 2]
      if (kindArr[vi] === 3) {
        if (Math.abs(px) > 0.68 && py > 0.56 && py < 0.7) posArr[vi * 3 + 1] = py + 0.012
        continue
      }
      if (kindArr[vi] !== 6) continue
      const r = rawCol[vi * 3]
      const gch = rawCol[vi * 3 + 1]
      if (r > 125 && gch > 85) continue // keep golden brass rivets sitting cleanly on top of slats
      if (py > 0.54 && py < 0.72) posArr[vi * 3 + 1] = py - 0.034
      else if (py > 0.36) posArr[vi * 3 + 1] = py - 0.016
      if (py > 0.5 && pz < -0.1) posArr[vi * 3 + 2] = pz - 0.014
    }
  }

  g.setAttribute('position', new T.BufferAttribute(posArr, 3))
  g.setAttribute('normal', new T.BufferAttribute(decode(n, Int8Array), 3, true))
  g.setAttribute('materialKind', new T.BufferAttribute(kindArr, 1))
  const colArr = new Float32Array(rawCol.length)
  if (part === 'head') {
    for (let j = 0; j < rawCol.length; j++) colArr[j] = (rawCol[j] / 255) ** 2
  } else {
    const isRiverStone =
      name === 'canto_rodado_grande' ||
      name === 'canto_rodado_mediano' ||
      name === 'formacion_orilla_rocas'
    // Lift pitch-black BVH AO crevices smoothly (especially on wooden slats & masonry) without flattening contrast
    for (let vi = 0; vi < kindArr.length; vi++) {
      const j = vi * 3
      let r = (rawCol[j] / 255) ** 2
      let gv = (rawCol[j + 1] / 255) ** 2
      let b = (rawCol[j + 2] / 255) ** 2
      const k = kindArr[vi]
      const floor = k === 1 || k === 2 || k === 3 ? 0.145 : k === 6 ? 0.045 : 0.065
      const lum = 0.299 * r + 0.587 * gv + 0.114 * b
      if (lum < floor) {
        const target = floor + lum * 0.35
        if (lum > 1e-4) {
          const s = target / lum
          r = Math.min(1, r * s)
          gv = Math.min(1, gv * s)
          b = Math.min(1, b * s)
        } else {
          r = floor * 1.12
          gv = floor * 0.92
          b = floor * 0.72
        }
      }
      if (isRiverStone) {
        // Sculpted warm ivory-limestone crown + subtle cool damp waterline shading at base
        const py = posArr[vi * 3 + 1]
        const crown = Math.max(0, Math.min(1, py / 0.5))
        const shade = 0.64 + 0.32 * crown
        const wet = 1 - Math.max(0, Math.min(1, (0.22 - py) / 0.22)) * 0.26
        r *= 0.78 * shade * wet
        gv *= 0.76 * shade * (0.94 + 0.06 * wet)
        b *= 0.71 * shade
      }
      colArr[j] = r
      colArr[j + 1] = gv
      colArr[j + 2] = b
    }
  }
  g.setAttribute('color', new T.BufferAttribute(colArr, 3))
  g.setIndex(new T.BufferAttribute(decode(i, Uint16Array), 1))
  if (part === 'head') {
    const kind = g.attributes.materialKind
    const closed = g.attributes.position.clone()
    for (let j = 0; j < closed.count; j++) {
      const group = kind.getX(j)
      if (group !== 4 && group !== 5) continue
      const x = Math.abs(closed.getX(j)) - 0.038
      const center = 1.605 + 9 * x * x
      const y = closed.getY(j)
      closed.setY(j, center + (group === 5 ? 0.15 * (y - 1.615) : 0.009 * (y - 1.61)))
      if (group === 4) closed.setZ(j, closed.getZ(j) + 0.012)
    }
    g.morphAttributes.position = [closed]
  }
  cache.set(k, g)
  return g
}

// Keep face warm skin shading crisp for retratos.cjs & gallery().
const face = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  specular: 0x201519,
  shininess: 24,
})

// Calibrated PBR body/prop material with automatic metallic luster on materialKind 6 (gold/bronze/brass)
// and warm emissive glow on materialKind 8 (amber lantern glass).
const skin = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.78,
  metalness: 0.04,
  envMapIntensity: 0.65,
})
skin.customProgramCacheKey = () => 'modelos-pbr-v2'
skin.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute float materialKind; varying float vMatKind;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvMatKind = materialKind;',
    )
  shader.fragmentShader =
    'varying float vMatKind;\n' +
    shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        if (vMatKind > 5.5 && vMatKind < 6.5) roughnessFactor = 0.24;
        else if (vMatKind > 0.5 && vMatKind < 1.5) roughnessFactor = 0.64;
        else if (vMatKind > 2.5 && vMatKind < 3.5) roughnessFactor = 0.66;`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        if (vMatKind > 5.5 && vMatKind < 6.5) metalnessFactor = 0.84;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (vMatKind > 7.5) totalEmissiveRadiance += diffuseColor.rgb * 1.35 + vec3(0.45, 0.25, 0.05);`,
      )
}

export function prop(parent, id, x = 0, y = 0, z = 0, scale = 1, rotation = 0) {
  const m = new T.Mesh(geometry(id), skin)
  parent.add(m)
  m.position.set(x, y, z)
  m.scale.setScalar(scale)
  m.rotation.y = rotation
  m.receiveShadow = true
  return m
}

export function inhabitant(scene, name, x, z, size = 1) {
  const root = new T.Group(),
    legs = [],
    knees = [],
    arms = [],
    elbows = []
  root.name = name
  root.position.set(x, 0, z)
  root.scale.setScalar(size)
  scene.add(root)
  function segment(parent, id, pivot, origin = [0, 0, 0]) {
    const joint = new T.Group()
    joint.position.fromArray(pivot).sub(new T.Vector3(...origin))
    parent.add(joint)
    const m = new T.Mesh(geometry(name, id), id === 'head' ? face : skin)
    m.position.fromArray(pivot).negate()
    m.receiveShadow = true
    joint.add(m)
    joint.name = id
    return joint
  }
  for (const k of [-1, 1]) {
    const suffix = k === -1 ? 'L' : 'R',
      hip = [k * 0.099, 0.878, 0],
      shoulder = [k * (['viajero', 'saul', 'remero', 'melchor', 'mateo', 'coronel', 'maquinista', 'pregonero'].includes(name) ? 0.216 : 0.196), 1.36, 0]
    const leg = segment(root, 'thigh' + suffix, hip)
    const arm = segment(root, 'arm' + suffix, shoulder)
    legs.push(leg)
    arms.push(arm)
    knees.push(segment(leg, 'shin' + suffix, [k * 0.099, 0.49, 0], hip))
    elbows.push(segment(arm, 'forearm' + suffix, [shoulder[0], 1.089, 0], shoulder))
    arm.rotation.z = k * 0.105
  }
  const torso = segment(root, 'torso', [0, 0.93, 0])
  const head = segment(torso, 'head', [0, 1.464, 0], [0, 0.93, 0])
  const eyes = head.children[0]
  function blink(t) {
    const beat = (t + name.length * 0.61) % 4.6
    eyes.morphTargetInfluences[0] = Math.exp(-(((beat - 2.7) / 0.067) ** 2))
  }
  return { root, legs, knees, arms, elbows, head, torso, blink }
}

// Reuse the exact joint hierarchy and materials from the campaign (all 18 saga characters).
export function gallery(gl, { ensureChapterModels } = {}) {
  const allRows = [
    [
      'viajero',
      'El viajero',
      'El puente',
      'Lleva en el morral la última carta en la que su madre escribió su nombre.',
      'cap-01-aldea-del-agua',
    ],
    [
      'elena',
      'Elena',
      'Las lavanderas',
      'Reconoce las lluvias por el peso que dejan en una sábana.',
      'cap-01-aldea-del-agua',
    ],
    [
      'ines',
      'Inés',
      'Las begonias',
      'Cada tarde guarda en los platos de las macetas el agua del día siguiente.',
      'cap-01-aldea-del-agua',
    ],
    [
      'saul',
      'Saúl',
      'La platería',
      'Sabe cuándo un pez de plata va a respirar por el sonido de su martillo.',
      'cap-01-aldea-del-agua',
    ],
    [
      'tomasa',
      'Tomasa',
      'El tendedero',
      'Orienta las veletas para que su hermano encuentre el camino de regreso.',
      'cap-01-aldea-del-agua',
    ],
    [
      'jacinta',
      'Jacinta',
      'La feria del hielo',
      'Encerró en una caja de cedro el ruido de la primera lluvia.',
      'cap-01-aldea-del-agua',
    ],
    [
      'remero',
      'El remero',
      'El embarcadero',
      'Todas las mañanas recoge las semillas que traen las canoas vacías.',
      'cap-01-aldea-del-agua',
    ],
    [
      'alfarera',
      'La alfarera',
      'Los hornos',
      'Conserva en el barro las voces de quienes beben de sus vasijas.',
      'cap-01-aldea-del-agua',
    ],
    [
      'melchor',
      'Melchor',
      'Época II · Carro de los Imanes',
      'Trae en su morral lingotes de hierro, mapas de mares lejanos y la paciencia de quien cruzó siete ríos.',
      'cap-02-caravana-del-hielo',
    ],
    [
      'candelaria',
      'Candelaria',
      'Época II · Carpa del Hielo',
      'Sabe pulir lentes de bronce y leer en el brillo del hielo el agua que bajó de la sierra.',
      'cap-02-caravana-del-hielo',
    ],
    [
      'amparo',
      'Amparo',
      'Época III · Botica Nocturna',
      'Mide infusiones de toronjil y rocío lunar para mantener despierto el recuerdo cuando falta el descanso.',
      'cap-03-vigilia-de-los-nombres',
    ],
    [
      'mateo',
      'Mateo',
      'Época III · Mesa de Tintas',
      'Lleva los dedos manchados de tinta de nogal y un morral lleno de cordeles para rotular la aldea entera.',
      'cap-03-vigilia-de-los-nombres',
    ],
    [
      'coronel',
      'El Platero',
      'Época IV · Taller de Platería',
      'Prefiere el timbre limpio del yunque a las promesas largas y mide la tarde por el temple del oro.',
      'cap-04-tiempo-detenido',
    ],
    [
      'soledad',
      'Soledad',
      'Época IV · Corredor de las Cartas',
      'Custodia en la galería de sombra las cartas sin fecha y los hilos que unen la casa con la plaza.',
      'cap-04-tiempo-detenido',
    ],
    [
      'maquinista',
      'El Maquinista',
      'Época V · Semáforo de la Vía',
      'Mide las distancias del trópico en paladas de carbón, gotas de aceite y silbidos de bronce.',
      'cap-05-tren-amarillo',
    ],
    [
      'proyeccionista',
      'La Proyeccionista',
      'Época V · Carpa del Cinematógrafo',
      'Hace caminar las sombras sobre la lona con el pulso exacto de una muñeca paciente.',
      'cap-05-tren-amarillo',
    ],
    [
      'archivista',
      'La Archivista',
      'Época VI · Mesa de los Pergaminos',
      'Custodia los folios que ningún aguacero pudo borrar y lee el hilo secreto que une cada época.',
      'cap-06-diluvio-y-pergaminos',
    ],
    [
      'pregonero',
      'El Pregonero',
      'Época VI · Pasarela de los Diques',
      'Mide la altura del agua con una vara de cedro y anuncia cuándo el viento cambia de rumbo.',
      'cap-06-diluvio-y-pergaminos',
    ],
  ]
  const s = new T.Scene(),
    cam = new T.OrthographicCamera(-2, 2, 1, -1, 0.1, 30)
  const sun = new T.DirectionalLight(0xffeee2, 2.24),
    rim = new T.DirectionalLight(0xffd098, 2.85)
  sun.position.set(-4, 4, 5)
  rim.position.set(4, 3, -2)
  s.add(sun, rim, new T.HemisphereLight(0xe1eeff, 0xffd1bf, 1.31))
  s.background = new T.Color(0x10393a)
  s.environment = createEnvMap(gl)

  const actorCache = new Map()
  function ensureActor(name) {
    if (actorCache.has(name)) return actorCache.get(name)
    if (!hasModel(name, 'head')) return null
    const person = inhabitant(s, name, 0, 0)
    person.root.rotation.set(0, Math.PI + 0.145, 0)
    person.head.rotation.set(0, 0, 0)
    person.root.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(person.head)
    const minY = Math.min(box.min.y, 1.44)
    const maxY = Math.max(box.max.y, 1.76) + 0.036
    const spanY = maxY - minY
    const spanX = box.max.x - box.min.x + 0.05
    const frame = {
      centerY: Math.max(1.6, maxY - 0.255),
      zoomHalf: Math.min(0.312, Math.max(0.255, spanY * 0.52, spanX * 0.38)),
      cameoHalf: Math.min(0.22, Math.max(0.185, spanY * 0.5, spanX * 0.42)),
    }
    const entry = { person, frame }
    actorCache.set(name, entry)
    return entry
  }

  const baseEntries = allRows.slice(0, 8).map(([name]) => ensureActor(name))
  const rows = [...allRows]
  const ui = document.getElementById('reparto')
  let i = 0,
    angle = 0.145,
    zoom = true,
    drag = null,
    loadToken = 0

  function showCurrent() {
    const [name, title, place, bio, slug] = rows[i]
    ui.querySelector('h2').textContent = title
    ui.querySelector('p').textContent = bio
    for (const { person } of actorCache.values()) person.root.visible = false
    const existing = ensureActor(name)
    if (existing) {
      ui.querySelector('small').textContent = place + '   ·   ' + (i + 1) + ' / ' + rows.length
      existing.person.root.visible = true
      return
    }
    ui.querySelector('small').textContent = place + '   ·   Cargando retrato…'
    if (typeof ensureChapterModels === 'function' && slug) {
      const tok = ++loadToken
      ensureChapterModels(slug)
        .then(() => {
          if (tok !== loadToken || rows[i][0] !== name) return
          const loaded = ensureActor(name)
          ui.querySelector('small').textContent = place + '   ·   ' + (i + 1) + ' / ' + rows.length
          if (loaded) loaded.person.root.visible = true
        })
        .catch(() => {
          if (tok !== loadToken) return
          ui.querySelector('small').textContent = place + '   ·   ' + (i + 1) + ' / ' + rows.length
        })
    }
  }

  function step(d) {
    i = (i + rows.length + d) % rows.length
    angle = 0.145
    loadToken++
    showCurrent()
  }
  ui.querySelector('#anterior').onclick = () => step(-1)
  ui.querySelector('#siguiente').onclick = () => step(1)
  ui.querySelector('#detalle').onclick = (e) => {
    zoom = !zoom
    e.target.textContent = zoom ? 'Cuerpo entero' : 'Acercar'
  }
  ui.onpointerdown = (e) => {
    if (e.target.closest('button')) return
    drag = e.clientX
    ui.setPointerCapture(e.pointerId)
  }
  ui.onpointermove = (e) => {
    if (drag !== null) {
      angle += (e.clientX - drag) * 0.012
      drag = e.clientX
    }
  }
  ui.onlostpointercapture = () => (drag = null)
  const cameos = new Map()
  return {
    cameo(id) {
      if (cameos.has(id)) return cameos.get(id)
      const size = 288
      const card = document.createElement('canvas')
      card.width = card.height = size
      card.className = 'cameo'
      card.setAttribute('aria-hidden', 'true')
      const target = new T.WebGLRenderTarget(size, size, { samples: 4 })
      target.texture.colorSpace = T.SRGBColorSpace
      const prior = gl.getRenderTarget()
      const pixels = new Uint8Array(size * size * 4)
      const baseEntry = baseEntries[id]
      const frame = baseEntry?.frame || { centerY: 1.61, cameoHalf: 0.185 }
      const ch = frame.cameoHalf
      const camera = new T.OrthographicCamera(-ch, ch, ch, -ch, 0.1, 30)
      camera.position.set(0, frame.centerY, 6)
      for (const { person } of actorCache.values()) person.root.visible = false
      const { root, head, blink } = baseEntry.person
      root.visible = true
      root.rotation.y = Math.PI + 0.12
      head.rotation.set(0, 0, 0)
      blink(0)
      gl.setRenderTarget(target)
      gl.render(s, camera)
      gl.readRenderTargetPixels(target, 0, 0, size, size, pixels)
      gl.setRenderTarget(prior)
      target.dispose()
      const context = card.getContext('2d'),
        img = context.createImageData(size, size)
      const row = size * 4
      for (let y = 0; y < size; y++)
        img.data.set(pixels.subarray(row * y, row * (y + 1)), row * (size - y - 1))
      context.putImageData(img, 0, 0)
      cameos.set(id, card)
      return card
    },
    setExtraRows() {},
    open(startSlug = null) {
      zoom = true
      if (typeof startSlug === 'string' && startSlug) {
        const idx = rows.findIndex((r) => r[4] === startSlug)
        if (idx >= 0) i = idx
      } else {
        i = 0
      }
      ui.querySelector('#detalle').textContent = 'Cuerpo entero'
      ui.hidden = false
      step(0)
    },
    step,
    rotate(delta) {
      angle += delta
    },
    render(t, ratio) {
      const entry = actorCache.get(rows[i][0])
      if (!entry) {
        gl.render(s, cam)
        return
      }
      const { root, elbows, head, torso, blink } = entry.person
      blink(t)
      root.rotation.y = Math.PI + angle
      elbows[0].rotation.x = 0.22 + 0.048 * Math.sin(t * 2)
      elbows[1].rotation.x = 0.3
      head.rotation.y = 0.074 * Math.sin(t)
      head.rotation.z = 0.021 * Math.sin(0.97 * t + i)
      torso.rotation.z = 0.013 * Math.sin(2 * t)
      const frame = entry.frame || { centerY: 1.598, zoomHalf: 0.255 }
      const portrait = ratio < 0.96,
        h = (zoom ? frame.zoomHalf : 1.09) * (portrait ? 1.58 : 1)
      cam.left = -h * ratio
      cam.right = h * ratio
      cam.top = h
      cam.bottom = -h
      cam.updateProjectionMatrix()
      cam.position.set(
        portrait ? 0 : -h * ratio * 0.41,
        (zoom ? frame.centerY : 0.96) - (portrait ? h * 0.28 : 0),
        6,
      )
      gl.render(s, cam)
    },
  }
}
