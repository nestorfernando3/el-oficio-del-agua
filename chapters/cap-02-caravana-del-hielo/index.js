// Controlador del Capítulo 2 (cap-02-caravana-del-hielo) — La caravana del hielo y el imán.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.
// Conecta escena crepuscular, 3 pruebas táctiles, Encanto 3D (Gabinete del Astrolabio),
// cuaderno, mapa, epílogo y persistencia aislada en macondo-cronica-v1.

import {
  CAP2_META,
  CAP2_PRUEBAS,
  CAP2_ENCANTO,
  CAP2_FINAL,
  CAP2_ESTAMPAS,
  CAP2_REPARTO,
  CAP2_VECINOS,
} from './narrativa.js'
import { mountCap2Scene } from './escena.js'
import { runCap2Trial } from './pruebas.js'
import { createAstrolabeCabinet } from './encanto.js'

export const CAP2_SLUG = 'cap-02-caravana-del-hielo'
export const CAP2_SUBTITLE = CAP2_META.subtitle || 'Época II · La caravana del hielo y el imán'
export const CAP2_SPAWN = Object.freeze({ x: 0, y: 0, z: -24, yaw: 0 })

const CHRONICLE_STORAGE_KEY = 'macondo-cronica-v1'
const TRIAL_IDS = ['cap2_iman', 'cap2_lupa', 'cap2_hielo']
const DEFAULT_WORLD_KEYS = 'WASD  Caminar　·　E  Interactuar　·　Espacio  Memoria　·　J  Cuaderno'
const INDOOR_KEYS = 'WASD  Caminar　·　E  Alinear meridiano　·　Esc  Salir'
const CAP2_TWILIGHT_MOOD = Object.freeze({
  bloom: 0.42,
  threshold: 0.92,
  exposure: 1.04,
  vignette: 0.32,
  warmth: 0.14,
})

const DEFAULT_STATIONS = [
  {
    id: 'cap2_iman',
    kind: 'trial',
    x: 16,
    z: -44,
    radius: 4.6,
    title: 'Carro de los Imanes',
    shortLabel: 'Imanes',
    prompt: 'Carro de los Imanes · Melchor',
    character: 'Melchor',
    artKey: 'cap2_iman_metales',
  },
  {
    id: 'cap2_lupa',
    kind: 'trial',
    x: 0,
    z: -54,
    radius: 4.3,
    title: 'Pedestal de la Lupa Solar',
    shortLabel: 'Lupa solar',
    prompt: 'Pedestal de la Lupa Solar · Candelaria',
    character: 'Candelaria',
    artKey: 'cap2_lupa_solar',
  },
  {
    id: 'cap2_hielo',
    kind: 'trial',
    x: -16,
    z: -46,
    ix: -13.5,
    iz: -43.5,
    radius: 5.0,
    title: 'Carpa del Hielo',
    shortLabel: 'Carpa del Hielo',
    prompt: 'Carpa del Hielo · Bloque cristalino',
    character: 'Candelaria',
    artKey: 'cap2_carpa_hielo',
  },
  {
    id: 'cap2_encanto',
    kind: 'encanto',
    x: 24,
    z: -58,
    ix: 21.4,
    iz: -55.4,
    radius: 5.4,
    title: 'Pabellón del Alquimista',
    shortLabel: 'Gabinete',
    prompt: 'Entrar al Gabinete del Astrolabio',
    character: 'Melchor',
    artKey: 'cap2_gabinete_alquimista',
  },
  {
    id: 'cap2_astrolabio',
    kind: 'epilogue',
    x: 0,
    z: -65,
    radius: 4.4,
    title: 'Astrolabio de la Explanada',
    shortLabel: 'Astrolabio',
    prompt: 'Astrolabio de la Explanada',
    character: 'Astrolabio',
    artKey: 'cap2_final_caravana',
  },
]

const DEFAULT_COLLIDERS = [
  [-4.8, -32, 0.99, 0.99],
  [4.8, -32, 0.99, 0.99],
  [16, -44, 2.59, 1.79],
  [0, -54, 1.89, 1.89],
  [24, -58, 3.39, 2.69],
  [0, -65, 1.69, 1.69],
]

const { abs, hypot, min, max, PI: pi } = Math
const $ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null)

function getTrialMeta(id) {
  if (Array.isArray(CAP2_PRUEBAS)) {
    return CAP2_PRUEBAS.find((entry) => entry.id === id) || null
  }
  return CAP2_PRUEBAS?.[id] || null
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

export function createCap2Chapter(ctx = {}) {
  let active = false
  let sceneHandle = null
  let cabinet = null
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
    const storeChapter = ctx.chronicle?.getState?.()?.chapters?.[CAP2_SLUG]
    const rawChapter = readChronicleRaw()?.chapters?.[CAP2_SLUG]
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
        ctx.chronicle.markCompleted(CAP2_SLUG, 'caravana')
      }
    }

    if (typeof ctx.chronicle?.setChapterState === 'function') {
      ctx.chronicle.setChapterState(CAP2_SLUG, payload)
    } else if (typeof ctx.chronicle?.updateChapter === 'function') {
      ctx.chronicle.updateChapter(CAP2_SLUG, payload)
    }

    // Keep chronicle in-memory reference synced without touching Cap. 1 keys
    try {
      const mem = ctx.chronicle?.getState?.()
      if (mem && mem.chapters && mem.chapters[CAP2_SLUG]) {
        Object.assign(mem.chapters[CAP2_SLUG], payload)
      }
    } catch {}

    // Persist directly inside macondo-cronica-v1 chapters['cap-02-caravana-del-hielo']
    try {
      const cur = readChronicleRaw() || {
        version: 1,
        current: CAP2_SLUG,
        unlocked: ['cap-01-aldea-del-agua', CAP2_SLUG],
        freeSelect: true,
        chapters: {
          'cap-01-aldea-del-agua': { completed: false, ending: null },
        },
      }
      cur.version = 1
      cur.chapters = cur.chapters && typeof cur.chapters === 'object' ? cur.chapters : {}
      cur.chapters[CAP2_SLUG] = {
        ...(cur.chapters[CAP2_SLUG] || {}),
        ...payload,
      }
      if (!Array.isArray(cur.unlocked)) cur.unlocked = ['cap-01-aldea-del-agua']
      if (!cur.unlocked.includes(CAP2_SLUG)) cur.unlocked.push(CAP2_SLUG)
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
    return ctx.p || ctx.player?.root?.position || { x: 0, y: 0, z: -24 }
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
    const src = ctx.art?.[CAP2_META.mapaArte || 'cap2_mapa_caravana']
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

  function syncIndoorHud(inside, label = CAP2_ENCANTO.titulo) {
    lastInside = Boolean(inside)
    if (typeof document === 'undefined') return
    document.body.classList.toggle('indoor', lastInside)
    const exitBtn = $('#exit')
    if (exitBtn) exitBtn.hidden = !lastInside
    const headerSmall = $('header small')
    if (headerSmall) headerSmall.textContent = lastInside ? label || 'El Gabinete del Astrolabio' : CAP2_SUBTITLE
    const aside = $('aside')
    if (aside) aside.textContent = lastInside ? INDOOR_KEYS : ctx.worldKeys || DEFAULT_WORLD_KEYS
  }

  function handleEncantoSolved() {
    if (state.encanto) return
    state.encanto = true
    if (manualTargetId === 'cap2_encanto') manualTargetId = null
    saveState()
  }

  function enterCabinet() {
    if (!cabinet || cabinet.active) return
    const pos = getPlayerPos()
    outdoorReturnPose = {
      x: pos.x,
      z: pos.z,
      yaw: typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw,
    }
    cabinet.enter?.()
    syncIndoorHud(true, 'El Gabinete del Astrolabio')
    ctx.audio?.setMode?.('indoor')
    if (typeof ctx.say === 'function' && CAP2_ENCANTO.intro) {
      ctx.say(CAP2_ENCANTO.intro, 6000)
    }
  }

  function leaveEncanto() {
    if (!cabinet?.active) return
    cabinet.leave?.()
    syncIndoorHud(false)
    ctx.audio?.setMode?.('musica_caravana')
    // Ensure the traveler is standing cleanly outside the pavilion if cabinet didn't restore pose
    const pos = getPlayerPos()
    if (!free(pos.x, pos.z) || hypot(pos.x - 24, pos.z + 58) > 18) {
      const ret = outdoorReturnPose || { x: 21.4, z: -54.2, yaw: 0 }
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
      if (cabinet?.active) leaveEncanto()
      setPlayerPose(CAP2_SPAWN.x, CAP2_SPAWN.z, CAP2_SPAWN.yaw)
      syncIndoorHud(false)
      ctx.audio?.setModeTrackMap?.({ village: CAP2_META.musica || 'musica_caravana' })
      ctx.audio?.setMode?.(CAP2_META.musica || 'musica_caravana')
      return
    }

    snapshotAtmosphere()

    const headerSmall = $('header small')
    if (headerSmall && headerSmall.textContent) {
      savedSubtitle = headerSmall.textContent
    }

    sceneHandle = mountCap2Scene({
      scene: ctx.scene,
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

    cabinet = createAstrolabeCabinet({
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
    if (state.encanto && typeof cabinet.setSolved === 'function') {
      cabinet.setSolved(true)
    }

    active = true
    manualTargetId = null

    if (typeof document !== 'undefined') {
      document.body.dataset.chapter = CAP2_SLUG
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
          if (cabinet?.active) leaveEncanto()
          else savedExitHandler?.()
        }
      }
      if (headerSmall) headerSmall.textContent = CAP2_SUBTITLE
      const aside = $('aside')
      if (aside) aside.textContent = ctx.worldKeys || DEFAULT_WORLD_KEYS
    }

    ctx.chronicle?.setCurrent?.(CAP2_SLUG)
    saveState()

    ctx.audio?.setModeTrackMap?.({ village: CAP2_META.musica || 'musica_caravana' })
    ctx.audio?.setMode?.(CAP2_META.musica || 'musica_caravana')
    ctx.post?.setMood?.(CAP2_TWILIGHT_MOOD)

    setPlayerPose(CAP2_SPAWN.x, CAP2_SPAWN.z, CAP2_SPAWN.yaw)
    ctx.onEnter?.()

    if (typeof ctx.say === 'function') {
      ctx.say(
        CAP2_META.introCorta ||
          'Cruza el arco de faroles de la Explanada Norte, reúne los tres prodigios y alinea el Gabinete del Astrolabio.',
        6500,
      )
    }
    ctx.tone?.(294, 0.7, 0, 0.05)
    ctx.tone?.(440, 0.85, 0.18, 0.045)
  }

  function leave() {
    if (!active) return
    if (cabinet?.active) {
      cabinet.leave?.()
    }
    cabinet?.dispose?.()
    cabinet = null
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
    if (cabinet?.active) {
      return typeof cabinet.free === 'function' ? Boolean(cabinet.free(x, z)) : true
    }
    if (abs(x) > 65 || z < -74 || z > 60) return false
    const bridges = Array.isArray(ctx.bridges) ? ctx.bridges : [-16, 0, 16]
    if (z > 16.45 && z < 25.6 && !bridges.some((b) => abs(x - b) < 1.08)) return false
    const cap2Colliders = getActiveColliders()
    if (cap2Colliders.some((c) => hitsCollider(c, x, z))) return false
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
      const enc = stations.find((s) => s.id === 'cap2_encanto')
      if (enc) return [enc.x, enc.z, enc.title]
    }
    const astro = stations.find((s) => s.id === 'cap2_astrolabio')
    return astro ? [astro.x, astro.z, astro.title] : null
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
      return CAP2_META.objetivos?.completado || 'Explora la feria del crepúsculo'
    }
    if (isReadyForEpilogue()) {
      return CAP2_META.objetivos?.cap2_astrolabio || 'Acércate al Astrolabio de la Explanada para cerrar la Época II'
    }
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        return CAP2_META.objetivos?.[id] || 'Reúne los tres prodigios de la caravana'
      }
    }
    return CAP2_META.objetivos?.cap2_encanto || 'Alinea los tres meridianos en el Gabinete del Astrolabio'
  }

  function update(t, dt, p = getPlayerPos(), yaw = 0) {
    lastYaw = yaw
    if (cabinet && typeof cabinet.isSolved === 'function' && cabinet.isSolved() && !state.encanto) {
      handleEncantoSolved()
    }

    const inCabinet = Boolean(cabinet?.active)
    if (inCabinet !== lastInside) {
      syncIndoorHud(inCabinet, 'El Gabinete del Astrolabio')
    }

    if (inCabinet) {
      const cabRes = cabinet.update?.(t, dt, p, yaw)
      let renderScene = ctx.scene
      if (cabRes && cabRes.isScene) renderScene = cabRes
      else if (cabRes && cabRes.scene && cabRes.scene.isScene) renderScene = cabRes.scene
      else if (cabinet.roomScene && cabinet.roomScene.isScene) renderScene = cabinet.roomScene
      else if (cabinet.scene && cabinet.scene.isScene) renderScene = cabinet.scene
      else if (cabinet.room && cabinet.room.isScene) renderScene = cabinet.room

      const cabLabel =
        typeof cabinet.label === 'string'
          ? cabinet.label
          : typeof cabinet.label === 'function'
            ? cabinet.label()
            : ''
      const cabPrompt =
        (typeof cabRes?.prompt === 'string' && cabRes.prompt) ||
        cabLabel ||
        (typeof cabinet.prompt === 'string' ? cabinet.prompt : '') ||
        ''
      const cabTask =
        cabRes?.goal ||
        cabinet.goal ||
        (state.encanto
          ? 'Sello del Astrolabio obtenido · Regresa a la explanada'
          : 'Alinea los tres meridianos hacia el prisma central')
      const cabCount =
        cabRes?.score ||
        cabinet.score ||
        (state.encanto ? '3 / 3 · Sello' : 'Meridianos')

      return {
        renderScene,
        prompt: cabPrompt,
        task: cabTask,
        count: cabCount,
        chapterLabel: 'Época II · El Gabinete del Astrolabio',
        target: null,
        inside: true,
      }
    }

    sceneHandle?.update?.(t, dt, p, state.trials, state.encanto)
    ctx.post?.setMood?.(CAP2_TWILIGHT_MOOD)

    const stations = getStations()
    const near = findNearestStation(p, stations)
    const ready = isReadyForEpilogue()
    let prompt = ''
    if (near) {
      if (near.kind === 'trial') {
        prompt = state.trials.has(near.id) ? 'Revisitar · ' + near.title : near.prompt || near.title
      } else if (near.kind === 'encanto') {
        prompt = state.encanto ? 'Volver al Gabinete del Astrolabio' : 'Entrar al Gabinete del Astrolabio'
      } else if (near.kind === 'epilogue') {
        prompt = ready ? 'Encender el Astrolabio · Epílogo' : 'Consultar el Astrolabio'
      }
    }

    const trialsDone = state.trials.size
    const chapterLabel = state.completed
      ? 'Época II · Epílogo'
      : ready
        ? 'Época II · El Astrolabio'
        : 'Época II · La caravana del hielo'
    const count =
      trialsDone < 3
        ? trialsDone + ' / 3 pruebas'
        : !state.encanto
          ? 'Encanto 0 / 1'
          : !state.completed
            ? '3 / 3 · Sello listo'
            : 'Época II completa'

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
    const ctrl = runCap2Trial({
      id,
      area,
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
          : '<p>' + (entry?.resumen || 'Has superado esta prueba de la caravana.') + '</p>'
        openStory(
          (firstTime ? 'Prodigio ' : 'Prodigio revisitado · ') + state.trials.size + ' de 3',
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
    const notes = [294, 370, 440, 587, 659, 880]
    notes.forEach((f, idx) => ctx.tone?.(f, 1.8, idx * 0.16, 0.05))

    const artHtml = renderStoryArt(CAP2_FINAL.arte, CAP2_FINAL.epigrafe, true)
    const paragraphs = (CAP2_FINAL.parrafos || []).map((par) => '<p>' + par + '</p>').join('')
    openStory(
      'Fin  ·  Época II · La caravana del hielo y el imán',
      CAP2_FINAL.titulo || 'La partida de la caravana',
      artHtml +
        paragraphs +
        '<p><b>' +
        state.trials.size +
        ' / 3 pruebas</b> de la feria　·　<b>Sello del Astrolabio</b> reunido</p>' +
        '<p>Continúa hacia la Época III, sigue en la feria o abre la Crónica de épocas.</p>',
      [
        [
          'Continuar a Época III →',
          () => ctx.enterChapter?.('cap-03-vigilia-de-los-nombres') || ctx.openChronicle?.(),
        ],
        ['Seguir en la feria', () => ctx.modal?.()],
        ['Crónica de épocas', () => ctx.openChronicle?.()],
      ],
    )
  }

  function showAstrolabioHint() {
    const missing = []
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        const meta = getTrialMeta(id)
        missing.push(meta ? meta.lugar + ' (' + meta.titulo + ')' : id)
      }
    }
    if (!state.encanto) {
      missing.push('Pabellón del Alquimista (El Sello del Astrolabio)')
    }
    const listHtml = missing.length
      ? '<ul>' + missing.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
      : ''
    openStory(
      'Explanada Norte  ·  Astrolabio',
      'El Astrolabio de la Explanada',
      (CAP2_VECINOS.astrolabio?.antes || '<p>' + CAP2_FINAL.antes + '</p>') +
        '<p><b>Aún falta reunir:</b></p>' +
        listHtml,
      [
        ['Seguir explorando', () => ctx.modal?.()],
        ['Cuaderno', () => ctx.journal?.()],
      ],
    )
  }

  function act(p = getPlayerPos()) {
    if (cabinet?.active) {
      const handled = cabinet.act?.()
      if (typeof cabinet.isSolved === 'function' && cabinet.isSolved() && !state.encanto) {
        handleEncantoSolved()
      }
      if (!cabinet.active) {
        syncIndoorHud(false)
        ctx.audio?.setMode?.(CAP2_META.musica || 'musica_caravana')
      }
      return Boolean(handled ?? true)
    }

    const stations = getStations()
    const near = findNearestStation(p, stations)
    if (!near) {
      const saludos = CAP2_VECINOS.saludos || []
      const line = saludos.length
        ? saludos[whisperIdx++ % saludos.length]
        : 'Sigue las luciérnagas hacia las carpas de la Explanada Norte o abre el cuaderno con J.'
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
          'Prodigio reunido  ·  ' + (entry?.lugar || near.title),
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
      enterCabinet()
      return true
    }

    if (near.kind === 'epilogue') {
      if (isReadyForEpilogue()) openEpilogue()
      else showAstrolabioHint()
      return true
    }

    return false
  }

  function guideToStation(id) {
    manualTargetId = manualTargetId === id ? null : id
    if (cabinet?.active) leaveEncanto()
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
      // Crisp procedural twilight parchment fallback
      const grad = c.createLinearGradient(0, 0, 0, cv.height)
      grad.addColorStop(0, '#182842')
      grad.addColorStop(0.58, '#263a59')
      grad.addColorStop(1, '#3b434d')
      c.fillStyle = grad
      c.fillRect(0, 0, cv.width, cv.height)

      // Subtle parchment cartographic grid
      c.strokeStyle = 'rgba(244, 212, 152, 0.12)'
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
      c.strokeStyle = 'rgba(240, 188, 108, 0.45)'
      c.lineWidth = 6
      c.strokeRect(18, 18, cv.width - 36, cv.height - 36)
    }

    const stations = getStations()
    const destination = chooseTarget(stations)

    c.save()
    c.scale(cv.width / 600, cv.height / 550)
    c.translate(300, 275)
    c.scale(3.85, 3.85)
    c.translate(0, 8)

    if (!hasIllustrated) {
      // Explanada Norte fairground apron
      c.fillStyle = 'rgba(224, 152, 86, 0.18)'
      c.beginPath()
      c.ellipse(0, -48, 34, 25, 0, 0, pi * 2)
      c.fill()
      c.strokeStyle = 'rgba(255, 203, 98, 0.45)'
      c.lineWidth = 0.55
      c.stroke()

      // Fairground paths connecting spawn -> arch -> stations -> astrolabio
      c.strokeStyle = 'rgba(242, 211, 158, 0.55)'
      c.lineWidth = 2.2
      c.beginPath()
      c.moveTo(0, -24)
      c.lineTo(0, -65)
      c.moveTo(0, -40)
      c.lineTo(16, -44)
      c.moveTo(0, -42)
      c.lineTo(-16, -46)
      c.moveTo(16, -44)
      c.lineTo(24, -58)
      c.stroke()

      // Village roads & river south of the fairground
      c.fillStyle = 'rgba(224, 194, 146, 0.35)'
      for (const bx of [-16, 0, 16]) c.fillRect(bx - 1.6, -24, 3.2, 84)
      c.fillStyle = 'rgba(72, 166, 174, 0.62)'
      c.fillRect(-65, 17, 130, 8)

      // Lantern arch marker at (0, -32)
      c.strokeStyle = '#ffbe55'
      c.lineWidth = 0.9
      c.beginPath()
      c.moveTo(-4.8, -32)
      c.lineTo(4.8, -32)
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
        c.strokeStyle = '#1b2e52'
        c.lineWidth = 0.7
        c.fillRect(-4.6, -4.6, 9.2, 9.2)
        c.strokeRect(-4.6, -4.6, 9.2, 9.2)
        c.rotate(-pi / 4)
      } else {
        c.fillStyle = solved ? '#1c867f' : st.kind === 'encanto' ? '#3a5798' : '#b85a2b'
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

    // Exact #111d29 player chevron drawn last on top!
    const px = cabinet?.active && outdoorReturnPose ? outdoorReturnPose.x : p.x
    const pz = cabinet?.active && outdoorReturnPose ? outdoorReturnPose.z : p.z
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

    const stampsList = Array.isArray(CAP2_ESTAMPAS) ? CAP2_ESTAMPAS : []
    const unlockedCount = stampsList.filter(isStampUnlocked).length
    const stampsHTML = stampsList.length
      ? '<div class="stamps"><div class="eyebrow">Estampas de la caravana · ' +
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
        '<h2>Cuaderno de viaje · Época II</h2><div class="spread"><div><div class="eyebrow">' +
        CAP2_SUBTITLE +
        '</div><p><strong class="objective">' +
        currentObjectiveText() +
        '.</strong> ' +
        (CAP2_META.introBanner || '') +
        '</p><div class="links"></div>' +
        stampsHTML +
        '</div><div><div class="sections" role="group" aria-label="Secciones de la Época II"></div><div id="destinations" aria-live="polite"></div></div></div>'
      links = root.querySelector('.links')
      choices = root.querySelector('.sections')
      list = root.querySelector('#destinations')
    } else {
      links.replaceChildren()
      choices.replaceChildren()
      list.replaceChildren()
      const stampHost = root.querySelector('.cap2-stamps-slot') || root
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
        ids: ['cap2_iman', 'cap2_lupa', 'cap2_hielo'],
      },
      {
        label: 'Encanto',
        done: state.encanto ? 1 : 0,
        total: 1,
        ids: ['cap2_encanto'],
      },
      {
        label: 'Cierre',
        done: state.completed ? 1 : 0,
        total: 1,
        ids: ['cap2_astrolabio'],
      },
      {
        label: 'Reparto',
        done: CAP2_REPARTO.length,
        total: CAP2_REPARTO.length,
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
        for (const person of CAP2_REPARTO) {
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
              ? CAP2_ENCANTO
              : CAP2_FINAL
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
    slug: CAP2_SLUG,
    meta: CAP2_META,
    get active() {
      return active
    },
    get inEncanto() {
      return Boolean(cabinet?.active)
    },
    get indoor() {
      return Boolean(cabinet?.active)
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
