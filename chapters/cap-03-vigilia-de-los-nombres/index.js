// Controlador del Capítulo 3 (cap-03-vigilia-de-los-nombres) — La vigilia de los nombres.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.
// Conecta escena nocturna lunar, 3 pruebas táctiles, Encanto 3D (La Sala de los Letreros Vivos),
// cuaderno, mapa, epílogo y persistencia aislada en macondo-cronica-v1.

import {
  CAP3_META,
  CAP3_PRUEBAS,
  CAP3_ENCANTO,
  CAP3_FINAL,
  CAP3_ESTAMPAS,
  CAP3_REPARTO,
  CAP3_VECINOS,
} from './narrativa.js'
import { mountCap3Scene } from './escena.js'
import { runCap3Trial } from './pruebas.js'
import { createVigiliaHall } from './encanto.js'

export const CAP3_SLUG = 'cap-03-vigilia-de-los-nombres'
export const CAP3_SUBTITLE = CAP3_META.subtitle || 'Época III · La vigilia de los nombres'
export const CAP3_SPAWN = Object.freeze({ x: 0, y: 0, z: 12, yaw: 0 })

const CHRONICLE_STORAGE_KEY = 'macondo-cronica-v1'
const TRIAL_IDS = ['cap3_etiquetas', 'cap3_botica', 'cap3_sonidos_dormidos']
const DEFAULT_WORLD_KEYS = 'WASD  Caminar　·　E  Interactuar　·　Espacio  Memoria　·　J  Cuaderno'
const INDOOR_KEYS = 'WASD  Caminar　·　E  Alinear atril　·　Esc  Salir'
const CAP3_LUNAR_MOOD = Object.freeze({
  bloom: 0.46,
  threshold: 0.88,
  exposure: 1.02,
  vignette: 0.36,
  warmth: 0.04,
})
const CAP3_DAWN_MOOD = Object.freeze({
  bloom: 0.38,
  threshold: 0.92,
  exposure: 1.08,
  vignette: 0.24,
  warmth: 0.12,
})

const DEFAULT_STATIONS = [
  {
    id: 'cap3_etiquetas',
    kind: 'trial',
    x: 14,
    z: -14,
    ix: 12.2,
    iz: -12.4,
    radius: 4.8,
    title: 'Mesa de Tintas y Etiquetas',
    shortLabel: 'Letreros',
    prompt: 'Mesa de Tintas y Etiquetas · Mateo',
    character: 'Mateo',
    artKey: 'cap3_letreros_plaza',
  },
  {
    id: 'cap3_botica',
    kind: 'trial',
    x: -14,
    z: -14,
    ix: -12.2,
    iz: -12.4,
    radius: 4.8,
    title: 'Botica Nocturna',
    shortLabel: 'Botica',
    prompt: 'Botica Nocturna · Amparo',
    character: 'Amparo',
    artKey: 'cap3_botica_nocturna',
  },
  {
    id: 'cap3_sonidos_dormidos',
    kind: 'trial',
    x: 0,
    z: -28,
    ix: 0,
    iz: -25.4,
    radius: 4.8,
    title: 'Telar de los Sonidos Dormidos',
    shortLabel: 'Telar',
    prompt: 'Telar de los Sonidos Dormidos · Amparo',
    character: 'Amparo',
    artKey: 'cap3_pizarra_memoria',
  },
  {
    id: 'cap3_encanto',
    kind: 'encanto',
    x: 24,
    z: -22,
    ix: 21.2,
    iz: -19.6,
    radius: 5.4,
    title: 'Archivo de las Velas',
    shortLabel: 'Archivo',
    prompt: 'Entrar a La Sala de los Letreros Vivos',
    character: 'Mateo',
    artKey: 'cap3_archivo_velas',
  },
  {
    id: 'cap3_cierre',
    kind: 'epilogue',
    x: 0,
    z: -10,
    ix: 0,
    iz: -7.8,
    radius: 4.6,
    title: 'Pizarra Mayor de la Plaza',
    shortLabel: 'Pizarra',
    prompt: 'Pizarra Mayor de la Plaza',
    character: 'Pizarra',
    artKey: 'cap3_final_vigilia',
  },
]

const DEFAULT_COLLIDERS = [
  [-3.8, 6, 0.84, 0.84],
  [3.8, 6, 0.84, 0.84],
  [14, -14, 1.89, 1.39],
  [-14, -14, 2.29, 1.69],
  [0, -28, 2.09, 1.49],
  [24, -22, 2.59, 2.09],
  [0, -10, 1.79, 1.19],
]

const { abs, hypot, min, max, PI: pi } = Math
const $ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null)

function getTrialMeta(id) {
  if (Array.isArray(CAP3_PRUEBAS)) {
    return CAP3_PRUEBAS.find((entry) => entry && entry.id === id) || null
  }
  return CAP3_PRUEBAS?.[id] || null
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

export function createCap3Chapter(ctx = {}) {
  let active = false
  let sceneHandle = null
  let hall = null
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
    const storeChapter = ctx.chronicle?.getState?.()?.chapters?.[CAP3_SLUG]
    const rawChapter = readChronicleRaw()?.chapters?.[CAP3_SLUG]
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
        ctx.chronicle.markCompleted(CAP3_SLUG, 'vigilia')
      }
    }

    if (typeof ctx.chronicle?.setChapterState === 'function') {
      ctx.chronicle.setChapterState(CAP3_SLUG, payload)
    } else if (typeof ctx.chronicle?.updateChapter === 'function') {
      ctx.chronicle.updateChapter(CAP3_SLUG, payload)
    }

    try {
      const mem = ctx.chronicle?.getState?.()
      if (mem && mem.chapters && mem.chapters[CAP3_SLUG]) {
        Object.assign(mem.chapters[CAP3_SLUG], payload)
      }
    } catch {}

    // Persist strictly inside macondo-cronica-v1 chapters['cap-03-vigilia-de-los-nombres']
    try {
      const cur = readChronicleRaw() || {
        version: 1,
        current: CAP3_SLUG,
        unlocked: ['cap-01-aldea-del-agua', 'cap-02-caravana-del-hielo', CAP3_SLUG],
        freeSelect: true,
        chapters: {
          'cap-01-aldea-del-agua': { completed: false, ending: null },
        },
      }
      cur.version = 1
      cur.chapters = cur.chapters && typeof cur.chapters === 'object' ? cur.chapters : {}
      cur.chapters[CAP3_SLUG] = {
        ...(cur.chapters[CAP3_SLUG] || {}),
        ...payload,
      }
      if (!Array.isArray(cur.unlocked)) cur.unlocked = ['cap-01-aldea-del-agua']
      if (!cur.unlocked.includes(CAP3_SLUG)) cur.unlocked.push(CAP3_SLUG)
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
    return ctx.p || ctx.player?.root?.position || { x: CAP3_SPAWN.x, y: 0, z: CAP3_SPAWN.z }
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
    const src = ctx.art?.[CAP3_META.mapaArte || 'cap3_mapa_vigilia']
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

  function syncIndoorHud(inside, label = CAP3_ENCANTO?.titulo || 'La Sala de los Letreros Vivos') {
    lastInside = Boolean(inside)
    if (typeof document === 'undefined') return
    document.body.classList.toggle('indoor', lastInside)
    const exitBtn = $('#exit')
    if (exitBtn) exitBtn.hidden = !lastInside
    const headerSmall = $('header small')
    if (headerSmall) {
      headerSmall.textContent = lastInside ? label || 'La Sala de los Letreros Vivos' : CAP3_SUBTITLE
    }
    const aside = $('aside')
    if (aside) aside.textContent = lastInside ? INDOOR_KEYS : ctx.worldKeys || DEFAULT_WORLD_KEYS
  }

  function handleEncantoSolved() {
    if (state.encanto) return
    state.encanto = true
    if (manualTargetId === 'cap3_encanto') manualTargetId = null
    saveState()
  }

  function enterVigiliaHall() {
    if (!hall || hall.active) return
    const pos = getPlayerPos()
    outdoorReturnPose = {
      x: pos.x,
      z: pos.z,
      yaw: typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw,
    }
    hall.enter?.()
    syncIndoorHud(true, CAP3_ENCANTO?.titulo || 'La Sala de los Letreros Vivos')
    ctx.audio?.setMode?.('indoor')
    if (typeof ctx.say === 'function' && CAP3_ENCANTO?.intro) {
      ctx.say(CAP3_ENCANTO.intro, 6000)
    }
  }

  function leaveEncanto() {
    if (!hall?.active) return
    hall.leave?.()
    syncIndoorHud(false)
    ctx.audio?.setMode?.(CAP3_META.musica || 'musica_vigilia')
    const pos = getPlayerPos()
    if (!free(pos.x, pos.z) || hypot(pos.x - 24, pos.z + 22) > 18) {
      const ret = outdoorReturnPose || { x: 21.4, z: -19.6, yaw: 0 }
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
      if (hall?.active) leaveEncanto()
      setPlayerPose(CAP3_SPAWN.x, CAP3_SPAWN.z, CAP3_SPAWN.yaw)
      syncIndoorHud(false)
      ctx.audio?.setModeTrackMap?.({ village: CAP3_META.musica || 'musica_vigilia' })
      ctx.audio?.setMode?.(CAP3_META.musica || 'musica_vigilia')
      return
    }

    snapshotAtmosphere()

    const headerSmall = $('header small')
    if (headerSmall && headerSmall.textContent) {
      savedSubtitle = headerSmall.textContent
    }

    sceneHandle = mountCap3Scene({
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

    hall = createVigiliaHall({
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
    if (state.encanto && typeof hall.setSolved === 'function') {
      hall.setSolved(true)
    }

    active = true
    manualTargetId = null

    if (typeof document !== 'undefined') {
      document.body.dataset.chapter = CAP3_SLUG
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
          if (hall?.active) leaveEncanto()
          else savedExitHandler?.()
        }
      }
      if (headerSmall) headerSmall.textContent = CAP3_SUBTITLE
      const aside = $('aside')
      if (aside) aside.textContent = ctx.worldKeys || DEFAULT_WORLD_KEYS
    }

    ctx.chronicle?.setCurrent?.(CAP3_SLUG)
    saveState()

    ctx.audio?.setModeTrackMap?.({ village: CAP3_META.musica || 'musica_vigilia' })
    ctx.audio?.setMode?.(CAP3_META.musica || 'musica_vigilia')
    ctx.post?.setMood?.(CAP3_LUNAR_MOOD)

    setPlayerPose(CAP3_SPAWN.x, CAP3_SPAWN.z, CAP3_SPAWN.yaw)
    ctx.onEnter?.()

    if (typeof ctx.say === 'function') {
      ctx.say(
        CAP3_META.introCorta ||
          'Recorre la plaza bajo la luna de vigilia, preserva los nombres, destila el brebaje nocturno y entra a La Sala de los Letreros Vivos.',
        6500,
      )
    }
    ctx.tone?.(329.63, 0.7, 0, 0.045)
    ctx.tone?.(493.88, 0.9, 0.2, 0.04)
  }

  function leave() {
    if (!active) return
    if (hall?.active) {
      hall.leave?.()
    }
    hall?.dispose?.()
    hall = null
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
    if (hall?.active) {
      return typeof hall.free === 'function' ? Boolean(hall.free(x, z)) : true
    }
    if (typeof sceneHandle?.free === 'function') {
      return Boolean(sceneHandle.free(x, z))
    }
    if (abs(x) > 52 || z < -35 || z > 35) return false
    const cap3Colliders = getActiveColliders()
    if (cap3Colliders.some((c) => hitsCollider(c, x, z))) return false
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
      const enc = stations.find((s) => s.id === 'cap3_encanto')
      if (enc) return [enc.x, enc.z, enc.title]
    }
    const cierre = stations.find((s) => s.id === 'cap3_cierre')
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
      return CAP3_META.objetivos?.completado || 'Explora la noche serena de Macondo'
    }
    if (isReadyForEpilogue()) {
      return (
        CAP3_META.objetivos?.cap3_cierre ||
        'Acércate al Altar del Olvido y Reloj de la Vigilia para cerrar la Época III'
      )
    }
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        return CAP3_META.objetivos?.[id] || 'Preserva la memoria de la aldea durante la vigilia'
      }
    }
    return (
      CAP3_META.objetivos?.cap3_encanto ||
      'Alinea los tres atriles en La Sala de los Letreros Vivos'
    )
  }

  function update(t, dt, p = getPlayerPos(), yaw = 0) {
    lastYaw = yaw
    if (hall && typeof hall.isSolved === 'function' && hall.isSolved() && !state.encanto) {
      handleEncantoSolved()
    }

    const inHall = Boolean(hall?.active)
    if (inHall !== lastInside) {
      syncIndoorHud(inHall, CAP3_ENCANTO?.titulo || 'La Sala de los Letreros Vivos')
    }

    if (inHall) {
      const hallRes = hall.update?.(t, dt, p, yaw)
      let renderScene = ctx.scene
      if (hallRes && hallRes.isScene) renderScene = hallRes
      else if (hallRes && hallRes.scene && hallRes.scene.isScene) renderScene = hallRes.scene
      else if (hall.roomScene && hall.roomScene.isScene) renderScene = hall.roomScene
      else if (hall.scene && hall.scene.isScene) renderScene = hall.scene
      else if (hall.room && hall.room.isScene) renderScene = hall.room

      const hallLabel =
        typeof hall.label === 'string'
          ? hall.label
          : typeof hall.label === 'function'
            ? hall.label()
            : ''
      const hallPrompt =
        (typeof hallRes?.prompt === 'string' && hallRes.prompt) ||
        hallLabel ||
        (typeof hall.prompt === 'string' ? hall.prompt : '') ||
        ''
      const hallTask =
        hallRes?.goal ||
        hall.goal ||
        (state.encanto
          ? 'Memoria de la Sala restaurada · Regresa a la plaza'
          : 'Alinea los tres atriles mnemotécnicos hacia el candelabro central')
      const hallCount =
        hallRes?.score ||
        hall.score ||
        (state.encanto ? '3 / 3 · Memoria' : 'Atriles')

      return {
        renderScene,
        prompt: hallPrompt,
        task: hallTask,
        count: hallCount,
        chapterLabel: 'Época III · La Sala de los Letreros Vivos',
        target: null,
        inside: true,
      }
    }

    sceneHandle?.update?.(t, dt, p, state.trials, state.encanto)
    ctx.post?.setMood?.(state.encanto ? CAP3_DAWN_MOOD : CAP3_LUNAR_MOOD)

    const stations = getStations()
    const near = findNearestStation(p, stations)
    const ready = isReadyForEpilogue()
    let prompt = ''
    if (near) {
      if (near.kind === 'trial') {
        prompt = state.trials.has(near.id) ? 'Revisitar · ' + near.title : near.prompt || near.title
      } else if (near.kind === 'encanto') {
        prompt = state.encanto
          ? 'Volver a La Sala de los Letreros Vivos'
          : 'Entrar a La Sala de los Letreros Vivos'
      } else if (near.kind === 'epilogue') {
        prompt = ready ? 'Despertar el Alba · Pizarra Mayor' : 'Consultar la Pizarra Mayor'
      }
    }

    const trialsDone = state.trials.size
    const chapterLabel = state.completed
      ? 'Época III · Epílogo'
      : ready
        ? 'Época III · La Pizarra Mayor'
        : 'Época III · La vigilia de los nombres'
    const count =
      trialsDone < 3
        ? trialsDone + ' / 3 pruebas'
        : !state.encanto
          ? 'Encanto 0 / 1'
          : !state.completed
            ? '3 / 3 · Alba lista'
            : 'Época III completa'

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
    const ctrl = runCap3Trial({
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
          : '<p>' + (entry?.resumen || 'Has resguardado esta memoria nocturna de la plaza.') + '</p>'
        openStory(
          (firstTime ? 'Memoria ' : 'Memoria revisitada · ') + state.trials.size + ' de 3',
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
    const notes = [329.63, 392, 493.88, 587.33, 659.25, 783.99]
    notes.forEach((f, idx) => ctx.tone?.(f, 1.8, idx * 0.16, 0.045))

    const artHtml = renderStoryArt(
      CAP3_FINAL?.arte || 'cap3_final_vigilia',
      CAP3_FINAL?.epigrafe || '',
      true,
    )
    const paragraphs = (CAP3_FINAL?.parrafos || []).map((par) => '<p>' + par + '</p>').join('')
    openStory(
      'Fin  ·  Época III · La vigilia de los nombres',
      CAP3_FINAL?.titulo || 'El regreso del sueño',
      artHtml +
        paragraphs +
        '<p><b>' +
        state.trials.size +
        ' / 3 pruebas</b> de la vigilia　·　<b>Sala de los Letreros Vivos</b> restaurada</p>' +
        '<p>Continúa hacia la Época IV, sigue en la vigilia o abre la Crónica de épocas.</p>',
      [
        [
          'Continuar a Época IV →',
          () => ctx.enterChapter?.('cap-04-tiempo-detenido') || ctx.openChronicle?.(),
        ],
        ['Seguir en la vigilia', () => ctx.modal?.()],
        ['Crónica de épocas', () => ctx.openChronicle?.()],
      ],
    )
  }

  function showCierreHint() {
    const missing = []
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        const meta = getTrialMeta(id)
        missing.push(meta ? (meta.lugar || id) + ' (' + meta.titulo + ')' : id)
      }
    }
    if (!state.encanto) {
      missing.push('La Sala de los Letreros Vivos (Atriles de la memoria)')
    }
    const listHtml = missing.length
      ? '<ul>' + missing.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
      : ''
    const beforeHtml =
      CAP3_VECINOS?.cierre?.antes ||
      CAP3_VECINOS?.pizarra?.antes ||
      '<p>' +
        (CAP3_FINAL?.antes ||
          'La Pizarra Mayor aún aguarda a que todos los nombres vuelvan a su sitio antes del amanecer.') +
        '</p>'
    openStory(
      'Plaza Nocturna  ·  Pizarra Mayor',
      'La Pizarra Mayor de la Plaza',
      beforeHtml + '<p><b>Aún falta resguardar:</b></p>' + listHtml,
      [
        ['Seguir explorando', () => ctx.modal?.()],
        ['Cuaderno', () => ctx.journal?.()],
      ],
    )
  }

  function act(p = getPlayerPos()) {
    if (hall?.active) {
      const handled = hall.act?.()
      if (typeof hall.isSolved === 'function' && hall.isSolved() && !state.encanto) {
        handleEncantoSolved()
      }
      if (!hall.active) {
        syncIndoorHud(false)
        ctx.audio?.setMode?.(CAP3_META.musica || 'musica_vigilia')
      }
      return Boolean(handled ?? true)
    }

    const stations = getStations()
    const near = findNearestStation(p, stations)
    if (!near) {
      const saludos = CAP3_VECINOS?.saludos || []
      const line = saludos.length
        ? saludos[whisperIdx++ % saludos.length]
        : 'Sigue los faroles de la plaza lunar o abre el cuaderno con J para orientarte.'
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
          'Memoria resguardada  ·  ' + (entry?.lugar || near.title),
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
      enterVigiliaHall()
      return true
    }

    if (near.kind === 'epilogue') {
      if (isReadyForEpilogue()) openEpilogue()
      else showCierreHint()
      return true
    }

    return false
  }

  function guideToStation(id) {
    manualTargetId = manualTargetId === id ? null : id
    if (hall?.active) leaveEncanto()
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
      const grad = c.createLinearGradient(0, 0, 0, cv.height)
      grad.addColorStop(0, '#0c1530')
      grad.addColorStop(0.55, '#18264c')
      grad.addColorStop(1, '#243254')
      c.fillStyle = grad
      c.fillRect(0, 0, cv.width, cv.height)

      c.strokeStyle = 'rgba(205, 224, 255, 0.12)'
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
      c.strokeStyle = 'rgba(255, 224, 138, 0.44)'
      c.lineWidth = 6
      c.strokeRect(18, 18, cv.width - 36, cv.height - 36)
    }

    const stations = getStations()
    const destination = chooseTarget(stations)

    c.save()
    c.scale(cv.width / 600, cv.height / 550)
    c.translate(300, 275)
    c.scale(4.2, 4.2)
    c.translate(0, 8)

    if (!hasIllustrated) {
      // Lunar plaza ring
      c.fillStyle = 'rgba(148, 178, 236, 0.14)'
      c.beginPath()
      c.ellipse(0, -12, 34, 24, 0, 0, pi * 2)
      c.fill()
      c.strokeStyle = 'rgba(255, 224, 138, 0.42)'
      c.lineWidth = 0.55
      c.stroke()

      // Nocturnal plaza lanes connecting spawn -> altar -> stations -> sala
      c.strokeStyle = 'rgba(220, 232, 255, 0.52)'
      c.lineWidth = 2.0
      c.beginPath()
      c.moveTo(0, 12)
      c.lineTo(0, -28)
      c.moveTo(-14, -14)
      c.lineTo(14, -14)
      c.moveTo(14, -14)
      c.lineTo(24, -22)
      c.stroke()

      // River south of plaza
      c.fillStyle = 'rgba(72, 166, 194, 0.58)'
      c.fillRect(-54, 17, 108, 8)
    }

    const places = $('#places')
    if (places) places.replaceChildren()

    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 4.9px "Source Sans 3", sans-serif'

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
        c.fillStyle = '#ffe08a'
        c.strokeStyle = '#152246'
        c.lineWidth = 0.7
        c.fillRect(-4.4, -4.4, 8.8, 8.8)
        c.strokeRect(-4.4, -4.4, 8.8, 8.8)
        c.rotate(-pi / 4)
      } else {
        c.fillStyle = solved ? '#1e8a88' : st.kind === 'encanto' ? '#584c9e' : '#b8762e'
        c.strokeStyle = '#f4f7ff'
        c.lineWidth = 0.55
        c.beginPath()
        c.arc(0, 0, 4.5, 0, pi * 2)
        c.fill()
        c.stroke()
      }
      c.fillStyle = isDest ? '#111d29' : '#fff8e8'
      c.fillText(st.kind === 'encanto' && solved ? '✦' : String(num), 0, 0.15)
      c.restore()
    })

    // Exact #111d29 player chevron drawn last on top
    const px = hall?.active && outdoorReturnPose ? outdoorReturnPose.x : p.x
    const pz = hall?.active && outdoorReturnPose ? outdoorReturnPose.z : p.z
    const yawNow = typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw
    c.translate(px, pz)
    c.scale(2.0, 2.0)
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

    const stampsList = Array.isArray(CAP3_ESTAMPAS) ? CAP3_ESTAMPAS : []
    const unlockedCount = stampsList.filter(isStampUnlocked).length
    const stampsHTML = stampsList.length
      ? '<div class="stamps"><div class="eyebrow">Estampas de la vigilia · ' +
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
        '<h2>Cuaderno de viaje · Época III</h2><div class="spread"><div><div class="eyebrow">' +
        CAP3_SUBTITLE +
        '</div><p><strong class="objective">' +
        currentObjectiveText() +
        '.</strong> ' +
        (CAP3_META.introBanner || '') +
        '</p><div class="links"></div>' +
        stampsHTML +
        '</div><div><div class="sections" role="group" aria-label="Secciones de la Época III"></div><div id="destinations" aria-live="polite"></div></div></div>'
      links = root.querySelector('.links')
      choices = root.querySelector('.sections')
      list = root.querySelector('#destinations')
    } else {
      links.replaceChildren()
      choices.replaceChildren()
      list.replaceChildren()
      const stampHost = root.querySelector('.cap3-stamps-slot') || root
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
    const repartoList = Array.isArray(CAP3_REPARTO) ? CAP3_REPARTO : []
    const tabs = [
      {
        label: 'Pruebas',
        done: state.trials.size,
        total: 3,
        ids: ['cap3_etiquetas', 'cap3_botica', 'cap3_sonidos_dormidos'],
      },
      {
        label: 'Encanto',
        done: state.encanto ? 1 : 0,
        total: 1,
        ids: ['cap3_encanto'],
      },
      {
        label: 'Cierre',
        done: state.completed ? 1 : 0,
        total: 1,
        ids: ['cap3_cierre'],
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
              ? CAP3_ENCANTO
              : CAP3_FINAL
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
    slug: CAP3_SLUG,
    meta: CAP3_META,
    get active() {
      return active
    },
    get inEncanto() {
      return Boolean(hall?.active)
    },
    get indoor() {
      return Boolean(hall?.active)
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
