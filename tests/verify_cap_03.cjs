#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — End-to-End Playwright QA Suite for Chapter 3
 * (cap-03-vigilia-de-los-nombres · Época III: La vigilia de los nombres)
 *
 * Runs Chromium (--enable-unsafe-swiftshader --no-sandbox) against TARGET_URL
 * (or serves ./dist on 127.0.0.1:0 automatically when TARGET_URL is unset),
 * captures all 6 Chapter 3 verification screenshots into OUT_DIR, and asserts:
 *  - Zero pageerror, zero console.error, zero WebGL shader errors
 *  - Crónica selector lists cap-03-vigilia-de-los-nombres as playable and launches it
 *  - document.body.dataset.chapter & __MACONDO_TELEMETRY__.getActiveChapter() match
 *  - All 3 bespoke tactile trials (cap3_etiquetas, cap3_botica, cap3_sonidos_dormidos) render & solve
 *  - Encanto 3D (La Sala de los Letreros Vivos) aligns all 3 lecterns & unlocks Sello
 *  - Epilogue at Pizarra Mayor (0, -10) completes cap-03-vigilia-de-los-nombres in macondo-cronica-v1
 *    without polluting Cap. 1 storage (macondo-campana-2)
 *  - Switching back to Época I via Crónica completes cleanly with 0 errors
 *
 * Usage:
 *   node tests/verify_cap_03.cjs
 *   TARGET_URL=http://127.0.0.1:8080/ OUT_DIR=.qa_out/chapters node tests/verify_cap_03.cjs
 */

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const OUT_DIR = process.env.OUT_DIR || path.join(CWD, '.qa_out', 'chapters')
const CAP3_SLUG = 'cap-03-vigilia-de-los-nombres'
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
      if (window.__seededCap3) return
      window.__seededCap3 = true
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, seedStorage)
  } else {
    await page.addInitScript(() => {
      if (window.__clearedCap3) return
      window.__clearedCap3 = true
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
    console.log(`[cap3:snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`)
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
 * Uses telemetry pose when exposed, with dead-reckoning fallback from (0, 12).
 */
function createWalker(ctx, startX = 0, startZ = 12) {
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
    const stepLen = 0.2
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

async function solveEtiquetasTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap3_etiquetas')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap3_etiquetas trial')

  const tagNextBtn = page.locator('#trial [data-action="tag-next"]').first()
  assert((await tagNextBtn.count()) > 0, 'Expected [data-action="tag-next"] assist button in cap3_etiquetas')

  // Pin two glowing tags first for a lively mid-trial screenshot showing both pinned & drifting tags
  await tagNextBtn.evaluate((b) => b.click())
  await stepReal(4, 50)
  await tagNextBtn.evaluate((b) => b.click())
  await stepReal(4, 50)
  await snap('Cap3_Etiquetas.png')

  // Complete remaining tags deterministically
  for (let i = 0; i < 8 && !(await page.isVisible('#story')); i++) {
    await tagNextBtn.evaluate((b) => b.click())
    await stepReal(4, 50)
  }

  // Keyboard fallback if still open
  for (let i = 0; i < 6 && !(await page.isVisible('#story')); i++) {
    await key('Enter')
    await stepReal(3, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap3_etiquetas trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap3:ok] Trial 1 solved (cap3_etiquetas)')
}

async function solveBoticaTrial(ctx) {
  const { page, stepReal, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap3_botica')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap3_botica trial')

  const distillBtn = page.locator('#trial [data-action="distill-step"]').first()
  assert((await distillBtn.count()) > 0, 'Expected [data-action="distill-step"] assist button in cap3_botica')

  // Align two essence valves first for a rich luminous alembic mid-trial screenshot
  await distillBtn.evaluate((b) => b.click())
  await stepReal(4, 50)
  await distillBtn.evaluate((b) => b.click())
  await stepReal(6, 50)
  await snap('Cap3_Botica.png')

  // Align third valve and complete distillation
  for (let i = 0; i < 6 && !(await page.isVisible('#story')); i++) {
    await distillBtn.evaluate((b) => b.click())
    await stepReal(8, 50)
  }

  // Allow distillation ticks to complete if valves are already in harmony
  if (!(await page.isVisible('#story'))) {
    await stepReal(30, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap3_botica trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap3:ok] Trial 2 solved (cap3_botica)')
}

async function solveSuenoTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap3_sonidos_dormidos')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150, 'Expected visible canvas in cap3_sonidos_dormidos trial')

  const weaveBtn = page.locator('#trial [data-action="weave-pulse"]').first()
  assert((await weaveBtn.count()) > 0, 'Expected [data-action="weave-pulse"] assist button in cap3_sonidos_dormidos')

  // Weave two sleep-waves first for a radiant pendulum + concentric ripple mid-trial screenshot
  await weaveBtn.evaluate((b) => b.click())
  await stepReal(4, 50)
  await weaveBtn.evaluate((b) => b.click())
  await stepReal(3, 50)
  await snap('Cap3_Sueno.png')

  // Weave remaining waves deterministically
  for (let i = 0; i < 6 && !(await page.isVisible('#story')); i++) {
    await weaveBtn.evaluate((b) => b.click())
    await stepReal(4, 50)
  }

  // Fallback rhythmic Space presses if still open
  for (let i = 0; i < 20 && !(await page.isVisible('#story')); i++) {
    await key(' ')
    await stepReal(4, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap3_sonidos_dormidos trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap3:ok] Trial 3 solved (cap3_sonidos_dormidos)')
}

async function solveVigiliaHall(ctx) {
  const { page, stepReal, move, key, snap, getActionText } = ctx

  await stepReal(6)
  const isIndoor = await page.evaluate(
    () => document.body.classList.contains('indoor') || !document.querySelector('#exit')?.hidden,
  )
  assert(isIndoor, 'Expected traveler to be inside La Sala de los Letreros Vivos')

  // Spawn inside hall is near (0, 5.2); step forward gently to frame floating paper tags + chandelier
  const indoorWalker = createWalker(ctx, 0, 5.2)
  await indoorWalker.followWaypoints([[0, 4.4]])
  await snap('Cap3_Archivo.png', { hideToast: true })

  const isEncantoSaved = async () =>
    page.evaluate((slug) => {
      try {
        const raw = JSON.parse(localStorage.getItem('macondo-cronica-v1') || '{}')
        return Boolean(raw?.chapters?.[slug]?.encanto)
      } catch {
        return false
      }
    }, CAP3_SLUG)

  const alignNearbyLectern = async () => {
    for (let rot = 0; rot < 8; rot++) {
      const label = await getActionText()
      if (!label || /alineado|salir|resuelto|encendid/i.test(label)) break
      if (/girar|atril|alinear|orientar|lector/i.test(label)) {
        await key('e')
        await stepReal(5)
        if (await isEncantoSaved()) return true
      } else {
        break
      }
    }
    return isEncantoSaved()
  }

  // Direct deterministic route around central chandelier to all 3 mnemonic lecterns:
  // 1) Atril del Agua (-4.1, 2.1)   2) Atril de los Oficios (0, -4.4)   3) Atril del Sueño (4.1, 2.1)
  const lecternRoutes = [
    [[-3.2, 2.9]],
    [
      [-3.2, -3.1],
      [0, -3.2],
    ],
    [
      [3.2, -3.1],
      [3.2, 2.9],
    ],
  ]

  for (const route of lecternRoutes) {
    if (await isEncantoSaved()) break
    await indoorWalker.followWaypoints(route, /^girar\s*·/i)
    await alignNearbyLectern()
  }

  // Fallback patrol in case any lectern remained unaligned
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
        if (await alignNearbyLectern()) break
      }
    }
  }

  assert(await isEncantoSaved(), 'Expected La Sala de los Letreros Vivos (encanto: true) persisted in macondo-cronica-v1')
  console.log('[cap3:ok] Encanto solved (La Sala de los Letreros Vivos)')

  // Exit hall cleanly
  const exitBtn = page.locator('#exit')
  if (await exitBtn.isVisible()) {
    await exitBtn.evaluate((b) => b.click())
  } else {
    await key('Escape')
  }
  await stepReal(5)

  const stillIndoor = await page.evaluate(() => document.body.classList.contains('indoor'))
  assert(!stillIndoor, 'Expected traveler to exit La Sala de los Letreros Vivos cleanly')
}

;(async () => {
  let localServer = null
  let targetUrl = process.env.TARGET_URL || ''

  if (!targetUrl) {
    const started = await startDistServer()
    localServer = started.server
    targetUrl = started.url
    console.log(`[cap3:server] Serving dist/ at ${targetUrl}`)
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  try {
    // Seed a sentinel Cap. 1 save to guarantee Cap. 3 NEVER mutates macondo-campana-2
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

    // 1. Open #cronica, assert cap-03-vigilia-de-los-nombres is playable, and launch it
    await click('#cronica')
    await stepReal(3)
    assert(await page.isVisible('#chronicle'), 'Expected #chronicle modal visible')

    const cap3Card = page.locator(`.epoch-card[data-slug="${CAP3_SLUG}"]`)
    assert.equal(await cap3Card.count(), 1, 'Expected cap-03-vigilia-de-los-nombres card in #chronicle')
    assert(
      await cap3Card.evaluate((el) => el.classList.contains('playable')),
      'Expected cap-03-vigilia-de-los-nombres card to have class "playable"',
    )
    const cap3Btn = cap3Card.locator('.epoch-actions button').first()
    assert(!(await cap3Btn.isDisabled()), 'Expected cap-03-vigilia-de-los-nombres launch button to be enabled')
    await cap3Btn.evaluate((b) => b.click())

    // Wait for chapter transition (and optional chunk load)
    await page.waitForFunction(
      (slug) =>
        document.body.dataset.chapter === slug &&
        window.__MACONDO_TELEMETRY__?.getActiveChapter?.() === slug,
      CAP3_SLUG,
      { polling: 100, timeout: 15000 },
    )
    await stepReal(6)

    const chapterState = await page.evaluate(() => ({
      datasetChapter: document.body.dataset.chapter,
      telemetryChapter: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
      subtitle: document.querySelector('header small')?.textContent?.trim() || '',
    }))
    assert.equal(chapterState.datasetChapter, CAP3_SLUG)
    assert.equal(chapterState.telemetryChapter, CAP3_SLUG)
    assert(
      chapterState.subtitle.includes('Época III'),
      `Expected HUD subtitle to include "Época III", got "${chapterState.subtitle}"`,
    )
    console.log(`[cap3:ok] Entered ${CAP3_SLUG} (${chapterState.subtitle})`)

    // 2. Capture lunar nocturnal plaza (Cap3_Vigilia.png) passing under Arco de la Vigilia
    const walker = createWalker(ctx, 0, 12)
    await walker.followWaypoints([[0, 8.2]])
    await snap('Cap3_Vigilia.png', { hideToast: true })

    // 3. Trial 1 · Mesa de Tintas y Etiquetas (14, -14; pass through center of arch z=4, avoid (0,0) well)
    await walker.followWaypoints(
      [
        [0, 2.2],
        [4.2, 2.2],
        [4.2, -12.6],
        [12.6, -12.6],
      ],
      /tinta|etiqueta|letrero|rotular|nombre|mateo/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Mesa de Tintas y Etiquetas (14, -14)')
    await key('e')
    await stepReal(4)
    await solveEtiquetasTrial(ctx)

    // 4. Trial 2 · Botica Nocturna (-14, -14; route via z=-3.4 to clear (0,0) and (-10,-6))
    await walker.followWaypoints(
      [
        [4.2, -12.6],
        [4.2, -3.4],
        [-12.6, -3.4],
        [-12.6, -12.6],
      ],
      /botica|amparo|alambique|brebaje|infusi[oó]n/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Botica Nocturna (-14, -14)')
    await key('e')
    await stepReal(4)
    await solveBoticaTrial(ctx)

    // 5. Trial 3 · Telar de los Sonidos Dormidos (0, -28; route via x=-4.2 to clear (0,-21) and lamps)
    await walker.followWaypoints(
      [
        [-4.2, -12.6],
        [-4.2, -25.0],
        [0, -25.0],
        [0, -25.4],
      ],
      /telar|sonido|bastidor|p[eé]ndulo|sue[nñ]o|tejer/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Telar de los Sonidos Dormidos (0, -28)')
    await key('e')
    await stepReal(4)
    await solveSuenoTrial(ctx)

    // 6. Encanto · Archivo de las Velas (24, -22) -> La Sala de los Letreros Vivos
    await walker.followWaypoints(
      [
        [0, -24.0],
        [6.5, -24.0],
        [6.5, -19.8],
        [21.8, -19.8],
        [21.8, -18.5],
      ],
      /sala|letreros\s+vivos|archivo|velas|encanto/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Archivo de las Velas (24, -22)')
    await key('e')
    await stepReal(5)
    await solveVigiliaHall(ctx)
    walker.setEstimate(21.8, -18.5)

    // 7. Epilogue · Pizarra Mayor de la Plaza (0, -10)
    await walker.followWaypoints(
      [
        [21.8, -19.8],
        [6.5, -19.8],
        [6.5, -7.6],
        [0, -7.6],
      ],
      /pizarra|alba|vigilia|ep[ií]logo|altar|cierre/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Pizarra Mayor de la Plaza (0, -10)')
    await key('e')
    await stepReal(5)
    assert(await page.isVisible('#story'), 'Expected Época III Epilogue modal in #story')
    await snap('Cap3_Final.png')

    // Verify persistence in macondo-cronica-v1 and strict Cap. 1 isolation
    const storageCheck = await page.evaluate(() => ({
      chronicle: JSON.parse(localStorage.getItem('macondo-cronica-v1') || 'null'),
      cap1Campaign: localStorage.getItem('macondo-campana-2'),
    }))
    assert(storageCheck.chronicle, 'Expected macondo-cronica-v1 in localStorage')
    const cap3Entry = storageCheck.chronicle.chapters?.[CAP3_SLUG]
    assert(cap3Entry && cap3Entry.completed === true, 'Expected cap-03-vigilia-de-los-nombres marked completed')
    assert.equal(
      storageCheck.cap1Campaign,
      cap1Sentinel,
      'Cap. 1 localStorage["macondo-campana-2"] must NOT be polluted by Cap. 3!',
    )
    console.log('[cap3:ok] Epilogue completed & storage isolation verified')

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
      CAP3_SLUG,
      'Expected document.body.dataset.chapter cleared from Cap. 3',
    )

    assert.deepEqual(shaderErrors, [], 'WebGL shader errors detected: ' + shaderErrors.join(' | '))
    assert.deepEqual(errors, [], 'Runtime/console errors detected: ' + errors.join(' | '))

    console.log(
      `\n[VERIFY_CAP_03 OK] 6 screenshots saved to ${OUT_DIR} | 3 trials + Sala de los Letreros Vivos + Epilogue + Época I return | 0 errors`,
    )
  } finally {
    await browser.close()
    if (localServer) localServer.close()
  }
})().catch((err) => {
  console.error('\n[VERIFY_CAP_03 FAILED]', err && err.stack ? err.stack : err)
  process.exit(1)
})
