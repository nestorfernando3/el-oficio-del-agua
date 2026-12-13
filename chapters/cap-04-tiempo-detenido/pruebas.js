// Pruebas táctiles originales del Capítulo 4 — El tiempo detenido y los talleres.
// Código bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

const { PI, abs, cos, hypot, max, min, round, sin } = Math

const STYLE_ID = 'cap4-pruebas-style'

const DEFAULTS = {
  cap4_peces: {
    titulo: 'Los peces de filigrana',
    intro:
      '«El oro no obedece a la prisa sino al pulso del fuego», dice el Platero junto al yunque del taller.',
    susurros: [
      'El primer pez de filigrana brilla en el terciopelo con escamas recién batidas.',
      'Dos peces dorados reposan en la bandeja; el crisol aún guarda buena brasa.',
      'El tercer golpe afina la cola de oro; solo falta el cuarto pez para cerrar la tanda.',
    ],
  },
  cap4_cartas: {
    titulo: 'Las cartas sin fecha',
    intro:
      '«Las palabras que nunca salieron del corredor todavía buscan su época», susurra Soledad mirando los sobres que mece la brisa.',
    susurros: [
      'El lacre rojo fija el primer pliego en su casillero de caoba.',
      'Dos sobres descansan ya en su memoria; quedan dos cartas sin sellar.',
      'Solo un último sobre sin fecha flota todavía sobre la mesa del corredor.',
    ],
  },
  cap4_reloj: {
    titulo: 'El reloj de la plaza',
    intro:
      '«Cuando las tres ruedas vuelven a engranar sin forzar el muelle, el péndulo recuerda cómo caminar», murmura el relojero.',
    susurros: [
      'La primera rueda engarza en su rubí con un chasquido limpio de latón.',
      'Dos engranajes laten al compás; alinea el tercero para soltar el péndulo.',
    ],
  },
}

function ensureStyles() {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
#panel:has(.cap4-stage) {
  padding: 1.2vh 0;
}
#panel:has(.cap4-stage) > article {
  padding: clamp(0.85rem, 1.7vw, 1.3rem) clamp(1rem, 2.4vw, 1.9rem);
}
#trial:has(.cap4-stage) h2 {
  font-size: clamp(1.32rem, 2.1vw, 1.72rem);
  margin-bottom: 0.25rem;
}
#trial:has(.cap4-stage) .voice {
  font-size: 0.96rem;
  line-height: 1.28;
  margin-block: 0.25rem;
}
#trial:has(.cap4-stage) .rule {
  font-size: 0.86rem;
  line-height: 1.26;
  padding-top: 0.38rem;
}
#trial:has(.cap4-stage) .feedback {
  font-size: 0.86rem;
  line-height: 1.25;
  margin-top: 0.34rem;
}
#trial:has(.cap4-stage) .tools {
  margin-top: 0.38rem;
  gap: 0.4rem;
}
#trial:has(.cap4-stage) .tools button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.36rem 0.72rem;
}
#trial .cap4-stage {
  display: grid;
  gap: 0.42rem;
  margin: 0.45rem auto 0;
  width: 100%;
  max-width: 440px;
  min-width: 0;
  box-sizing: border-box;
}
#trial .cap4-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.65rem;
  padding: 0.3rem 0.62rem;
  border-radius: 6px;
  background: linear-gradient(180deg, #f6e3be, #e9cfa0);
  border: 1px solid #b18648;
  color: #2b1d12;
  font: 600 0.88rem/1.2 var(--ui, system-ui, sans-serif);
  min-width: 0;
}
#trial .cap4-status {
  color: #7c3814;
  font-weight: 700;
}
#trial .cap4-metric {
  color: #2b1d12;
  font-variant-numeric: tabular-nums;
}
#trial .cap4-canvas-frame {
  position: relative;
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #9a6c30;
  background: #1b120c;
  box-shadow:
    inset 0 0 0 1px #ffd37444,
    0 6px 18px #1a0f0738;
}
#trial .cap4-canvas {
  display: block;
  width: 100%;
  max-width: 440px;
  max-height: 216px;
  height: auto;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}
#trial .cap4-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  min-width: 0;
}
#trial .cap4-stage button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.36rem 0.68rem;
  border-radius: 6px;
  border: 1px solid #a87b3e;
  background: linear-gradient(180deg, #3c2618, #24160d);
  color: #fff3d8;
  font: 600 0.88rem/1.18 var(--ui, system-ui, sans-serif);
  cursor: pointer;
  touch-action: manipulation;
  box-sizing: border-box;
  max-width: 100%;
  transition:
    background-color 0.16s,
    border-color 0.16s,
    transform 0.12s,
    box-shadow 0.16s;
}
#trial .cap4-stage button:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #523320, #311d11);
  border-color: #ffd374;
}
#trial .cap4-stage button:focus-visible {
  outline: 3px solid #8c3f1c;
  outline-offset: 2px;
}
#trial .cap4-stage button.cap4-accent {
  background: linear-gradient(180deg, #c17623, #8b4218);
  border-color: #ffd982aa;
  color: #fff9ea;
  flex: 1 1 150px;
}
#trial .cap4-stage button.cap4-accent:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #d6852a, #9e4d1e);
  border-color: #ffe7a6;
}
#trial .cap4-stage button.cap4-lit {
  background: linear-gradient(180deg, #216b5c, #13443c);
  border-color: #8df0d0;
  color: #f4fffb;
  box-shadow: 0 0 10px #5eead455;
}
#trial .cap4-slider-box {
  display: grid;
  gap: 0.1rem;
  padding: 0.28rem 0.62rem;
  border-radius: 6px;
  background: #f5e2bc;
  border: 1px solid #b58d52;
  color: #2b1d12;
  min-width: 0;
}
#trial .cap4-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  flex-wrap: wrap;
  font: 600 0.84rem/1.15 var(--ui, system-ui, sans-serif);
}
#trial .cap4-slider-box input[type='range'] {
  width: 100%;
  min-height: 44px;
  height: 44px;
  margin: -4px 0;
  accent-color: #a84d19;
  cursor: pointer;
}
#trial .cap4-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.36rem;
  width: 100%;
  min-width: 0;
}
#trial .cap4-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.38rem;
  width: 100%;
  min-width: 0;
}
#trial .cap4-grid-3 button,
#trial .cap4-grid-4 button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.08rem;
  min-height: 44px;
  padding: 0.28rem 0.24rem;
  text-align: center;
}
#trial .cap4-sub {
  font-size: 0.76rem;
  color: #ffd374;
  font-variant-numeric: tabular-nums;
}
#trial .cap4-lit .cap4-sub {
  color: #b4ffe8;
}
#trial .cap4-meter-box {
  display: grid;
  gap: 0.2rem;
  padding: 0.3rem 0.62rem;
  border-radius: 6px;
  background: #f5e2bc;
  border: 1px solid #b58d52;
  color: #2b1d12;
  font: 600 0.84rem/1.15 var(--ui, system-ui, sans-serif);
}
#trial .cap4-meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
#trial .cap4-meter-track {
  width: 100%;
  height: 9px;
  border-radius: 999px;
  overflow: hidden;
  background: #2b1c12;
  border: 1px solid #7f5e32;
}
#trial .cap4-meter-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, #4eb589, #e5b34c 62%, #d95138);
  transition: width 0.12s linear;
}
@media (max-width: 460px) {
  #trial .cap4-grid-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 380px) {
  #trial .cap4-bar {
    padding: 0.28rem 0.46rem;
    font-size: 0.81rem;
  }
  #trial .cap4-stage button {
    padding: 0.34rem 0.46rem;
    font-size: 0.82rem;
  }
  #trial .cap4-grid-3 {
    gap: 0.28rem;
  }
  #trial .cap4-sub {
    font-size: 0.72rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  #trial .cap4-stage button,
  #trial .cap4-meter-fill {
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

function drawTinyGoldFish(ctx, x, y, scale = 1, shimmer = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  // Tail fin
  ctx.fillStyle = '#e2a332'
  ctx.beginPath()
  ctx.moveTo(-11, 0)
  ctx.lineTo(-19, -7)
  ctx.lineTo(-16, 0)
  ctx.lineTo(-19, 7)
  ctx.closePath()
  ctx.fill()
  // Dorsal fin
  ctx.beginPath()
  ctx.moveTo(-4, -5)
  ctx.quadraticCurveTo(1, -11, 6, -5)
  ctx.closePath()
  ctx.fill()
  // Filigree gold body
  const g = ctx.createLinearGradient(-12, -7, 14, 7)
  g.addColorStop(0, '#c98722')
  g.addColorStop(0.5, shimmer > 0.5 ? '#fff2b0' : '#ffda72')
  g.addColorStop(1, '#d18e24')
  ctx.fillStyle = g
  ctx.strokeStyle = '#75440e'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(14, 0)
  ctx.quadraticCurveTo(4, -9, -11, 0)
  ctx.quadraticCurveTo(4, 9, 14, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  // Delicate filigree scale arcs
  ctx.strokeStyle = 'rgba(122, 68, 12, 0.55)'
  ctx.lineWidth = 0.9
  for (let sx = -4; sx <= 5; sx += 4.5) {
    ctx.beginPath()
    ctx.arc(sx, 0, 3.2, -0.8, 0.8)
    ctx.stroke()
  }
  // Tiny eye
  ctx.fillStyle = '#3a1b08'
  ctx.beginPath()
  ctx.arc(8.5, -1.5, 1.3, 0, PI * 2)
  ctx.fill()
  ctx.restore()
}

export function runCap4Trial({
  id = 'cap4_peces',
  area,
  entry = null,
  art = null,
  tone = null,
  sfx = null,
  won = null,
}) {
  ensureStyles()
  const trialId = id === 'cap4_cartas' || id === 'cap4_reloj' ? id : 'cap4_peces'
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
    '</p><div class="rule"></div><div class="cap4-stage" data-cap4-trial="' +
    trialId +
    '"></div><div class="feedback" aria-live="polite"></div><div class="tools"></div>'

  const q = (sel) => area.querySelector(sel)
  const stage = q('.cap4-stage')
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
      safeTone(440, 0.45, 0)
      safeTone(554.37, 0.45, 0.1)
      safeTone(659.25, 0.72, 0.2)
    }
    try {
      won?.()
    } catch {}
  }

  let onTick = () => {}
  let onKey = () => false

  // =========================================================================
  // PRUEBA 1 · cap4_peces — Los peces de filigrana (Filigree goldsmith anvil)
  // =========================================================================
  if (trialId === 'cap4_peces') {
    setRule(
      'Regula la brasa del crisol hasta la franja dorada (54°–84°) con el deslizador o el fuelle y golpea el yunque (clic, Espacio o botón) para forjar 4 peces de oro.',
    )

    const W = 440
    const H = 216
    const TARGET_FISH = 4
    const WIN_LO = 54
    const WIN_HI = 84

    let heat = 68
    let forged = 0
    let hammerAnim = 0
    let anvilFlash = 0
    let strikeCooldown = 0
    const sparks = []
    const embers = Array.from({ length: 18 }, (_, i) => ({
      x: 52 + ((i * 19) % 56),
      y: 122 - (i % 5) * 6,
      vy: 15 + (i % 4) * 8,
      phase: i * 0.6,
    }))

    stage.innerHTML =
      '<div class="cap4-bar"><span class="cap4-status" data-status>0 / 4 peces forjados</span><span class="cap4-metric" data-heat>Crisol 68° · Oro dúctil</span></div>' +
      '<div class="cap4-canvas-frame"><canvas class="cap4-canvas" width="440" height="216" role="img" aria-label="Taller de platería con crisol de brasas, yunque de forja, martillo y bandeja de terciopelo para cuatro peces de oro."></canvas></div>' +
      '<div class="cap4-slider-box">' +
      '<div class="cap4-slider-head"><label for="cap4-heat-range">Calor del crisol (ventana de oro: 54°–84°)</label><span data-heat-val>68°</span></div>' +
      '<input id="cap4-heat-range" type="range" min="15" max="100" step="1" value="68" aria-label="Calor del crisol">' +
      '</div>' +
      '<div class="cap4-controls">' +
      '<button type="button" data-action="bellows">Fuelle (+brasa)</button>' +
      '<button type="button" data-action="temper">Templar (-brasa)</button>' +
      '<button type="button" class="cap4-accent" data-action="forge-strike">Golpear yunque (Espacio)</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const heatEl = stage.querySelector('[data-heat]')
    const heatValEl = stage.querySelector('[data-heat-val]')
    const slider = stage.querySelector('#cap4-heat-range')
    const strikeBtn = stage.querySelector('[data-action="forge-strike"]')

    function inGoldenWindow(v = heat) {
      return v >= WIN_LO && v <= WIN_HI
    }

    function spawnSparks(x, y, count, color = '#ffe082') {
      for (let i = 0; i < count; i++) {
        const a = -PI * 0.15 - ((i + 0.5) / count) * PI * 0.72
        const spd = 60 + ((i * 37) % 105)
        sparks.push({
          x,
          y,
          vx: cos(a) * spd,
          vy: sin(a) * spd - 14,
          life: 0.42 + (i % 4) * 0.1,
          maxLife: 0.72,
          color,
        })
      }
    }

    function updateHud() {
      const hInt = round(heat)
      const zone =
        heat < WIN_LO ? 'Muy frío' : heat > WIN_HI ? 'Muy ardiente' : 'Oro dúctil'
      statusEl.textContent = forged + ' / ' + TARGET_FISH + ' peces forjados'
      heatEl.textContent = 'Crisol ' + hInt + '° · ' + zone
      heatValEl.textContent = hInt + '°'
      if (document.activeElement !== slider) slider.value = String(hInt)
      strikeBtn.classList.toggle('cap4-lit', inGoldenWindow())
    }

    function pumpBellows(delta = 14) {
      if (!playing || disposed) return
      heat = clamp(heat + delta, 15, 100)
      safeTone(165, 0.16, 0)
      safeTone(220, 0.12, 0.05)
      spawnSparks(82, 106, 8, '#ff9f43')
      updateHud()
      if (inGoldenWindow()) {
        hint('El lingote alcanza el brillo dorado exacto. ¡Golpea el yunque ahora!')
      } else if (heat > WIN_HI) {
        hint('La brasa chispea demasiado fuerte; templa el crisol un poco antes de martillar.')
      } else {
        hint('Las brasas se avivan bajo el crisol. Sube el calor hasta la franja dorada.')
      }
      drawPeces()
    }

    function coolCrucible(delta = 14) {
      if (!playing || disposed) return
      heat = clamp(heat - delta, 15, 100)
      safeTone(290, 0.14, 0)
      updateHud()
      if (inGoldenWindow()) {
        hint('El oro se templa en su punto justo. Golpea el yunque para labrar el pez.')
      } else {
        hint('Dejas respirar las brasas para bajar el fuego del crisol.')
      }
      drawPeces()
    }

    function strikeAnvil({ autoTemper = false } = {}) {
      if (!playing || disposed || strikeCooldown > 0) return
      if (autoTemper && !inGoldenWindow()) {
        heat = 68
        spawnSparks(82, 106, 10, '#ffb84d')
        safeTone(240, 0.16, 0)
        updateHud()
        hint('Avivas el fuelle hasta el punto de oro (68°). Golpea otra vez para forjar el pez.')
        drawPeces()
        return
      }

      hammerAnim = 1
      strikeCooldown = 0.12

      if (!inGoldenWindow()) {
        safeTone(142, 0.18, 0)
        spawnSparks(254, 96, 6, heat < WIN_LO ? '#a88c66' : '#ffffff')
        if (heat < WIN_LO) {
          hint('El oro está demasiado frío (' + round(heat) + '°). Aviva el crisol con el fuelle o sube el deslizador.')
        } else {
          hint('El crisol arde de más (' + round(heat) + '°). Templa la brasa hasta la franja dorada.')
        }
        drawPeces()
        return
      }

      forged++
      anvilFlash = 1
      const notes = [523.25, 587.33, 659.25, 783.99]
      const f = notes[(forged - 1) % notes.length]
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(f, 0.09, 0)
        } catch {}
      } else {
        safeTone(f, 0.26, 0)
      }
      safeTone(f * 1.5, 0.16, 0.05)
      spawnSparks(254, 94, 20, '#ffe382')

      heat = clamp(heat - 11, 22, 95)
      updateHud()

      if (forged >= TARGET_FISH) {
        hint('¡Cuatro peces de oro relucen en la bandeja de terciopelo!')
        drawPeces()
        finish()
        return
      }

      const whisper = meta.susurros?.[forged - 1]
      hint(whisper || 'Pez ' + forged + ' de ' + TARGET_FISH + ' forjado en filigrana.')
      drawPeces()
    }

    function drawPeces() {
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#2a1a10')
      bg.addColorStop(0.62, '#1d120b')
      bg.addColorStop(1, '#140c07')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      const glowStrength = clamp((heat - 20) / 80, 0.1, 1)
      const hearthGlow = ctx.createRadialGradient(84, 114, 8, 84, 114, 120)
      hearthGlow.addColorStop(0, 'rgba(255, 168, 56,' + (0.36 * glowStrength).toFixed(2) + ')')
      hearthGlow.addColorStop(0.55, 'rgba(205, 92, 28,' + (0.16 * glowStrength).toFixed(2) + ')')
      hearthGlow.addColorStop(1, 'rgba(40, 18, 8, 0)')
      ctx.fillStyle = hearthGlow
      ctx.fillRect(0, 0, W, H)

      // Wooden goldsmith workbench
      ctx.fillStyle = '#3d2516'
      ctx.fillRect(0, 140, W, H - 140)
      ctx.fillStyle = '#5a3822'
      ctx.fillRect(0, 138, W, 4)

      // Crucible furnace on the left
      ctx.fillStyle = '#31231b'
      ctx.strokeStyle = '#6f5139'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(42, 140)
      ctx.lineTo(50, 96)
      ctx.lineTo(116, 96)
      ctx.lineTo(124, 140)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      const emberColor =
        heat < WIN_LO ? '#b44f24' : heat > WIN_HI ? '#fff4cc' : '#ffbf47'
      ctx.fillStyle = emberColor
      ctx.beginPath()
      ctx.ellipse(83, 98, 30, 7, 0, 0, PI * 2)
      ctx.fill()

      for (const e of embers) {
        const yOff = (elapsed * e.vy + e.phase * 12) % 48
        const alpha = clamp(1 - yOff / 48, 0, 1) * glowStrength
        ctx.fillStyle = heat > WIN_HI ? '#fff5c4' : '#ffae3d'
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(e.x + sin(elapsed * 3 + e.phase) * 5, 96 - yOff, 1.7 + (e.phase % 1.3), 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Vertical thermal gauge beside crucible
      const gx = 140
      const gy = 22
      const gh = 108
      ctx.fillStyle = '#150d08'
      ctx.strokeStyle = '#8e6638'
      ctx.lineWidth = 1.6
      ctx.fillRect(gx, gy, 18, gh)
      ctx.strokeRect(gx, gy, 18, gh)

      const mapHeatY = (v) => gy + gh - ((clamp(v, 15, 100) - 15) / 85) * gh
      const yHi = mapHeatY(WIN_HI)
      const yLo = mapHeatY(WIN_LO)
      ctx.fillStyle = 'rgba(255, 209, 92, 0.34)'
      ctx.fillRect(gx + 1, yHi, 16, yLo - yHi)
      ctx.strokeStyle = '#ffd875'
      ctx.lineWidth = 1.4
      ctx.strokeRect(gx + 1, yHi, 16, yLo - yHi)

      const curY = mapHeatY(heat)
      const fillGrad = ctx.createLinearGradient(0, gy + gh, 0, gy)
      fillGrad.addColorStop(0, '#8d3519')
      fillGrad.addColorStop(0.58, '#f0a52d')
      fillGrad.addColorStop(1, '#fff2b8')
      ctx.fillStyle = fillGrad
      ctx.fillRect(gx + 3, curY, 12, gy + gh - curY - 1)

      ctx.fillStyle = inGoldenWindow() ? '#ffe896' : '#f2c9a0'
      ctx.beginPath()
      ctx.moveTo(gx + 21, curY)
      ctx.lineTo(gx + 28, curY - 4)
      ctx.lineTo(gx + 28, curY + 4)
      ctx.closePath()
      ctx.fill()

      // Heavy iron goldsmith anvil
      ctx.save()
      ctx.translate(258, 112)
      ctx.fillStyle = '#2f2d32'
      ctx.strokeStyle = '#6c6870'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(-62, -12)
      ctx.lineTo(52, -12)
      ctx.lineTo(78, -2)
      ctx.lineTo(42, 6)
      ctx.lineTo(34, 18)
      ctx.lineTo(50, 28)
      ctx.lineTo(-44, 28)
      ctx.lineTo(-30, 18)
      ctx.lineTo(-36, 6)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      const stripGlow = inGoldenWindow()
        ? '#ffd866'
        : heat < WIN_LO
          ? '#9e6b34'
          : '#fff4c8'
      if (inGoldenWindow() || anvilFlash > 0.05) {
        const ag = ctx.createRadialGradient(-4, -16, 4, -4, -16, 40)
        ag.addColorStop(0, 'rgba(255, 222, 118,' + (0.48 + anvilFlash * 0.35).toFixed(2) + ')')
        ag.addColorStop(1, 'rgba(255, 222, 118, 0)')
        ctx.fillStyle = ag
        ctx.beginPath()
        ctx.arc(-4, -16, 40, 0, PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = stripGlow
      ctx.strokeStyle = '#704314'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.roundRect(-34, -20, 62, 8, 4)
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Goldsmith hammer
      ctx.save()
      ctx.translate(342, 54)
      const swing = hammerAnim > 0 ? -0.58 * sin(hammerAnim * PI) : sin(elapsed * 2.2) * 0.05
      ctx.rotate(swing)
      ctx.strokeStyle = '#9c6632'
      ctx.lineWidth = 6.5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(38, 22)
      ctx.lineTo(-54, -2)
      ctx.stroke()
      ctx.fillStyle = '#535660'
      ctx.strokeStyle = '#aeb4c2'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.roundRect(-70, -14, 24, 22, 3)
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Velvet display tray at bottom showing the 4 filigree gold fish slots
      ctx.fillStyle = '#47191c'
      ctx.strokeStyle = '#b9893d'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(22, 152, W - 44, 54, 8)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = 'rgba(255, 227, 166, 0.78)'
      ctx.font = '600 10.5px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('BANDEJA DE FILIGRANA · PECES FORJADOS', W * 0.5, 166)

      for (let i = 0; i < TARGET_FISH; i++) {
        const fx = 86 + i * 90
        const fy = 188
        ctx.strokeStyle = i < forged ? 'rgba(255, 219, 120, 0.75)' : 'rgba(255, 219, 120, 0.22)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.ellipse(fx, fy, 28, 12, 0, 0, PI * 2)
        ctx.stroke()
        if (i < forged) {
          drawTinyGoldFish(ctx, fx, fy, 1.05, 0.5 + 0.5 * sin(elapsed * 3.5 + i))
        }
      }

      for (const sp of sparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = sp.color
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.3 * a + 0.8, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const onSliderInput = () => {
      if (!playing || disposed) return
      heat = clamp(Number(slider.value) || 68, 15, 100)
      updateHud()
      drawPeces()
    }
    slider.addEventListener('input', onSliderInput)
    addCleanup(() => slider.removeEventListener('input', onSliderInput))

    stage.querySelector('[data-action="bellows"]').addEventListener('click', () => {
      safeClick()
      pumpBellows(14)
    })
    stage.querySelector('[data-action="temper"]').addEventListener('click', () => {
      safeClick()
      coolCrucible(14)
    })
    strikeBtn.addEventListener('click', () => {
      safeClick()
      strikeAnvil({ autoTemper: true })
    })

    const onCanvasDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      if (pt.x < 145) {
        pumpBellows(12)
      } else {
        strikeAnvil({ autoTemper: false })
      }
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Punto de oro', () => {
      heat = 68
      updateHud()
      hint('Las brasas se asientan en 68°, justo en el centro de la ventana dorada.')
      drawPeces()
    })
    addTool('Reiniciar fragua', () => {
      forged = 0
      heat = 68
      sparks.length = 0
      updateHud()
      hint('El lingote regresa al crisol. Forja los 4 peces dentro de la franja dorada.')
      drawPeces()
    })

    onKey = (k) => {
      if (k === ' ' || k === 'enter') {
        strikeAnvil({ autoTemper: true })
        return true
      }
      if (k === 'arrowup' || k === 'w' || k === 'f') {
        pumpBellows(10)
        return true
      }
      if (k === 'arrowdown' || k === 's' || k === 'c') {
        coolCrucible(10)
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      strikeCooldown = max(0, strikeCooldown - sdt)
      hammerAnim = max(0, hammerAnim - sdt * 4.2)
      anvilFlash = max(0, anvilFlash - sdt * 2.5)
      heat = clamp(heat - sdt * 2.2, 18, 100)
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
        sp.vy += 170 * sdt
      }
      updateHud()
      drawPeces()
    }

    updateHud()
    hint('Mantén el crisol en la franja dorada (54°–84°) y golpea el yunque para forjar 4 peces de oro.')
    drawPeces()
  }

  // =========================================================================
  // PRUEBA 2 · cap4_cartas — El corredor de las cartas sin fecha
  // =========================================================================
  else if (trialId === 'cap4_cartas') {
    setRule(
      'Inspecciona el matasellos de cada carta flotante y séllala con lacre en el casillero de su época (clic, teclas 1–4 o botón).',
    )

    const W = 440
    const H = 216

    const SLOTS = [
      { idx: 0, roman: 'I', label: 'Río', short: '1 · Río', color: '#2e8b8b', x: 58, y: 42 },
      { idx: 1, roman: 'II', label: 'Astrolabio', short: '2 · Hielo', color: '#4d76cc', x: 166, y: 42 },
      { idx: 2, roman: 'III', label: 'Vigilia', short: '3 · Vigilia', color: '#8f6bc9', x: 274, y: 42 },
      { idx: 3, roman: 'IV', label: 'Platería', short: '4 · Platería', color: '#d49434', x: 382, y: 42 },
    ]

    const makeLetters = () => [
      {
        id: 'carta_astrolabio',
        slot: 1,
        motif: 'star',
        title: 'Pliego del cielo y el hielo',
        clue: 'Matasellos de estrella prismática · pertenece a la Época II (Astrolabio)',
        baseX: 96,
        baseY: 132,
        x: 96,
        y: 132,
        phase: 0.2,
        sealed: false,
        glide: 0,
        shake: 0,
      },
      {
        id: 'carta_rio',
        slot: 0,
        motif: 'wave',
        title: 'Carta de la ribera',
        clue: 'Matasellos de olas y gota de pozo · pertenece a la Época I (Río y Pozo)',
        baseX: 214,
        baseY: 158,
        x: 214,
        y: 158,
        phase: 1.7,
        sealed: false,
        glide: 0,
        shake: 0,
      },
      {
        id: 'carta_plateria',
        slot: 3,
        motif: 'fish',
        title: 'Sobre del taller quieto',
        clue: 'Matasellos de pez de filigrana · pertenece a la Época IV (Platería)',
        baseX: 338,
        baseY: 130,
        x: 338,
        y: 130,
        phase: 3.1,
        sealed: false,
        glide: 0,
        shake: 0,
      },
      {
        id: 'carta_vigilia',
        slot: 2,
        motif: 'moon',
        title: 'Nota de medianoche',
        clue: 'Matasellos de luna y pluma · pertenece a la Época III (Vigilia)',
        baseX: 222,
        baseY: 112,
        x: 222,
        y: 112,
        phase: 4.5,
        sealed: false,
        glide: 0,
        shake: 0,
      },
    ]

    let letters = makeLetters()
    let selectedIdx = 0
    let sealedCount = 0
    const waxDrops = []

    stage.innerHTML =
      '<div class="cap4-bar"><span class="cap4-status" data-status>0 / 4 cartas selladas</span><span class="cap4-metric" data-inspect>Inspeccionando</span></div>' +
      '<div class="cap4-canvas-frame"><canvas class="cap4-canvas" width="440" height="216" role="img" aria-label="Escritorio de correo con cuatro casilleros de épocas y cuatro cartas sin fecha con matasellos simbólicos."></canvas></div>' +
      '<div class="cap4-grid-4">' +
      SLOTS.map(
        (s) =>
          '<button type="button" data-slot="' +
          s.idx +
          '"><span>' +
          s.short +
          '</span><span class="cap4-sub">Época ' +
          s.roman +
          '</span></button>',
      ).join('') +
      '</div>' +
      '<div class="cap4-controls">' +
      '<button type="button" class="cap4-accent" data-action="seal-next">Sellar carta en su casillero</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const inspectEl = stage.querySelector('[data-inspect]')
    const slotBtns = Array.from(stage.querySelectorAll('[data-slot]'))

    function firstUnsealedIdx() {
      return letters.findIndex((l) => !l.sealed)
    }

    function ensureValidSelection() {
      if (!letters[selectedIdx] || letters[selectedIdx].sealed) {
        const next = firstUnsealedIdx()
        selectedIdx = next >= 0 ? next : 0
      }
    }

    function updateHud() {
      ensureValidSelection()
      statusEl.textContent = sealedCount + ' / 4 cartas selladas'
      const cur = letters[selectedIdx]
      inspectEl.textContent = cur && !cur.sealed ? cur.title : 'Correspondencia completa'
      slotBtns.forEach((btn, i) => {
        const done = letters.some((l) => l.sealed && l.slot === i)
        btn.classList.toggle('cap4-lit', done)
        btn.querySelector('.cap4-sub').textContent = done ? 'Sellada ✓' : 'Época ' + SLOTS[i].roman
      })
    }

    function spawnWax(x, y) {
      for (let i = 0; i < 14; i++) {
        const a = (PI * 2 * i) / 14
        const spd = 26 + (i % 4) * 16
        waxDrops.push({
          x,
          y,
          vx: cos(a) * spd,
          vy: sin(a) * spd,
          life: 0.45 + (i % 3) * 0.1,
          maxLife: 0.65,
        })
      }
    }

    function drawMotif(motif, x, y, color, scale = 1) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(scale, scale)
      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = 1.8
      if (motif === 'wave') {
        ctx.beginPath()
        ctx.moveTo(-10, 2)
        ctx.quadraticCurveTo(-5, -4, 0, 2)
        ctx.quadraticCurveTo(5, 8, 10, 2)
        ctx.moveTo(-8, -4)
        ctx.quadraticCurveTo(-4, -8, 0, -4)
        ctx.quadraticCurveTo(4, 0, 8, -4)
        ctx.stroke()
      } else if (motif === 'star') {
        ctx.beginPath()
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 10 : 4
          const a = (i * PI) / 4 - PI / 2
          if (i === 0) ctx.moveTo(cos(a) * r, sin(a) * r)
          else ctx.lineTo(cos(a) * r, sin(a) * r)
        }
        ctx.closePath()
        ctx.fill()
      } else if (motif === 'moon') {
        ctx.beginPath()
        ctx.arc(0, 0, 8.5, 0.4, PI * 1.65)
        ctx.quadraticCurveTo(-2, 0, cos(0.4) * 8.5, sin(0.4) * 8.5)
        ctx.fill()
      } else if (motif === 'fish') {
        drawTinyGoldFish(ctx, 0, 0, 0.68, 0.8)
      }
      ctx.restore()
    }

    function sealToSlot(slotIndex) {
      if (!playing || disposed) return
      ensureValidSelection()
      const cur = letters[selectedIdx]
      if (!cur || cur.sealed) return

      if (cur.slot !== slotIndex) {
        cur.shake = 1
        safeTone(180, 0.16, 0)
        hint('Ese casillero no coincide con el matasellos. ' + cur.clue + '.')
        drawCartas()
        return
      }

      cur.sealed = true
      cur.glide = 0.01
      sealedCount++
      const target = SLOTS[slotIndex]
      spawnWax(target.x, target.y)
      const notes = [493.88, 554.37, 659.25, 739.99]
      const f = notes[(sealedCount - 1) % notes.length]
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(f, 0.085, 0)
        } catch {}
      } else {
        safeTone(f, 0.25, 0)
      }
      safeTone(f * 1.25, 0.16, 0.05)

      ensureValidSelection()
      updateHud()

      if (sealedCount >= letters.length) {
        hint('Las cuatro cartas sin fecha descansan lacradas en su época.')
        drawCartas()
        finish()
        return
      }

      const whisper = meta.susurros?.[sealedCount - 1]
      hint(whisper || 'Carta sellada en el casillero ' + target.roman + '.')
      drawCartas()
    }

    function drawCartas() {
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#362115')
      bg.addColorStop(0.38, '#4a2e1c')
      bg.addColorStop(1, '#2a1a10')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Mahogany pigeonhole cabinet along the top
      ctx.fillStyle = '#24140b'
      ctx.strokeStyle = '#9c6e37'
      ctx.lineWidth = 2
      ctx.fillRect(10, 8, W - 20, 68)
      ctx.strokeRect(10, 8, W - 20, 68)

      const slotMotifs = ['wave', 'star', 'moon', 'fish']
      SLOTS.forEach((s, idx) => {
        const occupied = letters.some((l) => l.sealed && l.slot === idx)
        ctx.fillStyle = occupied ? '#362417' : '#180e08'
        ctx.strokeStyle = occupied ? '#ffd470' : '#7c5529'
        ctx.lineWidth = occupied ? 2 : 1.3
        ctx.beginPath()
        ctx.roundRect(s.x - 44, s.y - 26, 88, 52, 5)
        ctx.fill()
        ctx.stroke()

        drawMotif(slotMotifs[idx], s.x, s.y - 6, occupied ? '#ffd876' : s.color, 0.85)

        ctx.fillStyle = '#f5dfb2'
        ctx.font = '700 10px "Source Sans 3", system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(s.roman + ' · ' + s.label, s.x, s.y + 18)

        if (occupied) {
          ctx.fillStyle = '#b42b2b'
          ctx.strokeStyle = '#ff9d7a'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.arc(s.x + 28, s.y - 14, 6.5, 0, PI * 2)
          ctx.fill()
          ctx.stroke()
        }
      })

      ctx.fillStyle = 'rgba(255, 224, 152, 0.06)'
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        ctx.moveTo(30 + i * 110, 80)
        ctx.lineTo(82 + i * 110, 80)
        ctx.lineTo(44 + i * 110, H)
        ctx.lineTo(-8 + i * 110, H)
        ctx.closePath()
        ctx.fill()
      }

      const order = letters
        .map((l, idx) => ({ l, idx }))
        .sort((a, b) => (a.idx === selectedIdx ? 1 : b.idx === selectedIdx ? -1 : 0))

      for (const { l, idx } of order) {
        if (l.sealed && l.glide >= 1) continue
        const target = SLOTS[l.slot]
        const driftX = l.baseX + sin(elapsed * 0.9 + l.phase) * 8
        const driftY = l.baseY + cos(elapsed * 1.15 + l.phase) * 4.5
        const shakeX = l.shake > 0 ? sin(l.shake * 28) * 6 * l.shake : 0
        const t = l.sealed ? clamp(l.glide, 0, 1) : 0
        l.x = driftX * (1 - t) + target.x * t + shakeX
        l.y = driftY * (1 - t) + target.y * t

        const isSel = idx === selectedIdx && !l.sealed
        ctx.save()
        ctx.translate(l.x, l.y)
        ctx.rotate((1 - t) * sin(elapsed * 0.8 + l.phase) * 0.05)

        ctx.fillStyle = 'rgba(10, 5, 2, 0.42)'
        ctx.beginPath()
        ctx.roundRect(-36, -19, 76, 44, 4)
        ctx.fill()

        ctx.fillStyle = isSel ? '#fff5dd' : '#ead4aa'
        ctx.strokeStyle = isSel ? '#ffcb47' : '#8d6839'
        ctx.lineWidth = isSel ? 2.4 : 1.4
        ctx.beginPath()
        ctx.roundRect(-38, -22, 76, 44, 4)
        ctx.fill()
        ctx.stroke()

        ctx.strokeStyle = 'rgba(128, 92, 48, 0.55)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(-37, -21)
        ctx.lineTo(0, 2)
        ctx.lineTo(37, -21)
        ctx.stroke()

        ctx.strokeStyle = 'rgba(116, 62, 34, 0.52)'
        ctx.lineWidth = 1.1
        ctx.beginPath()
        ctx.arc(0, 4, 12.5, 0, PI * 2)
        ctx.stroke()
        drawMotif(l.motif, 0, 4, SLOTS[l.slot].color, 0.88)

        if (l.sealed) {
          ctx.fillStyle = '#b42b2b'
          ctx.beginPath()
          ctx.arc(22, -10, 6.5, 0, PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      const cur = letters[selectedIdx]
      ctx.fillStyle = 'rgba(20, 12, 7, 0.86)'
      ctx.fillRect(10, H - 26, W - 20, 20)
      ctx.strokeStyle = '#9b6e38'
      ctx.lineWidth = 1
      ctx.strokeRect(10, H - 26, W - 20, 20)
      ctx.fillStyle = '#ffdf96'
      ctx.font = '600 11px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(
        cur && !cur.sealed ? cur.title + ' — elige su casillero (1–4)' : 'Todas las cartas fueron selladas',
        W * 0.5,
        H - 12,
      )

      for (const wd of waxDrops) {
        const a = clamp(wd.life / wd.maxLife, 0, 1)
        ctx.fillStyle = '#cf3535'
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(wd.x, wd.y, 2.6 * a + 1, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    slotBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        safeClick()
        sealToSlot(idx)
      })
    })

    stage.querySelector('[data-action="seal-next"]').addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      ensureValidSelection()
      const cur = letters[selectedIdx]
      if (cur && !cur.sealed) {
        sealToSlot(cur.slot)
      }
    })

    const onCanvasDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      for (const s of SLOTS) {
        if (abs(pt.x - s.x) <= 46 && abs(pt.y - s.y) <= 30) {
          safeClick()
          sealToSlot(s.idx)
          return
        }
      }
      for (let i = letters.length - 1; i >= 0; i--) {
        const l = letters[i]
        if (l.sealed) continue
        if (abs(pt.x - l.x) <= 42 && abs(pt.y - l.y) <= 25) {
          selectedIdx = i
          safeClick()
          updateHud()
          hint(l.clue + '.')
          drawCartas()
          return
        }
      }
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Leer matasellos', () => {
      ensureValidSelection()
      const cur = letters[selectedIdx]
      if (cur && !cur.sealed) hint(cur.clue + '.')
    })
    addTool('Reiniciar sobres', () => {
      letters = makeLetters()
      selectedIdx = 0
      sealedCount = 0
      waxDrops.length = 0
      updateHud()
      hint('Los cuatro sobres vuelven a flotar sobre el corredor.')
      drawCartas()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3' || k === '4') {
        sealToSlot(Number(k) - 1)
        return true
      }
      if (k === 'arrowright' || k === 'tab') {
        const unsealed = letters.map((l, i) => (!l.sealed ? i : -1)).filter((i) => i >= 0)
        if (unsealed.length > 1) {
          const pos = unsealed.indexOf(selectedIdx)
          selectedIdx = unsealed[(pos + 1) % unsealed.length]
          updateHud()
          hint(letters[selectedIdx].clue + '.')
          drawCartas()
        }
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      for (const l of letters) {
        if (l.shake > 0) l.shake = max(0, l.shake - sdt * 2.6)
        if (l.sealed && l.glide < 1) l.glide = min(1, l.glide + sdt * 3.8)
      }
      for (let i = waxDrops.length - 1; i >= 0; i--) {
        const wd = waxDrops[i]
        wd.life -= sdt
        if (wd.life <= 0) {
          waxDrops.splice(i, 1)
          continue
        }
        wd.x += wd.vx * sdt
        wd.y += wd.vy * sdt
      }
      drawCartas()
    }

    updateHud()
    hint(letters[selectedIdx].clue + '.')
    drawCartas()
  }

  // =========================================================================
  // PRUEBA 3 · cap4_reloj — El reloj de la plaza (Brass clockwork gears)
  // =========================================================================
  else {
    setRule(
      'Gira los 3 engranajes de latón (clic, teclas 1–3 o botones) para alinear su rubí dorado con la muesca superior sin forzar el muelle real.',
    )

    const W = 440
    const H = 216
    const STEPS = 8
    const TARGET = [0, 0, 0]
    const GEAR_SPECS = [
      { id: 0, roman: 'I', label: 'Horaria', x: 112, y: 94, r: 38, teeth: 10 },
      { id: 1, roman: 'II', label: 'Minutero', x: 220, y: 68, r: 42, teeth: 12 },
      { id: 2, roman: 'III', label: 'Escape', x: 328, y: 94, r: 38, teeth: 10 },
    ]

    let phases = [5, 6, 4]
    let displayAngles = phases.map((p) => (p * PI * 2) / STEPS)
    let tension = 22
    let pendulumAngle = 0.24
    let pendulumReleased = false
    const brassSparks = []

    stage.innerHTML =
      '<div class="cap4-bar"><span class="cap4-status" data-status>0 / 3 ruedas engranadas</span><span class="cap4-metric" data-pend>Péndulo detenido</span></div>' +
      '<div class="cap4-canvas-frame"><canvas class="cap4-canvas" width="440" height="216" role="img" aria-label="Maquinaria de reloj con tres ruedas dentadas de latón, rubíes de fase y péndulo detenido."></canvas></div>' +
      '<div class="cap4-meter-box">' +
      '<div class="cap4-meter-head"><span>Tensión del muelle real</span><span data-tension>22%</span></div>' +
      '<div class="cap4-meter-track"><div class="cap4-meter-fill" data-tension-fill></div></div>' +
      '</div>' +
      '<div class="cap4-grid-3">' +
      GEAR_SPECS.map(
        (g) =>
          '<button type="button" data-gear="' +
          g.id +
          '"><span>Rueda ' +
          g.roman +
          '</span><span class="cap4-sub" data-deg="' +
          g.id +
          '">0°</span></button>',
      ).join('') +
      '</div>' +
      '<div class="cap4-controls">' +
      '<button type="button" data-action="release-spring">Aflojar trinquete (4)</button>' +
      '<button type="button" class="cap4-accent" data-action="align-gear">Alinear engranaje</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const pendEl = stage.querySelector('[data-pend]')
    const tensionEl = stage.querySelector('[data-tension]')
    const tensionFill = stage.querySelector('[data-tension-fill]')
    const gearBtns = Array.from(stage.querySelectorAll('[data-gear]'))

    function alignedFlags() {
      return phases.map((v, i) => v === TARGET[i])
    }

    function spawnBrassSparks(x, y, count = 12, color = '#ffe082') {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count
        const spd = 32 + (i % 4) * 20
        brassSparks.push({
          x,
          y,
          vx: cos(a) * spd,
          vy: sin(a) * spd,
          life: 0.4 + (i % 3) * 0.1,
          maxLife: 0.65,
          color,
        })
      }
    }

    function updateHud() {
      const flags = alignedFlags()
      const lit = flags.filter(Boolean).length
      statusEl.textContent = lit + ' / 3 ruedas engranadas'
      pendEl.textContent = lit === 3 ? '¡Péndulo liberado!' : 'Péndulo detenido'
      const tPct = round(tension)
      tensionEl.textContent = tPct + '%'
      tensionFill.style.width = tPct + '%'
      gearBtns.forEach((btn, i) => {
        const deg = phases[i] * 45
        btn.classList.toggle('cap4-lit', flags[i])
        btn.querySelector('[data-deg]').textContent = flags[i] ? '0° ✓' : deg + '°'
      })
    }

    function releaseSpring() {
      if (!playing || disposed) return
      tension = max(8, tension - 42)
      safeTone(260, 0.16, 0)
      safeTone(210, 0.14, 0.06)
      updateHud()
      hint('El trinquete libera tensión del muelle real. Ahora puedes girar las ruedas sin riesgo.')
      drawReloj()
    }

    function checkWin() {
      if (alignedFlags().every(Boolean)) {
        pendulumReleased = true
        tension = 18
        spawnBrassSparks(220, 174, 22, '#ffe896')
        updateHud()
        hint('¡Las tres ruedas engranan en fase y el péndulo de la plaza vuelve a latir!')
        drawReloj()
        finish()
        return true
      }
      return false
    }

    function rotateGear(idx, targetDirect = false) {
      if (!playing || disposed) return
      if (idx < 0 || idx >= GEAR_SPECS.length) return

      if (!targetDirect && tension >= 90) {
        tension = 78
        safeTone(135, 0.2, 0)
        hint('¡El muelle real está al límite! Pulsa "Aflojar trinquete" (4) antes de seguir girando.')
        updateHud()
        drawReloj()
        return
      }

      if (targetDirect) {
        if (tension >= 80) tension = max(24, tension - 36)
        phases[idx] = TARGET[idx]
      } else {
        phases[idx] = (phases[idx] + 1) % STEPS
        tension = clamp(tension + 11, 0, 100)
      }

      const aligned = phases[idx] === TARGET[idx]
      if (aligned) {
        tension = max(10, tension - 24)
        const freq = 523.25 + idx * 110
        if (sfx?.bellChime) {
          try {
            sfx.bellChime(freq, 0.085, 0)
          } catch {}
        } else {
          safeTone(freq, 0.24, 0)
        }
        spawnBrassSparks(GEAR_SPECS[idx].x, GEAR_SPECS[idx].y - GEAR_SPECS[idx].r, 14, '#8df0d0')
      } else {
        safeTone(320 + phases[idx] * 24, 0.11, 0)
      }

      updateHud()
      if (checkWin()) return

      const lit = alignedFlags().filter(Boolean).length
      if (aligned) {
        hint(
          meta.susurros?.[lit - 1] ||
            'Rueda ' + GEAR_SPECS[idx].roman + ' engranada en fase. Alinea las restantes.',
        )
      } else {
        hint(
          'Rueda ' +
            GEAR_SPECS[idx].roman +
            ' (' +
            GEAR_SPECS[idx].label +
            ') a ' +
            phases[idx] * 45 +
            '°. Lleva el rubí dorado hasta la marca superior (0°).',
        )
      }
      drawReloj()
    }

    function drawGear(g, angle, locked) {
      ctx.save()
      ctx.translate(g.x, g.y)

      // Fixed top brass bridge notch at 12 o'clock
      ctx.fillStyle = locked ? '#6ef7cb' : '#ff6b57'
      ctx.strokeStyle = '#24140a'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(0, -g.r - 9, 4.6, 0, PI * 2)
      ctx.fill()
      ctx.stroke()

      ctx.rotate(angle)

      const teeth = g.teeth
      ctx.fillStyle = locked ? '#d9b153' : '#b8853a'
      ctx.strokeStyle = '#4e3112'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      for (let i = 0; i < teeth; i++) {
        const a0 = (i / teeth) * PI * 2
        const a1 = ((i + 0.35) / teeth) * PI * 2
        const a2 = ((i + 0.52) / teeth) * PI * 2
        const a3 = ((i + 0.85) / teeth) * PI * 2
        const rIn = g.r - 4.5
        const rOut = g.r + 4.5
        if (i === 0) ctx.moveTo(cos(a0) * rIn, sin(a0) * rIn)
        else ctx.lineTo(cos(a0) * rIn, sin(a0) * rIn)
        ctx.lineTo(cos(a1) * rOut, sin(a1) * rOut)
        ctx.lineTo(cos(a2) * rOut, sin(a2) * rOut)
        ctx.lineTo(cos(a3) * rIn, sin(a3) * rIn)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#20140d'
      ctx.beginPath()
      ctx.arc(0, 0, g.r - 11.5, 0, PI * 2)
      ctx.fill()

      ctx.strokeStyle = locked ? '#f2cf75' : '#c99749'
      ctx.lineWidth = 3.6
      for (let s = 0; s < 4; s++) {
        const sa = (s * PI) / 2
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(cos(sa) * (g.r - 11), sin(sa) * (g.r - 11))
        ctx.stroke()
      }

      ctx.fillStyle = '#5e3c1b'
      ctx.strokeStyle = '#ffd67a'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(0, 0, 9, 0, PI * 2)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = locked ? '#9bfde0' : '#ffe378'
      ctx.strokeStyle = '#3b2108'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(0, -(g.r - 6.5), 4.8, 0, PI * 2)
      ctx.fill()
      ctx.stroke()

      ctx.restore()

      ctx.fillStyle = '#fff0cb'
      ctx.font = '700 10.5px "Source Sans 3", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(g.roman, g.x, g.y + 3.5)
    }

    function drawReloj() {
      const bg = ctx.createRadialGradient(220, 96, 20, 220, 104, 230)
      bg.addColorStop(0, '#332215')
      bg.addColorStop(0.65, '#1d130c')
      bg.addColorStop(1, '#120b07')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.strokeStyle = 'rgba(218, 171, 88, 0.35)'
      ctx.lineWidth = 2
      ctx.strokeRect(10, 10, W - 20, H - 20)

      // Pendulum hanging from center pivot behind gears
      ctx.save()
      ctx.translate(220, 92)
      const sw = pendulumReleased
        ? sin(elapsed * 4.5) * 0.36
        : pendulumAngle + sin(elapsed * 8) * 0.006 * alignedFlags().filter(Boolean).length
      ctx.rotate(sw)
      ctx.strokeStyle = '#c49445'
      ctx.lineWidth = 3.8
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, 92)
      ctx.stroke()
      const bobGrad = ctx.createRadialGradient(-4, 88, 3, 0, 92, 18)
      bobGrad.addColorStop(0, '#fff0b2')
      bobGrad.addColorStop(0.65, '#cfa043')
      bobGrad.addColorStop(1, '#754c18')
      ctx.fillStyle = bobGrad
      ctx.strokeStyle = '#472c0e'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(0, 92, 17, 0, PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Brass mounting bridge connecting the 3 gears
      ctx.strokeStyle = '#7b5628'
      ctx.lineWidth = 4.5
      ctx.beginPath()
      ctx.moveTo(112, 94)
      ctx.lineTo(220, 68)
      ctx.lineTo(328, 94)
      ctx.stroke()

      const flags = alignedFlags()
      GEAR_SPECS.forEach((g, i) => {
        drawGear(g, displayAngles[i], flags[i])
      })

      for (const sp of brassSparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = sp.color
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.2 * a + 0.8, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    gearBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        safeClick()
        rotateGear(i, false)
      })
    })
    stage.querySelector('[data-action="release-spring"]').addEventListener('click', () => {
      safeClick()
      releaseSpring()
    })
    stage.querySelector('[data-action="align-gear"]').addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      const next = phases.findIndex((v, i) => v !== TARGET[i])
      if (next >= 0) rotateGear(next, true)
    })

    const onCanvasDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      for (let i = 0; i < GEAR_SPECS.length; i++) {
        if (hypot(pt.x - GEAR_SPECS[i].x, pt.y - GEAR_SPECS[i].y) <= GEAR_SPECS[i].r + 12) {
          safeClick()
          rotateGear(i, false)
          return
        }
      }
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Pista del relojero', () => {
      const idx = phases.findIndex((v, i) => v !== TARGET[i])
      if (idx === -1) {
        hint('Las tres ruedas ya están engranadas.')
        return
      }
      const stepsLeft = (STEPS - phases[idx]) % STEPS
      hint(
        'Gira la Rueda ' +
          GEAR_SPECS[idx].roman +
          ' (' +
          GEAR_SPECS[idx].label +
          ') ' +
          stepsLeft +
          ' paso(s) más hasta alinear su rubí con la muesca superior.',
      )
    })
    addTool('Reiniciar ruedas', () => {
      phases = [5, 6, 4]
      tension = 22
      pendulumReleased = false
      brassSparks.length = 0
      updateHud()
      hint('Las tres ruedas vuelven a su detención inicial.')
      drawReloj()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3') {
        rotateGear(Number(k) - 1, false)
        return true
      }
      if (k === '4') {
        releaseSpring()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      for (let i = 0; i < GEAR_SPECS.length; i++) {
        const targetAngle = (phases[i] * PI * 2) / STEPS
        let diff = targetAngle - displayAngles[i]
        while (diff > PI) diff -= PI * 2
        while (diff < -PI) diff += PI * 2
        displayAngles[i] += diff * min(1, sdt * 12)
      }
      for (let i = brassSparks.length - 1; i >= 0; i--) {
        const sp = brassSparks[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          brassSparks.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
      }
      drawReloj()
    }

    updateHud()
    hint('Lleva el rubí dorado de cada rueda hasta la muesca superior (0°) sin tensar de más el muelle.')
    drawReloj()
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
