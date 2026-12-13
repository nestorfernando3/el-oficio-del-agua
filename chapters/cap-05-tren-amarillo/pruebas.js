// Pruebas táctiles originales del Capítulo 5 — El tren amarillo y el salitre.
// Código bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

const { PI, abs, cos, hypot, max, min, round, sin } = Math

const STYLE_ID = 'cap5-pruebas-style'

const DEFAULTS = {
  cap5_senales: {
    titulo: 'Las señales de la vía y el vapor',
    intro:
      '«El tren no entra a ciegas en la estación», advierte el Maquinista junto a las palancas de hierro. «Abre los tres semáforos y purga la caldera hasta la franja verde.»',
    susurros: [
      'El primer semáforo levanta su brazo verde con un golpe limpio de hierro.',
      'Dos agujas ya apuntan al andén de madera; falta liberar el último tramo.',
      'La vía queda franca; solo falta ajustar la presión de vapor en la franja verde.',
    ],
  },
  cap5_cine: {
    titulo: 'La manivela del cinematógrafo',
    intro:
      '«La luz no miente, pero tiembla si se apura la mano», dice la Proyeccionista ajustando la linterna de latón. «Templa el ritmo de la manivela y el foco del obturador para revelar tres carretes.»',
    susurros: [
      'El primer carrete fija sobre el lienzo las canoas del río antiguo.',
      'Las luces de la caravana del hielo brillan con nitidez dorada en el segundo rollo.',
      'Solo falta templar el último carrete: la llegada del tren amarillo entre flores.',
    ],
  },
  cap5_flores: {
    titulo: 'La cosecha de flores amarillas',
    intro:
      'La brisa del mediodía desprende una llovizna dorada sobre el quiosco de la estación. Guía la cesta tejida a través del viento para trenzar cuatro guirnaldas festivas.',
    susurros: [
      'Primera guirnalda trenzada: el alero de madera empieza a vestirse de oro.',
      'Dos guirnaldas frescas perfuman el andén bajo el sol de mediodía.',
      'Tres guirnaldas listas; una última ráfaga dorada cerrará el arco festivo.',
    ],
  },
}

function ensureStyles() {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
#panel:has(.cap5-stage) {
  padding: 1.5vh 0;
}
#panel:has(.cap5-stage) > article {
  width: min(39rem, 94vw);
  padding: 1.15rem clamp(1.2rem, 2.5vw, 2rem);
}
#trial:has(.cap5-stage) h2 {
  font-size: clamp(1.38rem, 2.2vw, 1.76rem);
  line-height: 1.12;
  margin-bottom: 0.25rem;
  padding-right: 2.6rem;
}
#trial:has(.cap5-stage) .voice {
  font-size: 0.96rem;
  line-height: 1.28;
  margin-block: 0.22rem 0.4rem;
}
#trial:has(.cap5-stage) .rule {
  font-size: 0.86rem;
  line-height: 1.25;
  padding-top: 0.4rem;
  margin-bottom: 0;
}
#trial:has(.cap5-stage) .feedback {
  font-size: 0.86rem;
  line-height: 1.25;
  margin-top: 0.35rem;
}
#trial:has(.cap5-stage) .tools {
  margin-top: 0.42rem;
  gap: 0.42rem;
  justify-content: center;
}
#trial:has(.cap5-stage) .tools button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.42rem 0.82rem;
  font-size: 0.88rem;
}
#trial .cap5-stage {
  display: grid;
  gap: 0.38rem;
  margin: 0.4rem auto 0;
  width: 100%;
  max-width: 416px;
  min-width: 0;
  box-sizing: border-box;
}
#trial .cap5-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.6rem;
  padding: 0.28rem 0.56rem;
  border-radius: 6px;
  background: linear-gradient(180deg, #faf0cc, #efdc9e);
  border: 1px solid #b58d3e;
  color: #1f332d;
  font: 600 0.86rem/1.2 var(--ui, system-ui, sans-serif);
  min-width: 0;
}
#trial .cap5-status {
  color: #7d4014;
  font-weight: 700;
}
#trial .cap5-metric {
  color: #1c4a3e;
  font-variant-numeric: tabular-nums;
}
#trial .cap5-canvas-frame {
  position: relative;
  width: 100%;
  max-width: 392px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #9d7632;
  background: #1c2224;
  box-shadow:
    inset 0 0 0 1px #ffe28455,
    0 6px 16px #16201a30;
}
#trial .cap5-canvas {
  display: block;
  width: 100%;
  max-width: 392px;
  max-height: 196px;
  height: auto;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}
#trial .cap5-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.36rem;
  width: 100%;
  min-width: 0;
}
#trial .cap5-grid3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.34rem;
  width: 100%;
  min-width: 0;
}
#trial .cap5-dpad {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.34rem;
  justify-content: center;
}
#trial .cap5-stage button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.36rem 0.64rem;
  border-radius: 6px;
  border: 1px solid #a67c35;
  background: linear-gradient(180deg, #274842, #18312d);
  color: #fff6dc;
  font: 600 0.88rem/1.15 var(--ui, system-ui, sans-serif);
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
#trial .cap5-stage button:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #325e56, #1d403b);
  border-color: #ffd76b;
}
#trial .cap5-stage button:focus-visible {
  outline: 3px solid #8c471b;
  outline-offset: 2px;
}
#trial .cap5-stage button.cap5-dir {
  width: 46px;
  padding: 0;
  font-size: 1.1rem;
  line-height: 1;
}
#trial .cap5-stage button.cap5-accent {
  background: linear-gradient(180deg, #c6861e, #8f4e16);
  border-color: #ffe082bb;
  color: #fffaf0;
  flex: 1 1 140px;
}
#trial .cap5-stage button.cap5-accent:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #d79628, #a35a1a);
  border-color: #ffea9f;
}
#trial .cap5-stage button.cap5-open {
  background: linear-gradient(180deg, #1f7b58, #14543d);
  border-color: #8bf0b8;
  color: #f3fff8;
  box-shadow: 0 0 10px #4ad99155;
}
#trial .cap5-grid3 button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.08rem;
  min-height: 44px;
  padding: 0.28rem 0.24rem;
  text-align: center;
}
#trial .cap5-grid3 .s-title {
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.1;
}
#trial .cap5-grid3 .s-state {
  font-size: 0.74rem;
  color: #ffd97a;
}
#trial .cap5-grid3 button.cap5-open .s-state {
  color: #b4ffd5;
}
#trial .cap5-slider-box {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.24rem 0.65rem;
  padding: 0.34rem 0.56rem;
  border-radius: 6px;
  background: #f9ecc4;
  border: 1px solid #b58d3e;
  color: #1f332d;
  min-width: 0;
}
#trial .cap5-slider-col {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
}
#trial .cap5-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem;
  font: 600 0.82rem/1.15 var(--ui, system-ui, sans-serif);
}
#trial .cap5-slider-box input[type='range'] {
  width: 100%;
  min-height: 44px;
  margin: 0;
  accent-color: #b66c19;
  cursor: pointer;
}
@media (max-width: 419px) {
  #trial .cap5-slider-box {
    grid-template-columns: minmax(0, 1fr);
  }
  #trial .cap5-bar {
    padding: 0.26rem 0.45rem;
    font-size: 0.8rem;
  }
  #trial .cap5-stage button {
    padding: 0.36rem 0.48rem;
    font-size: 0.82rem;
  }
  #trial .cap5-grid3 {
    gap: 0.26rem;
  }
  #trial .cap5-grid3 .s-title {
    font-size: 0.72rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  #trial .cap5-stage button {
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

export function runCap5Trial({
  id = 'cap5_senales',
  area,
  entry = null,
  art = null,
  tone = null,
  sfx = null,
  won = null,
}) {
  ensureStyles()
  const trialId = id === 'cap5_cine' || id === 'cap5_flores' ? id : 'cap5_senales'
  const meta = { ...DEFAULTS[trialId], ...(entry || {}) }

  const safeTone = (freq, dur = 0.24, delay = 0, vol = 0.055) => {
    try {
      tone?.(freq, dur, delay, vol)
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
    '</p><div class="rule"></div><div class="cap5-stage" data-cap5-trial="' +
    trialId +
    '"></div><div class="feedback" aria-live="polite"></div><div class="tools"></div>'

  const q = (sel) => area.querySelector(sel)
  const stage = q('.cap5-stage')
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
      safeTone(554.37, 0.5, 0.1)
      safeTone(659.25, 0.72, 0.2)
    }
    try {
      won?.()
    } catch {}
  }

  let onTick = () => {}
  let onKey = () => false

  // =========================================================================
  // PRUEBA 1 · cap5_senales — Agujas de vía, 3 semáforos y caldera de vapor
  // =========================================================================
  if (trialId === 'cap5_senales') {
    setRule(
      'Abre los 3 semáforos (clic o teclas 1–3) y purga la caldera (Espacio) en la franja verde (42–68 PSI) para recibir el tren amarillo.',
    )

    const W = 440
    const H = 220
    const GREEN_LO = 42
    const GREEN_HI = 68
    const STATE_LABELS = ['Vía libre', 'Desvío', 'Alto']

    const semaphores = [
      { id: 0, label: 'Semáforo I', x: 114, y: 92, state: 1, armAngle: 0.4 },
      { id: 1, label: 'Aguja central', x: 186, y: 92, state: 2, armAngle: 0.85 },
      { id: 2, label: 'Semáforo II', x: 258, y: 92, state: 1, armAngle: 0.4 },
    ]

    let pressure = 84
    let trainX = 48
    let arrivalProgress = 0
    let whistlePlayed = false
    const puffs = []

    stage.innerHTML =
      '<div class="cap5-bar"><span class="cap5-status" data-status>0 / 3 semáforos abiertos</span><span class="cap5-metric" data-psi>Caldera: 84 PSI</span></div>' +
      '<div class="cap5-canvas-frame"><canvas class="cap5-canvas" width="440" height="220" role="img" aria-label="Patio ferroviario con tres semáforos de vía, manómetro de vapor y locomotora amarilla rumbo al andén."></canvas></div>' +
      '<div class="cap5-grid3" role="group" aria-label="Semáforos de la vía">' +
      semaphores
        .map(
          (s, idx) =>
            '<button type="button" data-sem="' +
            idx +
            '"><span class="s-title">' +
            (idx + 1) +
            ' · ' +
            s.label +
            '</span><span class="s-state">' +
            STATE_LABELS[s.state] +
            '</span></button>',
        )
        .join('') +
      '</div>' +
      '<div class="cap5-controls">' +
      '<button type="button" data-action="vent-steam">Purgar vapor (Espacio)</button>' +
      '<button type="button" class="cap5-accent" data-action="align-track">Alinear vía y caldera</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const psiEl = stage.querySelector('[data-psi]')
    const semBtns = Array.from(stage.querySelectorAll('[data-sem]'))

    const openCount = () => semaphores.filter((s) => s.state === 0).length
    const pressureInGreen = () => pressure >= GREEN_LO && pressure <= GREEN_HI

    function spawnSteam(x, y, count = 8, tint = '#f9f6ea') {
      for (let i = 0; i < count; i++) {
        puffs.push({
          x: x + ((i * 7) % 14) - 7,
          y: y + ((i * 5) % 8) - 4,
          vx: -12 + ((i * 11) % 24),
          vy: -24 - ((i * 9) % 18),
          r: 3.5 + (i % 4) * 2.0,
          life: 0.72 + (i % 3) * 0.2,
          maxLife: 1.1,
          tint,
        })
      }
    }

    function updateHud() {
      const opened = openCount()
      const okPsi = pressureInGreen()
      statusEl.textContent = opened + ' / 3 semáforos' + (opened === 3 ? ' · Vía franca' : '')
      psiEl.textContent =
        'Caldera: ' +
        round(pressure) +
        ' PSI' +
        (okPsi ? ' (Verde)' : pressure > GREEN_HI ? ' (Alta)' : ' (Baja)')
      semBtns.forEach((btn, idx) => {
        const s = semaphores[idx]
        const open = s.state === 0
        btn.classList.toggle('cap5-open', open)
        btn.querySelector('.s-state').textContent = STATE_LABELS[s.state]
        btn.setAttribute('aria-pressed', String(open))
      })
    }

    function toggleSemaphore(idx) {
      if (!playing || disposed) return
      const s = semaphores[idx]
      if (!s) return
      s.state = (s.state + 1) % 3
      const open = s.state === 0
      safeTone(open ? 587.33 + idx * 70 : 280 + idx * 25, 0.16, 0, 0.05)
      const count = openCount()
      if (open && meta.susurros?.[count - 1]) {
        hint(s.label + ' en Vía libre. ' + meta.susurros[count - 1])
      } else {
        hint(s.label + ': ' + STATE_LABELS[s.state] + '.')
      }
      updateHud()
    }

    function ventSteam() {
      if (!playing || disposed) return
      if (pressure > 55) {
        pressure = clamp(pressure - 18, 22, 98)
      } else if (pressure < GREEN_LO) {
        pressure = clamp(pressure + 16, 22, 98)
      } else {
        pressure = 55
      }
      spawnSteam(392, 74, 11, '#ffffff')
      spawnSteam(trainX + 18, 134, 6, '#fff8dd')
      safeTone(215, 0.18, 0, 0.045)
      safeTone(320, 0.14, 0.05, 0.035)
      hint(
        pressureInGreen()
          ? 'Vapor en banda verde (' + round(pressure) + ' PSI). ' + (openCount() === 3 ? 'El tren amarillo entra al andén.' : 'Abre los semáforos restantes.')
          : 'Válvula purgada: ' + round(pressure) + ' PSI.',
      )
      updateHud()
    }

    function alignStep() {
      if (!playing || disposed) return
      const closedIdx = semaphores.findIndex((s) => s.state !== 0)
      if (closedIdx >= 0) {
        semaphores[closedIdx].state = 0
        safeTone(622 + closedIdx * 65, 0.2, 0, 0.055)
        const count = openCount()
        hint(
          semaphores[closedIdx].label +
            ' alineado en Vía libre (' +
            count +
            ' / 3).' +
            (count === 3 && !pressureInGreen() ? ' Ahora purga la caldera a la banda verde.' : ''),
        )
        updateHud()
        return
      }
      pressure = 55
      spawnSteam(392, 74, 12, '#ffffff')
      spawnSteam(trainX + 18, 134, 8, '#fff7d4')
      safeTone(523.25, 0.28, 0, 0.055)
      safeTone(659.25, 0.34, 0.08, 0.05)
      hint('Vía franca y caldera a 55 PSI: el tren amarillo se desliza hacia el andén.')
      updateHud()
    }

    function drawSenales() {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 134)
      skyGrad.addColorStop(0, '#4f99bf')
      skyGrad.addColorStop(0.62, '#9ed1da')
      skyGrad.addColorStop(1, '#f4e3ae')
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, W, H)

      // Distant warm sun
      ctx.fillStyle = '#fff3b8'
      ctx.beginPath()
      ctx.arc(68, 36, 17, 0, PI * 2)
      ctx.fill()

      // Gravel ballast & sunny sand ground
      ctx.fillStyle = '#c8aa74'
      ctx.fillRect(0, 128, W, H - 128)
      ctx.fillStyle = '#8d785b'
      ctx.fillRect(0, 154, W - 78, 38)

      // Wooden station canopy on right-center (clear of Semaphore 3 & brass gauge)
      ctx.fillStyle = '#7b4927'
      ctx.fillRect(294, 102, 66, 52)
      ctx.fillStyle = '#c97a2c'
      ctx.beginPath()
      ctx.moveTo(286, 104)
      ctx.lineTo(327, 82)
      ctx.lineTo(364, 104)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#f5dfb2'
      ctx.fillRect(301, 114, 52, 16)
      ctx.fillStyle = '#4f2c15'
      ctx.font = '700 8px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('MACONDO', 327, 125)

      // Railway sleepers
      ctx.fillStyle = '#53351f'
      for (let sx = 12; sx < 358; sx += 16) {
        ctx.fillRect(sx, 160, 8, 28)
      }
      // Siding branch indicator
      ctx.strokeStyle = openCount() === 3 ? '#6d5e4a' : '#b88c52'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(160, 166)
      ctx.quadraticCurveTo(212, 166, 255, 200)
      ctx.stroke()

      // Main iron rails
      ctx.strokeStyle = openCount() === 3 ? '#f5df86' : '#cfd6dc'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, 166)
      ctx.lineTo(362, 166)
      ctx.moveTo(0, 180)
      ctx.lineTo(362, 180)
      ctx.stroke()

      // 3 mechanical semaphores
      for (const s of semaphores) {
        const open = s.state === 0
        ctx.fillStyle = '#2d3738'
        ctx.fillRect(s.x - 3, s.y - 28, 6, 94)
        ctx.fillStyle = '#5a4326'
        ctx.fillRect(s.x - 9, s.y + 62, 18, 6)

        ctx.save()
        ctx.translate(s.x, s.y - 16)
        ctx.rotate(s.armAngle)
        ctx.fillStyle = open ? '#2eb872' : s.state === 1 ? '#e8a832' : '#cf3e2c'
        ctx.fillRect(0, -4.5, 28, 9)
        ctx.fillStyle = '#fff9e6'
        ctx.fillRect(18, -4.5, 4.5, 9)
        ctx.restore()

        const lampColor = open ? '#4ef29b' : s.state === 1 ? '#ffd04d' : '#ff5642'
        ctx.fillStyle = '#1b2223'
        ctx.beginPath()
        ctx.arc(s.x, s.y - 16, 8.5, 0, PI * 2)
        ctx.fill()
        ctx.fillStyle = lampColor
        ctx.beginPath()
        ctx.arc(s.x, s.y - 16, 5, 0, PI * 2)
        ctx.fill()

        ctx.fillStyle = '#1b2824'
        ctx.font = '700 10px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(String(s.id + 1), s.x, s.y - 34)
      }

      // Yellow locomotive gliding along track
      ctx.save()
      ctx.translate(trainX, 144)
      ctx.fillStyle = '#2c2b29'
      ctx.beginPath()
      ctx.moveTo(32, 22)
      ctx.lineTo(42, 31)
      ctx.lineTo(30, 31)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#e7b924'
      ctx.fillRect(-28, 4, 60, 22)
      ctx.fillStyle = '#c98817'
      ctx.fillRect(-32, -8, 24, 34)
      ctx.fillStyle = '#1e353d'
      ctx.fillRect(-27, -2, 14, 10)
      ctx.fillStyle = '#7d3a18'
      ctx.fillRect(-35, -11, 30, 4)
      ctx.fillStyle = '#2d3133'
      ctx.fillRect(15, -11, 8, 16)
      ctx.fillStyle = '#f8d664'
      ctx.beginPath()
      ctx.arc(4, 4, 6.5, PI, 0)
      ctx.fill()
      if (openCount() === 3 && pressureInGreen()) {
        const beam = ctx.createLinearGradient(32, 10, 104, 10)
        beam.addColorStop(0, 'rgba(255, 242, 166, 0.72)')
        beam.addColorStop(1, 'rgba(255, 242, 166, 0)')
        ctx.fillStyle = beam
        ctx.beginPath()
        ctx.moveTo(32, 8)
        ctx.lineTo(104, -6)
        ctx.lineTo(104, 28)
        ctx.lineTo(32, 16)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = '#252422'
      for (const wx of [-20, -3, 13, 26]) {
        ctx.beginPath()
        ctx.arc(wx, 28, 6, 0, PI * 2)
        ctx.fill()
        ctx.fillStyle = '#f2c94c'
        ctx.beginPath()
        ctx.arc(wx, 28, 2, 0, PI * 2)
        ctx.fill()
        ctx.fillStyle = '#252422'
      }
      ctx.restore()

      // Steam puffs
      for (const pf of puffs) {
        const a = clamp(pf.life / pf.maxLife, 0, 1)
        ctx.fillStyle = pf.tint
        ctx.globalAlpha = a * 0.78
        ctx.beginPath()
        ctx.arc(pf.x, pf.y, pf.r * (1.35 - a * 0.35), 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Right-hand brass boiler pressure gauge panel
      ctx.fillStyle = '#1f2b29'
      ctx.fillRect(366, 10, 62, 200)
      ctx.strokeStyle = '#d3a241'
      ctx.lineWidth = 2
      ctx.strokeRect(366, 10, 62, 200)

      ctx.fillStyle = '#f7e6b2'
      ctx.font = '700 9px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('VAPOR', 397, 25)

      const gx = 385
      const gy = 34
      const gw = 24
      const gh = 148
      ctx.fillStyle = '#101817'
      ctx.fillRect(gx, gy, gw, gh)

      const greenTop = gy + gh * (1 - GREEN_HI / 100)
      const greenBot = gy + gh * (1 - GREEN_LO / 100)
      ctx.fillStyle = 'rgba(48, 209, 124, 0.36)'
      ctx.fillRect(gx + 1, greenTop, gw - 2, greenBot - greenTop)
      ctx.strokeStyle = '#5ef2a5'
      ctx.lineWidth = 1.5
      ctx.strokeRect(gx + 1, greenTop, gw - 2, greenBot - greenTop)

      const fillH = gh * clamp(pressure / 100, 0, 1)
      ctx.fillStyle = pressureInGreen() ? '#45e08f' : pressure > GREEN_HI ? '#ef6142' : '#e8b647'
      ctx.fillRect(gx + 4, gy + gh - fillH, gw - 8, fillH)

      const needleY = gy + gh - fillH
      ctx.fillStyle = '#fff6d8'
      ctx.fillRect(gx - 5, needleY - 2, gw + 10, 4)

      ctx.fillStyle = '#ffe596'
      ctx.font = '700 10px sans-serif'
      ctx.fillText(round(pressure) + ' PSI', 397, 200)
    }

    semBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        safeClick()
        toggleSemaphore(idx)
      })
    })
    stage.querySelector('[data-action="vent-steam"]').addEventListener('click', () => {
      safeClick()
      ventSteam()
    })
    stage.querySelector('[data-action="align-track"]').addEventListener('click', () => {
      safeClick()
      alignStep()
    })

    const onCanvasDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      if (pt.x >= 364) {
        safeClick()
        ventSteam()
        return
      }
      for (let i = 0; i < semaphores.length; i++) {
        if (abs(pt.x - semaphores[i].x) <= 32 && pt.y >= 42 && pt.y <= 172) {
          safeClick()
          toggleSemaphore(i)
          return
        }
      }
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Pista ferroviaria', () => {
      const closed = semaphores.find((s) => s.state !== 0)
      if (closed) {
        hint('Pulsa ' + (closed.id + 1) + ' hasta que ' + closed.label + ' muestre luz verde (Vía libre).')
      } else if (!pressureInGreen()) {
        hint('Pulsa Espacio para purgar la caldera hasta situar el indicador entre 42 y 68 PSI.')
      } else {
        hint('La vía está franca y el vapor estable; espera a que la locomotora amarilla llegue al andén.')
      }
    })

    addTool('Reiniciar agujas', () => {
      semaphores[0].state = 1
      semaphores[1].state = 2
      semaphores[2].state = 1
      pressure = 84
      trainX = 48
      arrivalProgress = 0
      whistlePlayed = false
      puffs.length = 0
      updateHud()
      hint('Agujas y caldera devueltas a su punto inicial.')
      drawSenales()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3') {
        toggleSemaphore(Number(k) - 1)
        return true
      }
      if (k === ' ' || k === 'spacebar') {
        ventSteam()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)

      for (const s of semaphores) {
        const targetAngle = s.state === 0 ? -0.62 : s.state === 1 ? 0.15 : 0.78
        s.armAngle += (targetAngle - s.armAngle) * min(1, sdt * 10)
      }

      const ready = openCount() === 3 && pressureInGreen()
      if (!ready) {
        pressure = clamp(pressure + 3.4 * sdt, 18, 98)
      }

      const targetTrainX = ready ? 268 : 48 + openCount() * 32
      trainX += (targetTrainX - trainX) * min(1, sdt * (ready ? 3.8 : 4.5))
      if (round(elapsed * 20) % 5 === 0 && puffs.length < 36) {
        spawnSteam(trainX + 19, 132, 1, '#fffdf3')
      }

      for (let i = puffs.length - 1; i >= 0; i--) {
        const pf = puffs[i]
        pf.life -= sdt
        if (pf.life <= 0) {
          puffs.splice(i, 1)
          continue
        }
        pf.x += pf.vx * sdt
        pf.y += pf.vy * sdt
      }

      if (ready) {
        if (!whistlePlayed) {
          whistlePlayed = true
          safeTone(392, 0.35, 0, 0.05)
          safeTone(493.88, 0.45, 0.08, 0.045)
        }
        arrivalProgress += sdt
        if (arrivalProgress >= 0.55) {
          trainX = 268
          updateHud()
          drawSenales()
          finish()
          return
        }
      } else {
        arrivalProgress = max(0, arrivalProgress - sdt * 0.8)
      }

      updateHud()
      drawSenales()
    }

    updateHud()
    hint('Abre los tres semáforos y purga el vapor hacia la banda verde.')
    drawSenales()
  }

  // =========================================================================
  // PRUEBA 2 · cap5_cine — Cinematógrafo de manivela (3 carretes de memoria)
  // =========================================================================
  else if (trialId === 'cap5_cine') {
    setRule(
      'Ajusta el ritmo de la manivela (W/S o deslizador) y la rueda de foco (A/D o deslizador) hasta enfocar los 3 carretes dorados.',
    )

    const W = 440
    const H = 220
    const REELS = [
      { id: 'rio', title: 'Carrete I · Las canoas del río', targetTempo: 16, targetFocus: 34 },
      { id: 'hielo', title: 'Carrete II · La caravana del hielo', targetTempo: 20, targetFocus: 68 },
      { id: 'tren', title: 'Carrete III · El tren amarillo', targetTempo: 18, targetFocus: 50 },
    ]

    let reelIdx = 0
    let tempo = 12
    let focus = 78
    let lockCharge = 0
    let sprocketOffset = 0
    let syncAssist = false
    let dragging = false

    stage.innerHTML =
      '<div class="cap5-bar"><span class="cap5-status" data-status>Carrete 1 / 3</span><span class="cap5-metric" data-clarity>Nitidez: 0%</span></div>' +
      '<div class="cap5-canvas-frame"><canvas class="cap5-canvas" width="440" height="220" role="img" aria-label="Pantalla de cinematógrafo silente con perforaciones de celuloide y escenas doradas de Macondo por enfocar."></canvas></div>' +
      '<div class="cap5-slider-box">' +
      '<div class="cap5-slider-col"><div class="cap5-slider-head"><label for="cap5-tempo">Manivela</label><span data-tempo-val>12.0 fps</span></div>' +
      '<input id="cap5-tempo" type="range" min="10" max="26" step="0.5" value="12" data-tempo></div>' +
      '<div class="cap5-slider-col"><div class="cap5-slider-head"><label for="cap5-focus">Foco</label><span data-focus-val>78°</span></div>' +
      '<input id="cap5-focus" type="range" min="0" max="100" step="1" value="78" data-focus></div>' +
      '</div>' +
      '<div class="cap5-controls">' +
      '<button type="button" class="cap5-accent" data-action="sync-reel">Templar manivela y foco</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const clarityEl = stage.querySelector('[data-clarity]')
    const tempoInput = stage.querySelector('[data-tempo]')
    const focusInput = stage.querySelector('[data-focus]')
    const tempoValEl = stage.querySelector('[data-tempo-val]')
    const focusValEl = stage.querySelector('[data-focus-val]')

    function getClarity() {
      const r = REELS[reelIdx]
      if (!r) return 1
      const tempoErr = abs(tempo - r.targetTempo) / 8
      const focusErr = abs(focus - r.targetFocus) / 48
      return clamp(1 - hypot(tempoErr, focusErr), 0, 1)
    }

    function updateHud() {
      const clarityPct = round(getClarity() * 100)
      const r = REELS[min(reelIdx, REELS.length - 1)]
      statusEl.textContent = r.title + ' (' + reelIdx + ' / 3)'
      clarityEl.textContent = 'Nitidez: ' + clarityPct + '%'
      tempoInput.value = String(tempo)
      focusInput.value = String(round(focus))
      tempoValEl.textContent = tempo.toFixed(1) + ' fps'
      focusValEl.textContent = round(focus) + '°'
    }

    function drawReelScene(reelId, clarity) {
      const sx = 46
      const sy = 18
      const sw = 348
      const sh = 184

      const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, 195)
      bg.addColorStop(0, clarity > 0.8 ? '#fff3cc' : '#dfd2b1')
      bg.addColorStop(0.75, '#bfa573')
      bg.addColorStop(1, '#5d472b')
      ctx.fillStyle = bg
      ctx.fillRect(sx, sy, sw, sh)

      const blur = (1 - clarity) * 15
      const passes = blur > 1.5 ? [-blur, blur, 0] : [0]

      for (const off of passes) {
        ctx.save()
        ctx.translate(off, off * 0.35)
        ctx.globalAlpha = off === 0 ? 0.52 + clarity * 0.48 : 0.22

        if (reelId === 'rio') {
          ctx.fillStyle = '#3c2c1b'
          ctx.beginPath()
          ctx.arc(312, 62, 18, 0, PI * 2)
          ctx.fill()
          ctx.fillStyle = '#6f5129'
          ctx.fillRect(sx, 134, sw, 68)
          ctx.fillStyle = '#24180c'
          ctx.beginPath()
          ctx.moveTo(132, 148)
          ctx.quadraticCurveTo(220, 168, 308, 146)
          ctx.lineTo(292, 156)
          ctx.lineTo(148, 156)
          ctx.closePath()
          ctx.fill()
          ctx.fillRect(204, 114, 11, 36)
          ctx.beginPath()
          ctx.arc(210, 108, 7, 0, PI * 2)
          ctx.fill()
          ctx.strokeStyle = '#fff5cf'
          ctx.lineWidth = 2
          for (let i = 0; i < 4; i++) {
            ctx.beginPath()
            ctx.moveTo(96 + i * 56, 168 + (i % 2) * 10)
            ctx.lineTo(148 + i * 56, 168 + (i % 2) * 10)
            ctx.stroke()
          }
        } else if (reelId === 'hielo') {
          ctx.fillStyle = '#332214'
          ctx.beginPath()
          ctx.moveTo(110, 164)
          ctx.lineTo(220, 62)
          ctx.lineTo(330, 164)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = '#f8ebc2'
          ctx.beginPath()
          ctx.moveTo(220, 96)
          ctx.lineTo(252, 128)
          ctx.lineTo(238, 166)
          ctx.lineTo(202, 166)
          ctx.lineTo(188, 128)
          ctx.closePath()
          ctx.fill()
          ctx.strokeStyle = '#24180c'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(64, 74)
          ctx.quadraticCurveTo(220, 102, 376, 74)
          ctx.stroke()
        } else {
          ctx.fillStyle = '#291a0d'
          ctx.fillRect(112, 112, 174, 46)
          ctx.fillRect(108, 86, 50, 72)
          ctx.fillRect(244, 84, 20, 30)
          for (const wx of [132, 170, 212, 254]) {
            ctx.beginPath()
            ctx.arc(wx, 162, 13, 0, PI * 2)
            ctx.fill()
          }
          ctx.fillStyle = '#ffe272'
          for (let i = 0; i < 14; i++) {
            const fx = 72 + ((i * 53 + round(elapsed * 24)) % 300)
            const fy = 36 + ((i * 31 + round(elapsed * 28)) % 140)
            ctx.beginPath()
            ctx.ellipse(fx, fy, 5, 3, i * 0.5, 0, PI * 2)
            ctx.fill()
          }
        }
        ctx.restore()
      }

      if (clarity < 0.92) {
        ctx.strokeStyle = 'rgba(40, 26, 12, ' + ((1 - clarity) * 0.35).toFixed(2) + ')'
        ctx.lineWidth = 1
        for (let i = 0; i < 4; i++) {
          const lx = sx + ((i * 89 + round(elapsed * 140)) % sw)
          ctx.beginPath()
          ctx.moveTo(lx, sy)
          ctx.lineTo(lx, sy + sh)
          ctx.stroke()
        }
      }
    }

    function drawCine() {
      ctx.fillStyle = '#231214'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#120c0c'
      ctx.fillRect(10, 12, 28, H - 24)
      ctx.fillRect(W - 38, 12, 28, H - 24)
      ctx.fillStyle = '#d7b46a'
      for (let y = -16 + (sprocketOffset % 22); y < H - 12; y += 22) {
        if (y >= 16 && y <= H - 26) {
          ctx.fillRect(16, y, 16, 9)
          ctx.fillRect(W - 32, y, 16, 9)
        }
      }

      const clarity = getClarity()
      const currentReel = REELS[min(reelIdx, REELS.length - 1)]
      drawReelScene(currentReel.id, clarity)

      ctx.strokeStyle = clarity > 0.85 ? '#ffe074' : '#b7893a'
      ctx.lineWidth = 3
      ctx.strokeRect(46, 18, 348, 184)

      ctx.fillStyle = 'rgba(20, 12, 8, 0.72)'
      ctx.fillRect(68, 184, 304, 10)
      ctx.fillStyle = clarity > 0.82 ? '#ffd95e' : '#c68a39'
      ctx.fillRect(70, 186, 300 * clamp(lockCharge, 0, 1), 6)

      ctx.fillStyle = 'rgba(24, 14, 10, 0.72)'
      ctx.fillRect(68, 24, 304, 20)
      ctx.fillStyle = '#ffefc2'
      ctx.font = '700 11px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(currentReel.title, W * 0.5, 38)
    }

    tempoInput.addEventListener('input', () => {
      syncAssist = false
      tempo = clamp(Number(tempoInput.value) || 16, 10, 26)
      updateHud()
    })
    focusInput.addEventListener('input', () => {
      syncAssist = false
      focus = clamp(Number(focusInput.value) || 50, 0, 100)
      updateHud()
    })

    stage.querySelector('[data-action="sync-reel"]').addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      syncAssist = true
      const r = REELS[reelIdx]
      if (r) {
        hint('Templando manivela y lente hacia el punto dorado de ' + r.title + '…')
      }
    })

    const onPointerDown = (ev) => {
      if (!playing || disposed) return
      dragging = true
      syncAssist = false
      const pt = canvasPoint(canvas, ev)
      focus = clamp(((pt.x - 46) / 348) * 100, 0, 100)
      tempo = clamp(10 + ((202 - pt.y) / 184) * 16, 10, 26)
      updateHud()
    }
    const onPointerMove = (ev) => {
      if (!dragging || !playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      focus = clamp(((pt.x - 46) / 348) * 100, 0, 100)
      tempo = clamp(10 + ((202 - pt.y) / 184) * 16, 10, 26)
      updateHud()
    }
    const onPointerUp = () => {
      dragging = false
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    })

    addTool('Pista de cabina', () => {
      const r = REELS[reelIdx]
      if (!r) return
      hint(
        'Busca alrededor de ' +
          r.targetTempo +
          ' fps en la manivela y ' +
          r.targetFocus +
          '° en la rueda de foco.',
      )
    })

    addTool('Reiniciar carretes', () => {
      reelIdx = 0
      tempo = 12
      focus = 78
      lockCharge = 0
      syncAssist = false
      updateHud()
      hint('Proyector reiniciado al primer carrete.')
      drawCine()
    })

    onKey = (k) => {
      if (k === 'arrowleft' || k === 'a') {
        syncAssist = false
        focus = clamp(focus - 4, 0, 100)
        updateHud()
        return true
      }
      if (k === 'arrowright' || k === 'd') {
        syncAssist = false
        focus = clamp(focus + 4, 0, 100)
        updateHud()
        return true
      }
      if (k === 'arrowup' || k === 'w') {
        syncAssist = false
        tempo = clamp(tempo + 1, 10, 26)
        updateHud()
        return true
      }
      if (k === 'arrowdown' || k === 's') {
        syncAssist = false
        tempo = clamp(tempo - 1, 10, 26)
        updateHud()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      sprocketOffset += tempo * 6.5 * sdt

      const r = REELS[reelIdx]
      if (syncAssist && r) {
        tempo += (r.targetTempo - tempo) * min(1, sdt * 8)
        focus += (r.targetFocus - focus) * min(1, sdt * 8)
      }

      if (r && abs(tempo - r.targetTempo) <= 1.8 && abs(focus - r.targetFocus) <= 9) {
        lockCharge = clamp(lockCharge + sdt * 1.45, 0, 1)
        if (lockCharge >= 1) {
          reelIdx++
          lockCharge = 0
          syncAssist = false
          safeTone(523.25 + reelIdx * 90, 0.3, 0, 0.055)
          if (reelIdx >= REELS.length) {
            updateHud()
            drawCine()
            finish()
            return
          }
          const whisper = meta.susurros?.[reelIdx - 1] || 'Carrete revelado con nitidez.'
          hint(whisper)
          focus = reelIdx === 1 ? 26 : 82
          tempo = reelIdx === 1 ? 14 : 23
        }
      } else {
        lockCharge = max(0, lockCharge - sdt * 0.45)
      }

      updateHud()
      drawCine()
    }

    updateHud()
    hint('Ajusta la manivela y el foco hasta aclarar la imagen del primer carrete.')
    drawCine()
  }

  // =========================================================================
  // PRUEBA 3 · cap5_flores — Lluvia de flores amarillas (4 guirnaldas festivas)
  // =========================================================================
  else if (trialId === 'cap5_flores') {
    setRule(
      'Mueve la cesta tejida (puntero o ← / →) para atrapar flores amarillas en la brisa. Cada 3 flores trenzan una guirnalda; completa 4.',
    )

    const W = 440
    const H = 220
    const PETALS_PER_GARLAND = 3
    const TOTAL_GARLANDS = 4

    let basketX = W * 0.5
    const basketY = 182
    let caught = 0
    let garlands = 0
    let windPhase = 0
    let assistActive = false
    let dragging = false
    const held = { l: false, r: false }
    const sparkles = []

    const makePetal = (i, startY) => ({
      x: 42 + ((i * 79 + 25) % (W - 84)),
      y: startY,
      vy: 38 + (i % 4) * 10,
      swayAmp: 18 + (i % 3) * 10,
      swayFreq: 1.5 + (i % 4) * 0.35,
      phase: i * 1.15,
      rot: i * 0.7,
      size: 8.5 + (i % 3) * 1.6,
      golden: i % 3 === 0,
    })

    const petals = Array.from({ length: 9 }, (_, i) => makePetal(i, -16 - i * 26))

    stage.innerHTML =
      '<div class="cap5-bar"><span class="cap5-status" data-status>0 / 4 guirnaldas</span><span class="cap5-metric" data-petals>Flores en cesta: 0 / 3</span></div>' +
      '<div class="cap5-canvas-frame"><canvas class="cap5-canvas" width="440" height="220" role="img" aria-label="Cielo luminoso con lluvia de flores amarillas y una cesta tejida para trenzar cuatro guirnaldas festivas."></canvas></div>' +
      '<div class="cap5-controls">' +
      '<div class="cap5-dpad" role="group" aria-label="Mover cesta">' +
      '<button type="button" class="cap5-dir" data-move="l" aria-label="Mover cesta a la izquierda">←</button>' +
      '<button type="button" class="cap5-dir" data-move="r" aria-label="Mover cesta a la derecha">→</button>' +
      '</div>' +
      '<button type="button" class="cap5-accent" data-action="gather-garland">Guiar cesta hacia las flores</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const petalsEl = stage.querySelector('[data-petals]')

    function updateHud() {
      statusEl.textContent = garlands + ' / ' + TOTAL_GARLANDS + ' guirnaldas'
      const inCurrent = caught % PETALS_PER_GARLAND
      petalsEl.textContent =
        garlands >= TOTAL_GARLANDS
          ? 'Arco festivo completo'
          : 'Flores en cesta: ' + inCurrent + ' / ' + PETALS_PER_GARLAND
    }

    function spawnBloom(x, y) {
      for (let i = 0; i < 10; i++) {
        const a = (PI * 2 * i) / 10
        sparkles.push({
          x,
          y,
          vx: cos(a) * (36 + (i % 3) * 16),
          vy: sin(a) * (36 + (i % 3) * 16) - 16,
          life: 0.45 + (i % 3) * 0.1,
          maxLife: 0.65,
        })
      }
    }

    function drawBlossom(x, y, size, rot, golden) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      ctx.fillStyle = golden ? '#ffdf4d' : '#f7be2e'
      for (let p = 0; p < 5; p++) {
        ctx.rotate((PI * 2) / 5)
        ctx.beginPath()
        ctx.ellipse(size * 0.48, 0, size * 0.46, size * 0.28, 0, 0, PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#c46f12'
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.24, 0, PI * 2)
      ctx.fill()
      ctx.restore()
    }

    function drawFlores() {
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#3a8bb6')
      sky.addColorStop(0.62, '#86c6d2')
      sky.addColorStop(1, '#f3dfa7')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = 'rgba(255, 245, 190, 0.18)'
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.moveTo(40 + i * 140, 0)
        ctx.lineTo(110 + i * 140, 0)
        ctx.lineTo(185 + i * 140, H)
        ctx.lineTo(95 + i * 140, H)
        ctx.closePath()
        ctx.fill()
      }

      ctx.fillStyle = '#6c3e1e'
      ctx.fillRect(0, 0, W, 14)
      for (let g = 0; g < TOTAL_GARLANDS; g++) {
        const x0 = 18 + g * 102
        const x1 = x0 + 96
        const xm = (x0 + x1) * 0.5
        const woven = g < garlands
        ctx.strokeStyle = woven ? '#3c7a44' : 'rgba(92, 62, 34, 0.45)'
        ctx.lineWidth = woven ? 3.5 : 2
        ctx.beginPath()
        ctx.moveTo(x0, 14)
        ctx.quadraticCurveTo(xm, 38, x1, 14)
        ctx.stroke()
        if (woven) {
          for (let f = 1; f <= 5; f++) {
            const u = f / 6
            const fx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * xm + u * u * x1
            const fy = (1 - u) * (1 - u) * 14 + 2 * (1 - u) * u * 38 + u * u * 14
            drawBlossom(fx, fy, 5.6, f * 0.6, f % 2 === 0)
          }
        }
      }

      ctx.strokeStyle = 'rgba(255, 236, 158, 0.72)'
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(basketX - 44, basketY + 5 + sin(windPhase * 3) * 4)
      ctx.quadraticCurveTo(basketX, basketY + 15, basketX + 44, basketY + 5 - sin(windPhase * 3) * 4)
      ctx.stroke()

      for (const p of petals) {
        drawBlossom(p.x, p.y, p.size, p.rot, p.golden)
      }

      ctx.save()
      ctx.translate(basketX, basketY)
      ctx.fillStyle = '#c88e3d'
      ctx.beginPath()
      ctx.moveTo(-34, -8)
      ctx.lineTo(34, -8)
      ctx.lineTo(24, 20)
      ctx.lineTo(-24, 20)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#7c4c18'
      ctx.lineWidth = 2.2
      ctx.stroke()
      ctx.beginPath()
      for (let bx = -22; bx <= 22; bx += 11) {
        ctx.moveTo(bx, -7)
        ctx.lineTo(bx * 0.74, 19)
      }
      ctx.moveTo(-30, 2)
      ctx.lineTo(30, 2)
      ctx.moveTo(-26, 11)
      ctx.lineTo(26, 11)
      ctx.stroke()
      const inside = caught % PETALS_PER_GARLAND
      for (let i = 0; i < inside; i++) {
        drawBlossom(-12 + i * 12, -9, 6.2, i * 0.9, true)
      }
      ctx.fillStyle = '#8d571e'
      ctx.fillRect(-37, -11, 74, 6)
      ctx.restore()

      for (const sp of sparkles) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.fillStyle = '#fff08a'
        ctx.globalAlpha = a
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.6 * a + 0.8, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const dirBtns = stage.querySelectorAll('[data-move]')
    dirBtns.forEach((btn) => {
      const dir = btn.getAttribute('data-move')
      const down = () => {
        assistActive = false
        held[dir] = true
      }
      const up = () => {
        held[dir] = false
      }
      btn.addEventListener('pointerdown', down)
      btn.addEventListener('pointerup', up)
      btn.addEventListener('pointerleave', up)
      btn.addEventListener('click', () => {
        assistActive = false
        basketX = clamp(basketX + (dir === 'r' ? 38 : -38), 44, W - 44)
      })
    })

    stage.querySelector('[data-action="gather-garland"]').addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      assistActive = true
      hint('La brisa guía la cesta bajo las flores más cercanas…')
    })

    const onDown = (ev) => {
      if (!playing || disposed) return
      dragging = true
      assistActive = false
      basketX = clamp(canvasPoint(canvas, ev).x, 44, W - 44)
    }
    const onMove = (ev) => {
      if (!playing || disposed) return
      if (!dragging && ev.pointerType !== 'mouse') return
      if (dragging) {
        assistActive = false
        basketX = clamp(canvasPoint(canvas, ev).x, 44, W - 44)
      }
    }
    const onUp = () => {
      dragging = false
    }
    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    })

    addTool('Pista de la brisa', () => {
      hint('Anticipa el vaivén de las flores amarillas y colócate debajo antes de que toquen el suelo.')
    })

    addTool('Reiniciar cosecha', () => {
      basketX = W * 0.5
      caught = 0
      garlands = 0
      assistActive = false
      sparkles.length = 0
      petals.forEach((p, i) => Object.assign(p, makePetal(i, -16 - i * 26)))
      updateHud()
      hint('Cesta vacía: empieza una nueva cosecha bajo la lluvia dorada.')
      drawFlores()
    })

    onKey = (k) => {
      if (k === 'arrowleft' || k === 'a') {
        assistActive = false
        basketX = clamp(basketX - 30, 44, W - 44)
        return true
      }
      if (k === 'arrowright' || k === 'd') {
        assistActive = false
        basketX = clamp(basketX + 30, 44, W - 44)
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      windPhase += sdt

      const dir = (held.r ? 1 : 0) - (held.l ? 1 : 0)
      if (dir) {
        basketX = clamp(basketX + dir * 280 * sdt, 44, W - 44)
      } else if (assistActive) {
        let best = null
        let bestY = -999
        for (const p of petals) {
          if (p.y > -20 && p.y < basketY + 10 && p.y > bestY) {
            bestY = p.y
            best = p
          }
        }
        if (best) {
          const dx = best.x - basketX
          basketX = clamp(basketX + clamp(dx, -320 * sdt, 320 * sdt), 44, W - 44)
        }
      }

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i]
        p.y += p.vy * (assistActive ? 1.55 : 1) * sdt
        p.x = clamp(p.x + sin(windPhase * p.swayFreq + p.phase) * p.swayAmp * sdt, 24, W - 24)
        p.rot += 1.4 * sdt

        if (p.y >= basketY - 18 && p.y <= basketY + 20 && abs(p.x - basketX) <= 40) {
          caught++
          spawnBloom(p.x, basketY - 10)
          safeTone(587.33 + (caught % 6) * 55, 0.16, 0, 0.045)
          Object.assign(p, makePetal(i + caught, -14 - (i % 3) * 18))

          const newGarlands = Math.floor(caught / PETALS_PER_GARLAND)
          if (newGarlands > garlands) {
            garlands = newGarlands
            safeTone(783.99, 0.28, 0.04, 0.055)
            const whisper = meta.susurros?.[garlands - 1]
            hint(
              whisper ||
                'Guirnalda ' + garlands + ' / ' + TOTAL_GARLANDS + ' trenzada con flores amarillas.',
            )
            if (garlands >= TOTAL_GARLANDS) {
              updateHud()
              drawFlores()
              finish()
              return
            }
          }
          updateHud()
          continue
        }

        if (p.y > H + 18) {
          Object.assign(p, makePetal(i + round(elapsed * 10), -16))
        }
      }

      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i]
        sp.life -= sdt
        if (sp.life <= 0) {
          sparkles.splice(i, 1)
          continue
        }
        sp.x += sp.vx * sdt
        sp.y += sp.vy * sdt
      }

      updateHud()
      drawFlores()
    }

    updateHud()
    hint('Atrapa las flores amarillas con la cesta tejida para trenzar 4 guirnaldas.')
    drawFlores()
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
