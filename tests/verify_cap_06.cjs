#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — End-to-End Playwright QA Suite for Chapter 6
 * (cap-06-diluvio-y-pergaminos · Época VI: El diluvio y los pergaminos — Grand Finale)
 *
 * Runs Chromium (--enable-unsafe-swiftshader --no-sandbox) against TARGET_URL
 * (or serves ./dist on 127.0.0.1:0 automatically when TARGET_URL is unset),
 * captures all 6 Chapter 6 verification screenshots into OUT_DIR, and asserts:
 *  - Zero pageerror, zero console.error, zero WebGL shader errors
 *  - Crónica selector lists cap-06-diluvio-y-pergaminos as playable and launches it
 *  - document.body.dataset.chapter & __MACONDO_TELEMETRY__.getActiveChapter() match
 *  - All 3 bespoke tactile trials (cap6_diques, cap6_pergaminos, cap6_viento) render & solve
 *  - Encanto 3D (El Cuarto de los Pergaminos) aligns all 3 reading stands & persists encanto: true
 *  - Grand Saga Epilogue at Monolito del Círculo del Agua completes cap-06-diluvio-y-pergaminos
 *    in macondo-cronica-v1 without polluting Cap. 1 storage (macondo-campana-2)
 *  - Switching back to Época I via Crónica completes cleanly with 0 errors
 *
 * Usage:
 *   node tests/verify_cap_06.cjs
 *   TARGET_URL=http://127.0.0.1:8080/ OUT_DIR=.qa_out/chapters node tests/verify_cap_06.cjs
 */

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const OUT_DIR = process.env.OUT_DIR || path.join(CWD, '.qa_out', 'chapters')
const CAP6_SLUG = 'cap-06-diluvio-y-pergaminos'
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
      if (window.__seededCap6) return
      window.__seededCap6 = true
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, seedStorage)
  } else {
    await page.addInitScript(() => {
      if (window.__clearedCap6) return
      window.__clearedCap6 = true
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
    console.log(`[cap6:snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`)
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
 * Uses telemetry pose when exposed, with dead-reckoning fallback from (0, 32).
 */
function createWalker(ctx, startX = 0, startZ = 32) {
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

async function solveDiquesTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap6_diques')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap6_diques trial')

  const routeBtn = page.locator('#trial [data-action="route-sluice"]').first()
  const hasRouteBtn = (await routeBtn.count()) > 0

  // Align first 2 sluices so live water stream is flowing across the flooded village for Cap6_Diques.png
  if (hasRouteBtn) {
    await routeBtn.evaluate((b) => b.click())
    await stepReal(6, 50)
    await routeBtn.evaluate((b) => b.click())
    await stepReal(8, 50)
    await snap('Cap6_Diques.png')

    for (let i = 0; i < 6 && !(await page.isVisible('#story')); i++) {
      await routeBtn.evaluate((b) => b.click())
      await stepReal(8, 50)
    }
  } else {
    await key('1')
    await stepReal(6, 50)
    await snap('Cap6_Diques.png')
  }

  // Deterministic 1-4 key fallback if needed
  if (!(await page.isVisible('#story'))) {
    for (const k of ['1', '2', '3', '4']) {
      for (let t = 0; t < 4 && !(await page.isVisible('#story')); t++) {
        await key(k)
        await stepReal(3, 50)
      }
    }
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap6_diques trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap6:ok] Trial 1 solved (cap6_diques)')
}

async function solvePergaminosTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap6_pergaminos')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap6_pergaminos trial')

  const decipherBtn = page.locator('#trial [data-action="decipher-ring"]').first()
  const hasDecipherBtn = (await decipherBtn.count()) > 0

  // Decipher first ring so golden Epoch I–II lines illuminate the cipher for Cap6_Pergaminos.png
  if (hasDecipherBtn) {
    await decipherBtn.evaluate((b) => b.click())
    await stepReal(8, 50)
    await snap('Cap6_Pergaminos.png')

    for (let i = 0; i < 6 && !(await page.isVisible('#story')); i++) {
      await decipherBtn.evaluate((b) => b.click())
      await stepReal(8, 50)
    }
  } else {
    await key('1')
    await stepReal(6, 50)
    await snap('Cap6_Pergaminos.png')
  }

  // Deterministic 5x5x5 ring fallback
  outer: for (let r3 = 0; r3 < 5 && !(await page.isVisible('#story')); r3++) {
    for (let r2 = 0; r2 < 5; r2++) {
      for (let r1 = 0; r1 < 5; r1++) {
        if (await page.isVisible('#story')) break outer
        await key('1')
        await stepReal(2, 50)
      }
      await key('2')
      await stepReal(2, 50)
    }
    await key('3')
    await stepReal(2, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap6_pergaminos trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap6:ok] Trial 2 solved (cap6_pergaminos)')
}

async function solveVientoTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap6_viento')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap6_viento trial')

  const settleBtn = page.locator('#trial [data-action="settle-page"]').first()
  const hasSettleBtn = (await settleBtn.count()) > 0

  // Launch laminar golden wind vortex on first manuscript page for vivid Cap6_Viento.png
  if (hasSettleBtn) {
    await settleBtn.evaluate((b) => b.click())
    await stepReal(10, 50)
    await snap('Cap6_Viento.png')

    for (let i = 0; i < 10 && !(await page.isVisible('#story')); i++) {
      await settleBtn.evaluate((b) => b.click())
      await stepReal(24, 50)
    }
  } else {
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.25)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 8 })
    await stepReal(12, 50)
    await snap('Cap6_Viento.png')
    await page.mouse.up()
  }

  // Fallback gentle corner-to-center pointer sweeps if any folio remains floating
  const corners = [
    [0.18, 0.22],
    [0.82, 0.24],
    [0.18, 0.78],
    [0.82, 0.78],
  ]
  for (let pass = 0; pass < 3 && !(await page.isVisible('#story')); pass++) {
    for (const [cxFrac, cyFrac] of corners) {
      if (await page.isVisible('#story')) break
      const sx = box.x + box.width * cxFrac
      const sy = box.y + box.height * cyFrac
      const ex = box.x + box.width * 0.5
      const ey = box.y + box.height * 0.52
      await page.mouse.move(sx, sy)
      await page.mouse.down()
      for (let s = 1; s <= 6; s++) {
        const u = s / 6
        await page.mouse.move(sx + (ex - sx) * u, sy + (ey - sy) * u)
        await stepReal(5, 50)
        if (await page.isVisible('#story')) break
      }
      await page.mouse.up()
    }
  }

  if (!(await page.isVisible('#story'))) {
    await key(' ')
    await stepReal(24, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap6_viento trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap6:ok] Trial 3 solved (cap6_viento)')
}

async function solveScrollSanctuary(ctx) {
  const { page, stepReal, move, key, snap, getActionText } = ctx

  await stepReal(6)
  const isIndoor = await page.evaluate(
    () => document.body.classList.contains('indoor') || !document.querySelector('#exit')?.hidden,
  )
  assert(isIndoor, 'Expected traveler to be inside El Cuarto de los Pergaminos')

  // Step slightly forward to frame the 6-epoch mandala floor, orbiting scrolls & 3 brass stands
  const startPose = (await ctx.getPlayerPos()) || { x: 0, z: 5.35 }
  const indoorWalker = createWalker(ctx, startPose.x || 0, startPose.z || 5.35)
  await indoorWalker.followWaypoints([[0, Math.max(3.6, (startPose.z || 5.35) - 0.85)]])
  await snap('Cap6_Cuarto.png', { hideToast: true })

  const isEncantoSaved = async () =>
    page.evaluate(() => {
      try {
        const raw = JSON.parse(localStorage.getItem('macondo-cronica-v1') || '{}')
        return Boolean(raw?.chapters?.['cap-06-diluvio-y-pergaminos']?.encanto)
      } catch {
        return false
      }
    })

  const alignNearbyStand = async () => {
    for (let rot = 0; rot < 8; rot++) {
      const label = await getActionText()
      if (!label || /alineado|salir|espiral|completo|revelado/i.test(label)) break
      if (/alinear\s*·|girar\s*·/i.test(label)) {
        await key('e')
        await stepReal(5)
        if (await isEncantoSaved()) return true
      } else {
        break
      }
    }
    return isEncantoSaved()
  }

  // Visit the 3 brass reading stands arranged around the circular archive hall:
  // Atril del Origen, Atril de los Prodigios, Atril del Retorno
  const standRoutes = [
    [[-3.2, 2.8]],
    [
      [-3.2, -2.8],
      [0, -3.4],
    ],
    [
      [3.2, -2.8],
      [3.2, 2.8],
    ],
  ]

  for (const route of standRoutes) {
    if (await isEncantoSaved()) break
    await indoorWalker.followWaypoints(route, /alinear\s*·/i)
    await alignNearbyStand()
  }

  // Broad indoor perimeter patrol fallback for any stand radius/angles
  const patrolLeg = [
    ['w', 18],
    ['d', 18],
    ['s', 18],
    ['a', 18],
  ]
  for (let round = 0; round < 2 && !(await isEncantoSaved()); round++) {
    for (const [dir, total] of patrolLeg) {
      if (await isEncantoSaved()) break
      for (let s = 0; s < total; s += 3) {
        await move(dir, 3)
        if (await alignNearbyStand()) break
      }
    }
  }

  assert(
    await isEncantoSaved(),
    'Expected El Cuarto de los Pergaminos (encanto: true) persisted in macondo-cronica-v1',
  )
  console.log('[cap6:ok] Encanto solved (El Cuarto de los Pergaminos)')

  // Exit sanctuary cleanly
  const exitBtn = page.locator('#exit')
  if (await exitBtn.isVisible()) {
    await exitBtn.evaluate((b) => b.click())
  } else {
    await key('Escape')
  }
  await stepReal(5)

  const stillIndoor = await page.evaluate(() => document.body.classList.contains('indoor'))
  assert(!stillIndoor, 'Expected traveler to exit El Cuarto de los Pergaminos cleanly')
}

;(async () => {
  let localServer = null
  let targetUrl = process.env.TARGET_URL || ''

  if (!targetUrl) {
    const started = await startDistServer()
    localServer = started.server
    targetUrl = started.url
    console.log(`[cap6:server] Serving dist/ at ${targetUrl}`)
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  try {
    // Seed a sentinel Cap. 1 save to guarantee Cap. 6 NEVER mutates macondo-campana-2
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

    // 1. Open #cronica, assert cap-06-diluvio-y-pergaminos is playable, and launch it
    await click('#cronica')
    await stepReal(3)
    assert(await page.isVisible('#chronicle'), 'Expected #chronicle modal visible')

    const cap6Card = page.locator(`.epoch-card[data-slug="${CAP6_SLUG}"]`)
    assert.equal(await cap6Card.count(), 1, 'Expected cap-06-diluvio-y-pergaminos card in #chronicle')
    assert(
      await cap6Card.evaluate((el) => el.classList.contains('playable')),
      'Expected cap-06-diluvio-y-pergaminos card to have class "playable"',
    )
    const cap6Btn = cap6Card.locator('.epoch-actions button').first()
    assert(!(await cap6Btn.isDisabled()), 'Expected cap-06-diluvio-y-pergaminos launch button to be enabled')
    await cap6Btn.evaluate((b) => b.click())

    // Wait for chapter transition (and optional chunk load)
    await page.waitForFunction(
      (slug) =>
        document.body.dataset.chapter === slug &&
        window.__MACONDO_TELEMETRY__?.getActiveChapter?.() === slug,
      CAP6_SLUG,
      { polling: 100, timeout: 15000 },
    )
    await stepReal(6)

    const chapterState = await page.evaluate(() => ({
      datasetChapter: document.body.dataset.chapter,
      telemetryChapter: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
      subtitle: document.querySelector('header small')?.textContent?.trim() || '',
    }))
    assert.equal(chapterState.datasetChapter, CAP6_SLUG)
    assert.equal(chapterState.telemetryChapter, CAP6_SLUG)
    assert(
      chapterState.subtitle.includes('Época VI'),
      `Expected HUD subtitle to include "Época VI", got "${chapterState.subtitle}"`,
    )
    console.log(`[cap6:ok] Entered ${CAP6_SLUG} (${chapterState.subtitle})`)

    // 2. Capture monsoon deluge village view (Cap6_Diluvio.png) from spawn (0, 32) walking north
    const walker = createWalker(ctx, 0, 32)
    await walker.followWaypoints([[0, 25.2]])
    await snap('Cap6_Diluvio.png', { hideToast: true })

    // 3. Trial 1 · Pasarela de los Diques (0, 12)
    await walker.followWaypoints([[0, 15.2]], /compuerta|dique|pregonero|diluvio|pasarela/i)
    assert(await getActionText(), 'Expected interaction prompt at Pasarela de los Diques (0, 12)')
    await key('e')
    await stepReal(4)
    await solveDiquesTrial(ctx)

    // 4. Trial 2 · Mesa de los Pergaminos (16, -12)
    // Walk straight north through open central channel at x=0 (between diques pillars at ±2.2) to z=3.0,
    // then sidestep east to x=2.4 (clear of central well, monolith, and east houses) -> z=-15.0 -> (16, -15.0)
    await walker.followWaypoints(
      [
        [0, 3.0],
        [2.4, 3.0],
        [2.4, -15.0],
        [16, -15.0],
      ],
      /pergamino|archivista|mesa|descifrar/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Mesa de los Pergaminos (16, -12)')
    await key('e')
    await stepReal(4)
    await solvePergaminosTrial(ctx)

    // 5. Trial 3 · Veleta del Viento Final (-16, -12)
    await walker.followWaypoints(
      [
        [16, -15.0],
        [-16, -15.0],
      ],
      /veleta|viento|br[uú]jula|guiar/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Veleta del Viento Final (-16, -12)')
    await key('e')
    await stepReal(4)
    await solveVientoTrial(ctx)

    // 6. Encanto · El Cuarto de los Pergaminos (0, -30, entrance at 0, -26.6)
    await walker.followWaypoints(
      [
        [-14.8, -15.0],
        [-14.8, -26.8],
        [0, -26.8],
      ],
      /cuarto|pergamino|entrar|santuario/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at El Cuarto de los Pergaminos (0, -30)')
    await key('e')
    await stepReal(5)
    await solveScrollSanctuary(ctx)
    walker.setEstimate(0, -26.8)

    // 7. Grand Saga Epilogue · Monolito del Círculo del Agua (0, -6)
    await walker.followWaypoints(
      [
        [2.4, -26.8],
        [2.4, -15.0],
        [0, -15.0],
        [0, -9.2],
      ],
      /monolito|c[ií]rculo|ep[ií]logo|despertar|contemplar/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Monolito del Círculo del Agua (0, -6)')
    await key('e')
    await stepReal(5)
    assert(await page.isVisible('#story'), 'Expected Época VI Grand Saga Epilogue modal in #story')
    await snap('Cap6_Final.png')

    // Verify persistence in macondo-cronica-v1 and strict Cap. 1 isolation
    const storageCheck = await page.evaluate(() => ({
      chronicle: JSON.parse(localStorage.getItem('macondo-cronica-v1') || 'null'),
      cap1Campaign: localStorage.getItem('macondo-campana-2'),
    }))
    assert(storageCheck.chronicle, 'Expected macondo-cronica-v1 in localStorage')
    const cap6Entry = storageCheck.chronicle.chapters?.[CAP6_SLUG]
    assert(cap6Entry && cap6Entry.completed === true, 'Expected cap-06-diluvio-y-pergaminos marked completed')
    assert.equal(
      storageCheck.cap1Campaign,
      cap1Sentinel,
      'Cap. 1 localStorage["macondo-campana-2"] must NOT be polluted by Cap. 6!',
    )
    console.log('[cap6:ok] Grand Saga Epilogue completed & storage isolation verified')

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
      CAP6_SLUG,
      'Expected document.body.dataset.chapter cleared from Cap. 6',
    )

    assert.deepEqual(shaderErrors, [], 'WebGL shader errors detected: ' + shaderErrors.join(' | '))
    assert.deepEqual(errors, [], 'Runtime/console errors detected: ' + errors.join(' | '))

    console.log(
      `\n[VERIFY_CAP_06 OK] 6 screenshots saved to ${OUT_DIR} | 3 trials + Cuarto de los Pergaminos + Grand Epilogue + Época I return | 0 errors`,
    )
  } finally {
    await browser.close()
    if (localServer) localServer.close()
  }
})().catch((err) => {
  console.error('\n[VERIFY_CAP_06 FAIL]', err.stack || err.message || err)
  process.exit(1)
})
