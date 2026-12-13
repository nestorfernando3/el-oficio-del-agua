#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — End-to-End Playwright QA Suite for Chapter 2
 * (cap-02-caravana-del-hielo · La caravana del hielo y el imán)
 *
 * Runs Chromium (--enable-unsafe-swiftshader --no-sandbox) against TARGET_URL
 * (or serves ./dist on 127.0.0.1:0 automatically when TARGET_URL is unset),
 * captures all 6 Chapter 2 verification screenshots into OUT_DIR, and asserts:
 *  - Zero pageerror, zero console.error, zero WebGL shader errors
 *  - Crónica selector lists cap-02-caravana-del-hielo as playable and launches it
 *  - document.body.dataset.chapter & __MACONDO_TELEMETRY__.getActiveChapter() match
 *  - All 3 bespoke tactile trials (cap2_iman, cap2_lupa, cap2_hielo) render & solve
 *  - Encanto 3D (El Gabinete del Astrolabio) aligns all 3 meridians & unlocks Sello
 *  - Epilogue at Astrolabio completes cap-02-caravana-del-hielo in macondo-cronica-v1
 *    without polluting Cap. 1 storage (macondo-campana-2)
 *  - Switching back to Época I via Crónica completes cleanly with 0 errors
 *
 * Usage:
 *   node tests/verify_cap_02.cjs
 *   TARGET_URL=http://127.0.0.1:8080/ OUT_DIR=.qa_out/chapters node tests/verify_cap_02.cjs
 */

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const OUT_DIR = process.env.OUT_DIR || path.join(CWD, '.qa_out', 'chapters')
const CAP2_SLUG = 'cap-02-caravana-del-hielo'
const CAP1_SLUG = 'cap-01-aldea-del-agua'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

fs.mkdirSync(OUT_DIR, { recursive: true })

function startDistServer() {
  assert(fs.existsSync(path.join(DIST_DIR, 'index.html')), 'dist/index.html not found; run npm run build first')
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0])
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '')
      const full = path.resolve(DIST_DIR, rel)
      if (!full.startsWith(DIST_DIR) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      const ext = path.extname(full).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
      fs.createReadStream(full).pipe(res)
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` })
    })
  })
}

async function setupControlledPage(browser, targetUrl, { seedStorage = null } = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  const shaderErrors = []

  page.on('pageerror', (e) => {
    const msg = e.stack || e.message || String(e)
    console.error('[pageerror]', msg)
    errors.push('pageerror: ' + e.message)
  })
  page.on('console', (m) => {
    const txt = m.text()
    if (m.type() === 'error') {
      console.error('[console.error]', txt)
      errors.push('console.error: ' + txt.slice(0, 300))
    }
    if (
      /WebGLProgram: Shader Error|THREE\.WebGL|GL_INVALID|INVALID_OPERATION|INVALID_FRAMEBUFFER|shader compile|program link/i.test(
        txt,
      )
    ) {
      console.error('[webgl]', txt)
      shaderErrors.push(txt.slice(0, 300))
    }
  })

  await page.addInitScript(() => {
    window.__rafHooked = true
    window.requestAnimationFrame = (f) => {
      window.frame = f
      return 1
    }
  })

  if (seedStorage) {
    await page.addInitScript((seed) => {
      if (window.__seededCap2) return
      window.__seededCap2 = true
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, seedStorage)
  } else {
    await page.addInitScript(() => {
      if (window.__clearedCap2) return
      window.__clearedCap2 = true
      localStorage.clear()
    })
  }

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => !document.getElementById('boot-loader') && Boolean(window.__MACONDO_TELEMETRY__),
    null,
    { polling: 100, timeout: 25000 },
  )
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)

  const stepReal = async (n = 3, dt = 50) => {
    await page.evaluate(
      ({ n, dt }) => {
        for (let i = 0; i < n; i++) {
          if (typeof window.frame === 'function') {
            window.time = (window.time || performance.now()) + dt
            window.frame(window.time)
          }
        }
      },
      { n, dt },
    )
  }

  const move = async (dirKey, steps, dt = 50) => {
    if (steps <= 0) return
    if (dirKey) await page.keyboard.down(dirKey)
    await page.evaluate(
      ({ steps, dt }) => {
        const proto = WebGL2RenderingContext.prototype
        const orig = {}
        const names = [
          'drawElements',
          'drawArrays',
          'drawElementsInstanced',
          'drawArraysInstanced',
          'clear',
        ]
        for (const name of names) {
          orig[name] = proto[name]
          proto[name] = () => {}
        }
        for (let i = 1; i < steps; i++) {
          if (typeof window.frame === 'function') {
            window.time = (window.time || performance.now()) + dt
            window.frame(window.time)
          }
        }
        Object.assign(proto, orig)
        if (typeof window.frame === 'function') {
          window.time = (window.time || performance.now()) + dt
          window.frame(window.time)
        }
      },
      { steps, dt },
    )
    if (dirKey) await page.keyboard.up(dirKey)
  }

  const click = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((b) => b.click())

  const key = (k) => page.keyboard.press(k)

  const snap = async (filename, { hideToast = false } = {}) => {
    await page.waitForTimeout(120)
    await stepReal(3)
    if (hideToast) {
      await page.evaluate(() => {
        const t = document.querySelector('#text')
        if (t) t.hidden = true
      })
    }
    const dest = path.join(OUT_DIR, filename)
    await page.screenshot({ path: dest })
    const bytes = fs.statSync(dest).size
    assert(bytes > 5000, `Screenshot ${filename} unexpectedly small (${bytes} bytes)`)
    console.log(`[cap2:snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`)
    return dest
  }

  const getPlayerPos = async () =>
    page.evaluate(() => {
      const tel = window.__MACONDO_TELEMETRY__
      if (tel && typeof tel.getPlayerPos === 'function') return tel.getPlayerPos()
      if (tel && typeof tel.getPose === 'function') return tel.getPose()
      return null
    })

  const getActionText = async () =>
    page.evaluate(() => {
      const el = document.querySelector('#action')
      if (!el || el.hidden) return ''
      return (el.textContent || '').trim()
    })

  await stepReal(4)

  return { page, errors, shaderErrors, stepReal, move, click, key, snap, getPlayerPos, getActionText }
}

/**
 * Deterministic axis-aligned walker (0.2 m per 50ms frame at speed=4, yaw=0).
 * Uses telemetry pose when exposed, with dead-reckoning fallback from (0, -24).
 */
function createWalker(ctx, startX = 0, startZ = -24) {
  let pos = { x: startX, z: startZ }

  async function syncPos() {
    const live = await ctx.getPlayerPos()
    if (live && Number.isFinite(live.x) && Number.isFinite(live.z)) {
      pos = { x: live.x, z: live.z }
    }
    return pos
  }

  async function walkAxis(axis, targetVal, stopOnActionRe = null) {
    await syncPos()
    const stepLen = 0.2 // 4 m/s * 0.05 s
    const delta = targetVal - pos[axis]
    if (Math.abs(delta) < 0.15) return false

    const dirKey = axis === 'x' ? (delta > 0 ? 'd' : 'a') : delta > 0 ? 's' : 'w'
    const totalSteps = Math.max(1, Math.round(Math.abs(delta) / stepLen))
    const chunkSize = stopOnActionRe ? 4 : totalSteps

    let remaining = totalSteps
    while (remaining > 0) {
      const n = Math.min(chunkSize, remaining)
      await ctx.move(dirKey, n)
      pos[axis] += Math.sign(delta) * n * stepLen
      remaining -= n
      if (stopOnActionRe) {
        const label = await ctx.getActionText()
        if (label && stopOnActionRe.test(label)) return true
      }
    }
    await syncPos()
    return false
  }

  async function followWaypoints(waypoints, stopOnActionRe = null) {
    // Ensure camera faces north (yaw = 0) before axis-aligned movement
    await ctx.key('r')
    await ctx.stepReal(1)
    for (const [wx, wz] of waypoints) {
      const hitZ = await walkAxis('z', wz, stopOnActionRe)
      if (hitZ) return true
      const hitX = await walkAxis('x', wx, stopOnActionRe)
      if (hitX) return true
    }
    if (stopOnActionRe) {
      const label = await ctx.getActionText()
      if (label && stopOnActionRe.test(label)) return true
    }
    return false
  }

  return {
    syncPos,
    setEstimate(x, z) {
      pos = { x, z }
    },
    followWaypoints,
  }
}

async function waitForStoryVisible(page, stepReal, maxChecks = 10) {
  for (let i = 0; i < maxChecks; i++) {
    if (await page.isVisible('#story')) return true
    await stepReal(2)
  }
  return page.isVisible('#story')
}

async function dismissVictoryStory(page, stepReal) {
  assert(await page.isVisible('#story'), 'Expected victory #story modal to be visible')
  const followBtn = page.locator('#story .choices button').first()
  await followBtn.evaluate((b) => b.click())
  await stepReal(3)
}

async function solveImanTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap2_iman')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap2_iman trial')

  // Engage magnet & magnetic pulse mid-trial for vivid screenshot with flux lines
  const cx = box.x + box.width * 0.56
  const cy = box.y + box.height * 0.48
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.44, cy, { steps: 4 })
  await key(' ')
  await stepReal(6)
  await snap('Cap2_Iman.png')
  await page.mouse.up()

  // Primary deterministic path: use the built-in magnetic assist control while stepping real physics
  const attractBtn = page.locator('#trial [data-action="attract-nearest"]').first()
  if ((await attractBtn.count()) > 0) {
    for (let i = 0; i < 12 && !(await page.isVisible('#story')); i++) {
      await attractBtn.evaluate((b) => b.click())
      await stepReal(26, 50)
    }
  }

  // Pointer-drag sweep fallback if any relic remains uncollected
  const lanes = [0.16, 0.34, 0.5, 0.68, 0.84, 0.25, 0.75]
  const startXs = [0.9, 0.74, 0.58, 0.42]
  for (let pass = 0; pass < 3 && !(await page.isVisible('#story')); pass++) {
    for (const yFrac of lanes) {
      if (await page.isVisible('#story')) break
      const sxFrac = startXs[pass % startXs.length]
      const sy = box.y + box.height * yFrac
      const sx = box.x + box.width * sxFrac
      const ex = box.x + box.width * 0.08
      await page.mouse.move(sx, sy)
      await page.mouse.down()
      const segments = 6
      for (let s = 1; s <= segments; s++) {
        const u = s / segments
        const mx = sx + (ex - sx) * u
        const weave = Math.sin(u * Math.PI) * box.height * (pass % 2 === 0 ? 0.06 : -0.06)
        const my = Math.max(box.y + 10, Math.min(box.y + box.height - 10, sy + weave))
        await page.mouse.move(mx, my)
        if (s % 2 === 1) await key(' ')
        await stepReal(5, 50)
        if (await page.isVisible('#story')) break
      }
      await page.mouse.up()
    }
  }

  // Fallback keyboard sweep if any relic remains tucked near an edge
  if (!(await page.isVisible('#story'))) {
    const seq = ['ArrowRight', 'ArrowUp', ' ', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', ' ', 'ArrowLeft']
    for (let i = 0; i < 16 && !(await page.isVisible('#story')); i++) {
      for (const k of seq) {
        await key(k)
        await stepReal(3, 50)
        if (await page.isVisible('#story')) break
      }
    }
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap2_iman trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap2:ok] Trial 1 solved (cap2_iman)')
}

async function solveLupaTrial(ctx) {
  const { page, stepReal, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap2_lupa')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap2_lupa trial')

  const slider = page.locator('#trial input[type="range"]').first()
  const hasSlider = (await slider.count()) > 0

  const setSliderFrac = async (frac) => {
    if (!hasSlider) return
    await slider.evaluate((el, f) => {
      const lo = Number(el.min || 0)
      const hi = Number(el.max || 100)
      el.value = String(lo + (hi - lo) * f)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }, frac)
  }

  const focusNextBtn = page.locator('#trial [data-action="focus-next"]').first()
  const hasFocusNext = (await focusNextBtn.count()) > 0

  // Position brass lens onto first hidden constellation with glowing solar embers for Cap2_Lupa.png
  if (hasFocusNext) {
    await focusNextBtn.evaluate((b) => b.click())
    await stepReal(8, 50)
    await snap('Cap2_Lupa.png')

    for (let i = 0; i < 12 && !(await page.isVisible('#story')); i++) {
      await focusNextBtn.evaluate((b) => b.click())
      await stepReal(14, 50)
    }
  } else {
    await setSliderFrac(0.58)
    await page.mouse.move(box.x + box.width * 0.34, box.y + box.height * 0.42)
    await page.mouse.down()
    await stepReal(12, 50)
    await snap('Cap2_Lupa.png')
    await page.mouse.up()
  }

  // Fallback parchment + focal sweep if still unsolved
  const focusLevels = [0.5, 0.62, 0.38, 0.72, 0.28, 0.82, 0.56, 0.44]
  const xs = [0.18, 0.32, 0.46, 0.6, 0.74, 0.86]
  const ys = [0.22, 0.42, 0.62, 0.78]

  for (const foc of focusLevels) {
    if (await page.isVisible('#story')) break
    await setSliderFrac(foc)
    for (const yf of ys) {
      if (await page.isVisible('#story')) break
      for (const xf of xs) {
        if (await page.isVisible('#story')) break
        const px = box.x + box.width * xf
        const py = box.y + box.height * yf
        await page.mouse.move(px, py)
        await stepReal(4, 50)
        const fb = await page.evaluate(() => (document.querySelector('#trial .feedback')?.textContent || '').toLowerCase())
        if (/foco|chispa|constelaci|revel|tinta|calor|brasa|encend|nitidez|9\d%|100%/.test(fb)) {
          await stepReal(26, 50)
        } else {
          await stepReal(10, 50)
        }
      }
    }
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap2_lupa trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap2:ok] Trial 2 solved (cap2_lupa)')
}

async function solveHieloTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap2_hielo')
  await stepReal(4)

  // Rotate mirror 1 once (locks Espejo I at 45° resonance) for vivid mid-trial Cap2_Hielo.png
  await key('1')
  await stepReal(6)
  await snap('Cap2_Hielo.png')

  const maybeDefog = async () => {
    const defogBtn = page.locator('#trial [data-action="defog"], #trial button:has-text("Desempañar")').first()
    if ((await defogBtn.count()) > 0 && (await defogBtn.isVisible())) {
      await defogBtn.evaluate((b) => {
        if (!b.disabled) b.click()
      })
    }
  }

  // Fast direct solve for canonical targets (mirrors [0,1,2] -> [1,3,5]: Espejo I already at 1, II +2, III +3)
  await key('2')
  await stepReal(2, 50)
  await key('2')
  await stepReal(2, 50)
  await key('3')
  await stepReal(2, 50)
  await key('3')
  await stepReal(2, 50)
  await key('3')
  await stepReal(18, 50)

  // Deterministic 8 x 8 x 8 mirror orientation fallback if custom angles were used
  let ticks = 0
  outer: for (let m3 = 0; m3 < 8 && !(await page.isVisible('#story')); m3++) {
    for (let m2 = 0; m2 < 8; m2++) {
      for (let m1 = 0; m1 < 8; m1++) {
        if (await page.isVisible('#story')) break outer
        await key('1')
        await stepReal(1, 50)
        ticks++
        if (ticks % 24 === 0) await maybeDefog()
        if (await page.isVisible('#story')) break outer
      }
      await key('2')
      await stepReal(1, 50)
      if (await page.isVisible('#story')) break outer
    }
    await key('3')
    await stepReal(1, 50)
    await maybeDefog()
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap2_hielo trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap2:ok] Trial 3 solved (cap2_hielo)')
}

async function solveAstrolabeCabinet(ctx) {
  const { page, stepReal, move, key, snap, getActionText } = ctx

  await stepReal(6)
  const isIndoor = await page.evaluate(
    () => document.body.classList.contains('indoor') || !document.querySelector('#exit')?.hidden,
  )
  assert(isIndoor, 'Expected traveler to be inside El Gabinete del Astrolabio')

  // Spawn inside cabinet is (0, 5.35); step gently forward to frame armillary sphere + 3 beams
  const indoorWalker = createWalker(ctx, 0, 5.35)
  await indoorWalker.followWaypoints([[0, 4.55]])
  await snap('Cap2_Gabinete.png', { hideToast: true })

  const isEncantoSaved = async () =>
    page.evaluate(() => {
      try {
        const raw = JSON.parse(localStorage.getItem('macondo-cronica-v1') || '{}')
        return Boolean(raw?.chapters?.['cap-02-caravana-del-hielo']?.encanto)
      } catch {
        return false
      }
    })

  const alignNearbyPedestal = async () => {
    for (let rot = 0; rot < 8; rot++) {
      const label = await getActionText()
      if (!label || /alineado|salir|constelaci/i.test(label)) break
      if (/girar|meridiano|pedestal|alinear/i.test(label)) {
        await key('e')
        await stepReal(5)
        if (await isEncantoSaved()) return true
      } else {
        break
      }
    }
    return isEncantoSaved()
  }

  // Direct deterministic route around the central armillary sphere to all 3 meridian pedestals:
  // 1) Meridiano del Río (-4.2, 2.2)   2) Meridiano del Solsticio (0, -4.6)   3) Meridiano del Imán (4.2, 2.2)
  const pedestalRoutes = [
    [[-3.2, 3.1]],
    [
      [-3.2, -3.1],
      [0, -3.2],
    ],
    [
      [3.2, -3.1],
      [3.2, 3.1],
    ],
  ]

  for (const route of pedestalRoutes) {
    if (await isEncantoSaved()) break
    await indoorWalker.followWaypoints(route, /girar\s*·\s*meridiano/i)
    await alignNearbyPedestal()
  }

  // Fallback patrol in case any meridian remained unaligned
  const patrolLeg = [
    ['w', 16],
    ['d', 18],
    ['s', 16],
    ['a', 18],
  ]
  for (let round = 0; round < 2 && !(await isEncantoSaved()); round++) {
    for (const [dir, total] of patrolLeg) {
      if (await isEncantoSaved()) break
      for (let s = 0; s < total; s += 3) {
        await move(dir, 3)
        if (await alignNearbyPedestal()) break
      }
    }
  }

  assert(await isEncantoSaved(), 'Expected Sello del Astrolabio (encanto: true) persisted in macondo-cronica-v1')
  console.log('[cap2:ok] Encanto solved (El Gabinete del Astrolabio)')

  // Exit cabinet cleanly
  const exitBtn = page.locator('#exit')
  if (await exitBtn.isVisible()) {
    await exitBtn.evaluate((b) => b.click())
  } else {
    await key('Escape')
  }
  await stepReal(5)

  const stillIndoor = await page.evaluate(() => document.body.classList.contains('indoor'))
  assert(!stillIndoor, 'Expected traveler to exit El Gabinete del Astrolabio cleanly')
}

;(async () => {
  let localServer = null
  let targetUrl = process.env.TARGET_URL || ''

  if (!targetUrl) {
    const started = await startDistServer()
    localServer = started.server
    targetUrl = started.url
    console.log(`[cap2:server] Serving dist/ at ${targetUrl}`)
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  try {
    // Seed a sentinel Cap. 1 save to guarantee Cap. 2 NEVER mutates macondo-campana-2
    const cap1Sentinel = JSON.stringify({
      stage: 1,
      ending: '',
      totals: [6],
      manual: null,
      p: [0, 23.8, 0],
      assist: false,
      sound: true,
    })

    const ctx = await setupControlledPage(browser, targetUrl, {
      seedStorage: {
        'macondo-campana-2': cap1Sentinel,
      },
    })
    const { page, errors, shaderErrors, stepReal, click, key, snap, getActionText } = ctx

    // 1. Open #cronica, assert cap-02-caravana-del-hielo is playable, and launch it
    await click('#cronica')
    await stepReal(3)
    assert(await page.isVisible('#chronicle'), 'Expected #chronicle modal visible')

    const cap2Card = page.locator(`.epoch-card[data-slug="${CAP2_SLUG}"]`)
    assert.equal(await cap2Card.count(), 1, 'Expected cap-02-caravana-del-hielo card in #chronicle')
    assert(
      await cap2Card.evaluate((el) => el.classList.contains('playable')),
      'Expected cap-02-caravana-del-hielo card to have class "playable"',
    )
    const cap2Btn = cap2Card.locator('.epoch-actions button').first()
    assert(!(await cap2Btn.isDisabled()), 'Expected cap-02-caravana-del-hielo launch button to be enabled')
    await cap2Btn.evaluate((b) => b.click())

    // Wait for chapter transition (and optional chunk load)
    await page.waitForFunction(
      (slug) =>
        document.body.dataset.chapter === slug &&
        window.__MACONDO_TELEMETRY__?.getActiveChapter?.() === slug,
      CAP2_SLUG,
      { polling: 100, timeout: 15000 },
    )
    await stepReal(6)

    const chapterState = await page.evaluate(() => ({
      datasetChapter: document.body.dataset.chapter,
      telemetryChapter: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
      subtitle: document.querySelector('header small')?.textContent?.trim() || '',
    }))
    assert.equal(chapterState.datasetChapter, CAP2_SLUG)
    assert.equal(chapterState.telemetryChapter, CAP2_SLUG)
    assert(
      chapterState.subtitle.includes('Época II'),
      `Expected HUD subtitle to include "Época II", got "${chapterState.subtitle}"`,
    )
    console.log(`[cap2:ok] Entered ${CAP2_SLUG} (${chapterState.subtitle})`)

    // 2. Capture twilight fairground (Cap2_Feria.png)
    const walker = createWalker(ctx, 0, -24)
    await walker.followWaypoints([[0, -29.5]])
    await snap('Cap2_Feria.png', { hideToast: true })

    // 3. Trial 1 · Carro de los Imanes (16, -44)
    await walker.followWaypoints(
      [
        [0, -39],
        [15, -39],
        [15, -41.4],
      ],
      /im[aá]n|melchor|carro/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Carro de los Imanes (16, -44)')
    await key('e')
    await stepReal(4)
    await solveImanTrial(ctx)

    // 4. Trial 2 · Pedestal de la Lupa Solar (0, -54)
    await walker.followWaypoints(
      [
        [0, -41.4],
        [0, -51.2],
      ],
      /lupa|candelaria|pedestal/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Pedestal de la Lupa Solar (0, -54)')
    await key('e')
    await stepReal(4)
    await solveLupaTrial(ctx)

    // 5. Trial 3 · Carpa del Hielo (-16, -46, entrance near -13.5, -43.5)
    await walker.followWaypoints(
      [
        [0, -42.5],
        [-13.2, -42.5],
      ],
      /hielo|carpa/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Carpa del Hielo (-16, -46)')
    await key('e')
    await stepReal(4)
    await solveHieloTrial(ctx)

    // 6. Encanto · Pabellón del Alquimista (24, -58) -> El Gabinete del Astrolabio
    await walker.followWaypoints(
      [
        [9, -42.5],
        [9, -54.2],
        [21.4, -54.2],
      ],
      /gabinete|astrolabio|pabell[oó]n|alquimista/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Pabellón del Alquimista (24, -58)')
    await key('e')
    await stepReal(5)
    await solveAstrolabeCabinet(ctx)
    walker.setEstimate(21.4, -54.2)

    // 7. Epilogue · Astrolabio de la Explanada (0, -65)
    await walker.followWaypoints(
      [
        [8, -54.2],
        [8, -62.2],
        [0, -62.2],
      ],
      /astrolabio|ep[ií]logo|encender/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Astrolabio de la Explanada (0, -65)')
    await key('e')
    await stepReal(5)
    assert(await page.isVisible('#story'), 'Expected Época II Epilogue modal in #story')
    await snap('Cap2_Final.png')

    // Verify persistence in macondo-cronica-v1 and strict Cap. 1 isolation
    const storageCheck = await page.evaluate(() => ({
      chronicle: JSON.parse(localStorage.getItem('macondo-cronica-v1') || 'null'),
      cap1Campaign: localStorage.getItem('macondo-campana-2'),
    }))
    assert(storageCheck.chronicle, 'Expected macondo-cronica-v1 in localStorage')
    const cap2Entry = storageCheck.chronicle.chapters?.[CAP2_SLUG]
    assert(cap2Entry && cap2Entry.completed === true, 'Expected cap-02-caravana-del-hielo marked completed')
    assert.equal(
      storageCheck.cap1Campaign,
      cap1Sentinel,
      'Cap. 1 localStorage["macondo-campana-2"] must NOT be polluted by Cap. 2!',
    )
    console.log('[cap2:ok] Epilogue completed & storage isolation verified')

    // 8. Switch back to Época I cleanly via Crónica
    const chronicleBtn = page.locator('#story .choices button', { hasText: /cr[oó]nica/i }).first()
    if ((await chronicleBtn.count()) > 0 && (await chronicleBtn.isVisible())) {
      await chronicleBtn.evaluate((b) => b.click())
    } else {
      await page.evaluate(() => window.__MACONDO_TELEMETRY__?.openChronicle?.())
    }
    await stepReal(3)
    assert(await page.isVisible('#chronicle'), 'Expected #chronicle visible for returning to Época I')

    const cap1Btn = page.locator(`.epoch-card[data-slug="${CAP1_SLUG}"] .epoch-actions button`).first()
    await cap1Btn.evaluate((b) => b.click())
    await stepReal(6)

    const afterSwitch = await page.evaluate(() => ({
      datasetChapter: document.body.dataset.chapter || '',
      telemetryChapter: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
    }))
    assert.equal(afterSwitch.telemetryChapter, CAP1_SLUG, 'Expected active chapter restored to Época I')
    assert.notEqual(
      afterSwitch.datasetChapter,
      CAP2_SLUG,
      'Expected document.body.dataset.chapter cleared from Cap. 2',
    )

    assert.deepEqual(shaderErrors, [], 'WebGL shader errors detected: ' + shaderErrors.join(' | '))
    assert.deepEqual(errors, [], 'Runtime/console errors detected: ' + errors.join(' | '))

    console.log(
      `\n[VERIFY_CAP_02 OK] 6 screenshots saved to ${OUT_DIR} | 3 trials + Astrolabe Cabinet + Epilogue + Época I return | 0 errors`,
    )
  } finally {
    await browser.close()
    if (localServer) {
      await new Promise((resolve) => localServer.close(resolve))
    }
  }
})().catch((e) => {
  console.error('[VERIFY_CAP_02 FAILED]', e)
  process.exit(1)
})
