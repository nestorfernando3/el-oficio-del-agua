// Pruebas táctiles originales del Capítulo 2 — La caravana del hielo y el imán.
// Código bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

const { PI, abs, atan2, cos, exp, hypot, max, min, round, sin, sqrt } = Math

const STYLE_ID = 'cap2-pruebas-style'

const DEFAULTS = {
  cap2_iman: {
    titulo: 'El imán y los metales perdidos',
    intro:
      '«El hierro recuerda a quien lo llama», dice Melchor sosteniendo los dos lingotes sobre el polvo dorado de la carreta.',
    susurros: [
      'La herradura despierta un rumor antiguo bajo las tablas.',
      'Dos piezas tintinean juntas en la bandeja de latón.',
      'Las bobinas de cobre chisporrotean, pero el pulso magnético abre paso.',
      'Solo falta una reliquia perdida entre la viruta y el polvo.',
    ],
  },
  cap2_lupa: {
    titulo: 'La lupa solar y el mapa del cielo',
    intro:
      '«Quien ajusta la altura justa enciende estrellas dormidas en el papel», murmura Candelaria inclinando el aro de latón.',
    susurros: [
      'Un hilo de humo áureo dibuja la primera ruta del cielo.',
      'Las brasas despiertan la segunda constelación sobre el pergamino nocturno.',
    ],
  },
  cap2_hielo: {
    titulo: 'El bloque de hielo',
    intro:
      '«No es vidrio ni cuarzo, sino frío guardado en luz», anuncia Candelaria junto al arcón abierto donde respira el hielo.',
    susurros: [
      'La primera faceta responde con un destello turquesa.',
      'Dos haces ya cantan dentro del monolito; falta el tercer espejo.',
    ],
  },
}

function ensureStyles() {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
#panel:has(.cap2-stage) {
  padding: 1.5vh 0;
}
#panel:has(.cap2-stage) > article {
  width: min(39rem, 94vw);
  padding: 1.2rem clamp(1.25rem, 2.6vw, 2.1rem);
}
#trial:has(.cap2-stage) h2 {
  font-size: clamp(1.42rem, 2.25vw, 1.82rem);
  line-height: 1.12;
  margin-bottom: 0.3rem;
  padding-right: 2.6rem;
}
#trial:has(.cap2-stage) .voice {
  font-size: 1rem;
  line-height: 1.3;
  margin-block: 0.25rem 0.45rem;
}
#trial:has(.cap2-stage) .rule {
  font-size: 0.88rem;
  line-height: 1.28;
  padding-top: 0.45rem;
  margin-bottom: 0;
}
#trial:has(.cap2-stage) .feedback {
  font-size: 0.88rem;
  line-height: 1.28;
  margin-top: 0.4rem;
}
#trial:has(.cap2-stage) .tools {
  margin-top: 0.5rem;
  gap: 0.45rem;
  justify-content: center;
}
#trial:has(.cap2-stage) .tools button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.45rem 0.85rem;
  font-size: 0.9rem;
}
#trial .cap2-stage {
  display: grid;
  gap: 0.45rem;
  margin: 0.5rem auto 0;
  width: 100%;
  max-width: 416px;
  min-width: 0;
  box-sizing: border-box;
}
#trial .cap2-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.65rem;
  padding: 0.32rem 0.62rem;
  border-radius: 6px;
  background: linear-gradient(180deg, #f6e4bf, #ecd4a4);
  border: 1px solid #b59258;
  color: #153934;
  font: 600 0.86rem/1.2 var(--ui, system-ui, sans-serif);
  min-width: 0;
}
#trial .cap2-status {
  color: #7c3f18;
  font-weight: 700;
}
#trial .cap2-metric {
  color: #153934;
  font-variant-numeric: tabular-nums;
}
#trial .cap2-canvas-frame {
  position: relative;
  width: 100%;
  max-width: 392px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #9c743c;
  background: #101b2e;
  box-shadow:
    inset 0 0 0 1px #ffd37444,
    0 6px 18px #08252130;
}
#trial .cap2-canvas {
  display: block;
  width: 100%;
  max-width: 392px;
  height: auto;
  touch-action: none;
  user-select: none;
  cursor: crosshair;
}
#trial .cap2-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  min-width: 0;
}
#trial .cap2-dpad {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.32rem;
  justify-content: center;
}
#trial .cap2-stage button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.42rem 0.72rem;
  border-radius: 6px;
  border: 1px solid #a67c42;
  background: linear-gradient(180deg, #1b4342, #102b2c);
  color: #fff3d6;
  font: 600 0.9rem/1.18 var(--ui, system-ui, sans-serif);
  cursor: pointer;
  touch-action: manipulation;
  box-sizing: border-box;
  max-width: 100%;
  aspect-ratio: auto;
  transition:
    background-color 0.16s,
    border-color 0.16s,
    transform 0.12s,
    box-shadow 0.16s;
}
#trial .cap2-stage button:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #245b58, #143c3b);
  border-color: #ffd374;
}
#trial .cap2-stage button:focus-visible {
  outline: 3px solid #874126;
  outline-offset: 2px;
}
#trial .cap2-stage button.cap2-dir {
  width: 44px;
  padding: 0;
  font-size: 1.1rem;
  line-height: 1;
}
#trial .cap2-stage button.cap2-accent {
  background: linear-gradient(180deg, #b86c22, #874126);
  border-color: #ffd374aa;
  color: #fff8e6;
  flex: 1 1 136px;
}
#trial .cap2-stage button.cap2-accent:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #cb7a29, #9a4b2c);
  border-color: #ffe399;
}
#trial .cap2-stage button.cap2-lit {
  background: linear-gradient(180deg, #1b7c84, #0f4f59);
  border-color: #7ef3fc;
  color: #f4ffff;
  box-shadow: 0 0 12px #5eead466;
}
#trial .cap2-slider-box {
  display: grid;
  gap: 0.18rem;
  padding: 0.34rem 0.62rem;
  border-radius: 6px;
  background: #f5e2bc;
  border: 1px solid #b59258;
  color: #153934;
  min-width: 0;
}
#trial .cap2-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
  flex-wrap: wrap;
  font: 600 0.86rem/1.15 var(--ui, system-ui, sans-serif);
}
#trial .cap2-slider-box input[type='range'] {
  width: 100%;
  min-height: 32px;
  margin: 0;
  accent-color: #9a491b;
  cursor: pointer;
}
#trial .cap2-mirrors {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
  width: 100%;
  min-width: 0;
}
#trial .cap2-mirrors button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.1rem;
  min-height: 46px;
  padding: 0.3rem 0.25rem;
  text-align: center;
}
#trial .cap2-mirrors .m-title {
  font-size: 0.84rem;
  font-weight: 700;
  line-height: 1.1;
}
#trial .cap2-mirrors .m-deg {
  font-size: 0.78rem;
  color: #ffd374;
  font-variant-numeric: tabular-nums;
}
#trial .cap2-mirrors button.cap2-lit .m-deg {
  color: #a8fcff;
}
#trial .cap2-mist-box {
  display: grid;
  gap: 0.2rem;
  padding: 0.32rem 0.62rem;
  border-radius: 6px;
  background: #f5e2bc;
  border: 1px solid #b59258;
  color: #153934;
  font: 600 0.84rem/1.15 var(--ui, system-ui, sans-serif);
}
#trial .cap2-mist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
}
#trial .cap2-mist-track {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #17343a;
  border: 1px solid #7d6238;
}
#trial .cap2-mist-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, #5ec9d6, #d4e8ec 65%, #e8a77b);
  transition: width 0.12s linear;
}
@media (max-width: 380px) {
  #trial .cap2-bar {
    padding: 0.3rem 0.48rem;
    font-size: 0.82rem;
  }
  #trial .cap2-stage button {
    padding: 0.4rem 0.52rem;
    font-size: 0.84rem;
  }
  #trial .cap2-mirrors {
    gap: 0.3rem;
  }
  #trial .cap2-mirrors .m-title {
    font-size: 0.76rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  #trial .cap2-stage button,
  #trial .cap2-mist-fill {
    transition: none;
  }
}
`
  document.head.append(style)
}

function clamp(v, lo, hi) {
  return max(lo, min(hi, v))
}

function canvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return { x: canvas.width * 0.5, y: canvas.height * 0.5 }
  return {
    x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
  }
}

export function runCap2Trial({ id = 'cap2_iman', area, entry = null, art = null, tone = null, sfx = null, won = null }) {
  ensureStyles()
  const trialId = id === 'cap2_lupa' || id === 'cap2_hielo' ? id : 'cap2_iman'
  const meta = { ...DEFAULTS[trialId], ...(entry || {}) }
  const safeTone = (freq, dur = 0.25, delay = 0) => {
    try {
      tone?.(freq, dur, delay)
    } catch {}
  }
  const safeClick = () => {
    try {
      sfx?.uiClick?.()
    } catch {}
  }

  let playing = true
  let disposed = false
  let elapsed = 0
  const cleanups = []
  const addCleanup = (fn) => cleanups.push(fn)

  area.innerHTML =
    '<h2>' +
    meta.titulo +
    '</h2><p class="voice">' +
    meta.intro +
    '</p><div class="rule"></div><div class="cap2-stage" data-cap2-trial="' +
    trialId +
    '"></div><div class="feedback" aria-live="polite"></div><div class="tools"></div>'

  const q = (sel) => area.querySelector(sel)
  const stage = q('.cap2-stage')
  const feedbackEl = q('.feedback')
  const ruleEl = q('.rule')
  const toolsEl = q('.tools')

  const hint = (txt) => {
    if (feedbackEl) feedbackEl.textContent = txt
  }
  const setRule = (txt) => {
    if (ruleEl) ruleEl.textContent = txt
  }
  const addTool = (label, cb, attrs = {}) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    for (const [k, v] of Object.entries(attrs)) b.setAttribute(k, v)
    b.onclick = () => {
      if (!playing || disposed) return
      safeClick()
      cb()
    }
    toolsEl.append(b)
    return b
  }

  function finish() {
    if (!playing || disposed) return
    playing = false
    if (sfx?.solveFanfare) {
      try {
        sfx.solveFanfare()
      } catch {}
    } else {
      safeTone(523.25, 0.55, 0)
      safeTone(659.25, 0.55, 0.11)
      safeTone(783.99, 0.78, 0.22)
    }
    try {
      won?.()
    } catch {}
  }

  let onTick = () => {}
  let onKey = () => false

  // =========================================================================
  // PRUEBA 1 · cap2_iman — Física magnética real
  // =========================================================================
  if (trialId === 'cap2_iman') {
    setRule(
      'Mueve el imán con el puntero, WASD o las flechas y pulsa Espacio para dar un pulso magnético. Lleva las 5 reliquias a la bandeja de latón a la izquierda evitando las bobinas de cobre.',
    )

    const W = 440
    const H = 280
    const TRAY_X = 72
    const K_MAG = 2350000
    const EPS_MAG = 580

    const walls = [
      { x: 146, y: 34, w: 14, h: 88 },
      { x: 214, y: 132, w: 90, h: 14 },
      { x: 340, y: 162, w: 14, h: 84 },
    ]
    const coils = [
      { x: 184, y: 212, r: 16, strength: 160000 },
      { x: 296, y: 72, r: 16, strength: 160000 },
    ]

    const makeRelics = () => [
      { id: 'llave', name: 'Llave de bronce', x: 194, y: 62, vx: 0, vy: 0, r: 10, rot: -0.3, collected: false, dockX: 38, dockY: 48 },
      { id: 'clavo', name: 'Clavo de astillero', x: 262, y: 204, vx: 0, vy: 0, r: 10, rot: 0.5, collected: false, dockX: 38, dockY: 94 },
      { id: 'aguja', name: 'Aguja de marear', x: 392, y: 74, vx: 0, vy: 0, r: 10, rot: -0.7, collected: false, dockX: 38, dockY: 140 },
      { id: 'dedal', name: 'Dedal de costurera', x: 394, y: 216, vx: 0, vy: 0, r: 10, rot: 0.2, collected: false, dockX: 38, dockY: 186 },
      { id: 'moneda', name: 'Moneda antigua', x: 112, y: 224, vx: 0, vy: 0, r: 10, rot: 0, collected: false, dockX: 38, dockY: 232 },
    ]

    let relics = makeRelics()
    let collectedCount = 0
    let mx = 108
    let my = 140
    let surge = 0
    let surgeRing = 0
    let trayGlow = 0
    let dragging = false
    let assist = null // { relic, waypoints: [[x,y], ...], idx }
    const sparks = []
    const held = { u: false, d: false, l: false, r: false }

    // Precomputed wood dust motes for authentic tabletop feel
    const dust = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73 + 29) % (W - 24)) + 12,
      y: ((i * 47 + 19) % (H - 24)) + 12,
      s: 0.8 + (i % 3) * 0.55,
      p: i * 0.7,
    }))

    stage.innerHTML =
      '<div class="cap2-bar"><span class="cap2-status" data-status>0 / 5 reliquias</span><span class="cap2-metric" data-pulse>Campo listo</span></div>' +
      '<div class="cap2-canvas-frame"><canvas class="cap2-canvas" width="440" height="280" role="img" aria-label="Entablado magnético con cinco reliquias de hierro, dos bobinas de cobre y bandeja colectora a la izquierda."></canvas></div>' +
      '<div class="cap2-controls">' +
      '<div class="cap2-dpad" role="group" aria-label="Mover imán">' +
      '<button type="button" class="cap2-dir" data-move="l" aria-label="Mover imán a la izquierda">←</button>' +
      '<button type="button" class="cap2-dir" data-move="u" aria-label="Mover imán hacia arriba">↑</button>' +
      '<button type="button" class="cap2-dir" data-move="d" aria-label="Mover imán hacia abajo">↓</button>' +
      '<button type="button" class="cap2-dir" data-move="r" aria-label="Mover imán a la derecha">→</button>' +
      '</div>' +
      '<button type="button" class="cap2-accent" data-action="pulse">Pulso magnético (Espacio)</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const pulseEl = stage.querySelector('[data-pulse]')

    function updateStatus() {
      statusEl.textContent = collectedCount + ' / 5 reliquias'
      pulseEl.textContent = surge > 0.15 ? 'Pulso activo' : assist ? 'Atrayendo reliquia…' : 'Campo listo'
    }

    function playClink(count) {
      const notes = [587.33, 659.25, 739.99, 880, 1046.5]
      const f = notes[(count - 1) % notes.length]
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(f, 0.085, 0)
        } catch {}
      } else {
        safeTone(f, 0.24, 0)
      }
      safeTone(f * 1.5, 0.13, 0.045)
    }

    function firePulse() {
      surge = 1.0
      surgeRing = 0.01
      safeTone(245, 0.18, 0)
      safeTone(368, 0.22, 0.04)
      for (const r of relics) {
        if (r.collected) continue
        const dx = mx - r.x
        const dy = my - r.y
        const d = hypot(dx, dy) || 1
        if (d < 220) {
          const boost = clamp(16000 / (d + 40), 45, 220)
          r.vx += (dx / d) * boost
          r.vy += (dy / d) * boost
        }
      }
      updateStatus()
    }

    function spawnSparks(x, y, count, color = '#ffd97a') {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count + (i % 3) * 0.23
        const sp = 42 + ((i * 29) % 78)
        sparks.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, life: 0.42 + (i % 4) * 0.08, maxLife: 0.65, color })
      }
    }

    function buildAssistPath(r) {
      const pts = []
      if (r.x < 142) {
        pts.push([44, clamp(r.y, 38, H - 38)])
        return pts
      }
      if (r.x >= 330 && r.y > 144) {
        pts.push([388, 126], [322, 118], [250, 112], [184, 146], [116, 152], [44, 152])
        return pts
      }
      if (r.y > 152 && r.x < 330) {
        if (r.x > 246) pts.push([242, 254])
        if (r.x > 132) pts.push([126, 254])
        pts.push([44, 222])
        return pts
      }
      if (r.x > 326) pts.push([322, 118])
      if (r.x > 256) pts.push([250, 112])
      if (r.x > 188) pts.push([184, 146])
      pts.push([116, 152], [44, 152])
      return pts
    }

    function resolveWalls(r, pullX, pullY) {
      for (const w of walls) {
        const cx = clamp(r.x, w.x, w.x + w.w)
        const cy = clamp(r.y, w.y, w.y + w.h)
        const dx = r.x - cx
        const dy = r.y - cy
        const d2 = dx * dx + dy * dy
        if (d2 < r.r * r.r) {
          let nx = 0
          let ny = 0
          let pen = 0
          if (d2 > 0.0001) {
            const d = sqrt(d2)
            nx = dx / d
            ny = dy / d
            pen = r.r - d
          } else {
            const dl = abs(r.x - w.x)
            const dr = abs(w.x + w.w - r.x)
            const dt = abs(r.y - w.y)
            const db = abs(w.y + w.h - r.y)
            const m = min(dl, dr, dt, db)
            if (m === dl) {
              nx = -1
              pen = dl + r.r
            } else if (m === dr) {
              nx = 1
              pen = dr + r.r
            } else if (m === dt) {
              ny = -1
              pen = dt + r.r
            } else {
              ny = 1
              pen = db + r.r
            }
          }
          r.x += nx * (pen + 0.35)
          r.y += ny * (pen + 0.35)
          const vn = r.vx * nx + r.vy * ny
          if (vn < 0) {
            r.vx -= vn * nx * 1.15
            r.vy -= vn * ny * 1.15
          }
          // Anti-stuck tangential slide around corners toward nearest open edge
          const tx = -ny
          const ty = nx
          const pDotT = pullX * tx + pullY * ty
          let slideDir = pDotT !== 0 ? Math.sign(pDotT) : 0
          if (!slideDir) {
            if (abs(nx) > 0.5) {
              const midY = w.y + w.h * 0.5
              slideDir = r.y < midY ? -1 : 1
            } else {
              const midX = w.x + w.w * 0.5
              slideDir = r.x < midX ? -1 : 1
            }
          }
          r.vx += tx * slideDir * 24
          r.vy += ty * slideDir * 24
        }
      }
      // Canvas boundary with gentle corner anti-stuck nudge
      if (r.x > W - r.r - 4) {
        r.x = W - r.r - 4
        if (r.vx > 0) r.vx *= -0.35
      }
      if (r.y < r.r + 4) {
        r.y = r.r + 4
        if (r.vy < 0) r.vy *= -0.35
      }
      if (r.y > H - r.r - 4) {
        r.y = H - r.r - 4
        if (r.vy > 0) r.vy *= -0.35
      }
    }

    function stepPhysics(dt) {
      const clampedDt = clamp(dt, 0.001, 0.05)
      const substeps = 2
      const sdt = clampedDt / substeps

      // Keyboard steering
      const kx = (held.r ? 1 : 0) - (held.l ? 1 : 0)
      const ky = (held.d ? 1 : 0) - (held.u ? 1 : 0)
      if (kx || ky) {
        assist = null
        const len = hypot(kx, ky) || 1
        mx = clamp(mx + (kx / len) * 235 * clampedDt, 34, W - 22)
        my = clamp(my + (ky / len) * 235 * clampedDt, 22, H - 22)
      }

      // Guided magnetic assist trajectory (uses real inverse-square physics!)
      if (assist) {
        const ar = assist.relic
        if (!ar || ar.collected) {
          assist = null
        } else {
          const wp = assist.waypoints[assist.idx]
          if (!wp) {
            assist = null
          } else {
            const wdx = wp[0] - ar.x
            const wdy = wp[1] - ar.y
            const wd = hypot(wdx, wdy) || 1
            if (wd < 24 && assist.idx < assist.waypoints.length - 1) {
              assist.idx++
            }
            const cur = assist.waypoints[assist.idx]
            const cdx = cur[0] - ar.x
            const cdy = cur[1] - ar.y
            const cd = hypot(cdx, cdy) || 1
            const lead = min(28, cd)
            const targetMx = clamp(ar.x + (cdx / cd) * lead, 34, W - 22)
            const targetMy = clamp(ar.y + (cdy / cd) * lead, 22, H - 22)
            mx += (targetMx - mx) * min(1, clampedDt * 18)
            my += (targetMy - my) * min(1, clampedDt * 18)
            surge = max(surge, 0.65)
          }
        }
      }

      surge = max(0, surge - clampedDt * 1.65)
      if (surgeRing > 0) {
        surgeRing += clampedDt * 2.4
        if (surgeRing >= 1) surgeRing = 0
      }
      trayGlow = max(0, trayGlow - clampedDt * 1.8)

      const surgeMult = 1 + 1.85 * surge
      const damp = exp(-3.6 * sdt)

      for (let s = 0; s < substeps; s++) {
        for (let i = 0; i < relics.length; i++) {
          const r = relics[i]
          if (r.collected) continue

          // Inverse-square magnetic attraction toward magnet
          const dx = mx - r.x
          const dy = my - r.y
          const d2 = dx * dx + dy * dy
          const d = sqrt(d2) || 1
          let ax = 0
          let ay = 0
          if (d < 13) {
            // Snug magnetic pole lock without jitter
            ax += dx * 28 - r.vx * 5.2
            ay += dy * 28 - r.vy * 5.2
          } else {
            const fMag = min(1550, (K_MAG * surgeMult) / (d2 + EPS_MAG))
            const longRange = d < 320 ? 36 * (1 - d / 320) : 0
            ax += (dx / d) * (fMag + longRange)
            ay += (dy / d) * (fMag + longRange)
          }

          // Inverse-square copper coil repulsion
          for (const c of coils) {
            const rx = r.x - c.x
            const ry = r.y - c.y
            const rd2 = rx * rx + ry * ry
            const rd = sqrt(rd2) || 1
            if (rd < 118) {
              const fRep = min(1200, c.strength / (rd2 + 240))
              ax += (rx / rd) * fRep
              ay += (ry / rd) * fRep
            }
          }

          // Soft relic-relic separation
          for (let j = 0; j < relics.length; j++) {
            if (i === j || relics[j].collected) continue
            const ox = r.x - relics[j].x
            const oy = r.y - relics[j].y
            const od = hypot(ox, oy) || 1
            const minD = r.r + relics[j].r + 3
            if (od < minD) {
              const push = (minD - od) * 26
              ax += (ox / od) * push
              ay += (oy / od) * push
            }
          }

          r.vx = (r.vx + ax * sdt) * damp
          r.vy = (r.vy + ay * sdt) * damp
          const spd = hypot(r.vx, r.vy)
          if (spd > 490) {
            r.vx = (r.vx / spd) * 490
            r.vy = (r.vy / spd) * 490
          }
          r.x += r.vx * sdt
          r.y += r.vy * sdt
          r.rot += (r.vx * 0.008 - r.vy * 0.004) * sdt

          // Hard coil body pushout
          for (const c of coils) {
            const rx = r.x - c.x
            const ry = r.y - c.y
            const rd = hypot(rx, ry) || 1
            const minR = c.r + r.r + 2
            if (rd < minR) {
              r.x = c.x + (rx / rd) * minR
              r.y = c.y + (ry / rd) * minR
              r.vx += (rx / rd) * 85
              r.vy += (ry / rd) * 85
            }
          }

          resolveWalls(r, dx, dy)

          // Collection check: left brass tray (x < 72)
          if (r.x < TRAY_X) {
            r.collected = true
            r.vx = 0
            r.vy = 0
            collectedCount++
            r.dockX = 38
            r.dockY = 44 + (collectedCount - 1) * 48
            trayGlow = 1.0
            spawnSparks(TRAY_X, r.y, 14, '#ffe082')
            playClink(collectedCount)
            if (assist && assist.relic === r) assist = null
            updateStatus()
            const whisper =
              collectedCount < 5 && meta.susurros?.[collectedCount - 1]
                ? ' · ' + meta.susurros[collectedCount - 1]
                : ''
            hint('Rescatada: ' + r.name + ' (' + collectedCount + ' / 5)' + whisper)
            if (collectedCount === 5) {
              drawIman()
              finish()
              return
            }
          }
        }
      }

      // Sparks update
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]
        sp.life -= clampedDt
        if (sp.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        sp.x += sp.vx * clampedDt
        sp.y += sp.vy * clampedDt
        sp.vx *= 0.92
        sp.vy *= 0.92
      }
      updateStatus()
    }

    function drawRelicIcon(r, x, y) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r.collected ? 0 : r.rot)
      // Shadow
      ctx.fillStyle = 'rgba(10, 6, 3, 0.36)'
      ctx.beginPath()
      ctx.ellipse(2, 3, 10, 7, 0, 0, PI * 2)
      ctx.fill()

      if (r.id === 'llave') {
        ctx.strokeStyle = '#e5b963'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.arc(-5, 0, 4.5, 0, PI * 2)
        ctx.moveTo(-0.5, 0)
        ctx.lineTo(10, 0)
        ctx.moveTo(6, 0)
        ctx.lineTo(6, 4)
        ctx.moveTo(9, 0)
        ctx.lineTo(9, 3.5)
        ctx.stroke()
      } else if (r.id === 'clavo') {
        ctx.strokeStyle = '#c9d2dc'
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(-8, 0)
        ctx.lineTo(9, 0)
        ctx.stroke()
        ctx.fillStyle = '#9aa8b8'
        ctx.fillRect(-10, -4.5, 4, 9)
      } else if (r.id === 'aguja') {
        ctx.fillStyle = '#e65b45'
        ctx.beginPath()
        ctx.moveTo(0, -10)
        ctx.lineTo(3.5, 0)
        ctx.lineTo(-3.5, 0)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#d4e2ef'
        ctx.beginPath()
        ctx.moveTo(0, 10)
        ctx.lineTo(3.5, 0)
        ctx.lineTo(-3.5, 0)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#ffd374'
        ctx.beginPath()
        ctx.arc(0, 0, 2.2, 0, PI * 2)
        ctx.fill()
      } else if (r.id === 'dedal') {
        const g = ctx.createLinearGradient(-6, -7, 6, 7)
        g.addColorStop(0, '#f3d997')
        g.addColorStop(1, '#987236')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(-6, 7)
        ctx.lineTo(-4.5, -5)
        ctx.quadraticCurveTo(0, -9, 4.5, -5)
        ctx.lineTo(6, 7)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#5c3f18'
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.fillStyle = '#fff5d1'
        for (const [dx, dy] of [
          [-2, -2],
          [2, -2],
          [0, 1],
          [-2.5, 3.5],
          [2.5, 3.5],
        ]) {
          ctx.fillRect(dx - 0.6, dy - 0.6, 1.3, 1.3)
        }
      } else {
        // Moneda antigua
        const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 9)
        g.addColorStop(0, '#fff2b6')
        g.addColorStop(0.65, '#d5a147')
        g.addColorStop(1, '#7f551d')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(0, 0, 8.5, 0, PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#5b3a11'
        ctx.lineWidth = 1.3
        ctx.stroke()
        ctx.strokeStyle = '#fff5cf'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(0, 0, 5.2, 0, PI * 2)
        ctx.stroke()
      }
      ctx.restore()
    }

    function drawIman() {
      // Dusty wooden planks background
      const bg = ctx.createLinearGradient(0, 0, W, H)
      bg.addColorStop(0, '#4f3521')
      bg.addColorStop(0.5, '#62432a')
      bg.addColorStop(1, '#462e1d')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Plank seams & subtle grain
      for (let y = 0; y < H; y += 35) {
        ctx.fillStyle = y % 70 === 0 ? 'rgba(255, 224, 165, 0.035)' : 'rgba(20, 10, 4, 0.045)'
        ctx.fillRect(TRAY_X, y, W - TRAY_X, 35)
        ctx.strokeStyle = 'rgba(24, 13, 6, 0.36)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(TRAY_X, y + 0.5)
        ctx.lineTo(W, y + 0.5)
        ctx.stroke()
      }
      // Dust motes
      ctx.fillStyle = 'rgba(255, 226, 166, 0.16)'
      for (const d of dust) {
        const ox = sin(elapsed * 0.7 + d.p) * 1.4
        ctx.beginPath()
        ctx.arc(d.x + ox, d.y, d.s, 0, PI * 2)
        ctx.fill()
      }

      // Left brass collection tray (x < 72)
      const trayGrad = ctx.createLinearGradient(0, 0, TRAY_X, 0)
      trayGrad.addColorStop(0, '#2a1d13')
      trayGrad.addColorStop(0.75, '#3b2818')
      trayGrad.addColorStop(1, '#6c4d26')
      ctx.fillStyle = trayGrad
      ctx.fillRect(0, 0, TRAY_X, H)

      if (trayGlow > 0.02) {
        ctx.fillStyle = 'rgba(255, 211, 116,' + (0.28 * trayGlow).toFixed(3) + ')'
        ctx.fillRect(4, 4, TRAY_X - 6, H - 8)
      }
      // Brass tray frame & rivets
      ctx.strokeStyle = '#d4a24c'
      ctx.lineWidth = 3
      ctx.strokeRect(4, 4, TRAY_X - 6, H - 8)
      ctx.strokeStyle = '#ffd985'
      ctx.lineWidth = 1
      ctx.strokeRect(8, 8, TRAY_X - 14, H - 16)
      for (const [rx, ry] of [
        [12, 12],
        [TRAY_X - 10, 12],
        [12, H - 12],
        [TRAY_X - 10, H - 12],
      ]) {
        ctx.fillStyle = '#ffe29c'
        ctx.beginPath()
        ctx.arc(rx, ry, 2.2, 0, PI * 2)
        ctx.fill()
      }
      ctx.save()
      ctx.fillStyle = 'rgba(255, 218, 138, 0.65)'
      ctx.font = '700 9px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('BANDEJA', 38, 22)
      ctx.restore()

      // Tray docking rings
      for (let i = 0; i < 5; i++) {
        const sy = 44 + i * 48
        ctx.strokeStyle = i < collectedCount ? 'rgba(255, 215, 118, 0.55)' : 'rgba(212, 162, 76, 0.22)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(38, sy, 13, 0, PI * 2)
        ctx.stroke()
      }

      // Wooden walls (3 obstacles)
      for (const w of walls) {
        ctx.fillStyle = 'rgba(12, 7, 3, 0.42)'
        ctx.fillRect(w.x + 3, w.y + 4, w.w, w.h)
        const wg = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h)
        wg.addColorStop(0, '#a47041')
        wg.addColorStop(0.5, '#7c4f2b')
        wg.addColorStop(1, '#58351c')
        ctx.fillStyle = wg
        ctx.fillRect(w.x, w.y, w.w, w.h)
        ctx.strokeStyle = '#d39c64'
        ctx.lineWidth = 1.2
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1)
      }

      // Copper repeller coils (2 glowing coils)
      for (const c of coils) {
        const pulse = 0.5 + 0.5 * sin(elapsed * 3.4 + c.x * 0.05)
        // Repulsion aura rings
        for (let k = 1; k <= 3; k++) {
          const rad = c.r + k * 14 + ((elapsed * 18 + k * 9) % 14)
          const alpha = clamp(0.28 * (1 - (rad - c.r) / 62), 0, 0.26)
          ctx.strokeStyle = 'rgba(242, 132, 68,' + alpha.toFixed(3) + ')'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.arc(c.x, c.y, rad, 0, PI * 2)
          ctx.stroke()
        }
        const cg = ctx.createRadialGradient(c.x - 4, c.y - 4, 2, c.x, c.y, c.r + 3)
        cg.addColorStop(0, '#ffcf91')
        cg.addColorStop(0.45, '#d66c32')
        cg.addColorStop(1, '#5e240e')
        ctx.fillStyle = cg
        ctx.beginPath()
        ctx.arc(c.x, c.y, c.r, 0, PI * 2)
        ctx.fill()
        // Wound copper spiral
        ctx.strokeStyle = 'rgba(255, 224, 174,' + (0.65 + 0.25 * pulse).toFixed(2) + ')'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let a = 0; a < PI * 5; a += 0.35) {
          const sr = 2.5 + a * 0.78
          const px = c.x + cos(a) * sr
          const py = c.y + sin(a) * sr
          if (a === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
      }

      // Magnetic field flux curves around magnet
      ctx.save()
      ctx.translate(mx, my)
      for (let i = 1; i <= 3; i++) {
        const rx = 18 + i * 16 + surge * 10
        const ry = 12 + i * 12 + surge * 7
        ctx.strokeStyle = 'rgba(138, 226, 255,' + (0.26 - i * 0.055 + surge * 0.14).toFixed(3) + ')'
        ctx.lineWidth = 1.2
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.ellipse(0, 0, rx, ry, 0, 0, PI * 2)
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.restore()

      // Dynamic curved attraction flux tethers from magnet to nearby uncollected relics
      for (const r of relics) {
        if (r.collected) continue
        const d = hypot(mx - r.x, my - r.y)
        if (d < 195) {
          const strength = clamp(1 - d / 195, 0, 1)
          const midX = (mx + r.x) * 0.5
          const midY = (my + r.y) * 0.5
          const nx = -(r.y - my) / (d || 1)
          const ny = (r.x - mx) / (d || 1)
          const bend = sin(elapsed * 5 + r.x) * 8 + 14 * strength
          ctx.strokeStyle = 'rgba(255, 215, 118,' + (0.18 + strength * 0.55).toFixed(3) + ')'
          ctx.lineWidth = 1.1 + strength * 1.4
          ctx.beginPath()
          ctx.moveTo(mx, my)
          ctx.quadraticCurveTo(midX + nx * bend, midY + ny * bend, r.x, r.y)
          ctx.stroke()
        }
      }

      // Surge pulse ring
      if (surgeRing > 0) {
        const rad = 18 + surgeRing * 120
        ctx.strokeStyle = 'rgba(126, 243, 252,' + (0.75 * (1 - surgeRing)).toFixed(3) + ')'
        ctx.lineWidth = 2.6 * (1 - surgeRing) + 0.8
        ctx.beginPath()
        ctx.arc(mx, my, rad, 0, PI * 2)
        ctx.stroke()
      }

      // Relics (both loose on planks and docked inside tray)
      for (const r of relics) {
        drawRelicIcon(r, r.collected ? r.dockX : r.x, r.collected ? r.dockY : r.y)
      }

      // Player's twin iron horseshoe magnet
      ctx.save()
      ctx.translate(mx, my)
      ctx.fillStyle = 'rgba(6, 4, 2, 0.45)'
      ctx.beginPath()
      ctx.ellipse(2, 5, 18, 15, 0, 0, PI * 2)
      ctx.fill()
      // U-shaped forged iron body
      ctx.strokeStyle = '#3a4654'
      ctx.lineWidth = 8.5
      ctx.lineCap = 'butt'
      ctx.beginPath()
      ctx.arc(0, -2, 11.5, PI, 0, false)
      ctx.moveTo(-11.5, -2)
      ctx.lineTo(-11.5, 10)
      ctx.moveTo(11.5, -2)
      ctx.lineTo(11.5, 10)
      ctx.stroke()
      // Metallic highlight
      ctx.strokeStyle = '#9db1c4'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, -2, 11.5, PI * 1.08, -PI * 0.08, false)
      ctx.stroke()
      // Red North & Cobalt South painted pole tips
      ctx.fillStyle = '#d9483b'
      ctx.fillRect(-15.8, 5, 8.6, 8)
      ctx.fillStyle = '#3c85c6'
      ctx.fillRect(7.2, 5, 8.6, 8)
      // Brass yoke rivet
      ctx.fillStyle = '#ffd374'
      ctx.beginPath()
      ctx.arc(0, -13.5, 2.3, 0, PI * 2)
      ctx.fill()
      ctx.restore()

      // Sparks
      for (const sp of sparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = sp.color
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.2 * a + 0.6, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    // Pointer interaction on canvas
    const onPointerDown = (ev) => {
      if (!playing || disposed) return
      dragging = true
      assist = null
      const pt = canvasPoint(canvas, ev)
      mx = clamp(pt.x, 34, W - 22)
      my = clamp(pt.y, 22, H - 22)
      try {
        canvas.setPointerCapture(ev.pointerId)
      } catch {}
      drawIman()
    }
    const onPointerMove = (ev) => {
      if (!playing || disposed || !dragging) return
      const pt = canvasPoint(canvas, ev)
      mx = clamp(pt.x, 34, W - 22)
      my = clamp(pt.y, 22, H - 22)
    }
    const onPointerUp = () => {
      dragging = false
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    })

    // On-screen directional & pulse buttons
    const dirDeltas = { l: [-24, 0], r: [24, 0], u: [0, -24], d: [0, 24] }
    stage.querySelectorAll('[data-move]').forEach((btn) => {
      const dir = btn.getAttribute('data-move')
      btn.addEventListener('pointerdown', () => {
        if (!playing) return
        assist = null
        held[dir] = true
      })
      const stopDir = () => {
        held[dir] = false
      }
      btn.addEventListener('pointerup', stopDir)
      btn.addEventListener('pointerleave', stopDir)
      btn.addEventListener('pointercancel', stopDir)
      btn.addEventListener('click', () => {
        if (!playing || disposed) return
        assist = null
        safeClick()
        const [dx, dy] = dirDeltas[dir]
        mx = clamp(mx + dx, 34, W - 22)
        my = clamp(my + dy, 22, H - 22)
        stepPhysics(0.032)
        drawIman()
      })
    })

    stage.querySelector('[data-action="pulse"]').addEventListener('click', () => {
      if (!playing || disposed) return
      firePulse()
      stepPhysics(0.032)
      drawIman()
    })

    // Continuous keyboard support (cleaned up on dispose)
    const keyMap = {
      w: 'u',
      arrowup: 'u',
      s: 'd',
      arrowdown: 'd',
      a: 'l',
      arrowleft: 'l',
      d: 'r',
      arrowright: 'r',
    }
    const onWinKeyDown = (ev) => {
      if (!playing || disposed) return
      const d = keyMap[ev.key.toLowerCase()]
      if (d) {
        assist = null
        held[d] = true
      }
    }
    const onWinKeyUp = (ev) => {
      const d = keyMap[ev.key.toLowerCase()]
      if (d) held[d] = false
    }
    window.addEventListener('keydown', onWinKeyDown)
    window.addEventListener('keyup', onWinKeyUp)
    addCleanup(() => {
      window.removeEventListener('keydown', onWinKeyDown)
      window.removeEventListener('keyup', onWinKeyUp)
    })

    // Accessible assist tool: smoothly guides physics to capture nearest relic
    addTool(
      'Atraer reliquia más cercana',
      () => {
        // If already assisting a relic, advance physics until it docks so rapid clicks work cleanly too
        if (assist && assist.relic && !assist.relic.collected) {
          for (let k = 0; k < 48 && playing && assist && !assist.relic.collected; k++) {
            stepPhysics(0.035)
          }
          if (!playing) return
        }
        const loose = relics.filter((r) => !r.collected)
        if (!loose.length) return
        loose.sort((a, b) => hypot(a.x - TRAY_X, a.y - my) - hypot(b.x - TRAY_X, b.y - my))
        const target = loose[0]
        assist = { relic: target, waypoints: buildAssistPath(target), idx: 0 }
        firePulse()
        hint('Atrayendo ' + target.name.toLowerCase() + ' hacia la bandeja de latón…')
        stepPhysics(0.035)
        drawIman()
      },
      { 'data-action': 'attract-nearest' },
    )

    addTool('Reiniciar mesa', () => {
      relics = makeRelics()
      collectedCount = 0
      mx = 108
      my = 140
      surge = 0
      assist = null
      sparks.length = 0
      updateStatus()
      hint('Las cinco reliquias vuelven al entablado.')
      drawIman()
    })

    onKey = (k) => {
      const d = keyMap[k]
      if (d) {
        assist = null
        const [dx, dy] = dirDeltas[d]
        mx = clamp(mx + dx, 34, W - 22)
        my = clamp(my + dy, 22, H - 22)
        stepPhysics(0.032)
        drawIman()
        return true
      }
      if (k === ' ') {
        firePulse()
        stepPhysics(0.032)
        drawIman()
        return true
      }
      return false
    }

    onTick = (dt) => {
      stepPhysics(dt)
      if (!disposed) drawIman()
    }

    updateStatus()
    hint('Arrastra el imán o usa las flechas para rescatar las cinco piezas.')
    drawIman()
  }

  // =========================================================================
  // PRUEBA 2 · cap2_lupa — Óptica y enfoque solar
  // =========================================================================
  else if (trialId === 'cap2_lupa') {
    setRule(
      'Sitúa la lupa de latón sobre cada constelación oculta (puntero o WASD/flechas) y ajusta la altura focal (deslizador o Q/E) hasta que el punto solar encienda las tres cartas celestes.',
    )

    const W = 440
    const H = 260
    const constellations = [
      {
        id: 'garua',
        name: 'La Garúa del Río',
        x: 108,
        y: 86,
        targetFocus: 68,
        heat: 0,
        revealed: false,
        stars: [
          [-26, -12],
          [-8, -20],
          [12, -8],
          [24, 10],
          [-2, 18],
        ],
        edges: [
          [0, 1],
          [1, 2],
          [2, 3],
          [2, 4],
          [4, 0],
        ],
      },
      {
        id: 'galeon',
        name: 'El Galeón de Sal',
        x: 232,
        y: 168,
        targetFocus: 44,
        heat: 0,
        revealed: false,
        stars: [
          [-28, 12],
          [-10, 20],
          [16, 18],
          [30, 4],
          [2, -22],
          [-14, -4],
        ],
        edges: [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
          [4, 5],
          [5, 0],
          [4, 1],
        ],
      },
      {
        id: 'brujula',
        name: 'La Brújula de Marzo',
        x: 346,
        y: 92,
        targetFocus: 82,
        heat: 0,
        revealed: false,
        stars: [
          [0, -26],
          [24, 0],
          [0, 26],
          [-24, 0],
          [0, 0],
        ],
        edges: [
          [0, 4],
          [1, 4],
          [2, 4],
          [3, 4],
          [0, 1],
          [2, 3],
        ],
      },
    ]

    const bgStars = Array.from({ length: 54 }, (_, i) => ({
      x: ((i * 83 + 17) % (W - 16)) + 8,
      y: ((i * 59 + 23) % (H - 16)) + 8,
      r: 0.65 + (i % 3) * 0.45,
      ph: i * 0.9,
    }))

    let lensX = 220
    let lensY = 130
    let focus = 22
    let revealedCount = 0
    let dragging = false
    let emberCooldown = 0
    const sparks = []
    const held = { u: false, d: false, l: false, r: false, q: false, e: false }

    stage.innerHTML =
      '<div class="cap2-bar"><span class="cap2-status" data-status>0 / 3 constelaciones</span><span class="cap2-metric" data-sharp>Nitidez: 0%</span></div>' +
      '<div class="cap2-canvas-frame"><canvas class="cap2-canvas" width="440" height="260" role="img" aria-label="Pergamino estelar crepuscular con tres constelaciones ocultas y lente solar de latón."></canvas></div>' +
      '<div class="cap2-slider-box">' +
      '<label class="cap2-slider-head" for="cap2-focus-range"><span>Altura focal</span><span data-focus-val>22 mm</span></label>' +
      '<input id="cap2-focus-range" type="range" min="0" max="100" step="1" value="22" aria-label="Altura focal">' +
      '</div>' +
      '<div class="cap2-controls">' +
      '<div class="cap2-dpad" role="group" aria-label="Mover lupa">' +
      '<button type="button" class="cap2-dir" data-move="l" aria-label="Mover lupa a la izquierda">←</button>' +
      '<button type="button" class="cap2-dir" data-move="u" aria-label="Mover lupa hacia arriba">↑</button>' +
      '<button type="button" class="cap2-dir" data-move="d" aria-label="Mover lupa hacia abajo">↓</button>' +
      '<button type="button" class="cap2-dir" data-move="r" aria-label="Mover lupa a la derecha">→</button>' +
      '</div>' +
      '<button type="button" data-focus="-4" aria-label="Bajar altura focal">− Foco (Q)</button>' +
      '<button type="button" data-focus="4" aria-label="Subir altura focal">+ Foco (E)</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const sharpEl = stage.querySelector('[data-sharp]')
    const focusInput = stage.querySelector('#cap2-focus-range')
    const focusValEl = stage.querySelector('[data-focus-val]')

    function activeOptics() {
      let best = null
      let bestDist = Infinity
      for (const c of constellations) {
        if (c.revealed) continue
        const d = hypot(lensX - c.x, lensY - c.y)
        if (d < bestDist) {
          bestDist = d
          best = c
        }
      }
      if (!best) return { target: null, dist: 999, focalSharp: 1, sharpness: 1, burning: false }
      const df = abs(focus - best.targetFocus)
      const focalSharp = exp(-((df / 14) * (df / 14)))
      const inZone = bestDist <= 38
      const posFactor = inZone ? 1 - 0.08 * (bestDist / 38) : max(0, 1 - (bestDist - 38) / 80) * 0.65
      const sharpness = focalSharp * posFactor
      return {
        target: best,
        dist: bestDist,
        focalSharp,
        sharpness,
        burning: inZone && sharpness >= 0.9,
      }
    }

    function syncSlider() {
      const f = round(focus)
      focusInput.value = String(f)
      focusValEl.textContent = f + ' mm'
    }

    function playEmber() {
      const f = 920 + ((round(elapsed * 100) * 37) % 480)
      safeTone(f, 0.045, 0)
    }

    function playConstellationChord(count) {
      const bases = [440, 554.37, 659.25]
      const root = bases[(count - 1) % bases.length]
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(root, 0.085, 0)
        } catch {}
      } else {
        safeTone(root, 0.45, 0)
      }
      safeTone(root * 1.25, 0.4, 0.08)
      safeTone(root * 1.5, 0.55, 0.16)
    }

    function spawnEmbers(x, y, count = 4) {
      for (let i = 0; i < count; i++) {
        const a = -PI * 0.5 + (Math.random() - 0.5) * 2.2
        const sp = 24 + Math.random() * 54
        sparks.push({
          x: x + (Math.random() - 0.5) * 4,
          y: y + (Math.random() - 0.5) * 4,
          vx: cos(a) * sp,
          vy: sin(a) * sp - 12,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
        })
      }
    }

    function revealConstellation(c) {
      if (c.revealed) return
      c.revealed = true
      c.heat = 1
      revealedCount++
      spawnEmbers(c.x, c.y, 18)
      playConstellationChord(revealedCount)
      const whisper =
        revealedCount < 3 && meta.susurros?.[revealedCount - 1]
          ? ' · ' + meta.susurros[revealedCount - 1]
          : ''
      hint('Revelada: ' + c.name + ' (' + revealedCount + ' / 3)' + whisper)
      statusEl.textContent = revealedCount + ' / 3 constelaciones'
      if (revealedCount === 3) {
        drawLupa()
        finish()
      }
    }

    function stepLupa(dt) {
      const sdt = clamp(dt, 0.001, 0.05)
      const kx = (held.r ? 1 : 0) - (held.l ? 1 : 0)
      const ky = (held.d ? 1 : 0) - (held.u ? 1 : 0)
      if (kx || ky) {
        const len = hypot(kx, ky) || 1
        lensX = clamp(lensX + (kx / len) * 195 * sdt, 30, W - 30)
        lensY = clamp(lensY + (ky / len) * 195 * sdt, 30, H - 30)
      }
      const kf = (held.e ? 1 : 0) - (held.q ? 1 : 0)
      if (kf) {
        focus = clamp(focus + kf * 48 * sdt, 0, 100)
        syncSlider()
      }

      const opt = activeOptics()
      emberCooldown = max(0, emberCooldown - sdt)

      for (const c of constellations) {
        if (c.revealed) continue
        if (opt.burning && opt.target === c) {
          c.heat = min(1, c.heat + sdt / 0.8)
          if (emberCooldown <= 0) {
            playEmber()
            spawnEmbers(lensX, lensY, 3)
            emberCooldown = 0.14
          }
          if (c.heat >= 1) {
            revealConstellation(c)
            if (!playing) return
          }
        } else {
          c.heat = max(0, c.heat - sdt * 0.16)
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
        sp.vy -= 14 * sdt
      }

      const showSharp = round(opt.sharpness * 100)
      const heatPct = opt.target ? round(opt.target.heat * 100) : 100
      statusEl.textContent = revealedCount + ' / 3 constelaciones'
      sharpEl.textContent = opt.burning
        ? 'Nitidez: ' + showSharp + '% · Calor ' + heatPct + '%'
        : 'Nitidez: ' + showSharp + '%'
    }

    function drawLupa() {
      const opt = activeOptics()

      // Twilight star parchment background
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 24, W * 0.5, H * 0.5, 290)
      bg.addColorStop(0, '#1d2d4e')
      bg.addColorStop(0.6, '#131f38')
      bg.addColorStop(1, '#0b1223')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Faint celestial cartography rings & meridian lines
      ctx.strokeStyle = 'rgba(218, 182, 108, 0.12)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(W * 0.5, H * 0.5, 96, 0, PI * 2)
      ctx.arc(W * 0.5, H * 0.5, 165, 0, PI * 2)
      ctx.moveTo(18, H * 0.5)
      ctx.lineTo(W - 18, H * 0.5)
      ctx.moveTo(W * 0.5, 14)
      ctx.lineTo(W * 0.5, H - 14)
      ctx.stroke()

      // Gold filigree corner frame
      ctx.strokeStyle = 'rgba(222, 178, 98, 0.34)'
      ctx.strokeRect(8, 8, W - 16, H - 16)

      // Twinkling background dust stars
      for (const s of bgStars) {
        const tw = 0.25 + 0.35 * (0.5 + 0.5 * sin(elapsed * 2.1 + s.ph))
        ctx.fillStyle = 'rgba(235, 224, 194,' + tw.toFixed(2) + ')'
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, PI * 2)
        ctx.fill()
      }

      // Draw constellations (faint shimmer when undiscovered, glowing gold as heat rises & when revealed)
      for (const c of constellations) {
        const dist = hypot(lensX - c.x, lensY - c.y)
        const hoverHint = c.revealed ? 1 : clamp(1 - dist / 95, 0, 1) * 0.36
        const vis = c.revealed ? 1 : max(0.09, hoverHint, c.heat)

        // Subtle locator shimmer circle for undiscovered constellations
        if (!c.revealed) {
          ctx.strokeStyle = 'rgba(142, 198, 255,' + (0.08 + hoverHint * 0.45).toFixed(3) + ')'
          ctx.lineWidth = 1
          ctx.setLineDash([3, 4])
          ctx.beginPath()
          ctx.arc(c.x, c.y, 32, 0, PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
        }

        // Constellation lines
        if (c.revealed || c.heat > 0.04 || hoverHint > 0.14) {
          ctx.save()
          ctx.strokeStyle = c.revealed
            ? 'rgba(255, 217, 114, 0.92)'
            : 'rgba(255, 198, 92,' + (0.14 + c.heat * 0.82).toFixed(3) + ')'
          ctx.lineWidth = c.revealed ? 2.1 : 1.2 + c.heat * 1.1
          if (c.revealed || c.heat > 0.2) {
            ctx.shadowColor = '#ffb732'
            ctx.shadowBlur = c.revealed ? 10 : 8 * c.heat
          }
          ctx.beginPath()
          for (const [a, b] of c.edges) {
            const sa = c.stars[a]
            const sb = c.stars[b]
            ctx.moveTo(c.x + sa[0], c.y + sa[1])
            ctx.lineTo(c.x + sb[0], c.y + sb[1])
          }
          ctx.stroke()
          ctx.restore()
        }

        // Constellation stars
        for (const [sx, sy] of c.stars) {
          const px = c.x + sx
          const py = c.y + sy
          ctx.fillStyle = c.revealed
            ? '#fff7d4'
            : 'rgba(255, 232, 168,' + clamp(vis, 0.12, 0.95).toFixed(2) + ')'
          ctx.beginPath()
          ctx.arc(px, py, c.revealed ? 3.2 : 1.8 + c.heat * 1.4, 0, PI * 2)
          ctx.fill()
        }

        // Permanent calligraphic label once revealed
        if (c.revealed) {
          ctx.fillStyle = '#ffe59d'
          ctx.font = 'italic 600 11.5px Alegreya, Georgia, serif'
          ctx.textAlign = 'center'
          ctx.fillText(c.name, c.x, c.y + 39)
        }
      }

      // Optical solar beam halo (dramatic blur -> crisp incandescent pinpoint!)
      const visualSharp = opt.target ? opt.focalSharp : 0.5
      const blurRadius = 42 * (1 - visualSharp) + 4.5
      const beamGrad = ctx.createRadialGradient(lensX, lensY, 1, lensX, lensY, blurRadius)
      if (opt.burning) {
        beamGrad.addColorStop(0, 'rgba(255, 255, 245, 0.98)')
        beamGrad.addColorStop(0.32, 'rgba(255, 224, 118, 0.92)')
        beamGrad.addColorStop(0.7, 'rgba(255, 146, 48, 0.45)')
        beamGrad.addColorStop(1, 'rgba(255, 120, 20, 0)')
      } else {
        const coreAlpha = 0.16 + visualSharp * 0.72
        beamGrad.addColorStop(0, 'rgba(255, 238, 174,' + coreAlpha.toFixed(2) + ')')
        beamGrad.addColorStop(0.55, 'rgba(255, 198, 86,' + (0.12 + visualSharp * 0.34).toFixed(2) + ')')
        beamGrad.addColorStop(1, 'rgba(255, 178, 64, 0)')
      }
      ctx.fillStyle = beamGrad
      ctx.beginPath()
      ctx.arc(lensX, lensY, blurRadius, 0, PI * 2)
      ctx.fill()

      // Incandescent pinpoint core when sharp
      if (visualSharp > 0.78) {
        const k = (visualSharp - 0.78) / 0.22
        ctx.fillStyle = 'rgba(255, 255, 235,' + (0.5 + 0.5 * k).toFixed(2) + ')'
        ctx.beginPath()
        ctx.arc(lensX, lensY, 2.2 + (opt.burning ? 1.8 : 0.6), 0, PI * 2)
        ctx.fill()
      }

      // Ember sparks
      for (const sp of sparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = 'rgba(255,' + round(165 + 85 * a) + ', 72,' + a.toFixed(2) + ')'
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 1.5 + a * 1.8, 0, PI * 2)
        ctx.fill()
      }

      // Brass magnifying lens frame
      const R = 44
      ctx.save()
      ctx.translate(lensX, lensY)
      // Handle
      ctx.strokeStyle = '#6f481f'
      ctx.lineWidth = 9
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(R * 0.72, R * 0.72)
      ctx.lineTo(R * 1.38, R * 1.38)
      ctx.stroke()
      ctx.strokeStyle = '#d9a44e'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(R * 0.74, R * 0.74)
      ctx.lineTo(R * 1.34, R * 1.34)
      ctx.stroke()
      // Glass reflection tint
      const glass = ctx.createLinearGradient(-R, -R, R, R)
      glass.addColorStop(0, 'rgba(255, 248, 215, 0.14)')
      glass.addColorStop(0.5, 'rgba(130, 210, 245, 0.05)')
      glass.addColorStop(1, 'rgba(255, 220, 130, 0.12)')
      ctx.fillStyle = glass
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, PI * 2)
      ctx.fill()
      // Outer brass bezel
      ctx.strokeStyle = opt.burning ? '#ffe285' : '#c8923f'
      ctx.lineWidth = 4.2
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#5d3912'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(0, 0, R + 2.5, 0, PI * 2)
      ctx.stroke()
      // Reticle ticks
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.45)'
      ctx.lineWidth = 1
      for (const [x1, y1, x2, y2] of [
        [0, -R + 3, 0, -R + 10],
        [0, R - 10, 0, R - 3],
        [-R + 3, 0, -R + 10, 0],
        [R - 10, 0, R - 3, 0],
      ]) {
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
      }
      // Heat charge arc around lens rim
      if (opt.target && opt.target.heat > 0.01) {
        ctx.strokeStyle = '#ffcb47'
        ctx.lineWidth = 3.6
        ctx.beginPath()
        ctx.arc(0, 0, R - 4.5, -PI * 0.5, -PI * 0.5 + PI * 2 * opt.target.heat)
        ctx.stroke()
      }
      ctx.restore()
    }

    const onPointerDown = (ev) => {
      if (!playing || disposed) return
      dragging = true
      const pt = canvasPoint(canvas, ev)
      lensX = clamp(pt.x, 30, W - 30)
      lensY = clamp(pt.y, 30, H - 30)
      try {
        canvas.setPointerCapture(ev.pointerId)
      } catch {}
      drawLupa()
    }
    const onPointerMove = (ev) => {
      if (!playing || disposed || !dragging) return
      const pt = canvasPoint(canvas, ev)
      lensX = clamp(pt.x, 30, W - 30)
      lensY = clamp(pt.y, 30, H - 30)
    }
    const onPointerUp = () => {
      dragging = false
    }
    const onWheel = (ev) => {
      if (!playing || disposed) return
      ev.preventDefault()
      focus = clamp(focus + (ev.deltaY < 0 ? 4 : -4), 0, 100)
      syncSlider()
      drawLupa()
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('wheel', onWheel)
    })

    focusInput.addEventListener('input', () => {
      if (!playing || disposed) return
      focus = clamp(Number(focusInput.value), 0, 100)
      syncSlider()
      drawLupa()
    })

    const dirDeltas = { l: [-22, 0], r: [22, 0], u: [0, -22], d: [0, 22] }
    stage.querySelectorAll('[data-move]').forEach((btn) => {
      const dir = btn.getAttribute('data-move')
      btn.addEventListener('pointerdown', () => {
        if (playing) held[dir] = true
      })
      const stop = () => {
        held[dir] = false
      }
      btn.addEventListener('pointerup', stop)
      btn.addEventListener('pointerleave', stop)
      btn.addEventListener('pointercancel', stop)
      btn.addEventListener('click', () => {
        if (!playing || disposed) return
        safeClick()
        const [dx, dy] = dirDeltas[dir]
        lensX = clamp(lensX + dx, 30, W - 30)
        lensY = clamp(lensY + dy, 30, H - 30)
        stepLupa(0.032)
        drawLupa()
      })
    })

    stage.querySelectorAll('[data-focus]').forEach((btn) => {
      const delta = Number(btn.getAttribute('data-focus'))
      btn.addEventListener('click', () => {
        if (!playing || disposed) return
        safeClick()
        focus = clamp(focus + delta, 0, 100)
        syncSlider()
        stepLupa(0.032)
        drawLupa()
      })
    })

    const keyMap = {
      w: 'u',
      arrowup: 'u',
      s: 'd',
      arrowdown: 'd',
      a: 'l',
      arrowleft: 'l',
      d: 'r',
      arrowright: 'r',
      q: 'q',
      e: 'e',
    }
    const onWinKeyDown = (ev) => {
      if (!playing || disposed) return
      const d = keyMap[ev.key.toLowerCase()]
      if (d) held[d] = true
    }
    const onWinKeyUp = (ev) => {
      const d = keyMap[ev.key.toLowerCase()]
      if (d) held[d] = false
    }
    window.addEventListener('keydown', onWinKeyDown)
    window.addEventListener('keyup', onWinKeyUp)
    addCleanup(() => {
      window.removeEventListener('keydown', onWinKeyDown)
      window.removeEventListener('keyup', onWinKeyUp)
    })

    // Accessible focus assist: aligns lens & height to next hidden constellation so burn proceeds cleanly
    addTool(
      'Enfocar siguiente constelación',
      () => {
        const next = constellations.find((c) => !c.revealed)
        if (!next) return
        const alreadyOn = hypot(lensX - next.x, lensY - next.y) < 8 && abs(focus - next.targetFocus) <= 2
        lensX = next.x
        lensY = next.y
        focus = next.targetFocus
        syncSlider()
        if (alreadyOn) {
          next.heat = min(1, next.heat + 0.52)
        } else {
          next.heat = max(next.heat, 0.25)
        }
        spawnEmbers(lensX, lensY, 6)
        playEmber()
        hint('Haz solar enfocado sobre ' + next.name + ' (' + next.targetFocus + ' mm)…')
        if (next.heat >= 1) {
          revealConstellation(next)
          return
        }
        stepLupa(0.04)
        drawLupa()
      },
      { 'data-action': 'focus-next' },
    )

    addTool('Pista estelar', () => {
      const next = constellations.find((c) => !c.revealed)
      if (!next) return
      const zone = next.x < 170 ? 'noroeste' : next.x > 290 ? 'noreste' : 'centro sur'
      hint('Busca en el cuadrante ' + zone + ' y prueba cerca de ' + next.targetFocus + ' mm de altura focal.')
    })

    onKey = (k) => {
      if (dirDeltas[keyMap[k]]) {
        const [dx, dy] = dirDeltas[keyMap[k]]
        lensX = clamp(lensX + dx, 30, W - 30)
        lensY = clamp(lensY + dy, 30, H - 30)
        stepLupa(0.032)
        drawLupa()
        return true
      }
      if (k === 'q' || k === 'e') {
        focus = clamp(focus + (k === 'e' ? 4 : -4), 0, 100)
        syncSlider()
        stepLupa(0.032)
        drawLupa()
        return true
      }
      return false
    }

    onTick = (dt) => {
      stepLupa(dt)
      if (!disposed) drawLupa()
    }

    syncSlider()
    hint('Desliza la lupa sobre los destellos tenues del mapa y afina la altura focal.')
    drawLupa()
  }

  // =========================================================================
  // PRUEBA 3 · cap2_hielo — Prismas y resonancia cristalina
  // =========================================================================
  else {
    setRule(
      'Gira los tres espejos prismáticos (botones, clic en el espejo o teclas 1, 2 y 3) para conducir la luz del farol por el corazón del hielo e iluminar las tres facetas de escarcha. Pulsa 4 para desempañar el cristal.',
    )

    const W = 440
    const H = 260
    const TARGET = [1, 3, 5] // 45°, 135°, 225°
    let mirrors = [0, 1, 2] // Initial angles: 0°, 45°, 90°
    let mist = 12 // 0..100 warm-mist gauge
    const frostSparks = []

    const emitter = { x: 32, y: 130 }
    const mirrorNodes = [
      { label: 'Espejo I', roman: 'I', x: 116, y: 130, baseOutDeg: -45, target: 1 },
      { label: 'Espejo II', roman: 'II', x: 180, y: 66, baseOutDeg: 90, target: 3 },
      { label: 'Espejo III', roman: 'III', x: 180, y: 194, baseOutDeg: -28, target: 5 },
    ]
    const crystalCore = { x: 302, y: 130 }
    const facets = [
      { name: 'Turquesa', x: 302, y: 58, color: '#5ef2e6', glow: 'rgba(94, 242, 230, 0.72)' },
      { name: 'Oro solar', x: 378, y: 130, color: '#ffd86b', glow: 'rgba(255, 216, 107, 0.72)' },
      { name: 'Violeta', x: 302, y: 202, color: '#c792ff', glow: 'rgba(199, 146, 255, 0.72)' },
    ]

    stage.innerHTML =
      '<div class="cap2-bar"><span class="cap2-status" data-status>0 / 3 facetas</span><span class="cap2-metric" data-mist-label>Vaho tibio: 12%</span></div>' +
      '<div class="cap2-canvas-frame"><canvas class="cap2-canvas" width="440" height="260" role="img" aria-label="Bloque de hielo turquesa con farol izquierdo y tres espejos prismáticos giratorios."></canvas></div>' +
      '<div class="cap2-mist-box"><div class="cap2-mist-head"><span>Vaho tibio sobre el cristal</span><span data-mist-pct>12%</span></div><div class="cap2-mist-track"><div class="cap2-mist-fill"></div></div></div>' +
      '<div class="cap2-mirrors">' +
      mirrorNodes
        .map(
          (m, i) =>
            '<button type="button" data-mirror="' +
            i +
            '" aria-label="' +
            m.label +
            ', girar 45 grados"><span class="m-title">' +
            m.label +
            '</span><span class="m-deg">' +
            mirrors[i] * 45 +
            '°</span></button>',
        )
        .join('') +
      '</div>' +
      '<div class="cap2-controls">' +
      '<button type="button" class="cap2-accent" data-action="defog">Desempañar cristal (4)</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const mistLabelEl = stage.querySelector('[data-mist-label]')
    const mistPctEl = stage.querySelector('[data-mist-pct]')
    const mistFillEl = stage.querySelector('.cap2-mist-fill')
    const mirrorBtns = Array.from(stage.querySelectorAll('[data-mirror]'))

    function alignedFlags() {
      return mirrors.map((v, i) => v === TARGET[i])
    }

    function playCrystalTone(idx, locked) {
      const freqs = [523.25, 659.25, 783.99]
      if (locked) {
        if (sfx?.bellChime) {
          try {
            sfx.bellChime(freqs[idx], 0.09, 0)
          } catch {}
        } else {
          safeTone(freqs[idx], 0.42, 0)
        }
        safeTone(freqs[idx] * 1.5, 0.28, 0.06)
      } else {
        safeTone(270 + idx * 55 + mirrors[idx] * 18, 0.14, 0)
      }
    }

    function spawnFrostBurst(x, y, color, count = 10) {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count + 0.15
        const sp = 28 + (i % 4) * 18
        frostSparks.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, life: 0.55, maxLife: 0.55, color })
      }
    }

    function updateHud() {
      const flags = alignedFlags()
      const litCount = flags.filter(Boolean).length
      const mPct = round(mist)
      statusEl.textContent = litCount + ' / 3 facetas'
      mistLabelEl.textContent = 'Vaho tibio: ' + mPct + '%'
      mistPctEl.textContent = mPct + '%'
      mistFillEl.style.width = mPct + '%'
      mirrorBtns.forEach((b, i) => {
        const deg = mirrors[i] * 45
        b.querySelector('.m-deg').textContent = deg + '°' + (flags[i] ? ' ✦' : '')
        b.classList.toggle('cap2-lit', flags[i])
        b.setAttribute(
          'aria-label',
          mirrorNodes[i].label + ', ' + deg + ' grados' + (flags[i] ? ', en resonancia' : ''),
        )
      })
    }

    function checkWin() {
      const flags = alignedFlags()
      if (!flags.every(Boolean)) return
      if (mist >= 85) {
        hint('Los tres espejos están alineados, pero el vaho cubre el cristal. Pulsa Desempañar cristal (4).')
        return
      }
      // All 3 facets ignite in turquoise-gold chords!
      for (const f of facets) spawnFrostBurst(f.x, f.y, f.color, 12)
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(523.25, 0.08, 0)
          sfx.bellChime(659.25, 0.08, 0.09)
          sfx.bellChime(783.99, 0.09, 0.18)
        } catch {}
      } else {
        safeTone(523.25, 0.45, 0)
        safeTone(659.25, 0.45, 0.09)
        safeTone(783.99, 0.6, 0.18)
      }
      updateHud()
      drawHielo()
      finish()
    }

    function rotateMirror(idx) {
      if (!playing || disposed) return
      mirrors[idx] = (mirrors[idx] + 1) % 8
      const locked = mirrors[idx] === TARGET[idx]
      if (locked) {
        mist = max(0, mist - 10)
        spawnFrostBurst(mirrorNodes[idx].x, mirrorNodes[idx].y, '#7ef3fc', 10)
      }
      playCrystalTone(idx, locked)
      const count = alignedFlags().filter(Boolean).length
      const deg = mirrors[idx] * 45
      if (locked && count < 3) {
        const whisper = meta.susurros?.[count - 1] ? ' · ' + meta.susurros[count - 1] : ''
        hint(mirrorNodes[idx].label + ' entra en resonancia (' + deg + '°)' + whisper)
      } else if (!locked) {
        hint(mirrorNodes[idx].label + ' girado a ' + deg + '°.')
      }
      updateHud()
      drawHielo()
      checkWin()
    }

    function defog() {
      if (!playing || disposed) return
      mist = 0
      safeTone(493.88, 0.18, 0)
      safeTone(659.25, 0.22, 0.05)
      spawnFrostBurst(crystalCore.x, crystalCore.y, '#bffcff', 14)
      hint('Una brisa fría despeja el vaho sobre el bloque de hielo.')
      updateHud()
      drawHielo()
      checkWin()
    }

    function rayToBounds(ox, oy, rad) {
      const dx = cos(rad)
      const dy = sin(rad)
      let t = 520
      if (dx > 0.001) t = min(t, (W - 10 - ox) / dx)
      else if (dx < -0.001) t = min(t, (10 - ox) / dx)
      if (dy > 0.001) t = min(t, (H - 10 - oy) / dy)
      else if (dy < -0.001) t = min(t, (10 - oy) / dy)
      return { x: ox + dx * t, y: oy + dy * t }
    }

    function drawBeam(x1, y1, x2, y2, outerColor, coreColor, width = 4) {
      ctx.save()
      ctx.lineCap = 'round'
      ctx.strokeStyle = outerColor
      ctx.lineWidth = width * 2.4
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()

      ctx.strokeStyle = coreColor
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      ctx.restore()
    }

    function drawHielo() {
      const flags = alignedFlags()
      const litCount = flags.filter(Boolean).length
      const allLit = litCount === 3
      const mistAlpha = clamp(mist / 100, 0, 1)

      // Dark cobalt caravan tent backdrop
      const bg = ctx.createLinearGradient(0, 0, W, H)
      bg.addColorStop(0, '#0c172b')
      bg.addColorStop(0.55, '#132541')
      bg.addColorStop(1, '#091a26')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Subtle striped tent fabric drapery
      for (let x = 0; x < W; x += 44) {
        ctx.fillStyle = x % 88 === 0 ? 'rgba(135, 65, 38, 0.09)' : 'rgba(26, 62, 102, 0.08)'
        ctx.fillRect(x, 0, 22, H)
      }

      // Ice monolith ambient aura
      const aura = ctx.createRadialGradient(crystalCore.x, crystalCore.y, 12, crystalCore.x, crystalCore.y, 120)
      aura.addColorStop(0, allLit ? 'rgba(126, 243, 252, 0.42)' : 'rgba(94, 214, 224,' + (0.16 + litCount * 0.07).toFixed(2) + ')')
      aura.addColorStop(1, 'rgba(10, 30, 48, 0)')
      ctx.fillStyle = aura
      ctx.fillRect(170, 0, 270, H)

      // Ice crystal monolith polygon
      const poly = [
        [302, 34],
        [374, 78],
        [394, 130],
        [368, 190],
        [302, 226],
        [244, 184],
        [236, 130],
        [248, 76],
      ]
      const iceGrad = ctx.createLinearGradient(236, 34, 394, 226)
      iceGrad.addColorStop(0, 'rgba(182, 250, 255, 0.56)')
      iceGrad.addColorStop(0.5, 'rgba(64, 198, 218, 0.44)')
      iceGrad.addColorStop(1, 'rgba(28, 118, 146, 0.52)')
      ctx.fillStyle = iceGrad
      ctx.beginPath()
      poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
      ctx.closePath()
      ctx.fill()

      // Internal crystal facet planes
      ctx.strokeStyle = 'rgba(210, 252, 255, 0.42)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      for (const [px, py] of poly) {
        ctx.moveTo(crystalCore.x, crystalCore.y)
        ctx.lineTo(px, py)
      }
      ctx.stroke()
      ctx.strokeStyle = '#9ef4ff'
      ctx.lineWidth = 2
      ctx.beginPath()
      poly.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
      ctx.closePath()
      ctx.stroke()

      // 3 Frost Facet nodes inside the monolith
      facets.forEach((f, idx) => {
        const active = allLit || flags[idx]
        const pulse = 0.5 + 0.5 * sin(elapsed * 4 + idx * 1.4)
        if (active) {
          const fg = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, 26)
          fg.addColorStop(0, f.glow)
          fg.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = fg
          ctx.beginPath()
          ctx.arc(f.x, f.y, 26, 0, PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = active ? f.color : 'rgba(165, 218, 232, 0.25)'
        ctx.strokeStyle = active ? '#ffffff' : 'rgba(186, 238, 248, 0.5)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(f.x, f.y - 10 - (active ? pulse * 2 : 0))
        ctx.lineTo(f.x + 9, f.y)
        ctx.lineTo(f.x, f.y + 10 + (active ? pulse * 2 : 0))
        ctx.lineTo(f.x - 9, f.y)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      })

      // Live ray-tracing segments: Lantern -> M1 -> M2 -> M3 -> Crystal -> 3 Prismatic Facets!
      // Segment 0: Lantern to Mirror I
      drawBeam(emitter.x + 12, emitter.y, mirrorNodes[0].x, mirrorNodes[0].y, 'rgba(255, 198, 92, 0.34)', '#ffe49e', 3.4)

      // Segment 1: From Mirror I
      const m1 = mirrorNodes[0]
      const m2 = mirrorNodes[1]
      const m3 = mirrorNodes[2]
      if (flags[0]) {
        drawBeam(m1.x, m1.y, m2.x, m2.y, 'rgba(255, 206, 102, 0.38)', '#fff0ba', 3.4)
      } else {
        const deg1 = m1.baseOutDeg + (mirrors[0] - m1.target) * 45
        const end1 = rayToBounds(m1.x, m1.y, (deg1 * PI) / 180)
        drawBeam(m1.x, m1.y, end1.x, end1.y, 'rgba(255, 186, 84, 0.22)', 'rgba(255, 224, 150, 0.72)', 2.4)
      }

      // Segment 2: From Mirror II (powered brightly when M1 feeds it; faint guide shimmer otherwise)
      if (flags[0]) {
        if (flags[1]) {
          drawBeam(m2.x, m2.y, m3.x, m3.y, 'rgba(255, 212, 118, 0.42)', '#fff5cc', 3.4)
        } else {
          const deg2 = m2.baseOutDeg + (mirrors[1] - m2.target) * 45
          const end2 = rayToBounds(m2.x, m2.y, (deg2 * PI) / 180)
          drawBeam(m2.x, m2.y, end2.x, end2.y, 'rgba(255, 190, 92, 0.24)', 'rgba(255, 232, 165, 0.75)', 2.4)
        }
      } else if (flags[1]) {
        // Resonant shimmer hint on M2 even before M1 is locked
        drawBeam(m2.x, m2.y, m3.x, m3.y, 'rgba(126, 243, 252, 0.14)', 'rgba(175, 250, 255, 0.38)', 1.5)
      }

      // Segment 3: From Mirror III into Crystal Core
      if (flags[0] && flags[1]) {
        if (flags[2]) {
          drawBeam(m3.x, m3.y, crystalCore.x, crystalCore.y, 'rgba(142, 246, 255, 0.48)', '#ffffff', 3.8)
        } else {
          const deg3 = m3.baseOutDeg + (mirrors[2] - m3.target) * 45
          const end3 = rayToBounds(m3.x, m3.y, (deg3 * PI) / 180)
          drawBeam(m3.x, m3.y, end3.x, end3.y, 'rgba(255, 196, 100, 0.24)', 'rgba(255, 236, 175, 0.78)', 2.4)
        }
      } else if (flags[2]) {
        drawBeam(m3.x, m3.y, crystalCore.x, crystalCore.y, 'rgba(126, 243, 252, 0.14)', 'rgba(175, 250, 255, 0.38)', 1.5)
      }

      // Prismatic refracted rays inside the crystal monolith
      facets.forEach((f, idx) => {
        if (allLit) {
          drawBeam(crystalCore.x, crystalCore.y, f.x, f.y, f.glow, f.color, 3.4)
          const extX = crystalCore.x + (f.x - crystalCore.x) * 1.45
          const extY = crystalCore.y + (f.y - crystalCore.y) * 1.45
          drawBeam(f.x, f.y, extX, extY, f.glow, f.color, 2.0)
        } else if (flags[idx]) {
          drawBeam(crystalCore.x, crystalCore.y, f.x, f.y, f.glow, f.color, 1.8)
        }
      })

      // Warm brass lantern emitter on the left
      ctx.save()
      ctx.translate(emitter.x, emitter.y)
      const lg = ctx.createRadialGradient(4, 0, 2, 4, 0, 28)
      lg.addColorStop(0, 'rgba(255, 236, 168, 0.92)')
      lg.addColorStop(0.5, 'rgba(244, 152, 54, 0.42)')
      lg.addColorStop(1, 'rgba(244, 152, 54, 0)')
      ctx.fillStyle = lg
      ctx.beginPath()
      ctx.arc(4, 0, 28, 0, PI * 2)
      ctx.fill()
      ctx.fillStyle = '#996427'
      ctx.strokeStyle = '#ffd374'
      ctx.lineWidth = 1.6
      ctx.fillRect(-14, -18, 22, 36)
      ctx.strokeRect(-14, -18, 22, 36)
      ctx.fillStyle = '#fff3bf'
      ctx.fillRect(-8, -11, 12, 22)
      ctx.restore()

      // 3 Rotating brass prism mirrors
      mirrorNodes.forEach((m, idx) => {
        const locked = flags[idx]
        const deg = mirrors[idx] * 45
        const rad = (deg * PI) / 180
        ctx.save()
        ctx.translate(m.x, m.y)
        // Outer brass dial
        ctx.fillStyle = locked ? 'rgba(20, 92, 102, 0.85)' : 'rgba(21, 42, 62, 0.88)'
        ctx.strokeStyle = locked ? '#7ef3fc' : '#c79645'
        ctx.lineWidth = locked ? 2.4 : 1.8
        ctx.beginPath()
        ctx.arc(0, 0, 20, 0, PI * 2)
        ctx.fill()
        ctx.stroke()
        // Target resonance tick on bezel
        const tRad = (m.target * 45 * PI) / 180
        ctx.fillStyle = locked ? '#7ef3fc' : 'rgba(255, 211, 116, 0.65)'
        ctx.beginPath()
        ctx.arc(cos(tRad - PI * 0.5) * 16.5, sin(tRad - PI * 0.5) * 16.5, 2.3, 0, PI * 2)
        ctx.fill()
        // Rotating prism mirror blade
        ctx.save()
        ctx.rotate(rad)
        ctx.strokeStyle = '#9b6c2c'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, -13)
        ctx.lineTo(0, 13)
        ctx.stroke()
        ctx.strokeStyle = locked ? '#d4feff' : '#ffe49e'
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(0, -12)
        ctx.lineTo(0, 12)
        ctx.stroke()
        ctx.restore()
        // Roman numeral badge
        ctx.fillStyle = '#fff5df'
        ctx.font = '700 10px "Source Sans 3", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(m.roman, 0, 31)
        ctx.restore()
      })

      // Rising warm-mist veil across the crystal monolith
      if (mistAlpha > 0.04) {
        const mg = ctx.createRadialGradient(crystalCore.x, crystalCore.y, 10, crystalCore.x, crystalCore.y, 108)
        mg.addColorStop(0, 'rgba(226, 238, 244,' + (mistAlpha * 0.72).toFixed(2) + ')')
        mg.addColorStop(0.7, 'rgba(195, 222, 232,' + (mistAlpha * 0.45).toFixed(2) + ')')
        mg.addColorStop(1, 'rgba(195, 222, 232, 0)')
        ctx.fillStyle = mg
        ctx.beginPath()
        ctx.arc(crystalCore.x, crystalCore.y, 108, 0, PI * 2)
        ctx.fill()
      }

      // Frost shimmer particles
      for (const sp of frostSparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = sp.color
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.2 * a + 0.7, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    mirrorBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => rotateMirror(idx))
    })
    stage.querySelector('[data-action="defog"]').addEventListener('click', defog)

    const onCanvasClick = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      for (let i = 0; i < mirrorNodes.length; i++) {
        if (hypot(pt.x - mirrorNodes[i].x, pt.y - mirrorNodes[i].y) <= 28) {
          rotateMirror(i)
          return
        }
      }
      if (hypot(pt.x - crystalCore.x, pt.y - crystalCore.y) <= 78 && mist > 8) {
        defog()
      }
    }
    canvas.addEventListener('pointerdown', onCanvasClick)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasClick))

    addTool('Pista de prismas', () => {
      const idx = mirrors.findIndex((v, i) => v !== TARGET[i])
      if (idx === -1) {
        hint('Los tres espejos coinciden con las marcas doradas. Desempaña el cristal si está cubierto.')
        return
      }
      hint(
        'Alinea la aguja de ' +
          mirrorNodes[idx].label +
          ' con la muesca dorada de su aro (' +
          TARGET[idx] * 45 +
          '°).',
      )
    })

    addTool('Reiniciar espejos', () => {
      mirrors = [0, 1, 2]
      mist = 12
      frostSparks.length = 0
      updateHud()
      hint('Los tres espejos vuelven a su posición inicial.')
      drawHielo()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3') {
        rotateMirror(Number(k) - 1)
        return true
      }
      if (k === '4') {
        defog()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      const litCount = alignedFlags().filter(Boolean).length
      const rise = litCount === 0 ? 4.2 : litCount < 3 ? 1.8 : -18
      mist = clamp(mist + rise * sdt, 0, 100)
      for (let i = frostSparks.length - 1; i >= 0; i--) {
        const sp = frostSparks[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          frostSparks.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
      }
      updateHud()
      drawHielo()
    }

    updateHud()
    hint('Gira los tres espejos hasta que sus haces enciendan las tres facetas del bloque de hielo.')
    drawHielo()
  }

  return {
    tick(dt = 0.016) {
      if (!playing || disposed) return
      elapsed += clamp(dt, 0, 0.05)
      onTick(dt)
    },
    key(k) {
      if (!playing || disposed || typeof k !== 'string') return false
      return Boolean(onKey(k.toLowerCase()))
    },
    dispose() {
      if (disposed) return
      disposed = true
      playing = false
      while (cleanups.length) {
        try {
          cleanups.pop()()
        } catch {}
      }
    },
  }
}
