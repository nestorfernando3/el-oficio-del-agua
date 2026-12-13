// Controlador del Capítulo 6 (cap-06-diluvio-y-pergaminos) — Época VI: El diluvio y los pergaminos (Gran Final).
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.
// Conecta escena del diluvio con transformaciones vivas, 3 pruebas táctiles, Encanto 3D
// (El Cuarto de los Pergaminos), cuaderno, mapa, Gran Epílogo de la Saga y persistencia aislada en macondo-cronica-v1.

import {
  CAP6_META,
  CAP6_PRUEBAS,
  CAP6_ENCANTO,
  CAP6_FINAL,
  CAP6_ESTAMPAS,
  CAP6_REPARTO,
  CAP6_VECINOS,
} from './narrativa.js'
import { mountCap6Scene } from './escena.js'
import { runCap6Trial } from './pruebas.js'
import { createScrollSanctuary } from './encanto.js'

export const CAP6_SLUG = 'cap-06-diluvio-y-pergaminos'
export const CAP6_SUBTITLE = CAP6_META?.subtitle || 'Época VI · El diluvio y los pergaminos'
export const CAP6_SPAWN = Object.freeze({ x: 0, y: 0, z: 32, yaw: 0 })

const CHRONICLE_STORAGE_KEY = 'macondo-cronica-v1'
const TRIAL_IDS = ['cap6_diques', 'cap6_pergaminos', 'cap6_viento']
const DEFAULT_WORLD_KEYS = 'WASD  Caminar　·　E  Interactuar　·　Espacio  Memoria　·　J  Cuaderno'
const INDOOR_KEYS = 'WASD  Caminar　·　E  Alinear atril　·　Esc  Salir'
const CAP6_STORM_MOOD = Object.freeze({
  bloom: 0.36,
  threshold: 0.9,
  exposure: 0.96,
  vignette: 0.34,
  warmth: -0.06,
})
const CAP6_SUNSET_MOOD = Object.freeze({
  bloom: 0.48,
  threshold: 0.86,
  exposure: 1.08,
  vignette: 0.22,
  warmth: 0.18,
})

const SAGA_EPOCHS = [
  { slug: 'cap-01-aldea-del-agua', era: 'Época I', title: 'La aldea del agua', echo: 'Agua' },
  { slug: 'cap-02-caravana-del-hielo', era: 'Época II', title: 'La caravana del hielo y el imán', echo: 'Hielo' },
  { slug: 'cap-03-vigilia-de-los-nombres', era: 'Época III', title: 'La vigilia de los nombres', echo: 'Nombres' },
  { slug: 'cap-04-tiempo-detenido', era: 'Época IV', title: 'El tiempo detenido y los talleres', echo: 'Oro' },
  { slug: 'cap-05-tren-amarillo', era: 'Época V', title: 'El tren amarillo y el salitre', echo: 'Tren' },
  { slug: 'cap-06-diluvio-y-pergaminos', era: 'Época VI', title: 'El diluvio y los pergaminos', echo: 'Círculo' },
]

const DEFAULT_STATIONS = [
  {
    id: 'cap6_diques',
    kind: 'trial',
    x: 0,
    z: 12,
    ix: 0,
    iz: 14.2,
    radius: 4.8,
    title: 'Pasarela de los Diques',
    shortLabel: 'Diques',
    prompt: 'Pasarela de los Diques · El Pregonero',
    character: 'El Pregonero',
    artKey: 'cap6_diluvio_aldea',
  },
  {
    id: 'cap6_pergaminos',
    kind: 'trial',
    x: 16,
    z: -12,
    radius: 4.8,
    title: 'Mesa de los Pergaminos',
    shortLabel: 'Pergaminos',
    prompt: 'Mesa de los Pergaminos · La Archivista',
    character: 'La Archivista',
    artKey: 'cap6_lectura_manuscrito',
  },
  {
    id: 'cap6_viento',
    kind: 'trial',
    x: -16,
    z: -12,
    radius: 4.8,
    title: 'Veleta del Viento Final',
    shortLabel: 'Viento final',
    prompt: 'Veleta del Viento Final · Brújula',
    character: 'El Pregonero',
    artKey: 'cap6_viento_final',
  },
  {
    id: 'cap6_encanto',
    kind: 'encanto',
    x: 0,
    z: -30,
    ix: 0,
    iz: -27.2,
    radius: 5.4,
    title: 'El Cuarto de los Pergaminos',
    shortLabel: 'Cuarto',
    prompt: 'Entrar al Cuarto de los Pergaminos',
    character: 'La Archivista',
    artKey: 'cap6_cuarto_pergaminos',
  },
  {
    id: 'cap6_cierre',
    kind: 'epilogue',
    x: 0,
    z: -6,
    radius: 4.4,
    title: 'Monolito del Círculo del Agua',
    shortLabel: 'Monolito',
    prompt: 'Monolito del Círculo del Agua',
    character: 'Monolito',
    artKey: 'cap6_final_circulo',
  },
]

const DEFAULT_COLLIDERS = [
  [0, 12, 1.5, 1.2],
  [16, -12, 1.8, 1.4],
  [-16, -12, 1.6, 1.6],
  [0, -30, 2.8, 2.4],
  [0, -6, 1.35, 1.35],
]

const { abs, hypot, min, max, PI: pi } = Math
const $ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null)
const EPILOGUE_STYLE_ID = 'cap6-epilogue-style'

function ensureEpilogueStyles() {
  if (typeof document === 'undefined') return
  if (document.getElementById(EPILOGUE_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = EPILOGUE_STYLE_ID
  style.textContent = `
#panel:has(.cap6-epilogue) {
  padding: 1.4vh 0;
}
#panel[data-view='story'] > article:has(.cap6-epilogue) {
  padding: 1.05rem 1.5rem 1.1rem;
}
#panel[data-view='story'] > article:has(.cap6-epilogue) h2 {
  font-size: clamp(1.45rem, 2.3vw, 1.85rem);
  margin-bottom: 0.22rem;
  line-height: 1.15;
}
#panel[data-view='story'] > article:has(.cap6-epilogue) .eyebrow {
  margin-bottom: 0.5rem;
  font-size: 0.78rem;
}
#story .cap6-epilogue figure.story-art.ending {
  margin: 0 0 0.55rem;
}
#story .cap6-epilogue figure.story-art.ending img {
  max-height: 196px;
  width: 100%;
  object-fit: cover;
  display: block;
}
#story .cap6-epilogue figure.story-art.ending figcaption {
  padding: 0.34rem 0.7rem;
  font-size: 0.88rem;
  line-height: 1.25;
}
#story .cap6-epilogue p {
  font-size: 0.92rem;
  line-height: 1.36;
  margin: 0.38rem 0;
}
#story .cap6-epilogue .cap6-saga-line {
  font: 600 0.84rem/1.32 var(--ui, system-ui, sans-serif);
  color: #16443f;
  background: rgba(214, 174, 94, 0.16);
  border: 1px solid rgba(156, 121, 64, 0.35);
  border-radius: 6px;
  padding: 0.36rem 0.62rem;
  margin: 0.45rem 0 0.15rem;
}
#panel[data-view='story'] > article:has(.cap6-epilogue) .choices {
  margin-top: 0.65rem;
  gap: 0.55rem;
}
`
  document.head.append(style)
}

function getTrialMeta(id) {
  if (Array.isArray(CAP6_PRUEBAS)) {
    return CAP6_PRUEBAS.find((entry) => entry.id === id) || null
  }
  return CAP6_PRUEBAS?.[id] || null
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

export function createCap6Chapter(ctx = {}) {
  let active = false
  let sceneHandle = null
  let sanctuary = null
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
    const storeChapter = ctx.chronicle?.getState?.()?.chapters?.[CAP6_SLUG]
    const rawChapter = readChronicleRaw()?.chapters?.[CAP6_SLUG]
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
      if (typeof ctx.chronicle?.markCompleted === 'function') {
        ctx.chronicle.markCompleted(CAP6_SLUG, 'circulo_completo')
      }
    }

    if (typeof ctx.chronicle?.setChapterState === 'function') {
      ctx.chronicle.setChapterState(CAP6_SLUG, payload)
    } else if (typeof ctx.chronicle?.updateChapter === 'function') {
      ctx.chronicle.updateChapter(CAP6_SLUG, payload)
    }

    // Sync in-memory chronicle reference without touching Cap. 1 keys
    try {
      const mem = ctx.chronicle?.getState?.()
      if (mem && mem.chapters && mem.chapters[CAP6_SLUG]) {
        Object.assign(mem.chapters[CAP6_SLUG], payload)
      }
    } catch {}

    // Persist strictly inside macondo-cronica-v1 chapters['cap-06-diluvio-y-pergaminos']
    try {
      const cur = readChronicleRaw() || {
        version: 1,
        current: CAP6_SLUG,
        unlocked: ['cap-01-aldea-del-agua', CAP6_SLUG],
        freeSelect: true,
        chapters: {
          'cap-01-aldea-del-agua': { completed: false, ending: null },
        },
      }
      cur.version = 1
      cur.chapters = cur.chapters && typeof cur.chapters === 'object' ? cur.chapters : {}
      cur.chapters[CAP6_SLUG] = {
        ...(cur.chapters[CAP6_SLUG] || {}),
        ...payload,
      }
      if (!Array.isArray(cur.unlocked)) cur.unlocked = ['cap-01-aldea-del-agua']
      if (!cur.unlocked.includes(CAP6_SLUG)) cur.unlocked.push(CAP6_SLUG)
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
    return ctx.p || ctx.player?.root?.position || { x: CAP6_SPAWN.x, y: CAP6_SPAWN.y, z: CAP6_SPAWN.z }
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
    const src = ctx.art?.[CAP6_META?.mapaArte || 'cap6_mapa_diluvio']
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

  function syncIndoorHud(inside, label = CAP6_ENCANTO?.titulo || 'El Cuarto de los Pergaminos') {
    lastInside = Boolean(inside)
    if (typeof document === 'undefined') return
    document.body.classList.toggle('indoor', lastInside)
    const exitBtn = $('#exit')
    if (exitBtn) exitBtn.hidden = !lastInside
    const headerSmall = $('header small')
    if (headerSmall) headerSmall.textContent = lastInside ? label : CAP6_SUBTITLE
    const aside = $('aside')
    if (aside) aside.textContent = lastInside ? INDOOR_KEYS : ctx.worldKeys || DEFAULT_WORLD_KEYS
  }

  function handleEncantoSolved() {
    if (state.encanto) return
    state.encanto = true
    if (manualTargetId === 'cap6_encanto') manualTargetId = null
    saveState()
  }

  function enterSanctuary() {
    if (!sanctuary || sanctuary.active) return
    const pos = getPlayerPos()
    outdoorReturnPose = {
      x: pos.x,
      z: pos.z,
      yaw: typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw,
    }
    sanctuary.enter?.()
    syncIndoorHud(true, CAP6_ENCANTO?.titulo || 'El Cuarto de los Pergaminos')
    ctx.audio?.setMode?.('indoor')
    if (typeof ctx.say === 'function' && CAP6_ENCANTO?.intro) {
      ctx.say(CAP6_ENCANTO.intro, 6200)
    }
  }

  function leaveEncanto() {
    if (!sanctuary?.active) return
    sanctuary.leave?.()
    syncIndoorHud(false)
    ctx.audio?.setMode?.(CAP6_META?.musica || 'musica_diluvio')
    ctx.post?.setMood?.(isReadyForEpilogue() ? CAP6_SUNSET_MOOD : CAP6_STORM_MOOD)
    const pos = getPlayerPos()
    if (!free(pos.x, pos.z) || hypot(pos.x - 0, pos.z + 30) > 18) {
      const ret = outdoorReturnPose || { x: 0, z: -26.8, yaw: 0 }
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
      if (sanctuary?.active) leaveEncanto()
      setPlayerPose(CAP6_SPAWN.x, CAP6_SPAWN.z, CAP6_SPAWN.yaw)
      syncIndoorHud(false)
      ctx.audio?.setModeTrackMap?.({ village: CAP6_META?.musica || 'musica_diluvio' })
      ctx.audio?.setMode?.(CAP6_META?.musica || 'musica_diluvio')
      return
    }

    snapshotAtmosphere()

    const headerSmall = $('header small')
    if (headerSmall && headerSmall.textContent) {
      savedSubtitle = headerSmall.textContent
    }

    sceneHandle = mountCap6Scene({
      scene: ctx.scene,
      cam: ctx.cam,
      sun: ctx.sun,
      hemi: ctx.hemi,
      sky: ctx.sky,
      post: ctx.post,
      prop: ctx.prop,
      hasModel: ctx.hasModel,
      getTexture: ctx.getTexture,
      inhabitant: ctx.inhabitant,
      envMap: ctx.envMap,
    })

    sanctuary = createScrollSanctuary({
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
    if (state.encanto && typeof sanctuary.setSolved === 'function') {
      sanctuary.setSolved(true)
    }

    active = true
    manualTargetId = null

    if (typeof document !== 'undefined') {
      document.body.dataset.chapter = CAP6_SLUG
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
          if (sanctuary?.active) leaveEncanto()
          else savedExitHandler?.()
        }
      }
      if (headerSmall) headerSmall.textContent = CAP6_SUBTITLE
      const aside = $('aside')
      if (aside) aside.textContent = ctx.worldKeys || DEFAULT_WORLD_KEYS
    }

    ctx.chronicle?.setCurrent?.(CAP6_SLUG)
    saveState()

    ctx.audio?.setModeTrackMap?.({ village: CAP6_META?.musica || 'musica_diluvio' })
    ctx.audio?.setMode?.(CAP6_META?.musica || 'musica_diluvio')
    ctx.post?.setMood?.(isReadyForEpilogue() ? CAP6_SUNSET_MOOD : CAP6_STORM_MOOD)

    setPlayerPose(CAP6_SPAWN.x, CAP6_SPAWN.z, CAP6_SPAWN.yaw)
    ctx.onEnter?.()

    if (typeof ctx.say === 'function') {
      ctx.say(
        CAP6_META?.introCorta ||
          'Cruza el puente bajo el diluvio, abre las compuertas, descifra los pergaminos y entra al Cuarto de los Pergaminos para cerrar el círculo de las seis épocas.',
        6800,
      )
    }
    ctx.tone?.(261.63, 0.72, 0, 0.05)
    ctx.tone?.(392.0, 0.88, 0.18, 0.045)
  }

  function leave() {
    if (!active) return
    if (sanctuary?.active) {
      sanctuary.leave?.()
    }
    sanctuary?.dispose?.()
    sanctuary = null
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
    if (sanctuary?.active) {
      return typeof sanctuary.free === 'function' ? Boolean(sanctuary.free(x, z)) : true
    }
    if (abs(x) > 58 || z < -58 || z > 58) return false
    const bridges = Array.isArray(ctx.bridges) ? ctx.bridges : [0, -43, 43]
    if (z > 16.45 && z < 25.6 && !bridges.some((b) => abs(x - b) < 1.35)) return false
    const cap6Colliders = getActiveColliders()
    if (cap6Colliders.some((c) => hitsCollider(c, x, z))) return false
    const cap1Walls = Array.isArray(ctx.walls) ? ctx.walls : []
    if (cap1Walls.some((w) => hitsCollider(w, x, z))) return false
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
      const enc = stations.find((s) => s.id === 'cap6_encanto')
      if (enc) return [enc.x, enc.z, enc.title]
    }
    const cierre = stations.find((s) => s.id === 'cap6_cierre')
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
      return (
        CAP6_META?.objetivos?.completado ||
        'Círculo de las seis épocas completado · Recorre la aldea en calma o revisita cualquier época'
      )
    }
    if (isReadyForEpilogue()) {
      return (
        CAP6_META?.objetivos?.cap6_cierre ||
        'Acércate al Monolito del Círculo del Agua para leer el Gran Epílogo de la Saga'
      )
    }
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        return CAP6_META?.objetivos?.[id] || 'Reúne las tres claves del diluvio y los pergaminos'
      }
    }
    return (
      CAP6_META?.objetivos?.cap6_encanto ||
      'Alinea los tres atriles en El Cuarto de los Pergaminos'
    )
  }

  function update(t, dt, p = getPlayerPos(), yaw = 0) {
    lastYaw = yaw
    if (sanctuary && typeof sanctuary.isSolved === 'function' && sanctuary.isSolved() && !state.encanto) {
      handleEncantoSolved()
    }

    const inSanctuary = Boolean(sanctuary?.active)
    if (inSanctuary !== lastInside) {
      syncIndoorHud(inSanctuary, CAP6_ENCANTO?.titulo || 'El Cuarto de los Pergaminos')
    }

    if (inSanctuary) {
      const roomRes = sanctuary.update?.(t, dt, p, yaw)
      let renderScene = ctx.scene
      if (roomRes && roomRes.isScene) renderScene = roomRes
      else if (roomRes && roomRes.scene && roomRes.scene.isScene) renderScene = roomRes.scene
      else if (sanctuary.roomScene && sanctuary.roomScene.isScene) renderScene = sanctuary.roomScene
      else if (sanctuary.scene && sanctuary.scene.isScene) renderScene = sanctuary.scene
      else if (sanctuary.room && sanctuary.room.isScene) renderScene = sanctuary.room

      const roomLabel =
        typeof sanctuary.label === 'string'
          ? sanctuary.label
          : typeof sanctuary.label === 'function'
            ? sanctuary.label()
            : ''
      const roomPrompt =
        (typeof roomRes?.prompt === 'string' && roomRes.prompt) ||
        roomLabel ||
        (typeof sanctuary.prompt === 'string' ? sanctuary.prompt : '') ||
        ''
      const roomTask =
        roomRes?.goal ||
        sanctuary.goal ||
        (state.encanto
          ? 'Pergamino del Círculo revelado · Regresa al Monolito de la plaza'
          : 'Alinea los tres atriles del cuarto hacia la espiral central')
      const roomCount =
        roomRes?.score ||
        sanctuary.score ||
        (state.encanto ? '3 / 3 · Círculo' : 'Atriles')

      return {
        renderScene,
        prompt: roomPrompt,
        task: roomTask,
        count: roomCount,
        chapterLabel: 'Época VI · El Cuarto de los Pergaminos',
        target: null,
        inside: true,
      }
    }

    sceneHandle?.update?.(t, dt, p, state.trials, state.encanto)

    const stations = getStations()
    const near = findNearestStation(p, stations)
    const ready = isReadyForEpilogue()
    let prompt = ''
    if (near) {
      if (near.kind === 'trial') {
        prompt = state.trials.has(near.id) ? 'Revisitar · ' + near.title : near.prompt || near.title
      } else if (near.kind === 'encanto') {
        prompt = state.encanto ? 'Volver al Cuarto de los Pergaminos' : 'Entrar al Cuarto de los Pergaminos'
      } else if (near.kind === 'epilogue') {
        prompt = ready ? 'Despertar el Círculo · Gran Epílogo' : 'Consultar el Monolito del Círculo'
      }
    }

    const trialsDone = state.trials.size
    const chapterLabel = state.completed
      ? 'Época VI · Gran Epílogo'
      : ready
        ? 'Época VI · El Círculo del Agua'
        : 'Época VI · El diluvio y los pergaminos'
    const count =
      trialsDone < 3
        ? trialsDone + ' / 3 pruebas'
        : !state.encanto
          ? 'Cuarto 0 / 1'
          : !state.completed
            ? '3 / 3 · Pergamino listo'
            : 'Saga completa · 6 Épocas'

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
    const ctrl = runCap6Trial({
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
          : '<p>' + (entry?.resumen || 'Has superado esta prueba del diluvio y los pergaminos.') + '</p>'
        openStory(
          (firstTime ? 'Clave ' : 'Clave revisitada · ') + state.trials.size + ' de 3',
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

  function buildSagaCelebrationHTML() {
    const raw = readChronicleRaw()
    const chaptersMap = raw?.chapters || {}
    const tokens = SAGA_EPOCHS.map((ep, idx) => {
      const done = ep.slug === CAP6_SLUG ? true : Boolean(chaptersMap[ep.slug]?.completed)
      const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'][idx]
      return roman + ' ' + ep.echo + (done ? ' ✓' : '')
    }).join(' · ')
    return (
      '<p class="cap6-saga-line"><b>' +
      state.trials.size +
      ' / 3 pruebas</b> · <b>Cuarto de los Pergaminos</b> revelado — <b>Seis Épocas:</b> ' +
      tokens +
      '</p>'
    )
  }

  function openEpilogue() {
    ensureEpilogueStyles()
    saveState({ markCompleted: true })
    ctx.post?.setMood?.(CAP6_SUNSET_MOOD)
    ctx.sfx?.solveFanfare?.()
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, idx) => ctx.tone?.(f, 2.0, idx * 0.15, 0.05))

    const artHtml = renderStoryArt(
      CAP6_FINAL?.arte || 'cap6_final_circulo',
      CAP6_FINAL?.epigrafe || 'El círculo del agua vuelve entero al principio.',
      true,
    )
    const paragraphs = (CAP6_FINAL?.parrafos || []).map((par) => '<p>' + par + '</p>').join('')
    const sagaHtml = buildSagaCelebrationHTML()

    openStory(
      'Gran Epílogo de la Saga  ·  Épocas I – VI · El círculo completo',
      CAP6_FINAL?.titulo || 'El círculo de las seis épocas',
      '<div class="cap6-epilogue">' + artHtml + paragraphs + sagaHtml + '</div>',
      [
        ['Seguir en Macondo', () => ctx.modal?.()],
        ['Crónica de épocas', () => ctx.openChronicle?.()],
      ],
    )
  }

  function showMonolithHint() {
    const missing = []
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        const meta = getTrialMeta(id)
        missing.push(meta ? (meta.lugar || meta.titulo) + ' (' + meta.titulo + ')' : id)
      }
    }
    if (!state.encanto) {
      missing.push('El Cuarto de los Pergaminos (los tres atriles)')
    }
    const listHtml = missing.length
      ? '<ul>' + missing.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
      : ''
    const beforeHtml =
      CAP6_VECINOS?.monolito?.antes ||
      CAP6_VECINOS?.cierre?.antes ||
      '<p>' +
        (CAP6_FINAL?.antes ||
          'El Monolito del Círculo del Agua aguarda en la plaza inundada hasta que reúnas las tres claves del diluvio y el Cuarto de los Pergaminos.') +
        '</p>'
    openStory(
      'Plaza del Diluvio  ·  Monolito del Círculo',
      'El Monolito del Círculo del Agua',
      beforeHtml + '<p><b>Aún falta reunir:</b></p>' + listHtml,
      [
        ['Seguir explorando', () => ctx.modal?.()],
        ['Cuaderno', () => ctx.journal?.()],
      ],
    )
  }

  function act(p = getPlayerPos()) {
    if (sanctuary?.active) {
      const handled = sanctuary.act?.()
      if (typeof sanctuary.isSolved === 'function' && sanctuary.isSolved() && !state.encanto) {
        handleEncantoSolved()
      }
      if (!sanctuary.active) {
        syncIndoorHud(false)
        ctx.audio?.setMode?.(CAP6_META?.musica || 'musica_diluvio')
      }
      return Boolean(handled ?? true)
    }

    const stations = getStations()
    const near = findNearestStation(p, stations)
    if (!near) {
      const saludos = CAP6_VECINOS?.saludos || []
      const line = saludos.length
        ? saludos[whisperIdx++ % saludos.length]
        : 'Sigue las pasarelas y faroles de bronce bajo la lluvia o abre el cuaderno con J.'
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
          'Clave reunida  ·  ' + (entry?.lugar || near.title),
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
      enterSanctuary()
      return true
    }

    if (near.kind === 'epilogue') {
      if (isReadyForEpilogue()) openEpilogue()
      else showMonolithHint()
      return true
    }

    return false
  }

  function guideToStation(id) {
    manualTargetId = manualTargetId === id ? null : id
    if (sanctuary?.active) leaveEncanto()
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
      // Crisp silver-teal monsoon & parchment cartographic fallback
      const grad = c.createLinearGradient(0, 0, 0, cv.height)
      grad.addColorStop(0, '#102431')
      grad.addColorStop(0.55, '#193542')
      grad.addColorStop(1, '#122a33')
      c.fillStyle = grad
      c.fillRect(0, 0, cv.width, cv.height)

      c.strokeStyle = 'rgba(182, 232, 236, 0.12)'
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
      c.strokeStyle = 'rgba(235, 194, 114, 0.48)'
      c.lineWidth = 6
      c.strokeRect(18, 18, cv.width - 36, cv.height - 36)
    }

    const stations = getStations()
    const destination = chooseTarget(stations)

    c.save()
    c.scale(cv.width / 600, cv.height / 550)
    c.translate(300, 275)
    c.scale(3.85, 3.85)
    c.translate(0, 4)

    if (!hasIllustrated) {
      // Flooded village central plaza & timber walkways
      c.fillStyle = 'rgba(72, 166, 174, 0.45)'
      c.fillRect(-58, 16.5, 116, 9)

      c.strokeStyle = 'rgba(232, 198, 134, 0.58)'
      c.lineWidth = 2.1
      c.beginPath()
      c.moveTo(0, 32)
      c.lineTo(0, -30)
      c.moveTo(-16, -12)
      c.lineTo(16, -12)
      c.stroke()

      c.strokeStyle = 'rgba(138, 240, 236, 0.35)'
      c.lineWidth = 0.8
      c.beginPath()
      c.arc(0, -6, 18, 0, pi * 2)
      c.stroke()
    }

    const places = $('#places')
    if (places) places.replaceChildren()

    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 5.1px "Source Sans 3", sans-serif'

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
        c.strokeStyle = '#112530'
        c.lineWidth = 0.7
        c.fillRect(-4.6, -4.6, 9.2, 9.2)
        c.strokeRect(-4.6, -4.6, 9.2, 9.2)
        c.rotate(-pi / 4)
      } else {
        c.fillStyle = solved ? '#1d8a86' : st.kind === 'encanto' ? '#8c6121' : '#356078'
        c.strokeStyle = '#fff5df'
        c.lineWidth = 0.55
        c.beginPath()
        c.arc(0, 0, 4.7, 0, pi * 2)
        c.fill()
        c.stroke()
      }
      c.fillStyle = isDest ? '#111d29' : '#fff5df'
      c.fillText(st.kind === 'encanto' && solved ? '✦' : String(num), 0, 0.15)
      c.restore()
    })

    // Exact #111d29 player chevron drawn last on top
    const px = sanctuary?.active && outdoorReturnPose ? outdoorReturnPose.x : p.x
    const pz = sanctuary?.active && outdoorReturnPose ? outdoorReturnPose.z : p.z
    const yawNow = typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw
    c.translate(px, pz)
    c.scale(2.1, 2.1)
    c.rotate(-yawNow)
    c.lineWidth = 0.55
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

    const stampsList = Array.isArray(CAP6_ESTAMPAS) ? CAP6_ESTAMPAS : []
    const unlockedCount = stampsList.filter(isStampUnlocked).length
    const stampsHTML = stampsList.length
      ? '<div class="stamps"><div class="eyebrow">Estampas del diluvio y los pergaminos · ' +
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
        '<h2>Cuaderno de viaje · Época VI</h2><div class="spread"><div><div class="eyebrow">' +
        CAP6_SUBTITLE +
        '</div><p><strong class="objective">' +
        currentObjectiveText() +
        '.</strong> ' +
        (CAP6_META?.introBanner || '') +
        '</p><div class="links"></div>' +
        stampsHTML +
        '</div><div><div class="sections" role="group" aria-label="Secciones de la Época VI"></div><div id="destinations" aria-live="polite"></div></div></div>'
      links = root.querySelector('.links')
      choices = root.querySelector('.sections')
      list = root.querySelector('#destinations')
    } else {
      links.replaceChildren()
      choices.replaceChildren()
      list.replaceChildren()
      if (!root.querySelector('.stamps') && stampsHTML) {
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
    const repartoList = Array.isArray(CAP6_REPARTO) ? CAP6_REPARTO : []
    const tabs = [
      {
        label: 'Pruebas',
        done: state.trials.size,
        total: 3,
        ids: ['cap6_diques', 'cap6_pergaminos', 'cap6_viento'],
      },
      {
        label: 'Encanto',
        done: state.encanto ? 1 : 0,
        total: 1,
        ids: ['cap6_encanto'],
      },
      {
        label: 'Gran Cierre',
        done: state.completed ? 1 : 0,
        total: 1,
        ids: ['cap6_cierre'],
      },
      {
        label: 'Reparto',
        done: repartoList.length,
        total: repartoList.length,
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
        for (const person of repartoList) {
          const row = document.createElement('div')
          row.className = 'row'
          row.innerHTML =
            '<span><strong>' +
            person.nombre +
            '</strong> · ' +
            (person.oficio || '') +
            '<span class="note">' +
            (person.epigrafe || '') +
            (person.lugar ? ' (' + person.lugar + ')' : '') +
            '</span></span>'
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
              ? CAP6_ENCANTO
              : CAP6_FINAL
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
    slug: CAP6_SLUG,
    meta: CAP6_META,
    get active() {
      return active
    },
    get inEncanto() {
      return Boolean(sanctuary?.active)
    },
    get indoor() {
      return Boolean(sanctuary?.active)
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
