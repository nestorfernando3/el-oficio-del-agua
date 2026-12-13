// Controlador del Capítulo 4 (cap-04-tiempo-detenido) — El tiempo detenido y los talleres.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.
// Conecta la tarde detenida en ámbar-sepia, 3 pruebas táctiles, Encanto 3D (La Platería Secreta del Patio),
// cuaderno, mapa, epílogo y persistencia aislada en macondo-cronica-v1.

import {
  CAP4_META,
  CAP4_PRUEBAS,
  CAP4_ENCANTO,
  CAP4_FINAL,
  CAP4_ESTAMPAS,
  CAP4_REPARTO,
  CAP4_VECINOS,
} from './narrativa.js'
import { mountCap4Scene } from './escena.js'
import { runCap4Trial } from './pruebas.js'
import { createPlateriaRoom } from './encanto.js'

export const CAP4_SLUG = 'cap-04-tiempo-detenido'
export const CAP4_SUBTITLE = CAP4_META.subtitle || 'Época IV · El tiempo detenido y los talleres'
export const CAP4_SPAWN = Object.freeze({ x: -20, y: 0, z: 12, yaw: 0 })

const CHRONICLE_STORAGE_KEY = 'macondo-cronica-v1'
const NEXT_CHAPTER_SLUG = 'cap-05-tren-amarillo'
const TRIAL_IDS = ['cap4_peces', 'cap4_cartas', 'cap4_reloj']
const DEFAULT_WORLD_KEYS = 'WASD  Caminar　·　E  Interactuar　·　Espacio  Memoria　·　J  Cuaderno'
const INDOOR_KEYS = 'WASD  Caminar　·　E  Avivar taller　·　Esc  Salir'

const CAP4_SEPIA_MOOD = Object.freeze({
  bloom: 0.34,
  threshold: 0.94,
  exposure: 1.01,
  vignette: 0.36,
  warmth: 0.24,
})

const CAP4_AWAKENED_MOOD = Object.freeze({
  bloom: 0.38,
  threshold: 0.91,
  exposure: 1.03,
  vignette: 0.28,
  warmth: 0.18,
})

const DEFAULT_STATIONS = [
  {
    id: 'cap4_peces',
    kind: 'trial',
    x: -34,
    z: -18,
    ix: -31.2,
    iz: -16.2,
    radius: 4.8,
    title: 'Taller de Platería',
    shortLabel: 'Platería',
    prompt: 'Taller de Platería · El Platero',
    character: 'El Platero',
    artKey: 'cap4_plateria_peces',
  },
  {
    id: 'cap4_cartas',
    kind: 'trial',
    x: -34,
    z: 18,
    ix: -31.0,
    iz: 16.5,
    radius: 4.8,
    title: 'Corredor de las Cartas',
    shortLabel: 'Cartas',
    prompt: 'Corredor de las Cartas · Soledad',
    character: 'Soledad',
    artKey: 'cap4_cartas_sin_fecha',
  },
  {
    id: 'cap4_reloj',
    kind: 'trial',
    x: -20,
    z: -28,
    ix: -20,
    iz: -24.4,
    radius: 4.8,
    title: 'Torre del Reloj Detenido',
    shortLabel: 'Reloj',
    prompt: 'Torre del Reloj Detenido',
    character: 'Relojero',
    artKey: 'cap4_reloj_detenido',
  },
  {
    id: 'cap4_encanto',
    kind: 'encanto',
    x: -44,
    z: 0,
    ix: -40.2,
    iz: 0,
    radius: 5.4,
    title: 'Patio de la Platería Secreta',
    shortLabel: 'Platería secreta',
    prompt: 'Entrar a La Platería Secreta del Patio',
    character: 'El Platero',
    artKey: 'cap4_taller_secreto',
  },
  {
    id: 'cap4_cierre',
    kind: 'epilogue',
    x: -20,
    z: -6,
    radius: 4.4,
    title: 'Fuente del Patio Quieto',
    shortLabel: 'Fuente',
    prompt: 'Fuente del Patio Quieto',
    character: 'Fuente',
    artKey: 'cap4_final_tiempo',
  },
]

const DEFAULT_COLLIDERS = [
  [-34, -18, 2.2, 1.6],
  [-34, 18, 2.4, 1.5],
  [-20, -28, 2.0, 2.0],
  [-44, 0, 3.1, 2.9],
  [-20, -6, 2.0, 2.0],
]

const { abs, hypot, min, max, PI: pi } = Math
const $ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null)

function getTrialMeta(id) {
  if (Array.isArray(CAP4_PRUEBAS)) {
    return CAP4_PRUEBAS.find((entry) => entry.id === id) || null
  }
  return CAP4_PRUEBAS?.[id] || null
}

function hitsCollider(col, x, z) {
  if (!col) return false
  if (Array.isArray(col)) {
    const [cx, cz, hw, hd] = col
    return abs(x - cx) < hw && abs(z - cz) < hd
  }
  if (typeof col === 'object') {
    if (Number.isFinite(col.minX) && Number.isFinite(col.maxX)) {
      return x > col.minX - 0.29 && x < col.maxX + 0.29 && z > col.minZ - 0.29 && z < col.maxZ + 0.29
    }
    const cx = Number.isFinite(col.cx) ? col.cx : col.x
    const cz = Number.isFinite(col.cz) ? col.cz : col.z
    if (!Number.isFinite(cx) || !Number.isFinite(cz)) return false
    const hw = Number.isFinite(col.hw) ? col.hw : Number.isFinite(col.w) ? col.w * 0.5 + 0.29 : 1.0
    const hd = Number.isFinite(col.hd) ? col.hd : Number.isFinite(col.d) ? col.d * 0.5 + 0.29 : 1.0
    return abs(x - cx) < hw && abs(z - cz) < hd
  }
  return false
}

function stationDistance(st, p) {
  const dCenter = hypot(p.x - st.x, p.z - st.z)
  if (Number.isFinite(st.ix) && Number.isFinite(st.iz)) {
    return min(dCenter, hypot(p.x - st.ix, p.z - st.iz))
  }
  return dCenter
}

function makeButton(area, label, onclick, primary = false) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = onclick
  if (primary) b.className = 'primary'
  area.append(b)
  return b
}

export function createCap4Chapter(ctx = {}) {
  let active = false
  let sceneHandle = null
  let plateria = null
  let savedAtmosphere = null
  let savedSubtitle = 'El oficio del agua'
  let savedExitHandler = null
  let manualTargetId = null
  let journalTab = 0
  let whisperIdx = 0
  let lastYaw = 0
  let lastInside = false
  let outdoorReturnPose = null
  let mapImg = null
  let mapImgSrc = ''

  const state = {
    trials: new Set(),
    encanto: false,
    completed: false,
  }

  function readChronicleRaw() {
    try {
      const raw = localStorage.getItem(CHRONICLE_STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : null
    } catch {
      return null
    }
  }

  function loadState() {
    const storeChapter = ctx.chronicle?.getState?.()?.chapters?.[CAP4_SLUG]
    const rawChapter = readChronicleRaw()?.chapters?.[CAP4_SLUG]
    const src = { ...(rawChapter || {}), ...(storeChapter || {}) }
    const trialsArr = Array.isArray(src.trials)
      ? src.trials.filter((id) => TRIAL_IDS.includes(id))
      : []
    state.trials = new Set(trialsArr)
    state.encanto = Boolean(src.encanto)
    state.completed = Boolean(src.completed)
  }

  function getSerializedState() {
    return {
      trials: TRIAL_IDS.filter((id) => state.trials.has(id)),
      encanto: Boolean(state.encanto),
      completed: Boolean(state.completed),
    }
  }

  function saveState({ markCompleted = false } = {}) {
    const payload = getSerializedState()
    if (markCompleted) {
      state.completed = true
      payload.completed = true
      payload.ending = 'talleres'
      if (typeof ctx.chronicle?.markCompleted === 'function') {
        ctx.chronicle.markCompleted(CAP4_SLUG, 'talleres')
      }
    }

    if (typeof ctx.chronicle?.setChapterState === 'function') {
      ctx.chronicle.setChapterState(CAP4_SLUG, payload)
    } else if (typeof ctx.chronicle?.updateChapter === 'function') {
      ctx.chronicle.updateChapter(CAP4_SLUG, payload)
    }

    // Keep chronicle in-memory reference synced without touching Cap. 1 keys
    try {
      const mem = ctx.chronicle?.getState?.()
      if (mem && mem.chapters && mem.chapters[CAP4_SLUG]) {
        Object.assign(mem.chapters[CAP4_SLUG], payload)
      }
    } catch {}

    // Persist strictly inside macondo-cronica-v1 chapters['cap-04-tiempo-detenido']
    try {
      const cur = readChronicleRaw() || {
        version: 1,
        current: CAP4_SLUG,
        unlocked: ['cap-01-aldea-del-agua', CAP4_SLUG],
        freeSelect: true,
        chapters: {
          'cap-01-aldea-del-agua': { completed: false, ending: null },
        },
      }
      cur.version = 1
      cur.chapters = cur.chapters && typeof cur.chapters === 'object' ? cur.chapters : {}
      cur.chapters[CAP4_SLUG] = {
        ...(cur.chapters[CAP4_SLUG] || {}),
        ...payload,
      }
      if (!Array.isArray(cur.unlocked)) cur.unlocked = ['cap-01-aldea-del-agua']
      if (!cur.unlocked.includes(CAP4_SLUG)) cur.unlocked.push(CAP4_SLUG)
      if (markCompleted && !cur.unlocked.includes(NEXT_CHAPTER_SLUG)) {
        cur.unlocked.push(NEXT_CHAPTER_SLUG)
      }
      localStorage.setItem(CHRONICLE_STORAGE_KEY, JSON.stringify(cur))
    } catch {}
  }

  function getStations() {
    const extra = Array.isArray(sceneHandle?.stations) ? sceneHandle.stations : []
    return DEFAULT_STATIONS.map((base) => {
      const match = extra.find((s) => s && (s.id === base.id || s.slug === base.id))
      if (!match) return base
      return {
        ...base,
        x: Number.isFinite(match.x) ? match.x : base.x,
        z: Number.isFinite(match.z) ? match.z : base.z,
        ix: Number.isFinite(match.interactX)
          ? match.interactX
          : Number.isFinite(match.ix)
            ? match.ix
            : base.ix,
        iz: Number.isFinite(match.interactZ)
          ? match.interactZ
          : Number.isFinite(match.iz)
            ? match.iz
            : base.iz,
        radius: Number.isFinite(match.radius) ? max(base.radius, match.radius) : base.radius,
        title: match.title || match.label || match.name || base.title,
        prompt: match.prompt || base.prompt,
      }
    })
  }

  function getActiveColliders() {
    if (sceneHandle && Array.isArray(sceneHandle.colliders) && sceneHandle.colliders.length > 0) {
      return sceneHandle.colliders
    }
    return DEFAULT_COLLIDERS
  }

  function isReadyForEpilogue() {
    return TRIAL_IDS.every((id) => state.trials.has(id)) && state.encanto
  }

  function getPlayerPos() {
    return ctx.p || ctx.player?.root?.position || { x: CAP4_SPAWN.x, y: 0, z: CAP4_SPAWN.z }
  }

  function setPlayerPose(x, z, yaw = 0) {
    lastYaw = yaw
    if (typeof ctx.setPose === 'function') {
      ctx.setPose(x, z, yaw)
      return
    }
    const pos = getPlayerPos()
    if (typeof pos.set === 'function') pos.set(x, 0, z)
    else {
      pos.x = x
      pos.y = 0
      pos.z = z
    }
    if (typeof ctx.setYaw === 'function') ctx.setYaw(yaw)
    if (ctx.player?.root?.rotation) ctx.player.root.rotation.y = yaw
  }

  function ensureMapImage() {
    const src = ctx.art?.[CAP4_META.mapaArte || 'cap4_mapa_talleres']
    if (!src) return null
    if (mapImg && mapImgSrc === src) return mapImg
    mapImgSrc = src
    mapImg = new Image()
    mapImg.onload = () => {
      if (typeof ctx.redrawMap === 'function') ctx.redrawMap()
      else {
        const atlas = $('#atlas')
        if (atlas && !$('#panel')?.hidden && $('#panel')?.dataset?.view === 'map') {
          drawMap(atlas, getPlayerPos())
        }
      }
    }
    mapImg.src = src
    return mapImg
  }

  function renderStoryArt(key, caption = '', isEnding = false) {
    if (typeof ctx.storyArtHTML === 'function') {
      return ctx.storyArtHTML(key, caption, isEnding)
    }
    const src = key && ctx.art?.[key]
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

  function openStory(tag, title, body, actions, lock = false) {
    if (typeof ctx.story === 'function') {
      ctx.story(tag, title, body, actions, lock)
      return
    }
    ctx.modal?.('story', lock)
    const a = $('#story')
    if (!a) return
    a.innerHTML =
      '<h2>' + title + '</h2><div class="eyebrow">' + tag + '</div>' + body + '<div class="choices"></div>'
    const row = a.lastElementChild
    actions.forEach(([label, cb], idx) => makeButton(row, label, cb, idx === 0))
  }

  function syncIndoorHud(inside, label = CAP4_ENCANTO.titulo) {
    lastInside = Boolean(inside)
    if (typeof document === 'undefined') return
    document.body.classList.toggle('indoor', lastInside)
    const exitBtn = $('#exit')
    if (exitBtn) exitBtn.hidden = !lastInside
    const headerSmall = $('header small')
    if (headerSmall) {
      headerSmall.textContent = lastInside ? label || 'La Platería Secreta del Patio' : CAP4_SUBTITLE
    }
    const aside = $('aside')
    if (aside) aside.textContent = lastInside ? INDOOR_KEYS : ctx.worldKeys || DEFAULT_WORLD_KEYS
  }

  function handleEncantoSolved() {
    if (state.encanto) return
    state.encanto = true
    if (manualTargetId === 'cap4_encanto') manualTargetId = null
    saveState()
  }

  function enterPlateria() {
    if (!plateria || plateria.active) return
    const pos = getPlayerPos()
    outdoorReturnPose = {
      x: pos.x,
      z: pos.z,
      yaw: typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw,
    }
    plateria.enter?.()
    syncIndoorHud(true, CAP4_ENCANTO.titulo || 'La Platería Secreta del Patio')
    ctx.audio?.setMode?.('indoor')
    if (typeof ctx.say === 'function' && CAP4_ENCANTO.intro) {
      ctx.say(CAP4_ENCANTO.intro, 6000)
    }
  }

  function leaveEncanto() {
    if (!plateria?.active) return
    plateria.leave?.()
    syncIndoorHud(false)
    ctx.audio?.setMode?.(CAP4_META.musica || 'musica_talleres')
    const pos = getPlayerPos()
    if (!free(pos.x, pos.z) || hypot(pos.x + 44, pos.z) > 18) {
      const ret = outdoorReturnPose || { x: -39.5, z: 0, yaw: 0 }
      setPlayerPose(ret.x, ret.z, ret.yaw || 0)
    }
  }

  function snapshotAtmosphere() {
    const { scene, sky, sun, hemi } = ctx
    savedAtmosphere = {
      bg: scene?.background?.clone ? scene.background.clone() : null,
      fogColor: scene?.fog?.color?.clone ? scene.fog.color.clone() : null,
      fogDensity: scene?.fog?.density,
      skyColor: sky?.material?.color?.clone ? sky.material.color.clone() : null,
      sunColor: sun?.color?.clone ? sun.color.clone() : null,
      sunIntensity: sun?.intensity,
      sunPos: sun?.position?.clone ? sun.position.clone() : null,
      hemiColor: hemi?.color?.clone ? hemi.color.clone() : null,
      hemiGround: hemi?.groundColor?.clone ? hemi.groundColor.clone() : null,
      hemiIntensity: hemi?.intensity,
    }
  }

  function restoreAtmosphere() {
    const { scene, sky, sun, hemi, post } = ctx
    if (savedAtmosphere) {
      if (savedAtmosphere.bg && scene?.background?.copy) scene.background.copy(savedAtmosphere.bg)
      if (savedAtmosphere.fogColor && scene?.fog?.color?.copy) scene.fog.color.copy(savedAtmosphere.fogColor)
      if (Number.isFinite(savedAtmosphere.fogDensity) && scene?.fog) scene.fog.density = savedAtmosphere.fogDensity
      if (savedAtmosphere.skyColor && sky?.material?.color?.copy) sky.material.color.copy(savedAtmosphere.skyColor)
      if (savedAtmosphere.sunColor && sun?.color?.copy) sun.color.copy(savedAtmosphere.sunColor)
      if (Number.isFinite(savedAtmosphere.sunIntensity) && sun) sun.intensity = savedAtmosphere.sunIntensity
      if (savedAtmosphere.sunPos && sun?.position?.copy) sun.position.copy(savedAtmosphere.sunPos)
      if (savedAtmosphere.hemiColor && hemi?.color?.copy) hemi.color.copy(savedAtmosphere.hemiColor)
      if (savedAtmosphere.hemiGround && hemi?.groundColor?.copy) hemi.groundColor.copy(savedAtmosphere.hemiGround)
      if (Number.isFinite(savedAtmosphere.hemiIntensity) && hemi) hemi.intensity = savedAtmosphere.hemiIntensity
    }
    post?.setMood?.({ bloom: 0.22, threshold: 1.04, exposure: 0.98, vignette: 0.16, warmth: 0.06 })
    ctx.restoreAtmosphere?.()
  }

  function enter() {
    loadState()
    ensureMapImage()

    if (active) {
      if (plateria?.active) leaveEncanto()
      setPlayerPose(CAP4_SPAWN.x, CAP4_SPAWN.z, CAP4_SPAWN.yaw)
      syncIndoorHud(false)
      ctx.audio?.setModeTrackMap?.({ village: CAP4_META.musica || 'musica_talleres' })
      ctx.audio?.setMode?.(CAP4_META.musica || 'musica_talleres')
      return
    }

    snapshotAtmosphere()

    const headerSmall = $('header small')
    if (headerSmall && headerSmall.textContent) {
      savedSubtitle = headerSmall.textContent
    }

    sceneHandle = mountCap4Scene({
      scene: ctx.scene,
      sun: ctx.sun,
      hemi: ctx.hemi,
      sky: ctx.sky,
      post: ctx.post,
      player: ctx.player,
      contact: ctx.contact,
      prop: ctx.prop,
      hasModel: ctx.hasModel,
      getTexture: ctx.getTexture,
      inhabitant: ctx.inhabitant,
      envMap: ctx.envMap,
    })

    plateria = createPlateriaRoom({
      scene: ctx.scene,
      cam: ctx.cam,
      player: ctx.player,
      contact: ctx.contact,
      sky: ctx.sky,
      sun: ctx.sun,
      hemi: ctx.hemi,
      post: ctx.post,
      prop: ctx.prop,
      hasModel: ctx.hasModel,
      getTexture: ctx.getTexture,
      envMap: ctx.envMap,
      say: ctx.say,
      tone: ctx.tone,
      sfx: ctx.sfx,
      onSolved: handleEncantoSolved,
    })
    if (state.encanto && typeof plateria.setSolved === 'function') {
      plateria.setSolved(true)
    }

    active = true
    manualTargetId = null

    if (typeof document !== 'undefined') {
      document.body.dataset.chapter = CAP4_SLUG
      document.body.classList.remove('rowing', 'paving', 'indoor')
      const coverEl = $('#cover')
      const hudEl = $('#hud')
      const courseEl = $('#course')
      const bookEl = $('#book')
      const mapBtnEl = $('#mapBtn')
      const exitBtn = $('#exit')
      if (coverEl) coverEl.hidden = true
      if (hudEl) hudEl.hidden = false
      if (courseEl) courseEl.hidden = true
      if (bookEl) bookEl.hidden = false
      if (mapBtnEl) mapBtnEl.hidden = false
      if (exitBtn) {
        exitBtn.hidden = true
        savedExitHandler = exitBtn.onclick
        exitBtn.onclick = () => {
          if (plateria?.active) leaveEncanto()
          else savedExitHandler?.()
        }
      }
      if (headerSmall) headerSmall.textContent = CAP4_SUBTITLE
      const aside = $('aside')
      if (aside) aside.textContent = ctx.worldKeys || DEFAULT_WORLD_KEYS
    }

    ctx.chronicle?.setCurrent?.(CAP4_SLUG)
    saveState()

    ctx.audio?.setModeTrackMap?.({ village: CAP4_META.musica || 'musica_talleres' })
    ctx.audio?.setMode?.(CAP4_META.musica || 'musica_talleres')
    ctx.post?.setMood?.(state.encanto || state.completed ? CAP4_AWAKENED_MOOD : CAP4_SEPIA_MOOD)

    setPlayerPose(CAP4_SPAWN.x, CAP4_SPAWN.z, CAP4_SPAWN.yaw)
    ctx.onEnter?.()

    if (typeof ctx.say === 'function') {
      ctx.say(
        CAP4_META.introCorta ||
          'Recorre los talleres de la tarde detenida, reanima la platería, el correo y el reloj, y despierta La Platería Secreta del Patio.',
        6500,
      )
    }
    ctx.tone?.(261.63, 0.7, 0, 0.05)
    ctx.tone?.(392.0, 0.85, 0.18, 0.045)
  }

  function leave() {
    if (!active) return
    if (plateria?.active) {
      plateria.leave?.()
    }
    plateria?.dispose?.()
    plateria = null
    sceneHandle?.dispose?.()
    sceneHandle = null
    active = false
    lastInside = false
    manualTargetId = null

    if (typeof document !== 'undefined') {
      delete document.body.dataset.chapter
      document.body.classList.remove('indoor')
      const exitBtn = $('#exit')
      if (exitBtn) {
        exitBtn.hidden = true
        if (savedExitHandler !== null) {
          exitBtn.onclick = savedExitHandler
          savedExitHandler = null
        }
      }
      const headerSmall = $('header small')
      if (headerSmall) headerSmall.textContent = savedSubtitle || 'El oficio del agua'
      const aside = $('aside')
      if (aside) aside.textContent = ctx.worldKeys || DEFAULT_WORLD_KEYS
    }

    ctx.audio?.setModeTrackMap?.({ village: 'musica_pueblo' })
    ctx.audio?.setMode?.('village')
    restoreAtmosphere()
    ctx.onLeave?.()
  }

  function free(x, z) {
    if (plateria?.active) {
      return typeof plateria.free === 'function' ? Boolean(plateria.free(x, z)) : true
    }
    if (typeof sceneHandle?.free === 'function') {
      return Boolean(sceneHandle.free(x, z))
    }
    if (x < -58 || x > 30 || z < -36 || z > 52) return false
    const cap4Colliders = getActiveColliders()
    if (cap4Colliders.some((c) => hitsCollider(c, x, z))) return false
    return true
  }

  function chooseTarget(stations) {
    if (manualTargetId) {
      const m = stations.find((s) => s.id === manualTargetId)
      if (m) return [m.x, m.z, m.title]
    }
    if (state.completed) return null
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        const st = stations.find((s) => s.id === id)
        if (st) return [st.x, st.z, st.title]
      }
    }
    if (!state.encanto) {
      const enc = stations.find((s) => s.id === 'cap4_encanto')
      if (enc) return [enc.x, enc.z, enc.title]
    }
    const cierre = stations.find((s) => s.id === 'cap4_cierre')
    return cierre ? [cierre.x, cierre.z, cierre.title] : null
  }

  function findNearestStation(p, stations) {
    let best = null
    let bestDist = Infinity
    for (const st of stations) {
      const d = stationDistance(st, p)
      if (d <= st.radius && d < bestDist) {
        best = st
        bestDist = d
      }
    }
    return best
  }

  function currentObjectiveText() {
    if (state.completed) {
      return CAP4_META.objetivos?.completado || 'Explora los talleres donde el tiempo volvió a correr'
    }
    if (isReadyForEpilogue()) {
      return (
        CAP4_META.objetivos?.cap4_cierre ||
        'Acércate a la Fuente del Patio Quieto para cerrar la Época IV'
      )
    }
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        return CAP4_META.objetivos?.[id] || 'Despierta los tres oficios detenidos del barrio'
      }
    }
    return (
      CAP4_META.objetivos?.cap4_encanto ||
      'Alinea los tres pedestales en La Platería Secreta del Patio'
    )
  }

  function update(t, dt, p = getPlayerPos(), yaw = 0) {
    lastYaw = yaw
    if (plateria && typeof plateria.isSolved === 'function' && plateria.isSolved() && !state.encanto) {
      handleEncantoSolved()
    }

    const inPlateria = Boolean(plateria?.active)
    if (inPlateria !== lastInside) {
      syncIndoorHud(inPlateria, CAP4_ENCANTO.titulo || 'La Platería Secreta del Patio')
    }

    if (inPlateria) {
      const roomRes = plateria.update?.(t, dt, p, yaw)
      let renderScene = ctx.scene
      if (roomRes && roomRes.isScene) renderScene = roomRes
      else if (roomRes && roomRes.scene && roomRes.scene.isScene) renderScene = roomRes.scene
      else if (plateria.roomScene && plateria.roomScene.isScene) renderScene = plateria.roomScene
      else if (plateria.scene && plateria.scene.isScene) renderScene = plateria.scene
      else if (plateria.room && plateria.room.isScene) renderScene = plateria.room

      const roomLabel =
        typeof plateria.label === 'string'
          ? plateria.label
          : typeof plateria.label === 'function'
            ? plateria.label()
            : ''
      const roomPrompt =
        (typeof roomRes?.prompt === 'string' && roomRes.prompt) ||
        roomLabel ||
        (typeof plateria.prompt === 'string' ? plateria.prompt : '') ||
        ''
      const roomTask =
        roomRes?.goal ||
        plateria.goal ||
        (state.encanto
          ? (CAP4_ENCANTO.sello || 'Sello de la Filigrana') + ' obtenido · Regresa al patio'
          : 'Alinea el Crisol, el Fuelle y el Yunque hacia los diecisiete peces')
      const roomCount =
        roomRes?.score ||
        plateria.score ||
        (state.encanto ? '3 / 3 · Sello' : 'Pedestales')

      return {
        renderScene,
        prompt: roomPrompt,
        task: roomTask,
        count: roomCount,
        chapterLabel: 'Época IV · La Platería Secreta',
        target: null,
        inside: true,
      }
    }

    sceneHandle?.update?.(t, dt, p, state.trials, state.encanto)
    ctx.post?.setMood?.(state.encanto || state.completed ? CAP4_AWAKENED_MOOD : CAP4_SEPIA_MOOD)

    const stations = getStations()
    const near = findNearestStation(p, stations)
    const ready = isReadyForEpilogue()
    let prompt = ''
    if (near) {
      if (near.kind === 'trial') {
        prompt = state.trials.has(near.id) ? 'Revisitar · ' + near.title : near.prompt || near.title
      } else if (near.kind === 'encanto') {
        prompt = state.encanto
          ? 'Volver a La Platería Secreta del Patio'
          : 'Entrar a La Platería Secreta del Patio'
      } else if (near.kind === 'epilogue') {
        prompt = ready ? 'Despertar la Fuente · Epílogo' : 'Consultar la Fuente del Patio Quieto'
      }
    }

    const trialsDone = state.trials.size
    const chapterLabel = state.completed
      ? 'Época IV · Epílogo'
      : ready
        ? 'Época IV · La Fuente Quieta'
        : 'Época IV · El tiempo detenido'
    const count =
      trialsDone < 3
        ? trialsDone + ' / 3 pruebas'
        : !state.encanto
          ? 'Encanto 0 / 1'
          : !state.completed
            ? '3 / 3 · Sello listo'
            : 'Época IV completa'

    return {
      renderScene: ctx.scene,
      prompt,
      task: currentObjectiveText(),
      count,
      chapterLabel,
      target: chooseTarget(stations),
      inside: false,
    }
  }

  function launchTrial(id) {
    const entry = getTrialMeta(id)
    ctx.modal?.('trial')
    const area = $('#trial')
    if (!area) return
    area.replaceChildren()
    const ctrl = runCap4Trial({
      id,
      area,
      entry,
      art: ctx.art || {},
      tone: ctx.tone || (() => {}),
      sfx: ctx.sfx || {},
      won() {
        const firstTime = !state.trials.has(id)
        state.trials.add(id)
        if (manualTargetId === id) manualTargetId = null
        saveState()
        const artHtml = entry ? renderStoryArt(entry.arte, entry.estampa) : ''
        const prose = entry?.victoria?.length
          ? entry.victoria.map((par) => '<p>' + par + '</p>').join('')
          : '<p>' + (entry?.resumen || 'Has reanimado este oficio de los talleres.') + '</p>'
        openStory(
          (firstTime ? 'Oficio ' : 'Oficio revisitado · ') + state.trials.size + ' de 3',
          entry?.titulo || id,
          artHtml + prose + '<p><b>' + currentObjectiveText() + '</b></p>',
          [
            ['Seguir', () => ctx.modal?.()],
            ['Cuaderno', () => ctx.journal?.()],
          ],
        )
      },
    })
    ctx.setChallenge?.(ctrl)
  }

  function openEpilogue() {
    saveState({ markCompleted: true })
    ctx.sfx?.solveFanfare?.()
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
    notes.forEach((f, idx) => ctx.tone?.(f, 1.8, idx * 0.16, 0.05))

    const artHtml = renderStoryArt(CAP4_FINAL.arte, CAP4_FINAL.epigrafe, true)
    const paragraphs = (CAP4_FINAL.parrafos || []).map((par) => '<p>' + par + '</p>').join('')
    openStory(
      'Fin  ·  Época IV · El tiempo detenido y los talleres',
      CAP4_FINAL.titulo || 'El regreso de las horas',
      artHtml +
        paragraphs +
        '<p><b>' +
        state.trials.size +
        ' / 3 pruebas</b> de los talleres　·　<b>' +
        (CAP4_ENCANTO.sello || 'Sello de la Filigrana') +
        '</b> reunido</p>' +
        '<p>Continúa hacia la Época V, sigue en el patio o abre la Crónica de épocas.</p>',
      [
        [
          'Continuar a Época V →',
          () => ctx.enterChapter?.('cap-05-tren-amarillo') || ctx.openChronicle?.(),
        ],
        ['Seguir en el patio', () => ctx.modal?.()],
        ['Crónica de épocas', () => ctx.openChronicle?.()],
      ],
    )
  }

  function showFuenteHint() {
    const missing = []
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        const meta = getTrialMeta(id)
        missing.push(meta ? meta.lugar + ' (' + meta.titulo + ')' : id)
      }
    }
    if (!state.encanto) {
      missing.push('Patio de la Platería Secreta (' + (CAP4_ENCANTO.sello || 'Sello de la Filigrana') + ')')
    }
    const listHtml = missing.length
      ? '<ul>' + missing.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
      : ''
    const fuenteIntro =
      CAP4_VECINOS?.fuente?.antes ||
      CAP4_VECINOS?.cierre?.antes ||
      '<p>' + (CAP4_FINAL.antes || 'La fuente aguarda a que los tres oficios y la platería secreta vuelvan a latir.') + '</p>'
    openStory(
      'Barrio Artesano  ·  Fuente Quieta',
      'La Fuente del Patio Quieto',
      fuenteIntro + '<p><b>Aún falta despertar:</b></p>' + listHtml,
      [
        ['Seguir explorando', () => ctx.modal?.()],
        ['Cuaderno', () => ctx.journal?.()],
      ],
    )
  }

  function act(p = getPlayerPos()) {
    if (plateria?.active) {
      const handled = plateria.act?.()
      if (typeof plateria.isSolved === 'function' && plateria.isSolved() && !state.encanto) {
        handleEncantoSolved()
      }
      if (!plateria.active) {
        syncIndoorHud(false)
        ctx.audio?.setMode?.(CAP4_META.musica || 'musica_talleres')
      }
      return Boolean(handled ?? true)
    }

    const stations = getStations()
    const near = findNearestStation(p, stations)
    if (!near) {
      const saludos = CAP4_VECINOS?.saludos || []
      const line = saludos.length
        ? saludos[whisperIdx++ % saludos.length]
        : 'Recorre los arcos del barrio artesano o abre el cuaderno con J para guiarte.'
      ctx.sfx?.uiClick?.()
      ctx.say?.(line, 5200)
      return false
    }

    if (near.kind === 'trial') {
      if (state.trials.has(near.id)) {
        const entry = getTrialMeta(near.id)
        const pool = entry?.revisita?.length ? entry.revisita : [entry?.resumen || '']
        const quote = pool[whisperIdx++ % pool.length]
        const artHtml = entry ? renderStoryArt(entry.arte, entry.estampa) : ''
        openStory(
          'Oficio despierto  ·  ' + (entry?.lugar || near.title),
          entry?.titulo || near.title,
          artHtml + '<p>' + quote + '</p>',
          [
            ['Repetir prueba', () => launchTrial(near.id)],
            ['Seguir', () => ctx.modal?.()],
          ],
        )
      } else {
        launchTrial(near.id)
      }
      return true
    }

    if (near.kind === 'encanto') {
      enterPlateria()
      return true
    }

    if (near.kind === 'epilogue') {
      if (isReadyForEpilogue()) openEpilogue()
      else showFuenteHint()
      return true
    }

    return false
  }

  function guideToStation(id) {
    manualTargetId = manualTargetId === id ? null : id
    if (plateria?.active) leaveEncanto()
    ctx.modal?.()
  }

  function drawMap(canvas, p = getPlayerPos()) {
    const cv = canvas || $('#atlas')
    if (!cv) return
    const c = cv.getContext('2d')
    if (!c) return

    c.clearRect(0, 0, cv.width, cv.height)
    const img = ensureMapImage()
    const hasIllustrated = Boolean(img && img.complete && img.naturalWidth > 0)

    if (hasIllustrated) {
      c.drawImage(img, 0, 0, cv.width, cv.height)
    } else {
      // Warm sepia parchment cartographic fallback
      const grad = c.createLinearGradient(0, 0, 0, cv.height)
      grad.addColorStop(0, '#3a2617')
      grad.addColorStop(0.55, '#4b3320')
      grad.addColorStop(1, '#2f2014')
      c.fillStyle = grad
      c.fillRect(0, 0, cv.width, cv.height)

      c.strokeStyle = 'rgba(244, 212, 152, 0.14)'
      c.lineWidth = 1
      for (let gx = 80; gx < cv.width; gx += 80) {
        c.beginPath()
        c.moveTo(gx, 0)
        c.lineTo(gx, cv.height)
        c.stroke()
      }
      for (let gy = 80; gy < cv.height; gy += 80) {
        c.beginPath()
        c.moveTo(0, gy)
        c.lineTo(cv.width, gy)
        c.stroke()
      }
      c.strokeStyle = 'rgba(232, 178, 92, 0.5)'
      c.lineWidth = 6
      c.strokeRect(18, 18, cv.width - 36, cv.height - 36)
    }

    const stations = getStations()
    const destination = chooseTarget(stations)

    c.save()
    c.scale(cv.width / 600, cv.height / 550)
    c.translate(300, 275)
    c.scale(4.6, 4.6)
    c.translate(14, -8)

    if (!hasIllustrated) {
      // Courtyard apron for the artisan quarter
      c.fillStyle = 'rgba(224, 165, 92, 0.18)'
      c.beginPath()
      c.ellipse(-26, -4, 30, 34, 0, 0, pi * 2)
      c.fill()
      c.strokeStyle = 'rgba(255, 209, 118, 0.4)'
      c.lineWidth = 0.5
      c.stroke()

      // Courtyard stone paths linking spawn, fountain, clock tower, and workshops
      c.strokeStyle = 'rgba(242, 211, 158, 0.56)'
      c.lineWidth = 2.0
      c.beginPath()
      c.moveTo(-20, 12)
      c.lineTo(-20, -28)
      c.moveTo(-20, -6)
      c.lineTo(-44, 0)
      c.moveTo(-20, -6)
      c.lineTo(-34, -18)
      c.moveTo(-20, 12)
      c.lineTo(-34, 18)
      c.stroke()
    }

    const places = $('#places')
    if (places) places.replaceChildren()

    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 4.6px "Source Sans 3", sans-serif'

    stations.forEach((st, idx) => {
      const num = idx + 1
      const solved =
        st.kind === 'trial'
          ? state.trials.has(st.id)
          : st.kind === 'encanto'
            ? state.encanto
            : state.completed
      const isDest = Boolean(destination && destination[0] === st.x && destination[1] === st.z)

      if (places) {
        const b = makeButton(places, '', () => guideToStation(st.id))
        b.innerHTML =
          '<b>' +
          num +
          '</b>' +
          st.title +
          '<span>' +
          (manualTargetId === st.id ? 'Quitar' : isDest ? 'Destino' : solved ? 'Listo' : '') +
          '</span>'
      }

      c.save()
      c.translate(st.x, st.z)
      if (isDest) {
        c.rotate(pi / 4)
        c.fillStyle = '#ffcb37'
        c.strokeStyle = '#2d1a0d'
        c.lineWidth = 0.65
        c.fillRect(-4.2, -4.2, 8.4, 8.4)
        c.strokeRect(-4.2, -4.2, 8.4, 8.4)
        c.rotate(-pi / 4)
      } else {
        c.fillStyle = solved ? '#247f6e' : st.kind === 'encanto' ? '#8c4b1e' : '#b86428'
        c.strokeStyle = '#fff5df'
        c.lineWidth = 0.5
        c.beginPath()
        c.arc(0, 0, 4.3, 0, pi * 2)
        c.fill()
        c.stroke()
      }
      c.fillStyle = isDest ? '#111d29' : '#fff5df'
      c.fillText(st.kind === 'encanto' && solved ? '✦' : String(num), 0, 0.15)
      c.restore()
    })

    // Exact #111d29 player chevron drawn last on top
    const px = plateria?.active && outdoorReturnPose ? outdoorReturnPose.x : p.x
    const pz = plateria?.active && outdoorReturnPose ? outdoorReturnPose.z : p.z
    const yawNow = typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw
    c.translate(px, pz)
    c.scale(1.9, 1.9)
    c.rotate(-yawNow)
    c.lineWidth = 0.52
    c.strokeStyle = '#fff5df'
    c.fillStyle = '#111d29'
    c.beginPath()
    c.moveTo(0, -1.6)
    c.lineTo(1.15, 1.05)
    c.lineTo(0, 0.62)
    c.lineTo(-1.15, 1.05)
    c.closePath()
    c.stroke()
    c.fill()
    c.restore()
  }

  function isStampUnlocked(stamp) {
    if (!stamp) return false
    if (stamp.tipo === 'prueba') return state.trials.has(stamp.id)
    if (stamp.tipo === 'encanto') return state.encanto
    if (stamp.tipo === 'final') return state.completed
    return false
  }

  function renderJournal(container, linksEl, sectionsEl, listEl) {
    const root = container || $('#journal')
    if (!root) return

    const stampsList = Array.isArray(CAP4_ESTAMPAS) ? CAP4_ESTAMPAS : []
    const unlockedCount = stampsList.filter(isStampUnlocked).length
    const stampsHTML = stampsList.length
      ? '<div class="stamps"><div class="eyebrow">Estampas de los talleres · ' +
        unlockedCount +
        ' / ' +
        stampsList.length +
        '</div><div class="stamps-grid">' +
        stampsList
          .map((e) => {
            const on = isStampUnlocked(e)
            const src = ctx.art?.[e.arte]
            return (
              '<figure class="stamp ' +
              (on ? 'unlocked' : 'locked') +
              '">' +
              (src ? '<img src="' + src + '" alt="">' : '') +
              '<figcaption>' +
              (on ? e.titulo : 'Por descubrir') +
              '</figcaption></figure>'
            )
          })
          .join('') +
        '</div></div>'
      : ''

    let links = linksEl
    let choices = sectionsEl
    let list = listEl

    if (!links || !choices || !list) {
      root.innerHTML =
        '<h2>Cuaderno de viaje · Época IV</h2><div class="spread"><div><div class="eyebrow">' +
        CAP4_SUBTITLE +
        '</div><p><strong class="objective">' +
        currentObjectiveText() +
        '.</strong> ' +
        (CAP4_META.introBanner || '') +
        '</p><div class="links"></div>' +
        stampsHTML +
        '</div><div><div class="sections" role="group" aria-label="Secciones de la Época IV"></div><div id="destinations" aria-live="polite"></div></div></div>'
      links = root.querySelector('.links')
      choices = root.querySelector('.sections')
      list = root.querySelector('#destinations')
    } else {
      links.replaceChildren()
      choices.replaceChildren()
      list.replaceChildren()
      const stampHost = root.querySelector('.cap4-stamps-slot') || root
      if (stampHost === root && !root.querySelector('.stamps')) {
        const wrapper = document.createElement('div')
        wrapper.innerHTML = stampsHTML
        if (wrapper.firstElementChild) root.append(wrapper.firstElementChild)
      }
    }

    if (links) {
      if (typeof ctx.castView === 'function') makeButton(links, 'Ver habitantes en 3D', ctx.castView)
      makeButton(links, 'Ver mapa', () => ctx.modal?.('map'))
      if (typeof ctx.openChronicle === 'function') makeButton(links, 'Crónica de épocas', ctx.openChronicle)
      if (manualTargetId !== null) {
        makeButton(links, 'Volver a la guía automática', () => {
          manualTargetId = null
          ctx.modal?.()
        })
      }
    }

    const stations = getStations()
    const tabs = [
      {
        label: 'Pruebas',
        done: state.trials.size,
        total: 3,
        ids: ['cap4_peces', 'cap4_cartas', 'cap4_reloj'],
      },
      {
        label: 'Encanto',
        done: state.encanto ? 1 : 0,
        total: 1,
        ids: ['cap4_encanto'],
      },
      {
        label: 'Cierre',
        done: state.completed ? 1 : 0,
        total: 1,
        ids: ['cap4_cierre'],
      },
      {
        label: 'Reparto',
        done: Array.isArray(CAP4_REPARTO) ? CAP4_REPARTO.length : 0,
        total: Array.isArray(CAP4_REPARTO) ? CAP4_REPARTO.length : 0,
        ids: [],
      },
    ]

    function selectTab(index) {
      journalTab = index
      if (choices) {
        Array.from(choices.children).forEach((b, k) => b.setAttribute('aria-pressed', String(k === index)))
      }
      if (!list) return
      list.replaceChildren()

      if (index === 3) {
        for (const person of CAP4_REPARTO || []) {
          const row = document.createElement('div')
          row.className = 'row'
          row.innerHTML =
            '<span><strong>' +
            person.nombre +
            '</strong> · ' +
            person.oficio +
            '<span class="note">' +
            person.epigrafe +
            ' (' +
            person.lugar +
            ')</span></span>'
          list.append(row)
        }
        return
      }

      for (const id of tabs[index].ids) {
        const st = stations.find((s) => s.id === id)
        if (!st) continue
        const row = document.createElement('div')
        row.className = 'row'
        const done =
          st.kind === 'trial'
            ? state.trials.has(st.id)
            : st.kind === 'encanto'
              ? state.encanto
              : state.completed
        const meta =
          st.kind === 'trial'
            ? getTrialMeta(st.id)
            : st.kind === 'encanto'
              ? CAP4_ENCANTO
              : CAP4_FINAL
        const note = meta?.resumen || meta?.epigrafe || ''
        row.innerHTML =
          '<span class="' +
          (done ? 'checked' : '') +
          '">' +
          (done ? '✓ ' : '') +
          st.title +
          (note ? '<span class="note">' + note + '</span>' : '') +
          '</span>'
        const btn = makeButton(row, manualTargetId === st.id ? 'Quitar' : 'Guiarme', () => guideToStation(st.id))
        btn.setAttribute('aria-label', btn.textContent + ' · ' + st.title)
        if (manualTargetId === st.id) btn.className = 'active'
        list.append(row)
      }
    }

    if (choices) {
      tabs.forEach((tab, idx) => {
        const b = makeButton(choices, tab.label, () => selectTab(idx))
        b.innerHTML += '<b>' + tab.done + ' / ' + tab.total + '</b>'
        b.setAttribute('aria-controls', 'destinations')
      })
    }
    selectTab(journalTab < tabs.length ? journalTab : 0)
  }

  return {
    slug: CAP4_SLUG,
    meta: CAP4_META,
    get active() {
      return active
    },
    get inEncanto() {
      return Boolean(plateria?.active)
    },
    get indoor() {
      return Boolean(plateria?.active)
    },
    getState: getSerializedState,
    getStations,
    enter,
    leave,
    leaveEncanto,
    free,
    update,
    act,
    drawMap,
    renderJournal,
  }
}
