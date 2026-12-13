// Controlador del Capítulo 5 (cap-05-tren-amarillo) — El tren amarillo y el salitre.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.
// Conecta la planicie oriental del ferrocarril, 3 pruebas táctiles, Encanto 3D
// (La Cabina del Cinematógrafo), cuaderno, mapa, epílogo y persistencia aislada en macondo-cronica-v1.

import {
  CAP5_META,
  CAP5_PRUEBAS,
  CAP5_ENCANTO,
  CAP5_FINAL,
  CAP5_ESTAMPAS,
  CAP5_REPARTO,
  CAP5_VECINOS,
} from './narrativa.js'
import { mountCap5Scene } from './escena.js'
import { runCap5Trial } from './pruebas.js'
import { createCinemaBooth } from './encanto.js'

export const CAP5_SLUG = 'cap-05-tren-amarillo'
export const CAP5_SUBTITLE = CAP5_META.subtitle || 'Época V · El tren amarillo y el salitre'
export const CAP5_SPAWN = Object.freeze({ x: 22, y: 0, z: 0, yaw: -Math.PI / 2 })

const CHRONICLE_STORAGE_KEY = 'macondo-cronica-v1'
const TRIAL_IDS = ['cap5_senales', 'cap5_cine', 'cap5_flores']
const DEFAULT_WORLD_KEYS = 'WASD  Caminar　·　E  Interactuar　·　Espacio  Memoria　·　J  Cuaderno'
const INDOOR_KEYS = 'WASD  Caminar　·　E  Orientar espejo　·　Esc  Salir'
const CAP5_NOON_MOOD = Object.freeze({
  bloom: 0.34,
  threshold: 0.96,
  exposure: 1.06,
  vignette: 0.18,
  warmth: 0.16,
})

const DEFAULT_STATIONS = [
  {
    id: 'cap5_senales',
    kind: 'trial',
    x: 44,
    z: -24,
    radius: 4.8,
    title: 'Semáforo de la Vía',
    shortLabel: 'Semáforo',
    prompt: 'Semáforo de la Vía · El Maquinista',
    character: 'El Maquinista',
    artKey: 'cap5_tren_amarillo',
  },
  {
    id: 'cap5_cine',
    kind: 'trial',
    x: 38,
    z: 12,
    radius: 5.0,
    title: 'Carpa del Cinematógrafo',
    shortLabel: 'Cinematógrafo',
    prompt: 'Carpa del Cinematógrafo · La Proyeccionista',
    character: 'La Proyeccionista',
    artKey: 'cap5_cinematografo',
  },
  {
    id: 'cap5_flores',
    kind: 'trial',
    x: 56,
    z: -4,
    radius: 4.8,
    title: 'Quiosco de las Flores Amarillas',
    shortLabel: 'Flores amarillas',
    prompt: 'Quiosco de las Flores Amarillas',
    character: 'La Proyeccionista',
    artKey: 'cap5_flores_amarillas',
  },
  {
    id: 'cap5_encanto',
    kind: 'encanto',
    x: 54,
    z: 18,
    ix: 51.2,
    iz: 15.2,
    radius: 5.4,
    title: 'La Cabina del Cinematógrafo',
    shortLabel: 'Cabina',
    prompt: 'Entrar a La Cabina del Cinematógrafo',
    character: 'La Proyeccionista',
    artKey: 'cap5_sala_proyeccion',
  },
  {
    id: 'cap5_cierre',
    kind: 'epilogue',
    x: 58,
    z: -20,
    ix: 55.2,
    iz: -20,
    radius: 5.2,
    title: 'Andén del Tren Amarillo',
    shortLabel: 'Andén',
    prompt: 'Andén del Tren Amarillo',
    character: 'Andén',
    artKey: 'cap5_final_tren',
  },
]

const DEFAULT_COLLIDERS = [
  [44, -27.2, 2.2, 2.2],
  [38, 12, 3.2, 2.6],
  [56, -4, 2.2, 2.2],
  [54, 18, 3.1, 2.5],
  [60.8, -20, 2.4, 7.5],
]

const { abs, hypot, min, max, PI: pi } = Math
const $ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null)

function getTrialMeta(id) {
  if (Array.isArray(CAP5_PRUEBAS)) {
    return CAP5_PRUEBAS.find((entry) => entry.id === id) || null
  }
  return CAP5_PRUEBAS?.[id] || null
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

export function createCap5Chapter(ctx = {}) {
  let active = false
  let sceneHandle = null
  let booth = null
  let savedAtmosphere = null
  let savedSubtitle = 'El oficio del agua'
  let savedExitHandler = null
  let manualTargetId = null
  let journalTab = 0
  let whisperIdx = 0
  let lastYaw = CAP5_SPAWN.yaw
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
    const storeChapter = ctx.chronicle?.getState?.()?.chapters?.[CAP5_SLUG]
    const rawChapter = readChronicleRaw()?.chapters?.[CAP5_SLUG]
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
        ctx.chronicle.markCompleted(CAP5_SLUG, 'tren')
      }
    }

    if (typeof ctx.chronicle?.setChapterState === 'function') {
      ctx.chronicle.setChapterState(CAP5_SLUG, payload)
    } else if (typeof ctx.chronicle?.updateChapter === 'function') {
      ctx.chronicle.updateChapter(CAP5_SLUG, payload)
    }

    // Keep chronicle in-memory reference synced without touching Cap. 1 keys
    try {
      const mem = ctx.chronicle?.getState?.()
      if (mem && mem.chapters && mem.chapters[CAP5_SLUG]) {
        Object.assign(mem.chapters[CAP5_SLUG], payload)
      }
    } catch {}

    // Persist directly inside macondo-cronica-v1 under chapters['cap-05-tren-amarillo']
    try {
      const cur = readChronicleRaw() || {
        version: 1,
        current: CAP5_SLUG,
        unlocked: ['cap-01-aldea-del-agua', CAP5_SLUG],
        freeSelect: true,
        chapters: {
          'cap-01-aldea-del-agua': { completed: false, ending: null },
        },
      }
      cur.version = 1
      cur.chapters = cur.chapters && typeof cur.chapters === 'object' ? cur.chapters : {}
      cur.chapters[CAP5_SLUG] = {
        ...(cur.chapters[CAP5_SLUG] || {}),
        ...payload,
      }
      if (!Array.isArray(cur.unlocked)) cur.unlocked = ['cap-01-aldea-del-agua']
      if (!cur.unlocked.includes(CAP5_SLUG)) cur.unlocked.push(CAP5_SLUG)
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
    return ctx.p || ctx.player?.root?.position || { x: CAP5_SPAWN.x, y: 0, z: CAP5_SPAWN.z }
  }

  function setPlayerPose(x, z, yaw = CAP5_SPAWN.yaw) {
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
    const src = ctx.art?.[CAP5_META.mapaArte || 'cap5_mapa_estacion']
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

  function syncIndoorHud(inside, label = CAP5_ENCANTO.titulo) {
    lastInside = Boolean(inside)
    if (typeof document === 'undefined') return
    document.body.classList.toggle('indoor', lastInside)
    const exitBtn = $('#exit')
    if (exitBtn) exitBtn.hidden = !lastInside
    const headerSmall = $('header small')
    if (headerSmall) {
      headerSmall.textContent = lastInside ? label || 'La Cabina del Cinematógrafo' : CAP5_SUBTITLE
    }
    const aside = $('aside')
    if (aside) aside.textContent = lastInside ? INDOOR_KEYS : ctx.worldKeys || DEFAULT_WORLD_KEYS
  }

  function handleEncantoSolved() {
    if (state.encanto) return
    state.encanto = true
    if (manualTargetId === 'cap5_encanto') manualTargetId = null
    saveState()
  }

  function enterBooth() {
    if (!booth || booth.active) return
    const pos = getPlayerPos()
    outdoorReturnPose = {
      x: pos.x,
      z: pos.z,
      yaw: typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw,
    }
    booth.enter?.()
    syncIndoorHud(true, 'La Cabina del Cinematógrafo')
    ctx.audio?.setMode?.('indoor')
    if (typeof ctx.say === 'function' && CAP5_ENCANTO.intro) {
      ctx.say(CAP5_ENCANTO.intro, 6000)
    }
  }

  function leaveEncanto() {
    if (!booth?.active) return
    booth.leave?.()
    syncIndoorHud(false)
    ctx.audio?.setMode?.(CAP5_META.musica || 'musica_tren')
    const pos = getPlayerPos()
    if (!free(pos.x, pos.z) || hypot(pos.x - 54, pos.z - 18) > 18) {
      const ret = outdoorReturnPose || { x: 50.2, z: 14.8, yaw: -pi / 2 }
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
      if (booth?.active) leaveEncanto()
      setPlayerPose(CAP5_SPAWN.x, CAP5_SPAWN.z, CAP5_SPAWN.yaw)
      syncIndoorHud(false)
      ctx.audio?.setModeTrackMap?.({ village: CAP5_META.musica || 'musica_tren' })
      ctx.audio?.setMode?.(CAP5_META.musica || 'musica_tren')
      return
    }

    snapshotAtmosphere()

    const headerSmall = $('header small')
    if (headerSmall && headerSmall.textContent) {
      savedSubtitle = headerSmall.textContent
    }

    sceneHandle = mountCap5Scene({
      scene: ctx.scene,
      player: ctx.player,
      contact: ctx.contact,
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

    booth = createCinemaBooth({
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
    if (state.encanto && typeof booth.setSolved === 'function') {
      booth.setSolved(true)
    }

    active = true
    manualTargetId = null

    if (typeof document !== 'undefined') {
      document.body.dataset.chapter = CAP5_SLUG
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
          if (booth?.active) leaveEncanto()
          else savedExitHandler?.()
        }
      }
      if (headerSmall) headerSmall.textContent = CAP5_SUBTITLE
      const aside = $('aside')
      if (aside) aside.textContent = ctx.worldKeys || DEFAULT_WORLD_KEYS
    }

    ctx.chronicle?.setCurrent?.(CAP5_SLUG)
    saveState()

    ctx.audio?.setModeTrackMap?.({ village: CAP5_META.musica || 'musica_tren' })
    ctx.audio?.setMode?.(CAP5_META.musica || 'musica_tren')
    ctx.post?.setMood?.(CAP5_NOON_MOOD)

    setPlayerPose(CAP5_SPAWN.x, CAP5_SPAWN.z, CAP5_SPAWN.yaw)
    ctx.onEnter?.()

    if (typeof ctx.say === 'function') {
      ctx.say(
        CAP5_META.introCorta ||
          'Cruza la planicie oriental hacia la vía férrea, resuelve las tres pruebas de la estación y alinea los espejos de La Cabina del Cinematógrafo.',
        6500,
      )
    }
    ctx.tone?.(392, 0.55, 0, 0.05)
    ctx.tone?.(493.88, 0.72, 0.16, 0.045)
  }

  function leave() {
    if (!active) return
    if (booth?.active) {
      booth.leave?.()
    }
    booth?.dispose?.()
    booth = null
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
    if (booth?.active) {
      return typeof booth.free === 'function' ? Boolean(booth.free(x, z)) : true
    }
    if (x >= 18 && typeof sceneHandle?.free === 'function') {
      return Boolean(sceneHandle.free(x, z))
    }
    if (x < -64 || x > 74 || z < -56 || z > 36) return false
    // River channel only blocks the western village side; eastern railway plain (x >= 18) is dry savanna
    if (x < 18) {
      const bridges = Array.isArray(ctx.bridges) ? ctx.bridges : [-16, 0, 16]
      if (z > 16.45 && z < 25.6 && !bridges.some((b) => abs(x - b) < 1.08)) return false
      const cap1Walls = Array.isArray(ctx.walls) ? ctx.walls : []
      if (cap1Walls.some((w) => hitsCollider(w, x, z))) return false
    }
    const cap5Colliders = getActiveColliders()
    if (cap5Colliders.some((c) => hitsCollider(c, x, z))) return false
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
      const enc = stations.find((s) => s.id === 'cap5_encanto')
      if (enc) return [enc.x, enc.z, enc.title]
    }
    const cierre = stations.find((s) => s.id === 'cap5_cierre')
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
      return CAP5_META.objetivos?.completado || 'Explora la estación del tren amarillo'
    }
    if (isReadyForEpilogue()) {
      return CAP5_META.objetivos?.cap5_cierre || 'Acércate al Andén del Tren Amarillo para cerrar la Época V'
    }
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        return CAP5_META.objetivos?.[id] || 'Reúne los tres oficios de la estación'
      }
    }
    return CAP5_META.objetivos?.cap5_encanto || 'Alinea los tres espejos ópticos en La Cabina del Cinematógrafo'
  }

  function update(t, dt, p = getPlayerPos(), yaw = lastYaw) {
    lastYaw = yaw
    if (booth && typeof booth.isSolved === 'function' && booth.isSolved() && !state.encanto) {
      handleEncantoSolved()
    }

    const inBooth = Boolean(booth?.active)
    if (inBooth !== lastInside) {
      syncIndoorHud(inBooth, 'La Cabina del Cinematógrafo')
    }

    if (inBooth) {
      const boothRes = booth.update?.(t, dt, p, yaw)
      let renderScene = ctx.scene
      if (boothRes && boothRes.isScene) renderScene = boothRes
      else if (boothRes && boothRes.scene && boothRes.scene.isScene) renderScene = boothRes.scene
      else if (booth.roomScene && booth.roomScene.isScene) renderScene = booth.roomScene
      else if (booth.scene && booth.scene.isScene) renderScene = booth.scene
      else if (booth.room && booth.room.isScene) renderScene = booth.room

      const boothLabel =
        typeof booth.label === 'string'
          ? booth.label
          : typeof booth.label === 'function'
            ? booth.label()
            : ''
      const boothPrompt =
        (typeof boothRes?.prompt === 'string' && boothRes.prompt) ||
        boothLabel ||
        (typeof booth.prompt === 'string' ? booth.prompt : '') ||
        ''
      const boothTask =
        boothRes?.goal ||
        booth.goal ||
        (state.encanto
          ? 'Sello del Cinematógrafo obtenido · Regresa al andén'
          : 'Alinea los tres espejos ópticos hacia la pantalla plateada')
      const boothCount =
        boothRes?.score ||
        booth.score ||
        (state.encanto ? '3 / 3 · Sello' : 'Espejos ópticos')

      return {
        renderScene,
        prompt: boothPrompt,
        task: boothTask,
        count: boothCount,
        chapterLabel: 'Época V · La Cabina del Cinematógrafo',
        target: null,
        inside: true,
      }
    }

    sceneHandle?.update?.(t, dt, p, state.trials, state.encanto)
    ctx.post?.setMood?.(CAP5_NOON_MOOD)

    const stations = getStations()
    const near = findNearestStation(p, stations)
    const ready = isReadyForEpilogue()
    let prompt = ''
    if (near) {
      if (near.kind === 'trial') {
        prompt = state.trials.has(near.id) ? 'Revisitar · ' + near.title : near.prompt || near.title
      } else if (near.kind === 'encanto') {
        prompt = state.encanto
          ? 'Volver a La Cabina del Cinematógrafo'
          : 'Entrar a La Cabina del Cinematógrafo'
      } else if (near.kind === 'epilogue') {
        prompt = ready ? 'Dar la señal de salida · Epílogo' : 'Consultar el Andén del Tren Amarillo'
      }
    }

    const trialsDone = state.trials.size
    const chapterLabel = state.completed
      ? 'Época V · Epílogo'
      : ready
        ? 'Época V · El Andén'
        : 'Época V · El tren amarillo'
    const count =
      trialsDone < 3
        ? trialsDone + ' / 3 pruebas'
        : !state.encanto
          ? 'Encanto 0 / 1'
          : !state.completed
            ? '3 / 3 · Sello listo'
            : 'Época V completa'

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
    const ctrl = runCap5Trial({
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
          : '<p>' + (entry?.resumen || 'Has completado este oficio de la estación.') + '</p>'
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
    const notes = [392, 493.88, 587.33, 659.25, 783.99, 987.77]
    notes.forEach((f, idx) => ctx.tone?.(f, 1.6, idx * 0.15, 0.05))

    const artHtml = renderStoryArt(CAP5_FINAL.arte, CAP5_FINAL.epigrafe, true)
    const paragraphs = (CAP5_FINAL.parrafos || []).map((par) => '<p>' + par + '</p>').join('')
    openStory(
      'Fin  ·  Época V · El tren amarillo y el salitre',
      CAP5_FINAL.titulo || 'El silbato hacia el oriente',
      artHtml +
        paragraphs +
        '<p><b>' +
        state.trials.size +
        ' / 3 pruebas</b> de la estación　·　<b>Sello del Cinematógrafo</b> reunido</p>' +
        '<p>Continúa hacia la Época VI, sigue en la estación o abre la Crónica de épocas.</p>',
      [
        [
          'Continuar a Época VI →',
          () => ctx.enterChapter?.('cap-06-diluvio-y-pergaminos') || ctx.openChronicle?.(),
        ],
        ['Seguir en la estación', () => ctx.modal?.()],
        ['Crónica de épocas', () => ctx.openChronicle?.()],
      ],
    )
  }

  function showAndenHint() {
    const missing = []
    for (const id of TRIAL_IDS) {
      if (!state.trials.has(id)) {
        const meta = getTrialMeta(id)
        missing.push(meta ? meta.lugar + ' (' + meta.titulo + ')' : id)
      }
    }
    if (!state.encanto) {
      missing.push('La Cabina del Cinematógrafo (El Sello del Cinematógrafo)')
    }
    const listHtml = missing.length
      ? '<ul>' + missing.map((item) => '<li>' + item + '</li>').join('') + '</ul>'
      : ''
    openStory(
      'Estación Oriental  ·  Andén del Tren Amarillo',
      'El Andén del Tren Amarillo',
      (CAP5_VECINOS.anden?.antes || CAP5_VECINOS.cierre?.antes || '<p>' + CAP5_FINAL.antes + '</p>') +
        '<p><b>Aún falta reunir:</b></p>' +
        listHtml,
      [
        ['Seguir explorando', () => ctx.modal?.()],
        ['Cuaderno', () => ctx.journal?.()],
      ],
    )
  }

  function act(p = getPlayerPos()) {
    if (booth?.active) {
      const handled = booth.act?.()
      if (typeof booth.isSolved === 'function' && booth.isSolved() && !state.encanto) {
        handleEncantoSolved()
      }
      if (!booth.active) {
        syncIndoorHud(false)
        ctx.audio?.setMode?.(CAP5_META.musica || 'musica_tren')
      }
      return Boolean(handled ?? true)
    }

    const stations = getStations()
    const near = findNearestStation(p, stations)
    if (!near) {
      const saludos = CAP5_VECINOS.saludos || []
      const line = saludos.length
        ? saludos[whisperIdx++ % saludos.length]
        : 'Sigue las flores amarillas hacia la estación oriental o abre el cuaderno con J.'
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
          'Oficio cumplido  ·  ' + (entry?.lugar || near.title),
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
      enterBooth()
      return true
    }

    if (near.kind === 'epilogue') {
      if (isReadyForEpilogue()) openEpilogue()
      else showAndenHint()
      return true
    }

    return false
  }

  function guideToStation(id) {
    manualTargetId = manualTargetId === id ? null : id
    if (booth?.active) leaveEncanto()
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
      // Crisp sunlit salt-flat railway parchment fallback
      const grad = c.createLinearGradient(0, 0, 0, cv.height)
      grad.addColorStop(0, '#f3e3b4')
      grad.addColorStop(0.55, '#e8cf90')
      grad.addColorStop(1, '#d7b976')
      c.fillStyle = grad
      c.fillRect(0, 0, cv.width, cv.height)

      c.strokeStyle = 'rgba(122, 82, 34, 0.14)'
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
      c.strokeStyle = 'rgba(146, 94, 34, 0.55)'
      c.lineWidth = 6
      c.strokeRect(18, 18, cv.width - 36, cv.height - 36)
    }

    const stations = getStations()
    const destination = chooseTarget(stations)

    // Center world projection over eastern railway plain (x≈45, z≈-6)
    c.save()
    c.scale(cv.width / 600, cv.height / 550)
    c.translate(300, 275)
    c.scale(5.2, 5.2)
    c.translate(-44, 5)

    if (!hasIllustrated) {
      // Salt-flat apron & roads from spawn (22, 0) to stations
      c.fillStyle = 'rgba(255, 224, 128, 0.25)'
      c.beginPath()
      c.ellipse(48, -4, 24, 34, 0, 0, pi * 2)
      c.fill()

      c.strokeStyle = 'rgba(138, 92, 42, 0.55)'
      c.lineWidth = 2.0
      c.beginPath()
      c.moveTo(22, 0)
      c.lineTo(56, -4)
      c.moveTo(36, -2)
      c.lineTo(44, -24)
      c.lineTo(58, -20)
      c.moveTo(36, 0)
      c.lineTo(38, 12)
      c.lineTo(54, 18)
      c.stroke()

      // Iron railway tracks running north-south along x = 60
      c.strokeStyle = '#4e3b28'
      c.lineWidth = 3.2
      c.beginPath()
      c.moveTo(60, -52)
      c.lineTo(60, 34)
      c.stroke()
      c.strokeStyle = '#f2cf58'
      c.lineWidth = 0.75
      c.beginPath()
      c.moveTo(59.1, -52)
      c.lineTo(59.1, 34)
      c.moveTo(60.9, -52)
      c.lineTo(60.9, 34)
      c.stroke()
    }

    const places = $('#places')
    if (places) places.replaceChildren()

    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 4.0px "Source Sans 3", sans-serif'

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
        c.lineWidth = 0.55
        c.fillRect(-3.6, -3.6, 7.2, 7.2)
        c.strokeRect(-3.6, -3.6, 7.2, 7.2)
        c.rotate(-pi / 4)
      } else {
        c.fillStyle = solved ? '#1f7b58' : st.kind === 'encanto' ? '#8c2d38' : '#b8681f'
        c.strokeStyle = '#fff5df'
        c.lineWidth = 0.45
        c.beginPath()
        c.arc(0, 0, 3.8, 0, pi * 2)
        c.fill()
        c.stroke()
      }
      c.fillStyle = isDest ? '#111d29' : '#fff5df'
      c.fillText(st.kind === 'encanto' && solved ? '✦' : String(num), 0, 0.12)
      c.restore()
    })

    // Exact #111d29 player chevron drawn last on top
    const px = booth?.active && outdoorReturnPose ? outdoorReturnPose.x : p.x
    const pz = booth?.active && outdoorReturnPose ? outdoorReturnPose.z : p.z
    const yawNow = typeof ctx.getYaw === 'function' ? ctx.getYaw() : lastYaw
    c.translate(px, pz)
    c.scale(1.75, 1.75)
    c.rotate(-yawNow)
    c.lineWidth = 0.5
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

    const stampsList = Array.isArray(CAP5_ESTAMPAS) ? CAP5_ESTAMPAS : []
    const unlockedCount = stampsList.filter(isStampUnlocked).length
    const stampsHTML = stampsList.length
      ? '<div class="stamps"><div class="eyebrow">Estampas de la estación · ' +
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
        '<h2>Cuaderno de viaje · Época V</h2><div class="spread"><div><div class="eyebrow">' +
        CAP5_SUBTITLE +
        '</div><p><strong class="objective">' +
        currentObjectiveText() +
        '.</strong> ' +
        (CAP5_META.introBanner || '') +
        '</p><div class="links"></div>' +
        stampsHTML +
        '</div><div><div class="sections" role="group" aria-label="Secciones de la Época V"></div><div id="destinations" aria-live="polite"></div></div></div>'
      links = root.querySelector('.links')
      choices = root.querySelector('.sections')
      list = root.querySelector('#destinations')
    } else {
      links.replaceChildren()
      choices.replaceChildren()
      list.replaceChildren()
      const stampHost = root.querySelector('.cap5-stamps-slot') || root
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
        ids: ['cap5_senales', 'cap5_cine', 'cap5_flores'],
      },
      {
        label: 'Encanto',
        done: state.encanto ? 1 : 0,
        total: 1,
        ids: ['cap5_encanto'],
      },
      {
        label: 'Cierre',
        done: state.completed ? 1 : 0,
        total: 1,
        ids: ['cap5_cierre'],
      },
      {
        label: 'Reparto',
        done: CAP5_REPARTO.length,
        total: CAP5_REPARTO.length,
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
        for (const person of CAP5_REPARTO) {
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
              ? CAP5_ENCANTO
              : CAP5_FINAL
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
    slug: CAP5_SLUG,
    meta: CAP5_META,
    get active() {
      return active
    },
    get inEncanto() {
      return Boolean(booth?.active)
    },
    get indoor() {
      return Boolean(booth?.active)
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
