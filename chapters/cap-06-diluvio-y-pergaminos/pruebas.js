// Pruebas táctiles originales del Capítulo 6 — Época VI: El diluvio y los pergaminos (Gran Final).
// Código bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

const { PI, abs, cos, exp, hypot, max, min, round, sin } = Math

const STYLE_ID = 'cap6-pruebas-style'

const DEFAULTS = {
  cap6_diques: {
    titulo: 'Los diques del diluvio',
    intro:
      '«El aguacero llenó los solares hasta las rodillas, pero el río todavía sabe tragarse lo que es suyo. Gira las cuatro compuertas de cedro y devuélvele cauce a la calle mayor.»',
    susurros: [
      'La primera compuerta abre paso y el agua estancada empieza a correr hacia el este.',
      'Dos canales enlazan su corriente; el lodo de la plaza cede un palmo.',
      'Tres compuertas responden en coro y el murmullo del río vuelve a oírse limpio.',
      'Solo falta orientar la última esclusa hacia la desembocadura.',
    ],
  },
  cap6_pergaminos: {
    titulo: 'La cifra de los pergaminos',
    intro:
      '«Cada época dejó una marca distinta en el margen de estos folios: el agua, el hielo, los nombres, el oro y el tren. Gira los tres aros de latón hasta que los símbolos del río lean una sola historia.»',
    susurros: [
      'El aro exterior despierta el eco del agua y el hielo sobre el pergamino.',
      'El aro medio enlaza la vigilia de los nombres con el oro de los talleres.',
      'Solo resta el anillo interior para cerrar el círculo con el tren y el retorno.',
    ],
  },
  cap6_viento: {
    titulo: 'La rosa del viento final',
    intro:
      '«Cuando escampa un diluvio tan largo, el viento llega de golpe y amenaza con llevarse los papeles sin leer. Guíalo con suavidad para posar los cuatro folios sobre el atril sin rasgar un solo borde.»',
    susurros: [
      'El primer folio reposa abierto sobre el cedro sin una sola arruga.',
      'Dos hojas iluminan el atril con la memoria de los primeros años.',
      'El tercer pergamino se posa con mansedumbre bajo la luz del claro.',
      'Un último folio flota en la brisa esperando descender al atril.',
    ],
  },
}

function ensureStyles() {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
#panel[data-view='trial'] > article:has(.cap6-stage) {
  padding: clamp(1rem, 1.85vw, 1.55rem) clamp(1.1rem, 2.2vw, 2rem);
}
#trial:has(.cap6-stage) h2 {
  font-size: clamp(1.38rem, 2.25vw, 1.8rem);
  margin-bottom: 0.32rem;
  line-height: 1.15;
}
#trial:has(.cap6-stage) .voice {
  font-size: 1.02rem;
  line-height: 1.32;
  margin-block: 0.32rem;
}
#trial:has(.cap6-stage) .rule {
  font-size: 0.9rem;
  line-height: 1.28;
  padding-top: 0.48rem;
}
#trial:has(.cap6-stage) .feedback {
  margin-top: 0.42rem;
  font-size: 0.9rem;
  line-height: 1.26;
}
#trial:has(.cap6-stage) .tools {
  margin-top: 0.45rem;
  gap: 0.45rem;
}
#trial .cap6-stage {
  display: grid;
  gap: 0.42rem;
  margin: 0.5rem auto 0;
  width: 100%;
  max-width: 440px;
  min-width: 0;
  box-sizing: border-box;
}
#trial .cap6-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.65rem;
  padding: 0.32rem 0.65rem;
  border-radius: 6px;
  background: linear-gradient(180deg, #f3e4c7, #e4cfa7);
  border: 1px solid #9f7e4a;
  color: #103234;
  font: 600 0.88rem/1.2 var(--ui, system-ui, sans-serif);
  min-width: 0;
}
#trial .cap6-status {
  color: #0e4a52;
  font-weight: 700;
}
#trial .cap6-metric {
  color: #5b3416;
  font-variant-numeric: tabular-nums;
}
#trial .cap6-canvas-frame {
  position: relative;
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #8c6c39;
  background: #0d1f29;
  box-shadow:
    inset 0 0 0 1px #f8d48344,
    0 6px 18px #071e2438;
}
#trial .cap6-canvas {
  display: block;
  width: 100%;
  max-width: 440px;
  height: auto;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}
#trial .cap6-canvas.cap6-steer {
  cursor: crosshair;
}
#trial .cap6-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  min-width: 0;
}
#trial .cap6-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.35rem;
  width: 100%;
  min-width: 0;
}
#trial .cap6-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
  width: 100%;
  min-width: 0;
}
#trial .cap6-dpad {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.32rem;
  justify-content: center;
}
#trial .cap6-stage button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.38rem 0.68rem;
  border-radius: 6px;
  border: 1px solid #9c7940;
  background: linear-gradient(180deg, #163d44, #0d262d);
  color: #fdf2d8;
  font: 600 0.9rem/1.15 var(--ui, system-ui, sans-serif);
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
#trial .cap6-stage button:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #1f535b, #12363f);
  border-color: #f6cf78;
}
#trial .cap6-stage button:focus-visible {
  outline: 3px solid #8a4a1f;
  outline-offset: 2px;
}
#trial .cap6-stage button.cap6-dir {
  width: 44px;
  padding: 0;
  font-size: 1.12rem;
  line-height: 1;
}
#trial .cap6-stage button.cap6-accent {
  background: linear-gradient(180deg, #b57322, #7f4419);
  border-color: #f8d483aa;
  color: #fff8e8;
  flex: 1 1 160px;
}
#trial .cap6-stage button.cap6-accent:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #ca842b, #965220);
  border-color: #ffe6a3;
}
#trial .cap6-stage button.cap6-lit {
  background: linear-gradient(180deg, #1b777c, #0f4c54);
  border-color: #8bf2ec;
  color: #f4ffff;
  box-shadow: 0 0 12px #67e8f966;
}
#trial .cap6-stage button.cap6-gold-lit {
  background: linear-gradient(180deg, #9a6d1f, #694512);
  border-color: #ffe08a;
  color: #fff9e6;
  box-shadow: 0 0 12px #f6cf7866;
}
#trial .cap6-tile-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.08rem;
  min-height: 44px;
  padding: 0.24rem 0.2rem;
  text-align: center;
}
#trial .cap6-tile-btn .t-title {
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1.1;
}
#trial .cap6-tile-btn .t-sub {
  font-size: 0.74rem;
  color: #f8d483;
  font-variant-numeric: tabular-nums;
}
#trial .cap6-tile-btn.cap6-lit .t-sub {
  color: #a8fcff;
}
#trial .cap6-gauge-track {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #14323b;
  border: 1px solid #755b32;
}
#trial .cap6-gauge-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, #43b5bf, #95e8e3 60%, #f5c96b);
  transition: width 0.14s linear;
}
@media (max-width: 380px) {
  #trial .cap6-bar {
    padding: 0.28rem 0.48rem;
    font-size: 0.8rem;
  }
  #trial .cap6-stage button {
    padding: 0.36rem 0.42rem;
    font-size: 0.82rem;
  }
  #trial .cap6-grid-4 {
    gap: 0.24rem;
  }
  #trial .cap6-grid-3 {
    gap: 0.28rem;
  }
  #trial .cap6-tile-btn .t-title {
    font-size: 0.72rem;
  }
  #trial .cap6-tile-btn .t-sub {
    font-size: 0.68rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  #trial .cap6-stage button,
  #trial .cap6-gauge-fill {
    transition: none;
  }
}
`
  document.head.append(style)
}

function clamp(v, lo, hi) {
  return max(lo, min(hi, v))
}

function shortestAngleDiff(a, b) {
  let d = (b - a) % (PI * 2)
  if (d > PI) d -= PI * 2
  if (d < -PI) d += PI * 2
  return d
}

function canvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return { x: canvas.width * 0.5, y: canvas.height * 0.5 }
  return {
    x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
  }
}

export function runCap6Trial({
  id = 'cap6_diques',
  area,
  entry = null,
  art = null,
  tone = null,
  sfx = null,
  won = null,
}) {
  ensureStyles()
  const trialId =
    id === 'cap6_pergaminos' || id === 'cap6_viento' ? id : 'cap6_diques'
  const meta = { ...DEFAULTS[trialId], ...(entry || {}) }

  const safeTone = (freq, dur = 0.28, delay = 0) => {
    try {
      tone?.(freq, dur, delay)
    } catch {}
  }
  const safeClick = () => {
    try {
      sfx?.uiClick?.()
    } catch {}
  }
  const safeChime = (freq) => {
    if (sfx?.bellChime) {
      try {
        sfx.bellChime(freq, 0.085, 0)
        return
      } catch {}
    }
    safeTone(freq, 0.28, 0)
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
    '</p><div class="rule"></div><div class="cap6-stage" data-cap6-trial="' +
    trialId +
    '"></div><div class="feedback" aria-live="polite"></div><div class="tools"></div>'

  const q = (sel) => area.querySelector(sel)
  const stage = q('.cap6-stage')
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
      safeTone(440, 0.5, 0)
      safeTone(554.37, 0.52, 0.1)
      safeTone(659.25, 0.65, 0.2)
      safeTone(880, 0.8, 0.3)
    }
    try {
      won?.()
    } catch {}
  }

  let onTick = () => {}
  let onKey = () => false

  // =========================================================================
  // PRUEBA 1 · cap6_diques — Compuertas de drenaje del diluvio (440x216)
  // =========================================================================
  if (trialId === 'cap6_diques') {
    setRule(
      'Pulsa sobre cada compuerta (o teclas 1–4) para girarla 90° y encauzar el agua estancada hasta la desembocadura del río.',
    )

    const W = 440
    const H = 216
    const GATES = [
      { id: 0, roman: 'I', label: 'Comp. I', x: 118, y: 74, kind: 'straight', init: 1, target: 0 },
      { id: 1, roman: 'II', label: 'Comp. II', x: 208, y: 74, kind: 'elbowWS', init: 2, target: 0 },
      { id: 2, roman: 'III', label: 'Comp. III', x: 208, y: 148, kind: 'elbowNE', init: 3, target: 0 },
      { id: 3, roman: 'IV', label: 'Comp. IV', x: 300, y: 148, kind: 'straight', init: 1, target: 0 },
    ]

    let steps = GATES.map((g) => g.init)
    let visualAngles = steps.map((s) => (s * PI) / 2)
    const splashes = []
    const rainDrops = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 53 + 17) % (W + 40)) - 20,
      y: (i * 29) % H,
      len: 9 + (i % 4) * 3.5,
      spd: 185 + (i % 5) * 30,
    }))

    stage.innerHTML =
      '<div class="cap6-bar"><span class="cap6-status" data-status>0 / 4 compuertas</span><span class="cap6-metric" data-level>Crecida: 100% · Cauce 0%</span></div>' +
      '<div class="cap6-canvas-frame"><canvas class="cap6-canvas" width="440" height="216" role="img" aria-label="Plano inundado de la aldea con cuatro compuertas giratorias de madera que conducen el agua hacia la desembocadura del río."></canvas></div>' +
      '<div class="cap6-gauge-track" aria-hidden="true"><div class="cap6-gauge-fill" data-drain-fill></div></div>' +
      '<div class="cap6-grid-4" role="group" aria-label="Girar compuertas">' +
      GATES.map(
        (g, i) =>
          '<button type="button" class="cap6-tile-btn" data-sluice="' +
          i +
          '" aria-label="Girar Compuerta ' +
          g.roman +
          '"><span class="t-title">' +
          g.label +
          '</span><span class="t-sub" data-deg="' +
          i +
          '">90°</span></button>',
      ).join('') +
      '</div>' +
      '<div class="cap6-controls">' +
      '<button type="button" class="cap6-accent" data-action="route-sluice">Encauzar compuerta</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const levelEl = stage.querySelector('[data-level]')
    const drainFillEl = stage.querySelector('[data-drain-fill]')
    const gateBtns = Array.from(stage.querySelectorAll('[data-sluice]'))

    function isGateAligned(idx) {
      const g = GATES[idx]
      if (g.kind === 'straight') return steps[idx] % 2 === g.target % 2
      return steps[idx] % 4 === g.target
    }

    function connectedFlowCount() {
      let c = 0
      for (let i = 0; i < GATES.length; i++) {
        if (isGateAligned(i)) c++
        else break
      }
      return c
    }

    function totalAlignedCount() {
      return GATES.reduce((acc, _, i) => acc + (isGateAligned(i) ? 1 : 0), 0)
    }

    function spawnSplash(x, y, count = 12, color = '#9ef3f2') {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count + (i % 3) * 0.2
        const sp = 26 + ((i * 23) % 52)
        splashes.push({
          x,
          y,
          vx: cos(a) * sp,
          vy: sin(a) * sp - 8,
          life: 0.42 + (i % 3) * 0.1,
          maxLife: 0.62,
          color,
        })
      }
    }

    function updateHud() {
      const aligned = totalAlignedCount()
      const flow = connectedFlowCount()
      const floodLevel = round(clamp(100 - aligned * 25, 0, 100))
      const drainPct = round((flow / 4) * 100)
      statusEl.textContent = aligned + ' / 4 compuertas'
      levelEl.textContent = 'Crecida: ' + floodLevel + '% · Cauce ' + drainPct + '%'
      drainFillEl.style.width = drainPct + '%'

      gateBtns.forEach((btn, i) => {
        const ok = isGateAligned(i)
        btn.classList.toggle('cap6-lit', ok)
        const sub = btn.querySelector('[data-deg]')
        if (sub) sub.textContent = ok ? 'Abierta' : steps[i] * 90 + '°'
      })
    }

    function checkSolved() {
      if (totalAlignedCount() === GATES.length) {
        updateHud()
        drawDiques()
        hint('Las cuatro compuertas encauzan el diluvio limpio hacia el río. La plaza respira de nuevo.')
        finish()
      }
    }

    function rotateGate(idx, forceTarget = false) {
      if (!playing || disposed || idx < 0 || idx >= GATES.length) return
      const wasAligned = isGateAligned(idx)
      steps[idx] = forceTarget ? GATES[idx].target : (steps[idx] + 1) % 4
      const nowAligned = isGateAligned(idx)
      const g = GATES[idx]
      if (nowAligned) {
        safeChime(440 + idx * 92)
        spawnSplash(g.x, g.y, 14, '#a5f8f5')
        const alignedCount = totalAlignedCount()
        const whisper = meta.susurros?.[alignedCount - 1]
        hint(
          'Compuerta ' +
            g.roman +
            ' alineada (' +
            alignedCount +
            ' / 4)' +
            (whisper ? ' · ' + whisper : ''),
        )
      } else {
        safeTone(215 + idx * 24, 0.14, 0)
        spawnSplash(g.x, g.y, 6, '#d9c29b')
        hint(
          wasAligned
            ? 'Compuerta ' + g.roman + ' cerrada · gírala de nuevo hacia la muesca dorada.'
            : 'Compuerta ' + g.roman + ' girada a ' + steps[idx] * 90 + '°.',
        )
      }
      updateHud()
      drawDiques()
      checkSolved()
    }

    function routeNextSluice() {
      if (!playing || disposed) return
      const idx = GATES.findIndex((_, i) => !isGateAligned(i))
      if (idx === -1) {
        checkSolved()
        return
      }
      rotateGate(idx, true)
    }

    function drawChannelPaths(g, activeFlow) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#5a3a21'
      ctx.lineWidth = 20
      ctx.beginPath()
      if (g.kind === 'straight') {
        ctx.moveTo(-25, 0)
        ctx.lineTo(25, 0)
      } else if (g.kind === 'elbowWS') {
        ctx.moveTo(-25, 0)
        ctx.quadraticCurveTo(0, 0, 0, 25)
      } else {
        ctx.moveTo(0, -25)
        ctx.quadraticCurveTo(0, 0, 25, 0)
      }
      ctx.stroke()

      ctx.strokeStyle = activeFlow ? '#1c8691' : '#1b3842'
      ctx.lineWidth = 12
      ctx.stroke()

      if (activeFlow) {
        ctx.strokeStyle = '#9cf5f2'
        ctx.lineWidth = 2.8
        ctx.setLineDash([6, 8])
        ctx.lineDashOffset = -elapsed * 54
        ctx.stroke()
        ctx.setLineDash([])
      }

      ctx.strokeStyle = '#c89e5a'
      ctx.lineWidth = 1.4
      ctx.strokeRect(-6, -6, 12, 12)
    }

    function drawDiques() {
      const alignedCount = totalAlignedCount()
      const flowCount = connectedFlowCount()

      const bg = ctx.createLinearGradient(0, 0, W, H)
      bg.addColorStop(0, '#122631')
      bg.addColorStop(0.55, '#19323e')
      bg.addColorStop(1, '#0e2836')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.strokeStyle = 'rgba(154, 210, 218, 0.1)'
      ctx.lineWidth = 1
      for (let gx = 44; gx < W; gx += 44) {
        ctx.beginPath()
        ctx.moveTo(gx, 0)
        ctx.lineTo(gx, H)
        ctx.stroke()
      }
      for (let gy = 36; gy < H; gy += 36) {
        ctx.beginPath()
        ctx.moveTo(0, gy)
        ctx.lineTo(W, gy)
        ctx.stroke()
      }

      // Left village standing flood basin
      const floodAlpha = clamp(0.75 - alignedCount * 0.12, 0.25, 0.78)
      const basinGrad = ctx.createLinearGradient(0, 0, 74, 0)
      basinGrad.addColorStop(0, 'rgba(30, 126, 138,' + floodAlpha.toFixed(2) + ')')
      basinGrad.addColorStop(1, 'rgba(20, 72, 86, 0.35)')
      ctx.fillStyle = basinGrad
      ctx.fillRect(0, 22, 70, H - 40)
      ctx.strokeStyle = '#79c9cf'
      ctx.lineWidth = 2
      ctx.strokeRect(4, 24, 64, H - 44)

      for (const hy of [44, 108, 164]) {
        ctx.fillStyle = '#5c3c28'
        ctx.fillRect(14, hy, 36, 18)
        ctx.fillStyle = '#8b5734'
        ctx.beginPath()
        ctx.moveTo(10, hy + 2)
        ctx.lineTo(32, hy - 10)
        ctx.lineTo(54, hy + 2)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = '#e7f6f7'
      ctx.font = '700 10px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('ALDEA', 36, 15)

      // Right river mouth estuary
      const riverGrad = ctx.createLinearGradient(360, 0, W, 0)
      riverGrad.addColorStop(0, '#135c6b')
      riverGrad.addColorStop(1, '#2ca8b3')
      ctx.fillStyle = riverGrad
      ctx.fillRect(364, 22, W - 364, H - 40)
      ctx.strokeStyle = flowCount === 4 ? '#ffe082' : '#71c6ce'
      ctx.lineWidth = 2
      ctx.strokeRect(366, 24, W - 372, H - 44)

      ctx.strokeStyle = 'rgba(202, 250, 248, 0.48)'
      ctx.lineWidth = 1.5
      for (let i = 0; i < 5; i++) {
        const ry = 40 + i * 34
        const rx = 380 + ((elapsed * 26 + i * 19) % 36)
        ctx.beginPath()
        ctx.moveTo(rx, ry)
        ctx.quadraticCurveTo(rx + 10, ry - 4, rx + 20, ry)
        ctx.stroke()
      }
      ctx.fillStyle = '#fff1cc'
      ctx.fillText('RÍO', 402, 15)

      const segs = [
        { x1: 68, y1: 74, x2: 118, y2: 74, lit: true },
        { x1: 118, y1: 74, x2: 208, y2: 74, lit: flowCount >= 1 },
        { x1: 208, y1: 74, x2: 208, y2: 148, lit: flowCount >= 2 },
        { x1: 208, y1: 148, x2: 300, y2: 148, lit: flowCount >= 3 },
        { x1: 300, y1: 148, x2: 368, y2: 148, lit: flowCount >= 4 },
      ]

      for (const s of segs) {
        ctx.strokeStyle = '#3b291a'
        ctx.lineWidth = 20
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(s.x1, s.y1)
        ctx.lineTo(s.x2, s.y2)
        ctx.stroke()

        ctx.strokeStyle = s.lit ? '#1c8691' : '#172f38'
        ctx.lineWidth = 12
        ctx.stroke()

        if (s.lit) {
          ctx.strokeStyle = '#a4faf5'
          ctx.lineWidth = 2.6
          ctx.setLineDash([7, 9])
          ctx.lineDashOffset = -elapsed * 60
          ctx.stroke()
          ctx.setLineDash([])
        }
      }

      GATES.forEach((g, i) => {
        const ok = isGateAligned(i)
        const flowing = i < flowCount
        ctx.save()
        ctx.translate(g.x, g.y)

        ctx.fillStyle = ok ? '#15464f' : '#1b2c36'
        ctx.beginPath()
        ctx.arc(0, 0, 27, 0, PI * 2)
        ctx.fill()
        ctx.strokeStyle = ok ? '#7ef4ee' : '#b88c48'
        ctx.lineWidth = ok ? 2.6 : 2
        ctx.stroke()

        ctx.fillStyle = ok ? '#ffe082' : '#d6a44e'
        ctx.beginPath()
        ctx.moveTo(0, -32)
        ctx.lineTo(-4.5, -26)
        ctx.lineTo(4.5, -26)
        ctx.closePath()
        ctx.fill()

        ctx.save()
        ctx.rotate(visualAngles[i])
        drawChannelPaths(g, flowing || ok)
        ctx.fillStyle = ok ? '#ffe082' : '#e08952'
        ctx.beginPath()
        ctx.arc(0, -21, 3.2, 0, PI * 2)
        ctx.fill()
        ctx.restore()

        ctx.fillStyle = '#0c1f27'
        ctx.beginPath()
        ctx.arc(0, 0, 9.5, 0, PI * 2)
        ctx.fill()
        ctx.strokeStyle = ok ? '#ffe082' : '#b88c48'
        ctx.lineWidth = 1.3
        ctx.stroke()
        ctx.fillStyle = ok ? '#fff5cf' : '#e6d3ad'
        ctx.font = '700 9.5px "Source Sans 3", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(g.roman, 0, 0.5)

        ctx.restore()
      })

      const rainOpacity = clamp(0.42 - alignedCount * 0.08, 0.12, 0.42)
      ctx.strokeStyle = 'rgba(200, 238, 245,' + rainOpacity.toFixed(2) + ')'
      ctx.lineWidth = 1.1
      for (const rd of rainDrops) {
        ctx.beginPath()
        ctx.moveTo(rd.x, rd.y)
        ctx.lineTo(rd.x - rd.len * 0.34, rd.y + rd.len)
        ctx.stroke()
      }

      for (const sp of splashes) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = sp.color
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.3 * a + 0.7, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    gateBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => rotateGate(i, false))
    })
    stage.querySelector('[data-action="route-sluice"]').addEventListener('click', routeNextSluice)

    const onCanvasDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      for (let i = 0; i < GATES.length; i++) {
        if (hypot(pt.x - GATES[i].x, pt.y - GATES[i].y) <= 32) {
          rotateGate(i, false)
          return
        }
      }
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Pista de cauces', () => {
      const idx = GATES.findIndex((_, i) => !isGateAligned(i))
      if (idx === -1) {
        hint('Todas las compuertas están alineadas hacia la desembocadura.')
        return
      }
      hint(
        'Gira la Compuerta ' +
          GATES[idx].roman +
          ' hasta que su perno dorado coincida con la muesca superior del aro.',
      )
    })

    addTool('Reiniciar compuertas', () => {
      steps = GATES.map((g) => g.init)
      visualAngles = steps.map((s) => (s * PI) / 2)
      splashes.length = 0
      updateHud()
      hint('Las compuertas vuelven a su posición inundada.')
      drawDiques()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3' || k === '4') {
        rotateGate(Number(k) - 1, false)
        return true
      }
      if (k === ' ' || k === 'enter') {
        routeNextSluice()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      for (let i = 0; i < GATES.length; i++) {
        const targetAng = (steps[i] * PI) / 2
        visualAngles[i] += shortestAngleDiff(visualAngles[i], targetAng) * min(1, sdt * 16)
      }
      for (const rd of rainDrops) {
        rd.x -= rd.spd * 0.34 * sdt
        rd.y += rd.spd * sdt
        if (rd.y > H + 12 || rd.x < -24) {
          rd.y = -12
          rd.x = (rd.x + W + 64) % (W + 40)
        }
      }
      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          splashes.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
        sp.vy += 38 * sdt
      }
      drawDiques()
    }

    updateHud()
    hint('Gira las cuatro compuertas de madera hasta abrir el cauce continuo hacia el río.')
    drawDiques()
  }

  // =========================================================================
  // PRUEBA 2 · cap6_pergaminos — Cifrado concéntrico de pergaminos (440x216)
  // =========================================================================
  if (trialId === 'cap6_pergaminos') {
    setRule(
      'Pulsa sobre los tres aros de latón (o teclas 1–3) para emparejar los signos del río con los ecos de las cinco épocas: agua, hielo, nombres, oro y tren.',
    )

    const W = 440
    const H = 216
    const CX = 220
    const CY = 112
    const EPOCHS = [
      { key: 'agua', roman: 'I', label: 'Agua', color: '#63d2d8' },
      { key: 'hielo', roman: 'II', label: 'Hielo', color: '#8ef3fa' },
      { key: 'nombres', roman: 'III', label: 'Nombres', color: '#f7d98b' },
      { key: 'oro', roman: 'IV', label: 'Oro', color: '#f2ae4b' },
      { key: 'tren', roman: 'V', label: 'Tren', color: '#e9c84b' },
    ]
    const RINGS = [
      { id: 0, roman: 'I', name: 'Aro Exterior', radius: 78, band: 17, init: 1, target: 0, pairLabel: 'Agua · Hielo' },
      { id: 1, roman: 'II', name: 'Aro Medio', radius: 56, band: 17, init: 3, target: 2, pairLabel: 'Nombres · Oro' },
      { id: 2, roman: 'III', name: 'Aro Interior', radius: 34, band: 16, init: 2, target: 4, pairLabel: 'Tren · Retorno' },
    ]

    let stops = RINGS.map((r) => r.init)
    let visualAngles = stops.map((s) => (s * PI * 2) / 5)
    const motes = []

    stage.innerHTML =
      '<div class="cap6-bar"><span class="cap6-status" data-status>0 / 3 aros cifrados</span><span class="cap6-metric" data-echo>Ecos I–V</span></div>' +
      '<div class="cap6-canvas-frame"><canvas class="cap6-canvas" width="440" height="216" role="img" aria-label="Tres aros concéntricos de latón sobre pergamino iluminado que emparejan glifos del río con las cinco épocas anteriores."></canvas></div>' +
      '<div class="cap6-grid-3" role="group" aria-label="Girar aros de latón">' +
      RINGS.map(
        (r, i) =>
          '<button type="button" class="cap6-tile-btn" data-ring="' +
          i +
          '" aria-label="Girar ' +
          r.name +
          '"><span class="t-title">Aro ' +
          r.roman +
          '</span><span class="t-sub" data-glyph="' +
          i +
          '">' +
          EPOCHS[r.init].label +
          '</span></button>',
      ).join('') +
      '</div>' +
      '<div class="cap6-controls">' +
      '<button type="button" class="cap6-accent" data-action="decipher-ring">Descifrar siguiente aro</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const echoEl = stage.querySelector('[data-echo]')
    const ringBtns = Array.from(stage.querySelectorAll('[data-ring]'))

    const isRingAligned = (i) => stops[i] % 5 === RINGS[i].target
    const alignedCount = () => RINGS.reduce((acc, _, i) => acc + (isRingAligned(i) ? 1 : 0), 0)

    function spawnGoldMotes(radius, count = 14) {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count + elapsed
        motes.push({
          x: CX + cos(a) * radius,
          y: CY + sin(a) * radius,
          vx: cos(a) * (16 + (i % 4) * 8),
          vy: sin(a) * (16 + (i % 4) * 8),
          life: 0.5 + (i % 3) * 0.12,
          maxLife: 0.74,
        })
      }
    }

    function updateHud() {
      const done = alignedCount()
      statusEl.textContent = done + ' / 3 aros cifrados'
      echoEl.textContent =
        done === 3
          ? 'Ecos I–V reunidos'
          : done === 2
            ? '4 / 5 ecos activos'
            : done === 1
              ? '2 / 5 ecos activos'
              : 'Ecos I–V en espera'
      ringBtns.forEach((btn, i) => {
        const ok = isRingAligned(i)
        btn.classList.toggle('cap6-gold-lit', ok)
        const gEl = btn.querySelector('[data-glyph]')
        if (gEl) gEl.textContent = ok ? '✓ ' + EPOCHS[RINGS[i].target].label : EPOCHS[stops[i]].label
      })
    }

    function checkSolved() {
      if (alignedCount() === 3) {
        updateHud()
        drawPergaminos()
        hint('Los tres aros coinciden: agua, hielo, nombres, oro y tren resuenan en un solo pergamino.')
        finish()
      }
    }

    function rotateRing(idx, forceTarget = false) {
      if (!playing || disposed || idx < 0 || idx >= RINGS.length) return
      stops[idx] = forceTarget ? RINGS[idx].target : (stops[idx] + 1) % 5
      const r = RINGS[idx]
      const ok = isRingAligned(idx)
      if (ok) {
        safeChime(523.25 + idx * 110)
        spawnGoldMotes(r.radius, 16)
        const whisper = meta.susurros?.[alignedCount() - 1]
        hint(r.name + ' descifrado (' + r.pairLabel + ')' + (whisper ? ' · ' + whisper : ''))
      } else {
        safeTone(270 + idx * 38, 0.14, 0)
        spawnGoldMotes(r.radius, 6)
        hint(r.name + ' apunta a «' + EPOCHS[stops[idx]].label + '». Busca la muesca dorada.')
      }
      updateHud()
      drawPergaminos()
      checkSolved()
    }

    function decipherNextRing() {
      if (!playing || disposed) return
      const idx = RINGS.findIndex((_, i) => !isRingAligned(i))
      if (idx === -1) {
        checkSolved()
        return
      }
      rotateRing(idx, true)
    }

    function drawGlyph(key, x, y, color) {
      ctx.save()
      ctx.translate(x, y)
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = 1.5
      if (key === 'agua') {
        ctx.beginPath()
        ctx.moveTo(-5, 1)
        ctx.quadraticCurveTo(-2.5, -3.5, 0, 1)
        ctx.quadraticCurveTo(2.5, 4.5, 5, 1)
        ctx.stroke()
      } else if (key === 'hielo') {
        ctx.beginPath()
        ctx.moveTo(0, -5)
        ctx.lineTo(4.5, 0)
        ctx.lineTo(0, 5)
        ctx.lineTo(-4.5, 0)
        ctx.closePath()
        ctx.stroke()
      } else if (key === 'nombres') {
        ctx.beginPath()
        ctx.moveTo(-4.5, 4.5)
        ctx.quadraticCurveTo(0, -4.5, 4.5, -4.5)
        ctx.lineTo(1.8, 1.8)
        ctx.closePath()
        ctx.stroke()
      } else if (key === 'oro') {
        ctx.beginPath()
        ctx.ellipse(-1, 0, 4.5, 2.6, 0, 0, PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(3.5, 0)
        ctx.lineTo(6, -2.5)
        ctx.lineTo(6, 2.5)
        ctx.closePath()
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, 4.4, 0, PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-4.4, 0)
        ctx.lineTo(4.4, 0)
        ctx.moveTo(0, -4.4)
        ctx.lineTo(0, 4.4)
        ctx.stroke()
      }
      ctx.restore()
    }

    function drawPergaminos() {
      const done = alignedCount()

      const bg = ctx.createRadialGradient(CX, CY, 16, CX, CY, 240)
      bg.addColorStop(0, '#2a2217')
      bg.addColorStop(0.55, '#1b1714')
      bg.addColorStop(1, '#0e141b')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.strokeStyle = 'rgba(235, 194, 114, 0.35)'
      ctx.lineWidth = 2
      ctx.strokeRect(8, 8, W - 16, H - 16)

      const badgeCoords = [
        { x: 52, y: 42, ep: EPOCHS[0], lit: isRingAligned(0) },
        { x: 52, y: 110, ep: EPOCHS[1], lit: isRingAligned(0) },
        { x: 52, y: 178, ep: EPOCHS[2], lit: isRingAligned(1) },
        { x: 388, y: 72, ep: EPOCHS[3], lit: isRingAligned(1) },
        { x: 388, y: 152, ep: EPOCHS[4], lit: isRingAligned(2) },
      ]

      for (const b of badgeCoords) {
        ctx.strokeStyle = b.lit ? 'rgba(255, 214, 112, 0.72)' : 'rgba(180, 152, 104, 0.18)'
        ctx.lineWidth = b.lit ? 2 : 1
        ctx.beginPath()
        ctx.moveTo(b.x, b.y)
        ctx.lineTo(CX, CY)
        ctx.stroke()

        ctx.fillStyle = b.lit ? '#2e2412' : '#161b22'
        ctx.beginPath()
        ctx.arc(b.x, b.y, 19.5, 0, PI * 2)
        ctx.fill()
        ctx.strokeStyle = b.lit ? b.ep.color : '#6c5a3e'
        ctx.lineWidth = b.lit ? 2.1 : 1.2
        ctx.stroke()

        drawGlyph(b.ep.key, b.x, b.y - 3.5, b.lit ? b.ep.color : '#a6967c')
        ctx.fillStyle = b.lit ? '#fff4d4' : '#a89c86'
        ctx.font = '700 8px "Source Sans 3", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(b.ep.roman + ' · ' + b.ep.label, b.x, b.y + 10)
      }

      // Vertical golden reading needle
      ctx.strokeStyle = done === 3 ? '#ffe58f' : 'rgba(246, 207, 120, 0.72)'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(CX, CY - 97)
      ctx.lineTo(CX, CY - 14)
      ctx.stroke()

      ctx.fillStyle = '#ffe082'
      ctx.beginPath()
      ctx.moveTo(CX, CY - 89)
      ctx.lineTo(CX - 6, CY - 99)
      ctx.lineTo(CX + 6, CY - 99)
      ctx.closePath()
      ctx.fill()

      RINGS.forEach((r, idx) => {
        const ok = isRingAligned(idx)
        const ang = visualAngles[idx]
        const targetAng = (r.target * PI * 2) / 5

        ctx.save()
        ctx.translate(CX, CY)

        ctx.fillStyle = ok ? '#3b2b14' : idx === 1 ? '#222830' : '#1b2229'
        ctx.beginPath()
        ctx.arc(0, 0, r.radius + r.band * 0.5, 0, PI * 2)
        ctx.fill()

        ctx.strokeStyle = ok ? '#ffe082' : '#b89252'
        ctx.lineWidth = ok ? 2.4 : 1.7
        ctx.stroke()

        ctx.strokeStyle = 'rgba(248, 212, 131, 0.35)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(0, 0, r.radius - r.band * 0.5, 0, PI * 2)
        ctx.stroke()

        for (let s = 0; s < 5; s++) {
          const slotAngle = -PI / 2 + (s * PI * 2) / 5 - ang
          const gx = cos(slotAngle) * r.radius
          const gy = sin(slotAngle) * r.radius
          const isTargetStop = s === r.target
          const ep = EPOCHS[s]

          if (isTargetStop) {
            ctx.fillStyle = ok ? 'rgba(255, 224, 130, 0.32)' : 'rgba(240, 184, 82, 0.16)'
            ctx.beginPath()
            ctx.arc(gx, gy, 9, 0, PI * 2)
            ctx.fill()
            ctx.strokeStyle = ok ? '#ffe58f' : '#d6a44e'
            ctx.lineWidth = 1.3
            ctx.stroke()
          }
          drawGlyph(ep.key, gx, gy, isTargetStop && ok ? '#fff2be' : ep.color)
        }

        if (ok && abs(shortestAngleDiff(ang, targetAng)) < 0.2) {
          ctx.strokeStyle = 'rgba(139, 242, 236, 0.55)'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(0, 0, r.radius + r.band * 0.5 - 2.5, 0, PI * 2)
          ctx.stroke()
        }

        ctx.restore()
      })

      ctx.save()
      ctx.translate(CX, CY)
      const sealGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 20)
      sealGrad.addColorStop(0, done === 3 ? '#fff3bf' : '#7ae8e8')
      sealGrad.addColorStop(1, done === 3 ? '#b57b1f' : '#124652')
      ctx.fillStyle = sealGrad
      ctx.beginPath()
      ctx.arc(0, 0, 19, 0, PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ffe082'
      ctx.lineWidth = 1.8
      ctx.stroke()

      ctx.fillStyle = '#0c1c24'
      ctx.font = '700 10.5px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(done + '/3', 0, 0.5)
      ctx.restore()

      for (const m of motes) {
        const a = clamp(m.life / m.maxLife, 0, 1)
        ctx.fillStyle = '#ffe28c'
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(m.x, m.y, 2.2 * a + 0.6, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    ringBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => rotateRing(idx, false))
    })
    stage.querySelector('[data-action="decipher-ring"]').addEventListener('click', decipherNextRing)

    const onCanvasDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      const dist = hypot(pt.x - CX, pt.y - CY)
      if (dist >= 22 && dist <= 45) rotateRing(2, false)
      else if (dist > 45 && dist <= 67) rotateRing(1, false)
      else if (dist > 67 && dist <= 94) rotateRing(0, false)
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Pista de glifos', () => {
      const idx = RINGS.findIndex((_, i) => !isRingAligned(i))
      if (idx === -1) {
        hint('Los tres aros están alineados con los cinco ecos.')
        return
      }
      const r = RINGS[idx]
      hint(
        'Lleva el glifo «' +
          EPOCHS[r.target].label +
          '» del ' +
          r.name +
          ' bajo la aguja dorada superior (' +
          r.pairLabel +
          ').',
      )
    })

    addTool('Reiniciar aros', () => {
      stops = RINGS.map((r) => r.init)
      visualAngles = stops.map((s) => (s * PI * 2) / 5)
      motes.length = 0
      updateHud()
      hint('Los tres aros vuelven a su posición inicial.')
      drawPergaminos()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3') {
        rotateRing(Number(k) - 1, false)
        return true
      }
      if (k === ' ' || k === 'enter') {
        decipherNextRing()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      for (let i = 0; i < RINGS.length; i++) {
        const targetAng = (stops[i] * PI * 2) / 5
        visualAngles[i] += shortestAngleDiff(visualAngles[i], targetAng) * min(1, sdt * 15)
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i]
        m.life -= sdt
        if (m.life <= 0) {
          motes.splice(i, 1)
          continue
        }
        m.x += m.vx * sdt
        m.y += m.vy * sdt
      }
      drawPergaminos()
    }

    updateHud()
    hint('Gira los tres aros concéntricos para alinear los glifos del río con los ecos de las épocas I–V.')
    drawPergaminos()
  }

  // =========================================================================
  // PRUEBA 3 · cap6_viento — Brújula del viento final (440x216)
  // =========================================================================
  if (trialId === 'cap6_viento') {
    setRule(
      'Guía el remolino dorado con el puntero, WASD o las flechas (o pulsa «Asentar folio») para llevar con suavidad los cuatro pergaminos al atril central.',
    )

    const W = 440
    const H = 216
    const LECTERN_X = 220
    const LECTERN_Y = 110
    const SETTLE_R = 32

    const makePages = () => [
      { id: 0, title: 'Folio I · El río', x: 76, y: 48, vx: 0, vy: 0, rot: -0.22, flutter: 0, settled: false },
      { id: 1, title: 'Folio II · El hielo', x: 364, y: 50, vx: 0, vy: 0, rot: 0.18, flutter: 0, settled: false },
      { id: 2, title: 'Folio III · El oro y el tren', x: 82, y: 170, vx: 0, vy: 0, rot: 0.14, flutter: 0, settled: false },
      { id: 3, title: 'Folio IV · El círculo', x: 358, y: 168, vx: 0, vy: 0, rot: -0.16, flutter: 0, settled: false },
    ]

    let pages = makePages()
    let settledCount = 0
    let vx = 148
    let vy = 82
    let prevVx = vx
    let prevVy = vy
    let vortexSpeed = 0
    let dragging = false
    let assistPage = null
    const held = { u: false, d: false, l: false, r: false }
    const goldSparks = []

    stage.innerHTML =
      '<div class="cap6-bar"><span class="cap6-status" data-status>0 / 4 folios asentados</span><span class="cap6-metric" data-wind>Brisa serena</span></div>' +
      '<div class="cap6-canvas-frame"><canvas class="cap6-canvas cap6-steer" width="440" height="216" role="img" aria-label="Brújula del viento final con un remolino dorado y cuatro folios flotantes alrededor de un atril central de lectura."></canvas></div>' +
      '<div class="cap6-controls">' +
      '<div class="cap6-dpad" role="group" aria-label="Dirigir remolino">' +
      '<button type="button" class="cap6-dir" data-move="l" aria-label="Mover viento a la izquierda">←</button>' +
      '<button type="button" class="cap6-dir" data-move="u" aria-label="Mover viento hacia arriba">↑</button>' +
      '<button type="button" class="cap6-dir" data-move="d" aria-label="Mover viento hacia abajo">↓</button>' +
      '<button type="button" class="cap6-dir" data-move="r" aria-label="Mover viento a la derecha">→</button>' +
      '</div>' +
      '<button type="button" class="cap6-accent" data-action="settle-page">Asentar folio en el atril</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const windEl = stage.querySelector('[data-wind]')

    function spawnWindSparks(x, y, count = 14, color = '#ffe082') {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count + elapsed
        const sp = 22 + ((i * 19) % 44)
        goldSparks.push({
          x,
          y,
          vx: cos(a) * sp,
          vy: sin(a) * sp,
          life: 0.44 + (i % 3) * 0.1,
          maxLife: 0.68,
          color,
        })
      }
    }

    function updateHud() {
      statusEl.textContent = settledCount + ' / 4 folios asentados'
      if (assistPage && !assistPage.settled) {
        windEl.textContent = 'Corriente guía'
      } else if (vortexSpeed > 520) {
        windEl.textContent = 'Ráfaga fuerte'
      } else {
        windEl.textContent = 'Brisa serena'
      }
    }

    function settlePageObj(pg) {
      if (!pg || pg.settled) return
      pg.settled = true
      pg.vx = 0
      pg.vy = 0
      pg.x = LECTERN_X + (settledCount % 2 === 0 ? -7 : 7)
      pg.y = LECTERN_Y + (settledCount < 2 ? -4 : 4)
      pg.rot = (settledCount - 1.5) * 0.04
      settledCount++
      if (assistPage === pg) assistPage = null
      safeChime(523.25 + settledCount * 88)
      spawnWindSparks(LECTERN_X, LECTERN_Y, 16, '#ffe696')
      const whisper = meta.susurros?.[settledCount - 1]
      hint(pg.title + ' asentado (' + settledCount + ' / 4)' + (whisper ? ' · ' + whisper : ''))
      updateHud()
      if (settledCount === 4) {
        drawViento()
        finish()
      }
    }

    function guideNextPage() {
      if (!playing || disposed) return
      const next = pages.find((p) => !p.settled)
      if (!next) return
      assistPage = next
      safeTone(392, 0.2, 0)
      hint('El remolino dorado envuelve suavemente el ' + next.title + ' hacia el atril.')
      updateHud()
    }

    function stepViento(dt) {
      const sdt = clamp(dt, 0.001, 0.05)

      const kx = (held.r ? 1 : 0) - (held.l ? 1 : 0)
      const ky = (held.d ? 1 : 0) - (held.u ? 1 : 0)
      if (kx || ky) {
        assistPage = null
        const len = hypot(kx, ky) || 1
        vx = clamp(vx + (kx / len) * 205 * sdt, 24, W - 24)
        vy = clamp(vy + (ky / len) * 205 * sdt, 22, H - 22)
      }

      if (assistPage) {
        if (assistPage.settled) {
          assistPage = null
        } else {
          const dxL = LECTERN_X - assistPage.x
          const dyL = LECTERN_Y - assistPage.y
          const dL = hypot(dxL, dyL) || 1
          const targetX = clamp(assistPage.x + (dxL / dL) * min(20, dL), 24, W - 24)
          const targetY = clamp(assistPage.y + (dyL / dL) * min(20, dL), 22, H - 22)
          vx += (targetX - vx) * min(1, sdt * 16)
          vy += (targetY - vy) * min(1, sdt * 16)
          assistPage.vx += (dxL / dL) * 440 * sdt
          assistPage.vy += (dyL / dL) * 440 * sdt
        }
      }

      vortexSpeed = hypot(vx - prevVx, vy - prevVy) / sdt
      prevVx = vx
      prevVy = vy

      const damp = exp(-3.4 * sdt)

      for (let i = 0; i < pages.length; i++) {
        const pg = pages[i]
        if (pg.settled) continue

        pg.vx += cos(elapsed * 1.1 + i * 1.7) * 12 * sdt
        pg.vy += sin(elapsed * 0.9 + i * 2.1) * 10 * sdt

        const dx = vx - pg.x
        const dy = vy - pg.y
        const d = hypot(dx, dy) || 1
        if (d < 114) {
          const tooRough = !assistPage && vortexSpeed > 660 && d < 34
          if (tooRough) {
            pg.flutter = min(1, pg.flutter + sdt * 4.5)
            pg.vx -= (dx / d) * 130 * sdt
            pg.vy -= (dy / d) * 130 * sdt
            hint('¡Suave! Una ráfaga brusca agita el pergamino; rodea el folio con calma.')
          } else {
            const pull = clamp(18500 / (d * d + 115), 24, 460)
            pg.vx += (dx / d) * pull * sdt
            pg.vy += (dy / d) * pull * sdt
            const ld = hypot(LECTERN_X - pg.x, LECTERN_Y - pg.y) || 1
            if (ld < 88) {
              pg.vx += ((LECTERN_X - pg.x) / ld) * 150 * sdt
              pg.vy += ((LECTERN_Y - pg.y) / ld) * 150 * sdt
            }
          }
        }

        pg.flutter = max(0, pg.flutter - sdt * 2.2)
        pg.vx *= damp
        pg.vy *= damp
        const spd = hypot(pg.vx, pg.vy)
        if (spd > 280) {
          pg.vx = (pg.vx / spd) * 280
          pg.vy = (pg.vy / spd) * 280
        }
        pg.x = clamp(pg.x + pg.vx * sdt, 26, W - 26)
        pg.y = clamp(pg.y + pg.vy * sdt, 24, H - 24)
        pg.rot = clamp(pg.vx * 0.0022 + sin(elapsed * 2.2 + i) * 0.08, -0.45, 0.45)

        if (hypot(pg.x - LECTERN_X, pg.y - LECTERN_Y) < SETTLE_R) {
          settlePageObj(pg)
          if (!playing) return
        }
      }

      for (let i = goldSparks.length - 1; i >= 0; i--) {
        const sp = goldSparks[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          goldSparks.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
      }
      updateHud()
    }

    function drawViento() {
      const clearAmt = settledCount / 4
      const bg = ctx.createRadialGradient(LECTERN_X, LECTERN_Y, 14, LECTERN_X, LECTERN_Y, 245)
      bg.addColorStop(0, clearAmt > 0.5 ? '#4c3820' : '#243444')
      bg.addColorStop(0.55, clearAmt > 0.5 ? '#263242' : '#142535')
      bg.addColorStop(1, '#0b1723')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.save()
      ctx.translate(LECTERN_X, LECTERN_Y)
      ctx.strokeStyle = 'rgba(246, 207, 120, 0.2)'
      ctx.lineWidth = 1.2
      for (const rr of [46, 76, 98]) {
        ctx.beginPath()
        ctx.arc(0, 0, rr, 0, PI * 2)
        ctx.stroke()
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        ctx.beginPath()
        ctx.moveTo(cos(a) * 32, sin(a) * 32)
        ctx.lineTo(cos(a) * 98, sin(a) * 98)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(248, 212, 131, 0.68)'
      ctx.font = '700 9.5px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('N', 0, -90)
      ctx.fillText('S', 0, 90)
      ctx.fillText('E', 112, 0)
      ctx.fillText('O', -112, 0)
      ctx.restore()

      // Central cedar-and-brass reading lectern
      ctx.save()
      ctx.translate(LECTERN_X, LECTERN_Y)
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 44)
      aura.addColorStop(0, 'rgba(255, 224, 132, 0.42)')
      aura.addColorStop(1, 'rgba(255, 224, 132, 0)')
      ctx.fillStyle = aura
      ctx.beginPath()
      ctx.arc(0, 0, 44, 0, PI * 2)
      ctx.fill()

      ctx.fillStyle = '#5c381c'
      ctx.strokeStyle = '#e8bd6a'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(-30, -21, 60, 42, 6)
      ctx.fill()
      ctx.stroke()

      ctx.strokeStyle = 'rgba(255, 232, 166, 0.45)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, -19)
      ctx.lineTo(0, 19)
      ctx.stroke()
      ctx.restore()

      for (const pg of pages) {
        ctx.save()
        ctx.translate(pg.x, pg.y)
        ctx.rotate(pg.rot + (pg.flutter > 0.05 ? sin(elapsed * 42) * pg.flutter * 0.2 : 0))

        ctx.fillStyle = 'rgba(6, 10, 16, 0.35)'
        ctx.fillRect(-13, -15, 29, 34)

        ctx.fillStyle = pg.settled ? '#fff4d4' : '#f4e2b8'
        ctx.strokeStyle = pg.flutter > 0.2 ? '#e86f48' : pg.settled ? '#ffe082' : '#9c783e'
        ctx.lineWidth = pg.settled ? 2 : 1.4
        ctx.fillRect(-15, -18, 30, 36)
        ctx.strokeRect(-15, -18, 30, 36)

        ctx.strokeStyle = '#6f4e2b'
        ctx.lineWidth = 1.1
        for (let ly = -10; ly <= 10; ly += 5) {
          ctx.beginPath()
          ctx.moveTo(-9, ly)
          ctx.lineTo(ly === 10 ? 2 : 9, ly)
          ctx.stroke()
        }
        ctx.fillStyle = '#d9982c'
        ctx.beginPath()
        ctx.arc(7.5, 11, 2.6, 0, PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Swirling golden wind-vortex
      ctx.save()
      ctx.translate(vx, vy)
      for (let arm = 0; arm < 3; arm++) {
        ctx.strokeStyle = arm === 0 ? '#ffe694' : 'rgba(138, 240, 236, 0.72)'
        ctx.lineWidth = arm === 0 ? 2.2 : 1.5
        ctx.beginPath()
        for (let s = 0; s <= 18; s++) {
          const u = s / 18
          const a = elapsed * 5.2 + arm * ((PI * 2) / 3) + u * PI * 1.9
          const rad = 3.5 + u * 23
          const px = cos(a) * rad
          const py = sin(a) * rad
          if (s === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
      }
      ctx.fillStyle = '#fff8dc'
      ctx.beginPath()
      ctx.arc(0, 0, 3.6, 0, PI * 2)
      ctx.fill()
      ctx.restore()

      for (const sp of goldSparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = sp.color
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.2 * a + 0.6, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const onDown = (ev) => {
      if (!playing || disposed) return
      dragging = true
      assistPage = null
      const pt = canvasPoint(canvas, ev)
      vx = clamp(pt.x, 24, W - 24)
      vy = clamp(pt.y, 22, H - 22)
      try {
        canvas.setPointerCapture?.(ev.pointerId)
      } catch {}
    }
    const onMove = (ev) => {
      if (!playing || disposed) return
      if (!dragging && ev.pointerType !== 'mouse') return
      const pt = canvasPoint(canvas, ev)
      assistPage = null
      vx = clamp(pt.x, 24, W - 24)
      vy = clamp(pt.y, 22, H - 22)
    }
    const onUp = () => {
      dragging = false
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    })

    const dirBtns = Array.from(stage.querySelectorAll('[data-move]'))
    dirBtns.forEach((btn) => {
      const dir = btn.getAttribute('data-move')
      const press = () => {
        assistPage = null
        held[dir] = true
      }
      const release = () => {
        held[dir] = false
      }
      btn.addEventListener('pointerdown', press)
      btn.addEventListener('pointerup', release)
      btn.addEventListener('pointerleave', release)
      btn.addEventListener('click', () => {
        assistPage = null
        const step = 24
        if (dir === 'l') vx = clamp(vx - step, 24, W - 24)
        if (dir === 'r') vx = clamp(vx + step, 24, W - 24)
        if (dir === 'u') vy = clamp(vy - step, 22, H - 22)
        if (dir === 'd') vy = clamp(vy + step, 22, H - 22)
      })
    })

    stage.querySelector('[data-action="settle-page"]').addEventListener('click', guideNextPage)

    const onKeyUp = (ev) => {
      const k = (ev.key || '').toLowerCase()
      if (k === 'w' || k === 'arrowup') held.u = false
      if (k === 's' || k === 'arrowdown') held.d = false
      if (k === 'a' || k === 'arrowleft') held.l = false
      if (k === 'd' || k === 'arrowright') held.r = false
    }
    window.addEventListener('keyup', onKeyUp)
    addCleanup(() => window.removeEventListener('keyup', onKeyUp))

    addTool('Pista del viento', () => {
      const next = pages.find((p) => !p.settled)
      if (!next) {
        hint('Los cuatro folios reposan ya en el atril.')
        return
      }
      hint('Acerca el remolino dorado al ' + next.title + ' con suavidad o pulsa «Asentar folio en el atril».')
    })

    addTool('Reiniciar folios', () => {
      pages = makePages()
      settledCount = 0
      assistPage = null
      vx = 148
      vy = 82
      prevVx = vx
      prevVy = vy
      goldSparks.length = 0
      updateHud()
      hint('Los cuatro pergaminos vuelven a flotar alrededor del atril.')
      drawViento()
    })

    onKey = (k) => {
      const step = 24
      if (k === 'arrowup' || k === 'w') {
        assistPage = null
        vy = clamp(vy - step, 22, H - 22)
        return true
      }
      if (k === 'arrowdown' || k === 's') {
        assistPage = null
        vy = clamp(vy + step, 22, H - 22)
        return true
      }
      if (k === 'arrowleft' || k === 'a') {
        assistPage = null
        vx = clamp(vx - step, 24, W - 24)
        return true
      }
      if (k === 'arrowright' || k === 'd') {
        assistPage = null
        vx = clamp(vx + step, 24, W - 24)
        return true
      }
      if (k === ' ' || k === 'enter') {
        guideNextPage()
        return true
      }
      return false
    }

    onTick = (dt) => {
      stepViento(dt)
      drawViento()
    }

    updateHud()
    hint('Dirige el remolino dorado con suavidad para posar los cuatro pergaminos en el atril central.')
    drawViento()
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
