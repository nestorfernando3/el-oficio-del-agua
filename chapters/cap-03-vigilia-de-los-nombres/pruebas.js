// Pruebas táctiles originales del Capítulo 3 — La vigilia de los nombres.
// Código bajo GPL-3.0; prosa y diseños originales bajo CC BY-SA 4.0.

const { PI, abs, cos, hypot, max, min, round, sin } = Math

const STYLE_ID = 'cap3-pruebas-style'

const DEFAULTS = {
  cap3_etiquetas: {
    titulo: 'Los letreros de la vigilia',
    intro:
      '«Si un objeto pierde su nombre en la madrugada, se vuelve neblina», dice Mateo tendiendo seis carteles recién escritos con tinta de nogal.',
    susurros: [
      'Un cartel prendido frena el avance de la neblina sobre la plaza.',
      'Dos nombres ya brillan en tinta dorada; el resto resiste la bruma lunar.',
      'Los vecinos vuelven a reconocer la voz de las cosas cotidianas.',
      'Solo quedan dos siluetas buscando su palabra exacta.',
      'Una última etiqueta bastará para devolverle contornos a la noche.',
    ],
  },
  cap3_botica: {
    titulo: 'El brebaje de la botica nocturna',
    intro:
      '«No buscamos borrar la vigilia de golpe, sino devolverle al cuerpo el sabor del descanso», murmura Amparo junto a los tres alambiques de vidrio.',
    susurros: [
      'La primera esencia encuentra su altura justa dentro del alambique.',
      'Dos vapores se mezclan con un timbre claro de vidrio tibio.',
      'El destilado respira en armonía; sostenlo un instante para llenar el frasco.',
    ],
  },
  cap3_sonidos_dormidos: {
    titulo: 'El telar de los sonidos dormidos',
    intro:
      '«El sueño no obedece al mandato, sino al compás manso del agua», explica Amparo al soltar el péndulo plateado sobre la pila nocturna.',
    susurros: [
      'La primera onda de arrullo cruza el estanque y templa los hilos del telar.',
      'Dos cadencias se entrelazan como brisa entre los almendros de la plaza.',
      'Tercer repique en compás: falta solo la última hebra para cerrar el manto del sueño.',
    ],
  },
}

function ensureStyles() {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
#panel:has(.cap3-stage) {
  padding: 1.4vh 0;
}
#panel:has(.cap3-stage) > article {
  width: min(40rem, 94vw);
  padding: 1.05rem clamp(1.15rem, 2.4vw, 1.9rem);
}
#trial:has(.cap3-stage) h2 {
  font-size: clamp(1.36rem, 2.1vw, 1.72rem);
  line-height: 1.12;
  margin-bottom: 0.25rem;
  padding-right: 2.6rem;
}
#trial:has(.cap3-stage) .voice {
  font-size: 0.96rem;
  line-height: 1.28;
  margin-block: 0.2rem 0.35rem;
}
#trial:has(.cap3-stage) .rule {
  font-size: 0.86rem;
  line-height: 1.25;
  padding-top: 0.38rem;
  margin-bottom: 0;
}
#trial:has(.cap3-stage) .feedback {
  font-size: 0.86rem;
  line-height: 1.25;
  margin-top: 0.32rem;
}
#trial:has(.cap3-stage) .tools {
  margin-top: 0.42rem;
  gap: 0.42rem;
  justify-content: center;
}
#trial:has(.cap3-stage) .tools button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.42rem 0.8rem;
  font-size: 0.88rem;
}
#trial .cap3-stage {
  display: grid;
  gap: 0.38rem;
  margin: 0.4rem auto 0;
  width: 100%;
  max-width: 540px;
  min-width: 0;
  box-sizing: border-box;
}
#trial .cap3-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.7rem;
  padding: 0.28rem 0.62rem;
  border-radius: 6px;
  background: linear-gradient(180deg, #1b274b, #121a36);
  border: 1px solid #6b7eb8;
  color: #edf2ff;
  font: 600 0.85rem/1.2 var(--ui, system-ui, sans-serif);
  min-width: 0;
}
#trial .cap3-status {
  color: #ffe08a;
  font-weight: 700;
}
#trial .cap3-metric {
  color: #c5d9ff;
  font-variant-numeric: tabular-nums;
}
#trial .cap3-canvas-frame {
  position: relative;
  width: 100%;
  max-width: 396px;
  margin: 0 auto;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #596fa8;
  background: #0b1226;
  box-shadow:
    inset 0 0 0 1px #c8dbff33,
    0 6px 18px #05091855;
}
#trial .cap3-canvas {
  display: block;
  width: 100%;
  max-width: 396px;
  height: auto;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}
#trial .cap3-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.38rem;
  width: 100%;
  min-width: 0;
}
#trial .cap3-tags-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.34rem;
  width: 100%;
  min-width: 0;
}
#trial .cap3-stage button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.36rem 0.56rem;
  border-radius: 6px;
  border: 1px solid #6b7eb8;
  background: linear-gradient(180deg, #21305b, #141e3c);
  color: #f4f7ff;
  font: 600 0.86rem/1.15 var(--ui, system-ui, sans-serif);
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
#trial .cap3-stage button:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #2b3f77, #1a274d);
  border-color: #ffe08a;
}
#trial .cap3-stage button:focus-visible {
  outline: 3px solid #ffe08a;
  outline-offset: 2px;
}
#trial .cap3-stage button.cap3-accent {
  background: linear-gradient(180deg, #b87c24, #875015);
  border-color: #ffe299cc;
  color: #fffaf0;
  flex: 1 1 160px;
}
#trial .cap3-stage button.cap3-accent:is(:hover, :focus-visible) {
  background: linear-gradient(180deg, #cf8e2d, #9c5e1a);
  border-color: #fff0bf;
}
#trial .cap3-stage button.cap3-selected {
  background: linear-gradient(180deg, #3c5499, #253870);
  border-color: #ffe08a;
  box-shadow: 0 0 10px #ffe08a66;
}
#trial .cap3-stage button.cap3-done {
  background: linear-gradient(180deg, #1b656c, #114149);
  border-color: #7ee8e2;
  color: #e9ffff;
  opacity: 0.88;
}
#trial .cap3-valves {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.36rem;
  width: 100%;
  min-width: 0;
}
#trial .cap3-valve-row {
  display: grid;
  gap: 0.16rem;
  padding: 0.28rem 0.42rem;
  border-radius: 6px;
  background: #141e3b;
  border: 1px solid #4d6296;
  color: #e8efff;
  min-width: 0;
}
#trial .cap3-valve-row.cap3-in-zone {
  border-color: #ffe08a;
  box-shadow: inset 0 0 0 1px #ffe08a44;
}
#trial .cap3-valve-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem;
  font: 600 0.78rem/1.15 var(--ui, system-ui, sans-serif);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
#trial .cap3-valve-ctrl {
  display: flex;
  align-items: center;
  gap: 0.24rem;
  min-width: 0;
}
#trial .cap3-valve-ctrl input[type='range'] {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: 44px;
  margin: 0;
  accent-color: #f0b951;
  cursor: pointer;
}
#trial .cap3-stage button.cap3-step-btn {
  width: 44px;
  min-width: 44px;
  padding: 0;
  font-size: 1.05rem;
  line-height: 1;
}
#trial .cap3-meter-box {
  display: grid;
  gap: 0.2rem;
  padding: 0.28rem 0.58rem;
  border-radius: 6px;
  background: #141e3b;
  border: 1px solid #596fa8;
  color: #edf2ff;
  font: 600 0.82rem/1.15 var(--ui, system-ui, sans-serif);
}
#trial .cap3-meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
#trial .cap3-meter-track {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #0a1022;
  border: 1px solid #495d91;
}
#trial .cap3-meter-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: linear-gradient(90deg, #5cc5d4, #ffe08a 75%, #fff5cc);
  transition: width 0.12s linear;
}
@media (max-width: 520px) {
  #trial .cap3-tags-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  #trial .cap3-valves {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 380px) {
  #trial .cap3-bar {
    padding: 0.26rem 0.45rem;
    font-size: 0.8rem;
  }
  #trial .cap3-stage button {
    padding: 0.34rem 0.42rem;
    font-size: 0.8rem;
  }
  #trial .cap3-tags-grid {
    gap: 0.28rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  #trial .cap3-stage button,
  #trial .cap3-meter-fill {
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

export function runCap3Trial({
  id = 'cap3_etiquetas',
  area,
  entry = null,
  art = null,
  tone = null,
  sfx = null,
  won = null,
}) {
  ensureStyles()
  const trialId =
    id === 'cap3_botica' || id === 'cap3_sonidos_dormidos' ? id : 'cap3_etiquetas'
  const meta = { ...DEFAULTS[trialId], ...(entry || {}) }

  const safeTone = (freq, dur = 0.28, delay = 0, vol = 0.045) => {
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
    '</p><div class="rule"></div><div class="cap3-stage" data-cap3-trial="' +
    trialId +
    '"></div><div class="feedback" aria-live="polite"></div><div class="tools"></div>'

  const q = (sel) => area.querySelector(sel)
  const stage = q('.cap3-stage')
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
      safeTone(554.37, 0.48, 0.12)
      safeTone(659.25, 0.62, 0.24)
      safeTone(880, 0.78, 0.36)
    }
    try {
      won?.()
    } catch {}
  }

  let onTick = () => {}
  let onKey = () => false

  // =========================================================================
  // PRUEBA 1 · cap3_etiquetas — Letreros luminosos contra la niebla lunar
  // =========================================================================
  if (trialId === 'cap3_etiquetas') {
    setRule(
      'Elige un letrero luminoso (puntero, botones o teclas 1–6) y enlázalo con su silueta en la plaza antes de que la niebla lunar borre sus contornos.',
    )

    const W = 440
    const H = 216

    const ITEMS = [
      { id: 'agua', label: 'Agua', clue: 'Cántaro con ondas frescas', x: 84, y: 52 },
      { id: 'rio', label: 'Río', clue: 'Cauce sinuoso bajo la luna', x: 220, y: 48 },
      { id: 'pozo', label: 'Pozo', clue: 'Brocal de piedra con cubo', x: 356, y: 52 },
      { id: 'pan', label: 'Pan', clue: 'Hogaza tibia de horno', x: 84, y: 126 },
      { id: 'sombra', label: 'Sombra', clue: 'Copa frondosa de almendro', x: 220, y: 122 },
      { id: 'casa', label: 'Casa', clue: 'Techo a dos aguas con ventana', x: 356, y: 126 },
    ]

    const DRIFT_ORDER = ['pozo', 'pan', 'agua', 'casa', 'rio', 'sombra']

    const makeItems = () =>
      ITEMS.map((item, idx) => ({
        ...item,
        pinned: false,
        mist: 0.16 + idx * 0.04,
        glow: 0,
        driftSlot: DRIFT_ORDER.indexOf(item.id),
      }))

    let objects = makeItems()
    let selectedTagId = 'agua'
    let pointerPos = null
    const sparks = []
    const ribbons = []

    const mistBands = Array.from({ length: 8 }, (_, i) => ({
      y: 22 + i * 22,
      speed: 8 + (i % 3) * 5,
      amp: 9 + (i % 4) * 4,
      phase: i * 1.17,
    }))

    stage.innerHTML =
      '<div class="cap3-bar"><span class="cap3-status" data-status>0 / 6 nombres fijados</span><span class="cap3-metric" data-mist>Niebla lunar: 18%</span></div>' +
      '<div class="cap3-canvas-frame"><canvas class="cap3-canvas" width="440" height="216" role="img" aria-label="Plaza nocturna con seis siluetas de Macondo envueltas en niebla lunar y seis letreros luminosos flotantes."></canvas></div>' +
      '<div class="cap3-tags-grid" role="group" aria-label="Elegir letrero luminoso">' +
      DRIFT_ORDER.map((itemId, idx) => {
        const it = ITEMS.find((x) => x.id === itemId)
        return (
          '<button type="button" data-tag="' +
          it.id +
          '" aria-pressed="false">' +
          (idx + 1) +
          '·' +
          it.label +
          '</button>'
        )
      }).join('') +
      '</div>' +
      '<div class="cap3-controls">' +
      '<button type="button" class="cap3-accent" data-action="tag-next">Fijar siguiente letrero</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const mistEl = stage.querySelector('[data-mist]')
    const tagButtons = Array.from(stage.querySelectorAll('[data-tag]'))
    const tagNextBtn = stage.querySelector('[data-action="tag-next"]')

    function pinnedCount() {
      return objects.filter((o) => o.pinned).length
    }

    function avgMistPct() {
      const open = objects.filter((o) => !o.pinned)
      if (!open.length) return 0
      const sum = open.reduce((acc, o) => acc + o.mist, 0)
      return round((sum / open.length) * 100)
    }

    function pickNextUnpinned() {
      return objects.find((o) => !o.pinned) || null
    }

    function driftTagPos(item) {
      const slot = item.driftSlot
      const baseX = 48 + slot * 68.5
      const driftX = sin(elapsed * 1.15 + slot * 1.3) * 8
      const driftY = 192 + cos(elapsed * 1.45 + slot * 0.9) * 3.5
      return { x: baseX + driftX, y: driftY }
    }

    function spawnSparks(x, y, count = 14, color = '#ffe08a') {
      for (let i = 0; i < count; i++) {
        const a = (PI * 2 * i) / count + (i % 3) * 0.21
        const sp = 28 + ((i * 23) % 58)
        sparks.push({
          x,
          y,
          vx: cos(a) * sp,
          vy: sin(a) * sp,
          life: 0.45 + (i % 4) * 0.08,
          maxLife: 0.72,
          color,
        })
      }
    }

    function playTagChime(count) {
      const notes = [440, 493.88, 554.37, 659.25, 739.99, 880]
      const f = notes[(count - 1) % notes.length]
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(f, 0.08, 0)
        } catch {}
      } else {
        safeTone(f, 0.3, 0)
      }
      safeTone(f * 1.5, 0.16, 0.05, 0.03)
    }

    function syncButtons() {
      for (const btn of tagButtons) {
        const tid = btn.getAttribute('data-tag')
        const obj = objects.find((o) => o.id === tid)
        const isDone = Boolean(obj?.pinned)
        const isSel = !isDone && selectedTagId === tid
        btn.classList.toggle('cap3-done', isDone)
        btn.classList.toggle('cap3-selected', isSel)
        btn.setAttribute('aria-pressed', String(isSel))
        btn.disabled = isDone
      }
      statusEl.textContent = pinnedCount() + ' / 6 nombres fijados'
      mistEl.textContent = 'Niebla lunar: ' + avgMistPct() + '%'
    }

    function pinObject(obj, fromPos = null) {
      if (!obj || obj.pinned || !playing || disposed) return
      const start = fromPos || driftTagPos(obj)
      obj.pinned = true
      obj.mist = 0
      obj.glow = 1
      ribbons.push({
        x0: start.x,
        y0: start.y,
        x1: obj.x,
        y1: obj.y,
        life: 0.65,
        maxLife: 0.65,
      })
      for (const other of objects) {
        if (!other.pinned) other.mist = max(0.08, other.mist - 0.22)
      }
      spawnSparks(obj.x, obj.y, 16, '#ffe08a')
      const done = pinnedCount()
      playTagChime(done)
      const next = pickNextUnpinned()
      selectedTagId = next ? next.id : null
      syncButtons()
      const whisper =
        done < 6 && meta.susurros?.[done - 1] ? ' · ' + meta.susurros[done - 1] : ''
      hint('Nombre fijado: «' + obj.label + '» (' + done + ' / 6)' + whisper)
      drawEtiquetas()
      if (done === 6) {
        finish()
      }
    }

    function tryLink(tagId, targetObj) {
      if (!playing || disposed || !targetObj || targetObj.pinned) return
      if (tagId === targetObj.id) {
        pinObject(targetObj)
      } else {
        safeTone(210, 0.16, 0, 0.03)
        targetObj.mist = min(0.88, targetObj.mist + 0.06)
        const chosen = objects.find((o) => o.id === tagId)
        hint(
          '«' +
            (chosen ? chosen.label : tagId) +
            '» no corresponde a esa silueta (' +
            targetObj.clue.toLowerCase() +
            '). Intenta con otro letrero.',
        )
        drawEtiquetas()
      }
    }

    function drawSilhouette(item) {
      const { id: kind, x, y, pinned, mist } = item
      const alpha = pinned ? 1 : clamp(1 - mist * 0.72, 0.24, 0.96)
      ctx.save()
      ctx.translate(x, y)

      const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 34)
      if (pinned) {
        halo.addColorStop(0, 'rgba(255, 224, 138, 0.34)')
        halo.addColorStop(0.6, 'rgba(126, 232, 226, 0.14)')
        halo.addColorStop(1, 'rgba(12, 20, 42, 0)')
      } else {
        halo.addColorStop(0, 'rgba(176, 204, 255, 0.16)')
        halo.addColorStop(1, 'rgba(12, 20, 42, 0)')
      }
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(0, 0, 34, 0, PI * 2)
      ctx.fill()

      ctx.strokeStyle = pinned ? '#ffe08a' : 'rgba(174, 198, 248, 0.42)'
      ctx.lineWidth = pinned ? 1.9 : 1.15
      ctx.beginPath()
      ctx.arc(0, 0, 26, 0, PI * 2)
      ctx.stroke()

      ctx.save()
      ctx.scale(0.8, 0.8)
      ctx.globalAlpha = alpha
      ctx.strokeStyle = pinned ? '#fff3cc' : '#c9dbff'
      ctx.fillStyle = pinned ? 'rgba(255, 224, 138, 0.26)' : 'rgba(148, 178, 236, 0.18)'
      ctx.lineWidth = 2.2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      if (kind === 'agua') {
        ctx.beginPath()
        ctx.moveTo(0, -17)
        ctx.bezierCurveTo(13, -3, 13, 11, 0, 13)
        ctx.bezierCurveTo(-13, 11, -13, -3, 0, -17)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(0, 15, 14, 0.18 * PI, 0.82 * PI)
        ctx.stroke()
      } else if (kind === 'rio') {
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath()
          ctx.moveTo(-21, k * 8 - 3)
          ctx.bezierCurveTo(-7, k * 8 - 12, 7, k * 8 + 7, 21, k * 8 - 2)
          ctx.stroke()
        }
      } else if (kind === 'pozo') {
        ctx.fillRect(-14, 2, 28, 13)
        ctx.strokeRect(-14, 2, 28, 13)
        ctx.beginPath()
        ctx.moveTo(-11, 2)
        ctx.lineTo(-11, -14)
        ctx.moveTo(11, 2)
        ctx.lineTo(11, -14)
        ctx.moveTo(-15, -14)
        ctx.lineTo(15, -14)
        ctx.moveTo(0, -14)
        ctx.lineTo(0, -4)
        ctx.stroke()
        ctx.strokeRect(-4, -4, 8, 6)
      } else if (kind === 'pan') {
        ctx.beginPath()
        ctx.moveTo(-18, 10)
        ctx.quadraticCurveTo(-18, -12, 0, -12)
        ctx.quadraticCurveTo(18, -12, 18, 10)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-7, -7)
        ctx.lineTo(-3, 2)
        ctx.moveTo(1, -8)
        ctx.lineTo(6, 2)
        ctx.moveTo(9, -5)
        ctx.lineTo(12, 2)
        ctx.stroke()
      } else if (kind === 'sombra') {
        ctx.beginPath()
        ctx.arc(-8, -5, 9.5, 0, PI * 2)
        ctx.arc(7, -6, 10.5, 0, PI * 2)
        ctx.arc(0, -12, 9.5, 0, PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, 2)
        ctx.lineTo(0, 15)
        ctx.moveTo(-16, 15)
        ctx.lineTo(16, 15)
        ctx.stroke()
      } else if (kind === 'casa') {
        ctx.beginPath()
        ctx.moveTo(-17, -2)
        ctx.lineTo(0, -16)
        ctx.lineTo(17, -2)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.strokeRect(-13, -2, 26, 16)
        ctx.fillStyle = pinned ? '#ffe08a' : 'rgba(255, 224, 138, 0.45)'
        ctx.fillRect(-4, 3, 8, 8)
      }
      ctx.restore()

      if (!pinned && mist > 0.12) {
        const veil = ctx.createRadialGradient(0, 0, 2, 0, 0, 27)
        veil.addColorStop(0, 'rgba(182, 206, 245, ' + (mist * 0.56).toFixed(2) + ')')
        veil.addColorStop(1, 'rgba(140, 168, 220, 0)')
        ctx.globalAlpha = 1
        ctx.fillStyle = veil
        ctx.beginPath()
        ctx.arc(0, 0, 27, 0, PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
      if (pinned) {
        ctx.fillStyle = '#f8e6bd'
        ctx.strokeStyle = '#9c6828'
        ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.roundRect(-26, 15, 52, 16, 4)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#1b274b'
        ctx.font = '700 10px var(--ui, system-ui, sans-serif)'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(item.label, 0, 23.5)
      }
      ctx.restore()
    }

    function drawEtiquetas() {
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#0a1126')
      bg.addColorStop(0.65, '#131f42')
      bg.addColorStop(1, '#1a274c')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      const moonG = ctx.createRadialGradient(402, 22, 3, 402, 22, 48)
      moonG.addColorStop(0, 'rgba(230, 242, 255, 0.32)')
      moonG.addColorStop(1, 'rgba(230, 242, 255, 0)')
      ctx.fillStyle = moonG
      ctx.beginPath()
      ctx.arc(402, 22, 48, 0, PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e8f1ff'
      ctx.beginPath()
      ctx.arc(402, 22, 9, 0, PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0c1530'
      ctx.beginPath()
      ctx.arc(406, 20, 7.8, 0, PI * 2)
      ctx.fill()

      ctx.fillStyle = 'rgba(230, 240, 255, 0.5)'
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 89 + 23) % (W - 20)) + 10
        const sy = ((i * 37 + 11) % 86) + 6
        ctx.globalAlpha = (0.45 + 0.45 * sin(elapsed * 2.1 + i)) * 0.55
        ctx.fillRect(sx, sy, 1.6, 1.6)
      }
      ctx.globalAlpha = 1

      const mistFactor = clamp(1 - pinnedCount() / 6.8, 0.14, 1)
      for (const b of mistBands) {
        const shift = ((elapsed * b.speed) % (W + 120)) - 60
        ctx.strokeStyle = 'rgba(182, 206, 250, ' + (0.09 * mistFactor).toFixed(3) + ')'
        ctx.lineWidth = 8
        ctx.beginPath()
        ctx.moveTo(-40, b.y + sin(b.phase + elapsed * 0.7) * 5)
        ctx.bezierCurveTo(
          shift,
          b.y - b.amp,
          shift + 140,
          b.y + b.amp,
          W + 40,
          b.y + cos(b.phase + elapsed * 0.6) * 4,
        )
        ctx.stroke()
      }

      for (const item of objects) drawSilhouette(item)

      const selObj = objects.find((o) => o.id === selectedTagId && !o.pinned)
      if (selObj && pointerPos) {
        const src = driftTagPos(selObj)
        ctx.save()
        ctx.strokeStyle = 'rgba(255, 224, 138, 0.65)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([5, 4])
        ctx.beginPath()
        ctx.moveTo(src.x, src.y - 9)
        ctx.lineTo(pointerPos.x, pointerPos.y)
        ctx.stroke()
        ctx.restore()
      }

      for (const rb of ribbons) {
        const a = clamp(rb.life / rb.maxLife, 0, 1)
        ctx.strokeStyle = 'rgba(255, 224, 138, ' + a.toFixed(2) + ')'
        ctx.lineWidth = 2.4 * a
        ctx.beginPath()
        ctx.moveTo(rb.x0, rb.y0)
        ctx.quadraticCurveTo((rb.x0 + rb.x1) * 0.5, rb.y1 - 18, rb.x1, rb.y1)
        ctx.stroke()
      }

      ctx.strokeStyle = 'rgba(190, 210, 255, 0.25)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(14, 172)
      ctx.lineTo(W - 14, 172)
      ctx.stroke()

      for (const item of objects) {
        if (item.pinned) continue
        const p = driftTagPos(item)
        const isSel = item.id === selectedTagId
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.strokeStyle = isSel ? '#ffe08a' : 'rgba(198, 216, 255, 0.45)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(0, -18)
        ctx.lineTo(0, -9)
        ctx.stroke()

        ctx.fillStyle = isSel ? '#fff0c2' : '#ece0c4'
        ctx.strokeStyle = isSel ? '#f5b83d' : '#7b8db8'
        ctx.lineWidth = isSel ? 2.1 : 1.2
        ctx.beginPath()
        ctx.roundRect(-27, -9.5, 54, 19, 4)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = '#152042'
        ctx.font = '700 10.5px var(--ui, system-ui, sans-serif)'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(item.label, 0, 0.5)
        ctx.restore()
      }

      for (const sp of sparks) {
        const a = clamp(sp.life / sp.maxLife, 0, 1)
        ctx.globalAlpha = a
        ctx.fillStyle = sp.color
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 2.2 * a + 0.6, 0, PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    tagButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!playing || disposed) return
        const tid = btn.getAttribute('data-tag')
        const obj = objects.find((o) => o.id === tid)
        if (!obj || obj.pinned) return
        safeClick()
        selectedTagId = tid
        syncButtons()
        hint('Letrero «' + obj.label + '» listo. Toca su silueta en la plaza para fijarlo.')
        drawEtiquetas()
      })
    })

    tagNextBtn.addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      const target =
        objects.find((o) => o.id === selectedTagId && !o.pinned) || pickNextUnpinned()
      if (target) pinObject(target)
    })

    const onPointerDown = (ev) => {
      if (!playing || disposed) return
      const pt = canvasPoint(canvas, ev)
      pointerPos = pt
      for (const item of objects) {
        if (item.pinned) continue
        const tp = driftTagPos(item)
        if (abs(pt.x - tp.x) <= 30 && abs(pt.y - tp.y) <= 14) {
          safeClick()
          selectedTagId = item.id
          syncButtons()
          hint('Letrero «' + item.label + '» elegido. Haz clic sobre su silueta en la plaza.')
          drawEtiquetas()
          return
        }
      }
      for (const item of objects) {
        if (item.pinned) continue
        if (hypot(pt.x - item.x, pt.y - item.y) <= 31) {
          safeClick()
          if (selectedTagId) {
            tryLink(selectedTagId, item)
          } else {
            hint('Elige primero un letrero abajo para fijarlo sobre «' + item.clue + '».')
          }
          return
        }
      }
    }

    const onPointerMove = (ev) => {
      if (!playing || disposed) return
      pointerPos = canvasPoint(canvas, ev)
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
    })

    addTool('Disipar niebla', () => {
      for (const o of objects) {
        if (!o.pinned) o.mist = max(0.08, o.mist - 0.35)
      }
      safeTone(523.25, 0.22, 0, 0.03)
      syncButtons()
      hint('Un golpe de brisa limpia despeja las siluetas por unos instantes.')
      drawEtiquetas()
    })

    addTool('Reiniciar letreros', () => {
      objects = makeItems()
      selectedTagId = 'agua'
      sparks.length = 0
      ribbons.length = 0
      syncButtons()
      hint('Los seis letreros vuelven a flotar sobre el borde de la plaza.')
      drawEtiquetas()
    })

    onKey = (k) => {
      if (k >= '1' && k <= '6') {
        const idx = Number(k) - 1
        const tid = DRIFT_ORDER[idx]
        const obj = objects.find((o) => o.id === tid)
        if (obj && !obj.pinned) {
          selectedTagId = tid
          syncButtons()
          hint('Letrero «' + obj.label + '» elegido. Pulsa Enter o toca su silueta.')
          drawEtiquetas()
          return true
        }
      }
      if (k === 'enter' || k === ' ') {
        const target =
          objects.find((o) => o.id === selectedTagId && !o.pinned) || pickNextUnpinned()
        if (target) {
          pinObject(target)
          return true
        }
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      for (const o of objects) {
        if (!o.pinned) {
          o.mist = clamp(o.mist + sdt * 0.032, 0.08, 0.86)
        } else {
          o.glow = max(0, o.glow - sdt * 0.8)
        }
      }
      for (let i = ribbons.length - 1; i >= 0; i--) {
        ribbons[i].life -= sdt
        if (ribbons[i].life <= 0) ribbons.splice(i, 1)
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
        sp.vx *= 0.94
        sp.vy *= 0.94
      }
      syncButtons()
      drawEtiquetas()
    }

    syncButtons()
    hint('Elige un letrero luminoso y fíjalo sobre su silueta antes de que la bruma lo oculte.')
    drawEtiquetas()
  }

  // =========================================================================
  // PRUEBA 2 · cap3_botica — Alambique nocturno de tres esencias
  // =========================================================================
  else if (trialId === 'cap3_botica') {
    setRule(
      'Ajusta las tres llaves de esencia (hierba nocturna, agua de pozo y rocío lunar) dentro de su banda dorada de resonancia para destilar el brebaje.',
    )

    const W = 440
    const H = 216

    const VALVES = [
      {
        id: 'hierba',
        name: 'Hierba nocturna',
        short: 'Hierba',
        color: '#4ade80',
        init: 24,
        minZone: 60,
        maxZone: 76,
        target: 68,
        x: 68,
      },
      {
        id: 'pozo',
        name: 'Agua de pozo',
        short: 'Pozo',
        color: '#38bdf8',
        init: 84,
        minZone: 42,
        maxZone: 58,
        target: 50,
        x: 152,
      },
      {
        id: 'rocio',
        name: 'Rocío lunar',
        short: 'Rocío',
        color: '#c4b5fd',
        init: 28,
        minZone: 70,
        maxZone: 86,
        target: 78,
        x: 236,
      },
    ]

    let levels = VALVES.map((v) => v.init)
    let activeValve = 0
    let brewProgress = 0
    let announcedAligned = 0
    const bubbles = Array.from({ length: 24 }, (_, i) => ({
      vIdx: i % 3,
      phase: (i * 0.41) % 1,
      speed: 0.28 + (i % 4) * 0.08,
      xOff: ((i * 19) % 22) - 11,
      r: 1.5 + (i % 3) * 0.8,
    }))

    stage.innerHTML =
      '<div class="cap3-bar"><span class="cap3-status" data-status>0 / 3 esencias en armonía</span><span class="cap3-metric" data-brew>Destilado: 0%</span></div>' +
      '<div class="cap3-canvas-frame"><canvas class="cap3-canvas" width="440" height="216" role="img" aria-label="Alambique nocturno con tres columnas de vidrio luminosas conectadas a un matraz central de destilación."></canvas></div>' +
      '<div class="cap3-valves">' +
      VALVES.map(
        (v, idx) =>
          '<div class="cap3-valve-row" data-vrow="' +
          idx +
          '">' +
          '<div class="cap3-valve-head"><span>' +
          (idx + 1) +
          '·' +
          v.short +
          '</span><span data-vval="' +
          idx +
          '">' +
          v.init +
          '% (' +
          v.minZone +
          '–' +
          v.maxZone +
          ')</span></div>' +
          '<div class="cap3-valve-ctrl">' +
          '<button type="button" class="cap3-step-btn" data-step="' +
          idx +
          ':-6" aria-label="Bajar ' +
          v.name +
          '">−</button>' +
          '<input type="range" min="5" max="95" step="1" value="' +
          v.init +
          '" data-range="' +
          idx +
          '" aria-label="' +
          v.name +
          '">' +
          '<button type="button" class="cap3-step-btn" data-step="' +
          idx +
          ':6" aria-label="Subir ' +
          v.name +
          '">+</button>' +
          '</div></div>',
      ).join('') +
      '</div>' +
      '<div class="cap3-controls">' +
      '<button type="button" class="cap3-accent" data-action="distill-step">Calibrar esencia siguiente</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const brewEl = stage.querySelector('[data-brew]')
    const rows = Array.from(stage.querySelectorAll('[data-vrow]'))
    const valLabels = Array.from(stage.querySelectorAll('[data-vval]'))
    const ranges = Array.from(stage.querySelectorAll('[data-range]'))
    const stepBtns = Array.from(stage.querySelectorAll('[data-step]'))
    const distillBtn = stage.querySelector('[data-action="distill-step"]')

    function inZone(idx) {
      const v = VALVES[idx]
      return levels[idx] >= v.minZone && levels[idx] <= v.maxZone
    }

    function alignedCount() {
      let c = 0
      for (let i = 0; i < 3; i++) if (inZone(i)) c++
      return c
    }

    function syncUi() {
      const aligned = alignedCount()
      statusEl.textContent = aligned + ' / 3 esencias en armonía'
      brewEl.textContent = 'Destilado: ' + round(brewProgress) + '%'
      for (let i = 0; i < 3; i++) {
        const ok = inZone(i)
        rows[i].classList.toggle('cap3-in-zone', ok)
        ranges[i].value = String(round(levels[i]))
        valLabels[i].textContent =
          round(levels[i]) +
          '% ' +
          (ok ? '✦' : '(' + VALVES[i].minZone + '–' + VALVES[i].maxZone + ')')
      }
      distillBtn.textContent =
        aligned < 3 ? 'Calibrar esencia siguiente' : 'Completar destilado de memoria'
      if (aligned > announcedAligned) {
        announcedAligned = aligned
        const f = [440, 554.37, 659.25][aligned - 1]
        safeTone(f, 0.34, 0, 0.045)
        const whisper = meta.susurros?.[aligned - 1]
        if (whisper) hint(whisper)
      }
    }

    function setValve(idx, value) {
      if (!playing || disposed) return
      activeValve = idx
      levels[idx] = clamp(round(value), 5, 95)
      syncUi()
      drawBotica()
    }

    function drawBotica() {
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#0c1328')
      bg.addColorStop(0.7, '#162040')
      bg.addColorStop(1, '#221c2e')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#33241c'
      ctx.fillRect(0, 180, W, 36)
      ctx.strokeStyle = '#7d5a3b'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, 180)
      ctx.lineTo(W, 180)
      ctx.stroke()

      const colTop = 30
      const colBot = 172
      const colH = colBot - colTop
      const colW = 40
      const flaskX = 356
      const flaskY = 132

      for (let i = 0; i < 3; i++) {
        const v = VALVES[i]
        const ok = inZone(i)
        ctx.save()
        ctx.strokeStyle = ok ? v.color : 'rgba(154, 178, 224, 0.34)'
        ctx.lineWidth = ok ? 3 : 1.8
        ctx.beginPath()
        ctx.moveTo(v.x, colTop)
        ctx.bezierCurveTo(v.x, 8 + i * 3, flaskX - 36, 12 + i * 8, flaskX, 66)
        ctx.stroke()

        if (ok) {
          const u = (elapsed * 0.75 + i * 0.33) % 1
          const dx = v.x + (flaskX - v.x) * u
          const dy = colTop - sin(u * PI) * 20 + (66 - colTop) * u
          ctx.fillStyle = v.color
          ctx.beginPath()
          ctx.arc(dx, dy, 3, 0, PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      for (let i = 0; i < 3; i++) {
        const v = VALVES[i]
        const lvl = levels[i] / 100
        const ok = inZone(i)
        const fillH = colH * lvl
        const fillY = colBot - fillH

        ctx.fillStyle = 'rgba(10, 16, 36, 0.76)'
        ctx.beginPath()
        ctx.roundRect(v.x - colW / 2, colTop, colW, colH, 9)
        ctx.fill()

        ctx.save()
        ctx.beginPath()
        ctx.roundRect(v.x - colW / 2 + 2, colTop + 2, colW - 4, colH - 4, 7)
        ctx.clip()

        const liqG = ctx.createLinearGradient(0, fillY, 0, colBot)
        liqG.addColorStop(0, v.color)
        liqG.addColorStop(1, '#10243d')
        ctx.fillStyle = liqG
        ctx.globalAlpha = ok ? 0.88 : 0.62
        ctx.fillRect(v.x - colW / 2, fillY, colW, fillH + 4)

        ctx.globalAlpha = 0.95
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let sx = -colW / 2; sx <= colW / 2; sx += 4) {
          const wy = fillY + sin(elapsed * 4.2 + sx * 0.16 + i) * 1.9
          if (sx === -colW / 2) ctx.moveTo(v.x + sx, wy)
          else ctx.lineTo(v.x + sx, wy)
        }
        ctx.stroke()

        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)'
        for (const b of bubbles) {
          if (b.vIdx !== i) continue
          const by = colBot - ((b.phase + elapsed * b.speed) % 1) * max(10, fillH - 6)
          if (by > fillY + 4) {
            ctx.beginPath()
            ctx.arc(v.x + b.xOff, by, b.r, 0, PI * 2)
            ctx.fill()
          }
        }
        ctx.restore()

        const zTop = colBot - (v.maxZone / 100) * colH
        const zBot = colBot - (v.minZone / 100) * colH
        ctx.fillStyle = ok ? 'rgba(255, 224, 138, 0.24)' : 'rgba(255, 224, 138, 0.12)'
        ctx.fillRect(v.x - colW / 2 - 4, zTop, colW + 8, zBot - zTop)
        ctx.strokeStyle = ok ? '#ffe08a' : 'rgba(255, 212, 120, 0.72)'
        ctx.lineWidth = ok ? 2 : 1.3
        ctx.strokeRect(v.x - colW / 2 - 4, zTop, colW + 8, zBot - zTop)

        ctx.strokeStyle = i === activeValve ? '#ffe08a' : 'rgba(205, 226, 255, 0.58)'
        ctx.lineWidth = i === activeValve ? 2.1 : 1.3
        ctx.beginPath()
        ctx.roundRect(v.x - colW / 2, colTop, colW, colH, 9)
        ctx.stroke()

        ctx.fillStyle = ok ? '#ffe08a' : '#dce8ff'
        ctx.font = '700 10px var(--ui, system-ui, sans-serif)'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(v.short, v.x, 193)
        ctx.fillStyle = '#aebfe6'
        ctx.font = '600 9.5px var(--ui, system-ui, sans-serif)'
        ctx.fillText(round(levels[i]) + '%', v.x, 206)
      }

      const aligned = alignedCount()
      const aura = ctx.createRadialGradient(flaskX, flaskY, 6, flaskX, flaskY, 56)
      aura.addColorStop(
        0,
        aligned === 3
          ? 'rgba(255, 224, 138, 0.45)'
          : 'rgba(110, 198, 226, ' + (0.12 + aligned * 0.08).toFixed(2) + ')',
      )
      aura.addColorStop(1, 'rgba(12, 19, 40, 0)')
      ctx.fillStyle = aura
      ctx.beginPath()
      ctx.arc(flaskX, flaskY, 56, 0, PI * 2)
      ctx.fill()

      ctx.strokeStyle = '#c89b52'
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(flaskX - 25, 180)
      ctx.lineTo(flaskX - 16, 160)
      ctx.moveTo(flaskX + 25, 180)
      ctx.lineTo(flaskX + 16, 160)
      ctx.moveTo(flaskX - 22, 160)
      ctx.lineTo(flaskX + 22, 160)
      ctx.stroke()

      const flameH = 9 + sin(elapsed * 9.5) * 2
      ctx.fillStyle = '#ffbe4f'
      ctx.beginPath()
      ctx.ellipse(flaskX, 173, 4.5, flameH * 0.65, 0, 0, PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff5cc'
      ctx.beginPath()
      ctx.ellipse(flaskX, 174, 2, flameH * 0.35, 0, 0, PI * 2)
      ctx.fill()

      ctx.save()
      ctx.beginPath()
      ctx.arc(flaskX, flaskY, 33, 0, PI * 2)
      ctx.clip()
      ctx.fillStyle = 'rgba(11, 18, 38, 0.85)'
      ctx.fillRect(flaskX - 36, flaskY - 36, 72, 72)

      const brewFrac = clamp(0.18 + (aligned / 3) * 0.35 + (brewProgress / 100) * 0.45, 0.18, 0.96)
      const bulbTop = flaskY + 33 - brewFrac * 66
      const bulbG = ctx.createLinearGradient(0, bulbTop, 0, flaskY + 33)
      bulbG.addColorStop(0, aligned === 3 ? '#ffe08a' : '#7ee8e2')
      bulbG.addColorStop(0.55, '#3b9eb8')
      bulbG.addColorStop(1, '#1c2b59')
      ctx.fillStyle = bulbG
      ctx.fillRect(flaskX - 36, bulbTop, 72, 72)
      ctx.restore()

      ctx.strokeStyle = aligned === 3 ? '#ffe08a' : '#b7d4ff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(flaskX, flaskY, 33, 0, PI * 2)
      ctx.stroke()
      ctx.strokeRect(flaskX - 9, 66, 18, 33)

      ctx.fillStyle = '#fffaf0'
      ctx.font = '700 12px var(--ui, system-ui, sans-serif)'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(round(brewProgress) + '%', flaskX, flaskY + 1)
      ctx.fillStyle = '#dce8ff'
      ctx.font = '600 10px var(--ui, system-ui, sans-serif)'
      ctx.fillText('Alambique', flaskX, 198)
    }

    ranges.forEach((input, idx) => {
      input.addEventListener('input', () => {
        setValve(idx, Number(input.value))
      })
    })

    stepBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!playing || disposed) return
        safeClick()
        const [idxStr, deltaStr] = btn.getAttribute('data-step').split(':')
        const idx = Number(idxStr)
        setValve(idx, levels[idx] + Number(deltaStr))
      })
    })

    distillBtn.addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      const nextBad = VALVES.findIndex((_, i) => !inZone(i))
      if (nextBad !== -1) {
        setValve(nextBad, VALVES[nextBad].target)
        hint(
          VALVES[nextBad].name +
            ' calibrada en su zona de resonancia (' +
            VALVES[nextBad].target +
            '%).',
        )
      } else {
        brewProgress = 100
        syncUi()
        drawBotica()
        hint('El brebaje de la memoria resplandece limpio en el alambique.')
        finish()
      }
    })

    let draggingValve = -1
    const applyCanvasValve = (ev) => {
      const pt = canvasPoint(canvas, ev)
      let idx = draggingValve
      if (idx === -1) {
        idx = VALVES.findIndex((v) => abs(pt.x - v.x) <= 26 && pt.y >= 24 && pt.y <= 180)
      }
      if (idx !== -1) {
        draggingValve = idx
        const pct = clamp(((172 - pt.y) / (172 - 30)) * 100, 5, 95)
        setValve(idx, pct)
      }
    }
    const onDown = (ev) => {
      if (!playing || disposed) return
      draggingValve = -1
      applyCanvasValve(ev)
    }
    const onMove = (ev) => {
      if (!playing || disposed || draggingValve === -1) return
      applyCanvasValve(ev)
    }
    const onUp = () => {
      draggingValve = -1
    }
    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    addCleanup(() => {
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    })

    addTool('Pista del alambique', () => {
      const bad = VALVES.findIndex((_, i) => !inZone(i))
      if (bad === -1) {
        hint('Las tres esencias están en armonía; espera unos instantes o pulsa Completar destilado.')
        return
      }
      const v = VALVES[bad]
      const dir = levels[bad] < v.minZone ? 'sube' : 'baja'
      hint('Para ' + v.name + ', ' + dir + ' la llave hasta situarla entre ' + v.minZone + '% y ' + v.maxZone + '%.')
    })

    addTool('Reiniciar llaves', () => {
      levels = VALVES.map((v) => v.init)
      brewProgress = 0
      announcedAligned = 0
      syncUi()
      hint('Las tres llaves regresan a su marca inicial.')
      drawBotica()
    })

    onKey = (k) => {
      if (k === '1' || k === '2' || k === '3') {
        activeValve = Number(k) - 1
        hint('Llave activa: ' + VALVES[activeValve].name + '.')
        drawBotica()
        return true
      }
      if (k === 'arrowup' || k === 'arrowright' || k === '+' || k === '=') {
        setValve(activeValve, levels[activeValve] + 5)
        return true
      }
      if (k === 'arrowdown' || k === 'arrowleft' || k === '-') {
        setValve(activeValve, levels[activeValve] - 5)
        return true
      }
      if (k === ' ' || k === 'enter') {
        distillBtn.click()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      const aligned = alignedCount()
      if (aligned === 3) {
        brewProgress = clamp(brewProgress + sdt * 78, 0, 100)
        if (brewProgress >= 100) {
          syncUi()
          drawBotica()
          finish()
          return
        }
      } else {
        brewProgress = max(0, brewProgress - sdt * 16)
      }
      syncUi()
      drawBotica()
    }

    syncUi()
    hint('Equilibra las tres esencias en sus bandas doradas para destilar el brebaje nocturno.')
    drawBotica()
  }

  // =========================================================================
  // PRUEBA 3 · cap3_sonidos_dormidos — Telar del péndulo y ondas de sueño
  // =========================================================================
  else {
    setRule(
      'Suelta un repique de agua con clic o Espacio cuando el péndulo plateado cruce el centro dorado, o usa el botón inferior para tejer las 4 ondas de sueño.',
    )

    const W = 440
    const H = 216
    const TOTAL_WAVES = 4
    const WAVE_NAMES = [
      'Arrullo del pozo',
      'Brisa del almendro',
      'Rumor de la acequia',
      'Silencio de la luna',
    ]
    const WAVE_COLORS = ['#7ee8e2', '#93c5fd', '#c4b5fd', '#ffe08a']

    let woven = 0
    let pendPhase = 0.25
    let pendSpeed = 2.05
    let lastMissFlash = 0
    const ripples = []

    stage.innerHTML =
      '<div class="cap3-bar"><span class="cap3-status" data-status>0 / 4 ondas tejidas</span><span class="cap3-metric" data-zone>Compás en curso</span></div>' +
      '<div class="cap3-canvas-frame"><canvas class="cap3-canvas" width="440" height="216" role="img" aria-label="Telar nocturno con un péndulo plateado que oscila sobre un estanque lunar y cuatro hebras de arrullo."></canvas></div>' +
      '<div class="cap3-meter-box">' +
      '<div class="cap3-meter-head"><span>Manto de sueño</span><span data-pct>0%</span></div>' +
      '<div class="cap3-meter-track"><div class="cap3-meter-fill" data-fill></div></div>' +
      '</div>' +
      '<div class="cap3-controls">' +
      '<button type="button" class="cap3-accent" data-action="weave-pulse">Tejer onda al compás (Espacio)</button>' +
      '</div>'

    const canvas = stage.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const statusEl = stage.querySelector('[data-status]')
    const zoneEl = stage.querySelector('[data-zone]')
    const pctEl = stage.querySelector('[data-pct]')
    const fillEl = stage.querySelector('[data-fill]')
    const weaveBtn = stage.querySelector('[data-action="weave-pulse"]')

    function currentAngle() {
      return sin(pendPhase) * 0.88
    }

    function inSweetSpot() {
      return abs(currentAngle()) <= 0.42
    }

    function updateHud() {
      statusEl.textContent = woven + ' / ' + TOTAL_WAVES + ' ondas tejidas'
      zoneEl.textContent = inSweetSpot() ? 'Centro dorado · ¡Ahora!' : 'Sigue el péndulo'
      const pct = round((woven / TOTAL_WAVES) * 100)
      pctEl.textContent = pct + '%'
      fillEl.style.width = pct + '%'
    }

    function spawnRipple(x, y, golden = true) {
      ripples.push({
        x,
        y,
        r: 7,
        maxR: golden ? 155 : 68,
        life: golden ? 1.15 : 0.5,
        maxLife: golden ? 1.15 : 0.5,
        golden,
      })
    }

    function weaveOneWave(assisted = false) {
      if (!playing || disposed) return
      if (assisted) {
        pendPhase = Math.round(pendPhase / PI) * PI
      }
      woven = min(TOTAL_WAVES, woven + 1)
      pendSpeed = 2.05 + woven * 0.14
      spawnRipple(W * 0.5, 126, true)
      const notes = [392, 493.88, 587.33, 783.99]
      const f = notes[(woven - 1) % notes.length]
      if (sfx?.bellChime) {
        try {
          sfx.bellChime(f, 0.085, 0)
        } catch {}
      } else {
        safeTone(f, 0.42, 0, 0.05)
      }
      safeTone(f * 1.25, 0.32, 0.07, 0.03)
      updateHud()
      const whisper =
        woven < TOTAL_WAVES && meta.susurros?.[woven - 1]
          ? ' · ' + meta.susurros[woven - 1]
          : ''
      hint('Onda tejida: ' + WAVE_NAMES[woven - 1] + ' (' + woven + ' / ' + TOTAL_WAVES + ')' + whisper)
      drawLoom()
      if (woven >= TOTAL_WAVES) {
        finish()
      }
    }

    function attemptRhythmPulse() {
      if (!playing || disposed) return
      if (inSweetSpot()) {
        weaveOneWave(false)
      } else {
        lastMissFlash = 0.45
        const pivotX = W * 0.5
        const bobX = pivotX + sin(currentAngle()) * 84
        spawnRipple(bobX, 126, false)
        safeTone(220, 0.16, 0, 0.03)
        hint('Aguarda un latido: suelta el repique cuando el péndulo plateado cruce el arco dorado.')
        drawLoom()
      }
    }

    function drawLoom() {
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#091024')
      bg.addColorStop(0.55, '#132044')
      bg.addColorStop(1, '#0c1a30')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#432d22'
      ctx.fillRect(18, 16, 12, 186)
      ctx.fillRect(W - 30, 16, 12, 186)
      ctx.fillRect(14, 12, W - 28, 10)
      ctx.strokeStyle = '#9c7344'
      ctx.lineWidth = 1.2
      ctx.strokeRect(14, 12, W - 28, 10)

      const pivotX = W * 0.5
      const pivotY = 20
      const armLen = 84
      const sweet = inSweetSpot()

      ctx.save()
      ctx.strokeStyle = 'rgba(182, 206, 250, 0.24)'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.arc(pivotX, pivotY, armLen, PI * 0.5 - 0.92, PI * 0.5 + 0.92)
      ctx.stroke()

      ctx.strokeStyle = sweet ? '#ffe08a' : 'rgba(255, 214, 122, 0.55)'
      ctx.lineWidth = sweet ? 5.5 : 3.6
      ctx.beginPath()
      ctx.arc(pivotX, pivotY, armLen, PI * 0.5 - 0.42, PI * 0.5 + 0.42)
      ctx.stroke()
      ctx.restore()

      const basinG = ctx.createLinearGradient(0, 114, 0, H)
      basinG.addColorStop(0, 'rgba(38, 76, 122, 0.34)')
      basinG.addColorStop(1, 'rgba(12, 26, 52, 0.92)')
      ctx.fillStyle = basinG
      ctx.fillRect(30, 118, W - 60, 84)

      for (const rp of ripples) {
        const a = clamp(rp.life / rp.maxLife, 0, 1)
        ctx.strokeStyle = rp.golden
          ? 'rgba(255, 224, 138, ' + (a * 0.85).toFixed(2) + ')'
          : 'rgba(170, 198, 240, ' + (a * 0.55).toFixed(2) + ')'
        ctx.lineWidth = rp.golden ? 2.2 * a + 0.5 : 1.3
        ctx.beginPath()
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.25, 0, 0, PI * 2)
        ctx.stroke()
      }

      for (let i = 0; i < TOTAL_WAVES; i++) {
        const y = 136 + i * 18
        const activeWave = i < woven
        ctx.save()
        ctx.strokeStyle = activeWave ? WAVE_COLORS[i] : 'rgba(154, 178, 224, 0.28)'
        ctx.lineWidth = activeWave ? 2.4 : 1.15
        ctx.beginPath()
        for (let x = 32; x <= W - 32; x += 6) {
          const u = (x - 32) / (W - 64)
          const amp = activeWave ? 4.6 * sin(u * PI) : 0.8
          const wy = y + sin(u * PI * (4 + i) - elapsed * (2.2 + i * 0.35)) * amp
          if (x === 32) ctx.moveTo(x, wy)
          else ctx.lineTo(x, wy)
        }
        ctx.stroke()

        if (activeWave) {
          ctx.fillStyle = WAVE_COLORS[i]
          ctx.font = '600 9px var(--ui, system-ui, sans-serif)'
          ctx.textAlign = 'left'
          ctx.textBaseline = 'bottom'
          ctx.fillText(WAVE_NAMES[i], 38, y - 2.5)
        }
        ctx.restore()
      }

      const ang = currentAngle()
      const bobX = pivotX + sin(ang) * armLen
      const bobY = pivotY + cos(ang) * armLen

      ctx.strokeStyle = sweet ? '#fff0bd' : '#c9d8f5'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(pivotX, pivotY)
      ctx.lineTo(bobX, bobY)
      ctx.stroke()

      const bobGlow = ctx.createRadialGradient(bobX, bobY, 2, bobX, bobY, 20)
      bobGlow.addColorStop(
        0,
        lastMissFlash > 0
          ? 'rgba(235, 130, 120, 0.5)'
          : sweet
            ? 'rgba(255, 224, 138, 0.72)'
            : 'rgba(196, 218, 255, 0.35)',
      )
      bobGlow.addColorStop(1, 'rgba(12, 20, 42, 0)')
      ctx.fillStyle = bobGlow
      ctx.beginPath()
      ctx.arc(bobX, bobY, 20, 0, PI * 2)
      ctx.fill()

      const bobGrad = ctx.createRadialGradient(bobX - 3, bobY - 3, 1.5, bobX, bobY, 11)
      bobGrad.addColorStop(0, '#ffffff')
      bobGrad.addColorStop(0.55, sweet ? '#ffe08a' : '#c6d5f0')
      bobGrad.addColorStop(1, '#586c96')
      ctx.fillStyle = bobGrad
      ctx.beginPath()
      ctx.arc(bobX, bobY, 10.5, 0, PI * 2)
      ctx.fill()
      ctx.strokeStyle = sweet ? '#fff8d6' : '#8da3cf'
      ctx.lineWidth = 1.4
      ctx.stroke()
    }

    weaveBtn.addEventListener('click', () => {
      if (!playing || disposed) return
      safeClick()
      weaveOneWave(true)
    })

    const onCanvasDown = () => {
      if (!playing || disposed) return
      safeClick()
      attemptRhythmPulse()
    }
    canvas.addEventListener('pointerdown', onCanvasDown)
    addCleanup(() => canvas.removeEventListener('pointerdown', onCanvasDown))

    addTool('Pista del péndulo', () => {
      hint(
        'Pulsa sobre el estanque o Espacio cuando el péndulo plateado ilumine el arco dorado del centro, o usa el botón inferior para tejer el siguiente arrullo.',
      )
    })

    addTool('Reiniciar telar', () => {
      woven = 0
      pendPhase = 0.25
      pendSpeed = 2.05
      ripples.length = 0
      updateHud()
      hint('Las cuatro hebras del telar quedan listas para comenzar el arrullo.')
      drawLoom()
    })

    onKey = (k) => {
      if (k === ' ' || k === 'enter') {
        attemptRhythmPulse()
        return true
      }
      return false
    }

    onTick = (dt) => {
      const sdt = clamp(dt, 0.001, 0.05)
      pendPhase += sdt * pendSpeed
      lastMissFlash = max(0, lastMissFlash - sdt)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]
        rp.life -= sdt
        if (rp.life <= 0) {
          ripples.splice(i, 1)
          continue
        }
        rp.r += (rp.maxR - rp.r) * 0.08 + 52 * sdt
      }
      updateHud()
      drawLoom()
    }

    updateHud()
    hint('Sigue el vaivén del péndulo plateado y teje las cuatro ondas de sueño.')
    drawLoom()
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
