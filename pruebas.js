// Each station has a different rule. Every board is generated from a solvable state.
import { SONIDOS } from './narrativa.js'

const { sin } = Math
const svg = (inner, cls = '') =>
  '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 40 40" aria-hidden="true">' + inner + '</svg>'
const line = (d) => svg('<path d="' + d + '"/>')

const fallbackCards = [
  line('M20 4Q10 18 10 24.5a10 10 0 0 0 20 0Q30 18 20 4ZM15.5 24.5q0 4.5 4.5 4.5'),
  line('M3 13q8-7 16 0t18 0M3 21q8-7 16 0t18 0M3 29q8-7 16 0t18 0'),
  line('M29 29A14.5 14.5 0 1 1 17 6Q10 25 29 29ZM27 6v9m-4.5-4.5h9'),
]
const cardKeys = ['carta_gota', 'carta_ola', 'carta_luna']
const cardNames = ['Gota', 'Ola', 'Luna']

const compassDial = svg(
  '<circle class="ring" cx="20" cy="20" r="17"/>' +
    '<circle class="inner" cx="20" cy="20" r="12.5"/>' +
    '<path class="ticks" d="M20 3.5v4M20 32.5v4M3.5 20h4M32.5 20h4M8.5 8.5l2.4 2.4M29.1 29.1l2.4 2.4M31.5 8.5l-2.4 2.4M10.9 29.1l-2.4 2.4"/>' +
    '<polygon class="north" points="20,1.2 22.4,5.8 17.6,5.8"/>',
  'dial',
)

const vaneNeedle = svg(
  '<path class="shaft" d="M20 7v24"/>' +
    '<polygon class="head" points="20,4.5 25.2,15.5 20,13 14.8,15.5"/>' +
    '<polygon class="tail" points="20,33.5 23.6,28 20,29.6 16.4,28"/>' +
    '<circle class="pivot" cx="20" cy="20" r="2.7"/>',
  'needle',
)

const crystalPaths = [
  '<polygon class="body" points="20,3 31,13 28,35 12,35 9,13"/><path class="facet" d="M20 3v32M9 13l11 5 11-5M12 35l8-17 8 17"/>',
  '<polygon class="body" points="18,3 30,11 32,27 21,36 9,28 10,12"/><path class="facet" d="M18 3l3 33M10 12l10 6 10-7M9 28l11-10 12 9"/>',
  '<polygon class="body" points="22,3 31,14 29,33 15,36 8,23 12,9"/><path class="facet" d="M22 3l-4 33M12 9l8 10 11-5M8 23l12-4 9 14"/>',
  '<polygon class="body" points="20,3 32,16 26,35 14,35 8,16"/><path class="facet" d="M20 3v32M8 16l12 4 12-4M14 35l6-15 6 15"/>',
]

export function trial({ id, area, tone, won, art = null, sfx = null }) {
  let playing = true,
    now = 0,
    refresh = () => {},
    key = () => false
  const entry = SONIDOS[id] || SONIDOS[0]
  area.innerHTML =
    '<h2>' +
    entry.titulo +
    '</h2><p class="voice">' +
    entry.intro +
    '</p><div class="rule"></div><div class="board"></div><div class="feedback" aria-live="polite"></div><div class="tools"></div>'
  const el = (q) => area.querySelector(q),
    hint = (s) => (el('.feedback').textContent = s),
    rule = (s) => (el('.rule').textContent = s),
    board = el('.board')

  function button(root, label, cb, title = '') {
    const b = document.createElement('button')
    b.innerHTML = label
    b.onclick = () => {
      if (playing) cb()
    }
    if (title) b.setAttribute('aria-label', title)
    root.append(b)
    return b
  }
  const tool = (label, cb) =>
    button(el('.tools'), label, () => {
      sfx?.uiClick?.()
      cb()
    })

  function finish() {
    if (!playing) return
    playing = false
    if (sfx?.solveFanfare) sfx.solveFanfare()
    else {
      tone(523, 0.58)
      tone(659, 0.58, 0.12)
      tone(784, 0.81, 0.24)
    }
    won()
  }

  if (id === 1) {
    rule('Destapa dos sábanas por turno. Encuentra las tres parejas.')
    board.classList.add('memory')
    let cards = [0, 1, 2, 0, 1, 2],
      turned = [],
      pairs = new Set(),
      moves = 0
    for (let i = 5; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1))
      ;[cards[i], cards[j]] = [cards[j], cards[i]]
    }
    const faceMarkup = (v) => {
      const src = art?.[cardKeys[v]]
      const visual = src
        ? '<img class="cloth-art" src="' + src + '" alt="" draggable="false">'
        : fallbackCards[v]
      return visual + '<span class="cloth-tag" aria-hidden="true">' + cardNames[v] + '</span>'
    }
    const backMarkup = '<span class="linen-mark" aria-hidden="true">✦</span>'
    function flip(i) {
      if (turned.length === 2) turned = []
      if (pairs.has(i) || turned.includes(i)) return
      turned.push(i)
      sfx?.pageTurn?.()
      tone(330 + cards[i] * 110)
      let matchedNow = false
      if (turned.length === 2) {
        moves++
        if (cards[turned[0]] === cards[i]) {
          turned.forEach((v) => pairs.add(v))
          turned = []
          matchedNow = true
          tone(587 + pairs.size * 42, 0.35, 0.06)
        }
      }
      cards.forEach((v, j) => {
        let show = turned.includes(j) || pairs.has(j),
          b = board.children[j]
        // Exact className 'lit' is asserted by verify.cjs.
        b.className = pairs.has(j) ? 'lit' : show ? 'turned' : ''
        b.innerHTML = show ? faceMarkup(v) : backMarkup
        b.setAttribute('aria-label', show ? cardNames[v] : 'Sábana ' + (j + 1))
      })
      const donePairs = pairs.size / 2
      const whisper =
        matchedNow && donePairs < 3 && entry.susurros?.[donePairs - 1]
          ? '  ·  ' + entry.susurros[donePairs - 1]
          : ''
      hint(donePairs + ' de 3 parejas  ·  ' + moves + ' intentos' + whisper)
      if (pairs.size === 6) finish()
    }
    cards.forEach((v, i) => button(board, backMarkup, () => flip(i), 'Sábana ' + (i + 1)))
  } else if (id === 2 || id === 0) {
    // Bits N,E,S,W. A continuous trail with an entrance on the left and exit on the right.
    const n = id ? 3 : 4,
      route = id ? [0, 3, 6, 7, 4, 1, 2, 5, 8] : [0, 1, 5, 4, 8, 12, 13, 9, 10, 6, 2, 3, 7, 11, 15]
    const masks = [],
      buttons = [],
      rotate = (m) => ((m << 1) & 15) | (m >> 3)
    for (let [j, i] of route.entries()) {
      let dir = (delta) => (delta === 1 ? 2 : delta === -1 ? 8 : delta === n ? 4 : 1)
      masks[i] = (j ? dir(route[j - 1] - i) : 8) | (j === route.length - 1 ? 2 : dir(route[j + 1] - i))
    }
    let state = Array.from({ length: n * n }, (_, i) => masks[i] || 5)
    for (let i = 0; i < state.length; i++)
      for (let j = 0; j < 1 + ((i * 7) % 3); j++) state[i] = rotate(state[i])
    rule('Gira las piezas para llevar el agua desde la izquierda hasta la salida inferior derecha.')
    board.classList.add('channels')
    board.style.setProperty('--n', n)
    const pipeSvg = (m) => {
      const segs = [1, 2, 4, 8]
        .map((a, j) => (m & a ? 'M20 20L' + ['20 0', '40 20', '20 40', '0 20'][j] : ''))
        .join('')
      return svg(
        '<path class="trough" d="' +
          segs +
          '"/><path class="stream" d="' +
          segs +
          '"/><circle class="basin" cx="20" cy="20" r="4.8"/>',
      )
    }
    function draw() {
      const wet = new Set()
      function flood(i) {
        if (wet.has(i)) return
        wet.add(i)
        for (let [a, b, d] of [
          [1, 4, -n],
          [2, 8, 1],
          [4, 1, n],
          [8, 2, -1],
        ]) {
          if ((a === 2 && i % n === n - 1) || (a === 8 && i % n === 0)) continue
          if (state[i] & a && state[i + d] & b) flood(i + d)
        }
      }
      if (state[0] & 8) flood(0)
      state.forEach((m, i) => {
        buttons[i].innerHTML = pipeSvg(m)
        buttons[i].classList.toggle('lit', wet.has(i))
      })
      if (wet.has(n * n - 1) && state.at(-1) & 2) finish()
    }
    function turn(i) {
      state[i] = rotate(state[i])
      tone(240 + i * 21, 0.19)
      hint('')
      draw()
    }
    state.forEach((m, i) => buttons.push(button(board, '', () => turn(i), 'Girar pieza ' + (i + 1))))
    draw()
    // First tool button must remain the hint button that fixes the next uncorrected route tile.
    tool('Una pista', () => {
      const i = route.find((i) => masks[i] !== state[i])
      if (i == null) return
      state[i] = masks[i]
      draw()
      hint('Cauce corregido en la fila ' + (1 + Math.floor(i / n)) + ', columna ' + (1 + (i % n)) + '.')
    })
  } else if (id === 3) {
    rule('Pulsa Espacio o Golpear cuando la aguja esté en la franja dorada. Acierta tres veces.')
    board.classList.add('beat')
    board.innerHTML =
      '<div class="pips" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<div class="rail"><i></i><b></b></div>'
    const rail = board.querySelector('.rail'),
      needle = board.querySelector('.rail b'),
      band = board.querySelector('.rail i'),
      pips = [...board.querySelectorAll('.pips span')]
    let score = 0,
      value = 0.5,
      last = -1,
      slow = false,
      flashUntil = 0
    const spots = [0.31, 0.73, 0.48]
    refresh = () => {
      value = 0.5 + 0.475 * sin(now * (slow ? 1.4 : 3 + score * 0.5))
      needle.style.left = 100 * value + '%'
      band.style.left = 100 * spots[Math.min(score, spots.length - 1)] + '%'
      if (flashUntil && now >= flashUntil) {
        rail.classList.remove('spark', 'miss')
        flashUntil = 0
      }
    }
    refresh()
    const hit = () => {
      if (now - last < 0.23) return
      last = now
      if (Math.abs(value - spots[score]) <= 0.108) {
        if (sfx?.bellChime) sfx.bellChime([392, 523, 659][score])
        else tone([392, 523, 659][score])
        pips[score]?.classList.add('lit')
        score++
        rail.classList.remove('miss')
        rail.classList.add('spark')
        flashUntil = now + 0.28
        const whisper =
          score < 3 && entry.susurros?.[score - 1] ? '  ·  ' + entry.susurros[score - 1] : ''
        hint('Golpes precisos  ·  ' + score + ' de 3' + whisper)
      } else {
        tone(98)
        rail.classList.remove('spark')
        rail.classList.add('miss')
        flashUntil = now + 0.24
        hint('Fuera de la franja. Conservas tus aciertos.')
      }
      if (score === 3) finish()
    }
    button(board, 'Golpear', hit)
    tool('Cambiar velocidad', () => {
      slow = !slow
      hint(slow ? 'Ritmo lento' : 'Ritmo normal')
    })
    key = (k) => {
      if (k === ' ' || k === 'e') {
        hit()
        return true
      }
    }
  } else if (id === 4) {
    rule(
      'Orienta las cuatro flechas hacia arriba. Cada toque gira también la siguiente, de izquierda a derecha.',
    )
    board.classList.add('wind')
    let a = [2, 3, 1, 3],
      deg = a.map((v) => v * 90),
      buttons = [],
      vanes = []
    function draw() {
      a.forEach((v, i) => {
        vanes[i].style.transform = 'rotate(' + deg[i] + 'deg)'
        buttons[i].classList.toggle('lit', !v)
      })
      const aligned = a.filter((v) => !v).length
      if (aligned > 0 && aligned < 4) {
        const w = aligned >= 3 && entry.susurros?.[1] ? '  ·  ' + entry.susurros[1] : ''
        hint(aligned + ' de 4 veletas mirando al mar' + w)
      }
      if (a.every((v) => !v)) finish()
    }
    for (let i = 0; i < 4; i++) {
      const b = button(
        board,
        compassDial + '<span class="vane" style="transform:rotate(' + deg[i] + 'deg)">' + vaneNeedle + '</span>',
        () => {
          a[i] = (a[i] + 1) % 4
          deg[i] += 90
          if (i < 3) {
            a[i + 1] = (a[i + 1] + 1) % 4
            deg[i + 1] += 90
          }
          tone(300 + i * 50)
          draw()
        },
        'Veleta ' + (i + 1),
      )
      buttons.push(b)
      vanes.push(b.querySelector('.vane'))
    }
    draw()
    tool('Una pista', () =>
      hint('Empieza por la izquierda. Corrige una flecha y pasa a la siguiente sin volver atrás.'),
    )
  } else {
    rule(
      'Observa los cristales y repite la melodía con los botones o las teclas 1 a 4. Completa dos rondas.',
    )
    board.classList.add('chimes')
    let tune = [1, 3, 0, 2, 1],
      round = 0,
      pos = 0,
      display = -1,
      lit = -1,
      until = 0
    function play(i) {
      lit = i
      until = now + 0.42
      tone([330, 392, 494, 587][i], 0.91)
    }
    function repeat() {
      pos = 0
      display = 0
      until = now + 0.35
      lit = -1
      hint('Observa la secuencia…')
    }
    function tap(i) {
      if (display >= 0) return
      play(i)
      if (i !== tune[pos]) {
        pos = 0
        hint('Ese cristal suena distinto. Vuelve a empezar esta ronda.')
        return
      }
      if (++pos === 3 + 2 * round) {
        if (round === 1) finish()
        else {
          round++
          repeat()
        }
      } else hint('Ronda ' + (round + 1) + '  ·  ' + pos + ' de ' + (3 + 2 * round) + ' notas')
    }
    for (let i = 0; i < 4; i++)
      button(
        board,
        svg(crystalPaths[i], 'crystal') + '<span class="num">' + (i + 1) + '</span>',
        () => tap(i),
        'Cristal ' + (i + 1),
      )
    refresh = () => {
      if (now >= until) lit = -1
      if (display >= 0 && now > until + 0.26) {
        if (display < 3 + 2 * round) play(tune[display++])
        else {
          display = -1
          hint('Tu turno  ·  Ronda ' + (round + 1) + ' de 2')
        }
      }
      Array.from(board.children).forEach((b, i) => b.classList.toggle('lit', lit === i))
    }
    key = (k) => {
      if (/^[1-4]$/.test(k)) {
        tap(+k - 1)
        return true
      }
    }
    tool('Repetir melodía', repeat)
    tool('Ver notas', () =>
      hint(
        'Secuencia  ·  ' +
          tune
            .slice(0, 3 + 2 * round)
            .map((v) => v + 1)
            .join('  ·  '),
      ),
    )
    repeat()
  }
  return {
    tick(dt) {
      if (playing) {
        now += dt
        refresh()
      }
    },
    key,
  }
}
