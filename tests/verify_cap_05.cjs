#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — End-to-End Playwright QA Suite for Chapter 5
 * (cap-05-tren-amarillo · El tren amarillo y el salitre)
 *
 * Runs Chromium (--enable-unsafe-swiftshader --no-sandbox) against TARGET_URL
 * (or serves ./dist on 127.0.0.1:0 automatically when TARGET_URL is unset),
 * captures all 6 Chapter 5 verification screenshots into OUT_DIR, and asserts:
 *  - Zero pageerror, zero console.error, zero WebGL shader errors
 *  - Crónica selector lists cap-05-tren-amarillo as playable and launches it
 *  - document.body.dataset.chapter & __MACONDO_TELEMETRY__.getActiveChapter() match
 *  - All 3 bespoke tactile trials (cap5_senales, cap5_cine, cap5_flores) render & solve
 *  - Encanto 3D (La Cabina del Cinematógrafo) aligns all 3 optical pedestals & unlocks Sello
 *  - Epilogue at Andén del Tren Amarillo completes cap-05-tren-amarillo in macondo-cronica-v1
 *    without polluting Cap. 1 storage (macondo-campana-2)
 *  - Switching back to Época I via Crónica completes cleanly with 0 errors
 *
 * Usage:
 *   node tests/verify_cap_05.cjs
 *   TARGET_URL=http://127.0.0.1:8080/ OUT_DIR=.qa_out/chapters node tests/verify_cap_05.cjs
 */

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const OUT_DIR = process.env.OUT_DIR || path.join(CWD, '.qa_out', 'chapters')
const CAP5_SLUG = 'cap-05-tren-amarillo'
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
      if (window.__seededCap5) return
      window.__seededCap5 = true
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, seedStorage)
  } else {
    await page.addInitScript(() => {
      if (window.__clearedCap5) return
      window.__clearedCap5 = true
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
    console.log(`[cap5:snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`)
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
 * Uses telemetry pose when exposed, with dead-reckoning fallback from (22, 0).
 */
function createWalker(ctx, startX = 22, startZ = 0) {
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
    // Reset camera yaw to 0 (facing north) so WASD maps cleanly to +/-X and +/-Z
    await ctx.key('r')
    await ctx.stepReal(1)
    for (const [wx, wz] of waypoints) {
      const hitX = await walkAxis('x', wx, stopOnActionRe)
      if (hitX) return true
      const hitZ = await walkAxis('z', wz, stopOnActionRe)
      if (hitZ) return true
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

async function waitForStoryVisible(page, stepReal, maxChecks = 12) {
  for (let i = 0; i < maxChecks; i++) {
    if (await page.isVisible('#story')) return true
    await stepReal(3, 50)
  }
  return page.isVisible('#story')
}

async function dismissVictoryStory(page, stepReal) {
  assert(await page.isVisible('#story'), 'Expected victory #story modal to be visible')
  const followBtn = page.locator('#story .choices button').first()
  await followBtn.evaluate((b) => b.click())
  await stepReal(3)
}

async function assertTrialAboveFold(page, name) {
  const layout = await page.evaluate(() => {
    const panel = document.querySelector('#panel')
    const trial = document.querySelector('#trial')
    const btns = Array.from(document.querySelectorAll('#trial button'))
    let maxBottom = 0
    let minW = 999
    let minH = 999
    for (const b of btns) {
      const r = b.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      if (r.bottom > maxBottom) maxBottom = r.bottom
      if (r.width < minW) minW = r.width
      if (r.height < minH) minH = r.height
    }
    return {
      vh: window.innerHeight,
      vw: window.innerWidth,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      panelScrollOverflow: panel ? panel.scrollHeight - panel.clientHeight : 0,
      trialBottom: trial ? trial.getBoundingClientRect().bottom : 0,
      maxBtnBottom: maxBottom,
      minBtnW: minW,
      minBtnH: minH,
    }
  })
  assert(!layout.overflowX, `${name}: unexpected horizontal overflow at ${layout.vw}x${layout.vh}`)
  assert(
    layout.maxBtnBottom <= layout.vh + 2,
    `${name}: bottom trial button clipped below viewport (${Math.round(layout.maxBtnBottom)}px > ${layout.vh}px)`,
  )
  assert(
    layout.minBtnW >= 43 && layout.minBtnH >= 43,
    `${name}: button smaller than 44x44px (${Math.round(layout.minBtnW)}x${Math.round(layout.minBtnH)})`,
  )
}

async function solveSenalesTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap5_senales')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap5_senales trial')
  await assertTrialAboveFold(page, 'cap5_senales')

  // Open first semaphore and vent a steam puff for vivid mid-trial Cap5_Senales.png
  const alignBtn = page.locator('#trial [data-action="align-track"]').first()
  if ((await alignBtn.count()) > 0) {
    await alignBtn.evaluate((b) => b.click())
    await stepReal(6, 50)
  } else {
    await key('1')
    await key('1')
    await stepReal(6, 50)
  }
  await key(' ')
  await stepReal(4, 50)
  await snap('Cap5_Senales.png')

  // Primary deterministic path: align remaining semaphores & vent steam into green band
  if ((await alignBtn.count()) > 0) {
    for (let i = 0; i < 8 && !(await page.isVisible('#story')); i++) {
      await alignBtn.evaluate((b) => b.click())
      await stepReal(14, 50)
    }
  }

  // Fallback direct key toggles + Space vent
  if (!(await page.isVisible('#story'))) {
    for (let pass = 0; pass < 4 && !(await page.isVisible('#story')); pass++) {
      for (const k of ['1', '2', '3', ' ']) {
        await key(k)
        await stepReal(8, 50)
        if (await page.isVisible('#story')) break
      }
    }
  }

  assert(await waitForStoryVisible(page, stepReal, 10), 'Expected cap5_senales trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap5:ok] Trial 1 solved (cap5_senales)')
}

async function solveCineTrial(ctx) {
  const { page, stepReal, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap5_cine')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap5_cine trial')
  await assertTrialAboveFold(page, 'cap5_cine')

  const syncBtn = page.locator('#trial [data-action="sync-reel"]').first()
  assert((await syncBtn.count()) > 0, 'Expected [data-action="sync-reel"] button in cap5_cine')

  // Bring first reel near golden focus for vivid mid-trial Cap5_Cine.png
  await syncBtn.evaluate((b) => b.click())
  await stepReal(10, 50)
  await snap('Cap5_Cine.png')

  // Lock all 3 reels deterministically
  for (let i = 0; i < 12 && !(await page.isVisible('#story')); i++) {
    await syncBtn.evaluate((b) => b.click())
    await stepReal(26, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 10), 'Expected cap5_cine trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap5:ok] Trial 2 solved (cap5_cine)')
}

async function solveFloresTrial(ctx) {
  const { page, stepReal, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap5_flores')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap5_flores trial')
  await assertTrialAboveFold(page, 'cap5_flores')

  const gatherBtn = page.locator('#trial [data-action="gather-garland"]').first()
  assert((await gatherBtn.count()) > 0, 'Expected [data-action="gather-garland"] button in cap5_flores')

  // Engage breeze-guided harvest and let petals drift down for Cap5_Flores.png
  await gatherBtn.evaluate((b) => b.click())
  await stepReal(22, 50)
  await snap('Cap5_Flores.png')

  // Continue guiding basket until all 4 garlands weave into #story
  for (let i = 0; i < 24 && !(await page.isVisible('#story')); i++) {
    await gatherBtn.evaluate((b) => b.click())
    await stepReal(24, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 10), 'Expected cap5_flores trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap5:ok] Trial 3 solved (cap5_flores)')
}

async function solveCinemaBooth(ctx) {
  const { page, stepReal, move, key, snap, getActionText } = ctx

  await stepReal(6)
  const isIndoor = await page.evaluate(
    () => document.body.classList.contains('indoor') || !document.querySelector('#exit')?.hidden,
  )
  assert(isIndoor, 'Expected traveler to be inside La Cabina del Cinematógrafo')

  const indoorWalker = createWalker(ctx, 0, 4.25)
  await indoorWalker.followWaypoints([[0, 3.6]])
  await snap('Cap5_Cabina.png', { hideToast: true })

  const isEncantoSaved = async () =>
    page.evaluate(() => {
      try {
        const raw = JSON.parse(localStorage.getItem('macondo-cronica-v1') || '{}')
        return Boolean(raw?.chapters?.['cap-05-tren-amarillo']?.encanto)
      } catch {
        return false
      }
    })

  const alignNearbyPedestal = async () => {
    for (let rot = 0; rot < 8; rot++) {
      const label = await getActionText()
      if (!label || /alineado|salir|montaje|pantalla|contemplar/i.test(label)) break
      if (/girar\s*·/i.test(label)) {
        await key('e')
        await stepReal(5)
        if (await isEncantoSaved()) return true
      } else {
        break
      }
    }
    return isEncantoSaved()
  }

  // Visit the 3 optical pedestals around the projection hall:
  // 1) Lente del Río (-3.7, 1.5)  2) Carrete de las Flores (0.0, -1.4)  3) Obturador del Tren (3.7, 1.5)
  const pedestalRoutes = [
    [[-2.5, 2.2]],
    [[0.0, -0.1]],
    [[2.5, 2.2]],
  ]

  const pedestalPromptRe = /girar\s*·/i
  for (const route of pedestalRoutes) {
    if (await isEncantoSaved()) break
    await indoorWalker.followWaypoints(route, pedestalPromptRe)
    await alignNearbyPedestal()
  }

  // Thorough fallback patrol in case pedestal offsets differ slightly
  const patrolLeg = [
    ['w', 18],
    ['d', 20],
    ['s', 18],
    ['a', 20],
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

  assert(
    await isEncantoSaved(),
    'Expected Sello del Cinematógrafo (encanto: true) persisted in macondo-cronica-v1',
  )
  console.log('[cap5:ok] Encanto solved (La Cabina del Cinematógrafo)')

  // Exit booth cleanly
  const exitBtn = page.locator('#exit')
  if (await exitBtn.isVisible()) {
    await exitBtn.evaluate((b) => b.click())
  } else {
    await key('Escape')
  }
  await stepReal(5)

  const stillIndoor = await page.evaluate(() => document.body.classList.contains('indoor'))
  assert(!stillIndoor, 'Expected traveler to exit La Cabina del Cinematógrafo cleanly')
}

;(async () => {
  let localServer = null
  let targetUrl = process.env.TARGET_URL || ''

  if (!targetUrl) {
    const started = await startDistServer()
    localServer = started.server
    targetUrl = started.url
    console.log(`[cap5:server] Serving dist/ at ${targetUrl}`)
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  try {
    // Seed a sentinel Cap. 1 save to guarantee Cap. 5 NEVER mutates macondo-campana-2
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
    const { page, errors, shaderErrors, stepReal, move, click, key, snap, getActionText } = ctx

    // 1. Open #cronica, assert cap-05-tren-amarillo is playable, and launch it
    await click('#cronica')
    await stepReal(3)
    assert(await page.isVisible('#chronicle'), 'Expected #chronicle modal visible')

    const cap5Card = page.locator(`.epoch-card[data-slug="${CAP5_SLUG}"]`)
    assert.equal(await cap5Card.count(), 1, 'Expected cap-05-tren-amarillo card in #chronicle')
    assert(
      await cap5Card.evaluate((el) => el.classList.contains('playable')),
      'Expected cap-05-tren-amarillo card to have class "playable"',
    )
    const cap5Btn = cap5Card.locator('.epoch-actions button').first()
    assert(!(await cap5Btn.isDisabled()), 'Expected cap-05-tren-amarillo launch button to be enabled')
    await cap5Btn.evaluate((b) => b.click())

    // Wait for chapter transition (and optional chunk load)
    await page.waitForFunction(
      (slug) =>
        document.body.dataset.chapter === slug &&
        window.__MACONDO_TELEMETRY__?.getActiveChapter?.() === slug,
      CAP5_SLUG,
      { polling: 100, timeout: 15000 },
    )
    await stepReal(6)

    const chapterState = await page.evaluate(() => ({
      datasetChapter: document.body.dataset.chapter,
      telemetryChapter: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
      subtitle: document.querySelector('header small')?.textContent?.trim() || '',
    }))
    assert.equal(chapterState.datasetChapter, CAP5_SLUG)
    assert.equal(chapterState.telemetryChapter, CAP5_SLUG)
    assert(
      chapterState.subtitle.includes('Época V'),
      `Expected HUD subtitle to include "Época V", got "${chapterState.subtitle}"`,
    )
    console.log(`[cap5:ok] Entered ${CAP5_SLUG} (${chapterState.subtitle})`)

    // 2. Capture eastern railway station plain facing east (Cap5_Estacion.png)
    await move('w', 24)
    await snap('Cap5_Estacion.png', { hideToast: true })

    const walker = createWalker(ctx, 26.8, 0)
    await walker.syncPos()

    // 3. Trial 1 · Semáforo de la Vía (44, -24)
    await walker.followWaypoints(
      [
        [30, -18],
        [42, -18],
        [42, -22.2],
      ],
      /sem[aá]foro|maquinista|v[ií]a|se[nñ]al/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Semáforo de la Vía (44, -24)')
    await key('e')
    await stepReal(4)
    await solveSenalesTrial(ctx)

    // 4. Trial 2 · Carpa del Cinematógrafo (38, 12)
    await walker.followWaypoints(
      [
        [31, -18],
        [31, 8.5],
        [36.5, 8.5],
      ],
      /cinemat[oó]grafo|proyeccionista|carpa|cine/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Carpa del Cinematógrafo (38, 12)')
    await key('e')
    await stepReal(4)
    await solveCineTrial(ctx)

    // 5. Trial 3 · Quiosco de las Flores Amarillas (56, -4)
    await walker.followWaypoints(
      [
        [47, 8.5],
        [47, -4],
        [52.8, -4],
      ],
      /flor|quiosco|amarill|guirnalda/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Quiosco de las Flores Amarillas (56, -4)')
    await key('e')
    await stepReal(4)
    await solveFloresTrial(ctx)

    // 6. Encanto · La Cabina del Cinematógrafo (54, 18 -> entrance near 51.2, 15.2)
    await walker.followWaypoints(
      [
        [47, -4],
        [47, 14.8],
        [50.8, 14.8],
      ],
      /cabina|cinemat[oó]grafo|proyector|entrar/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at La Cabina del Cinematógrafo (54, 18)')
    await key('e')
    await stepReal(5)
    await solveCinemaBooth(ctx)
    walker.setEstimate(50.8, 14.8)

    // 7. Epilogue · Andén del Tren Amarillo (58, -20 -> approach near 55.0, -20)
    await walker.followWaypoints(
      [
        [48, 14.8],
        [48, -20],
        [54.8, -20],
      ],
      /and[eé]n|tren|ep[ií]logo|salida|cierre/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Andén del Tren Amarillo (58, -20)')
    await key('e')
    await stepReal(5)
    assert(await page.isVisible('#story'), 'Expected Época V Epilogue modal in #story')
    await snap('Cap5_Final.png')

    // Verify persistence in macondo-cronica-v1 and strict Cap. 1 isolation
    const storageCheck = await page.evaluate(() => ({
      chronicle: JSON.parse(localStorage.getItem('macondo-cronica-v1') || 'null'),
      cap1Campaign: localStorage.getItem('macondo-campana-2'),
    }))
    assert(storageCheck.chronicle, 'Expected macondo-cronica-v1 in localStorage')
    const cap5Entry = storageCheck.chronicle.chapters?.[CAP5_SLUG]
    assert(cap5Entry && cap5Entry.completed === true, 'Expected cap-05-tren-amarillo marked completed')
    assert.equal(cap5Entry.encanto, true, 'Expected cap-05-tren-amarillo encanto persisted')
    assert.equal(
      storageCheck.cap1Campaign,
      cap1Sentinel,
      'Cap. 1 localStorage["macondo-campana-2"] must NOT be polluted by Cap. 5!',
    )
    console.log('[cap5:ok] Epilogue completed & storage isolation verified')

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
      CAP5_SLUG,
      'Expected document.body.dataset.chapter cleared from Cap. 5',
    )

    assert.deepEqual(shaderErrors, [], 'WebGL shader errors detected: ' + shaderErrors.join(' | '))
    assert.deepEqual(errors, [], 'Runtime/console errors detected: ' + errors.join(' | '))

    console.log(
      `\n[VERIFY_CAP_05 OK] 6 screenshots saved to ${OUT_DIR} | 3 trials + Cinema Booth + Epilogue + Época I return | 0 errors`,
    )
  } finally {
    await browser.close()
    if (localServer) localServer.close()
  }
})().catch((err) => {
  console.error('\n[VERIFY_CAP_05 FAIL]', err && err.stack ? err.stack : err)
  process.exit(1)
})
