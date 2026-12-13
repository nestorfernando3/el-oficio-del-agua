#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — End-to-End Playwright QA Suite for Chapter 4
 * (cap-04-tiempo-detenido · El tiempo detenido y los talleres)
 *
 * Runs Chromium (--enable-unsafe-swiftshader --no-sandbox) against TARGET_URL
 * (or serves ./dist on 127.0.0.1:0 automatically when TARGET_URL is unset),
 * captures all 6 Chapter 4 verification screenshots into OUT_DIR, and asserts:
 *  - Zero pageerror, zero console.error, zero WebGL shader errors
 *  - Crónica selector lists cap-04-tiempo-detenido as playable and launches it
 *  - document.body.dataset.chapter & __MACONDO_TELEMETRY__.getActiveChapter() match
 *  - All 3 bespoke tactile trials (cap4_peces, cap4_cartas, cap4_reloj) render & solve
 *  - Encanto 3D (La Platería Secreta del Patio) aligns all 3 pedestals & unlocks Sello
 *  - Epilogue at Fuente del Patio Quieto completes cap-04-tiempo-detenido in macondo-cronica-v1
 *    without polluting Cap. 1 storage (macondo-campana-2)
 *  - Switching back to Época I via Crónica completes cleanly with 0 errors
 *
 * Usage:
 *   node tests/verify_cap_04.cjs
 *   TARGET_URL=http://127.0.0.1:8080/ OUT_DIR=.qa_out/chapters node tests/verify_cap_04.cjs
 */

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const OUT_DIR = process.env.OUT_DIR || path.join(CWD, '.qa_out', 'chapters')
const CAP4_SLUG = 'cap-04-tiempo-detenido'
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
      if (window.__seededCap4) return
      window.__seededCap4 = true
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, seedStorage)
  } else {
    await page.addInitScript(() => {
      if (window.__clearedCap4) return
      window.__clearedCap4 = true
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
    console.log(`[cap4:snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`)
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
 * Uses telemetry pose when exposed, with dead-reckoning fallback from (-20, 12).
 */
function createWalker(ctx, startX = -20, startZ = 12) {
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

async function assertTrialFitsViewport(page, trialName) {
  const fit = await page.evaluate(() => {
    const art = document.querySelector('#panel > article')
    const trial = document.querySelector('#trial')
    const rect = art ? art.getBoundingClientRect() : null
    const tools = trial ? trial.querySelector('.tools')?.getBoundingClientRect() : null
    return {
      vh: window.innerHeight,
      vw: window.innerWidth,
      artBottom: rect ? rect.bottom : 0,
      artTop: rect ? rect.top : 0,
      toolsBottom: tools ? tools.bottom : 0,
      scrollH: art ? art.scrollHeight : 0,
      clientH: art ? art.clientHeight : 0,
    }
  })
  assert(
    fit.artBottom <= fit.vh + 2 && fit.toolsBottom <= fit.vh + 2,
    `Rule B: ${trialName} clipped at ${fit.vw}x${fit.vh} (artBottom=${Math.round(fit.artBottom)}, toolsBottom=${Math.round(fit.toolsBottom)})`,
  )
}

async function solvePecesTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap4_peces')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150 && box.height <= 245, 'Expected compact visible canvas in cap4_peces trial')
  await assertTrialFitsViewport(page, 'cap4_peces')

  const strikeBtn = page.locator('#trial [data-action="forge-strike"]').first()
  assert((await strikeBtn.count()) > 0, 'Expected [data-action="forge-strike"] button in cap4_peces')

  // Forge first fish with bright golden sparks for vivid mid-trial Cap4_Peces.png
  await strikeBtn.evaluate((b) => b.click())
  await stepReal(4, 50)
  await snap('Cap4_Peces.png')

  // Complete remaining gold fish strikes (re-tempering automatically if cooled)
  for (let i = 0; i < 12 && !(await page.isVisible('#story')); i++) {
    await strikeBtn.evaluate((b) => b.click())
    await stepReal(5, 50)
  }

  // Keyboard fallback if still open
  for (let i = 0; i < 8 && !(await page.isVisible('#story')); i++) {
    await key(' ')
    await stepReal(5, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap4_peces trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap4:ok] Trial 1 solved (cap4_peces)')
}

async function solveCartasTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap4_cartas')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150 && box.height <= 245, 'Expected compact visible canvas in cap4_cartas trial')
  await assertTrialFitsViewport(page, 'cap4_cartas')

  const sealBtn = page.locator('#trial [data-action="seal-next"]').first()
  assert((await sealBtn.count()) > 0, 'Expected [data-action="seal-next"] button in cap4_cartas')

  // Seal first letter with crimson wax burst for vivid mid-trial Cap4_Cartas.png
  await sealBtn.evaluate((b) => b.click())
  await stepReal(6, 50)
  await snap('Cap4_Cartas.png')

  // Seal remaining 3 drifting letters
  for (let i = 0; i < 8 && !(await page.isVisible('#story')); i++) {
    await sealBtn.evaluate((b) => b.click())
    await stepReal(6, 50)
  }

  // Fallback key cycle if any letter remained
  for (const k of ['1', '2', '3', '4']) {
    if (await page.isVisible('#story')) break
    await key(k)
    await stepReal(4, 50)
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap4_cartas trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap4:ok] Trial 2 solved (cap4_cartas)')
}

async function solveRelojTrial(ctx) {
  const { page, stepReal, key, snap } = ctx
  assert(await page.isVisible('#trial'), 'Expected #trial modal open for cap4_reloj')
  const canvas = page.locator('#trial canvas').first()
  await canvas.waitFor({ state: 'visible', timeout: 5000 })
  const box = await canvas.boundingBox()
  assert(box && box.width >= 200 && box.height >= 150 && box.height <= 245, 'Expected compact visible canvas in cap4_reloj trial')
  await assertTrialFitsViewport(page, 'cap4_reloj')

  const alignBtn = page.locator('#trial [data-action="align-gear"]').first()
  assert((await alignBtn.count()) > 0, 'Expected [data-action="align-gear"] button in cap4_reloj')

  // Align first brass gear ring for vivid mid-trial Cap4_Reloj.png
  await alignBtn.evaluate((b) => b.click())
  await stepReal(6, 50)
  await snap('Cap4_Reloj.png')

  // Align remaining gear rings to release the pendulum
  for (let i = 0; i < 10 && !(await page.isVisible('#story')); i++) {
    await alignBtn.evaluate((b) => b.click())
    await stepReal(6, 50)
  }

  // Keyboard fallback in case custom gear phases were used
  for (let pass = 0; pass < 8 && !(await page.isVisible('#story')); pass++) {
    await key('4')
    await stepReal(2, 50)
    for (const k of ['1', '2', '3']) {
      if (await page.isVisible('#story')) break
      await key(k)
      await stepReal(2, 50)
    }
  }

  assert(await waitForStoryVisible(page, stepReal, 6), 'Expected cap4_reloj trial to resolve into #story')
  await dismissVictoryStory(page, stepReal)
  console.log('[cap4:ok] Trial 3 solved (cap4_reloj)')
}

async function solvePlateriaRoom(ctx) {
  const { page, stepReal, move, key, snap, getActionText } = ctx

  await stepReal(6)
  const isIndoor = await page.evaluate(
    () => document.body.classList.contains('indoor') || !document.querySelector('#exit')?.hidden,
  )
  assert(isIndoor, 'Expected traveler to be inside La Platería Secreta del Patio')

  const indoorWalker = createWalker(ctx, 0, 5.2)
  await indoorWalker.followWaypoints([[0, 4.4]])
  await snap('Cap4_Plateria.png', { hideToast: true })

  const isEncantoSaved = async () =>
    page.evaluate(() => {
      try {
        const raw = JSON.parse(localStorage.getItem('macondo-cronica-v1') || '{}')
        return Boolean(raw?.chapters?.['cap-04-tiempo-detenido']?.encanto)
      } catch {
        return false
      }
    })

  const alignNearbyPedestal = async () => {
    for (let rot = 0; rot < 8; rot++) {
      const label = await getActionText()
      if (!label || /alineado|salir|diecisiete|examinar|contemplar/i.test(label)) break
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

  // Deterministic ring routes visiting all 3 workshop pedestals around the central crucible:
  // 1) Crisol del Oro (-4.1, 2.1)   2) Fuelle del Viento (0, -4.4)   3) Yunque de la Filigrana (4.1, 2.1)
  const pedestalRoutes = [
    [[-3.1, 2.6]],
    [
      [-3.1, -2.8],
      [0, -3.1],
    ],
    [
      [3.1, -2.8],
      [3.1, 2.6],
    ],
  ]

  for (const route of pedestalRoutes) {
    if (await isEncantoSaved()) break
    await indoorWalker.followWaypoints(route, /girar\s*·/i)
    await alignNearbyPedestal()
  }

  // Fallback patrol in case a pedestal sits slightly off the primary ring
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

  assert(await isEncantoSaved(), 'Expected Sello de la Filigrana (encanto: true) persisted in macondo-cronica-v1')
  console.log('[cap4:ok] Encanto solved (La Platería Secreta del Patio)')

  // Exit room cleanly
  const exitBtn = page.locator('#exit')
  if (await exitBtn.isVisible()) {
    await exitBtn.evaluate((b) => b.click())
  } else {
    await key('Escape')
  }
  await stepReal(5)

  const stillIndoor = await page.evaluate(() => document.body.classList.contains('indoor'))
  assert(!stillIndoor, 'Expected traveler to exit La Platería Secreta del Patio cleanly')
}

;(async () => {
  let localServer = null
  let targetUrl = process.env.TARGET_URL || ''

  if (!targetUrl) {
    const started = await startDistServer()
    localServer = started.server
    targetUrl = started.url
    console.log(`[cap4:server] Serving dist/ at ${targetUrl}`)
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  try {
    // Seed a sentinel Cap. 1 save to guarantee Cap. 4 NEVER mutates macondo-campana-2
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

    // 1. Open #cronica, assert cap-04-tiempo-detenido is playable, and launch it
    await click('#cronica')
    await stepReal(3)
    assert(await page.isVisible('#chronicle'), 'Expected #chronicle modal visible')

    const cap4Card = page.locator(`.epoch-card[data-slug="${CAP4_SLUG}"]`)
    assert.equal(await cap4Card.count(), 1, 'Expected cap-04-tiempo-detenido card in #chronicle')
    assert(
      await cap4Card.evaluate((el) => el.classList.contains('playable')),
      'Expected cap-04-tiempo-detenido card to have class "playable"',
    )
    const cap4Btn = cap4Card.locator('.epoch-actions button').first()
    assert(!(await cap4Btn.isDisabled()), 'Expected cap-04-tiempo-detenido launch button to be enabled')
    await cap4Btn.evaluate((b) => b.click())

    // Wait for chapter transition (and optional chunk load)
    await page.waitForFunction(
      (slug) =>
        document.body.dataset.chapter === slug &&
        window.__MACONDO_TELEMETRY__?.getActiveChapter?.() === slug,
      CAP4_SLUG,
      { polling: 100, timeout: 15000 },
    )
    await stepReal(6)

    const chapterState = await page.evaluate(() => ({
      datasetChapter: document.body.dataset.chapter,
      telemetryChapter: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
      subtitle: document.querySelector('header small')?.textContent?.trim() || '',
    }))
    assert.equal(chapterState.datasetChapter, CAP4_SLUG)
    assert.equal(chapterState.telemetryChapter, CAP4_SLUG)
    assert(
      chapterState.subtitle.includes('Época IV'),
      `Expected HUD subtitle to include "Época IV", got "${chapterState.subtitle}"`,
    )
    console.log(`[cap4:ok] Entered ${CAP4_SLUG} (${chapterState.subtitle})`)

    // 2. Capture amber-sepia artisan quarter (Cap4_Talleres.png)
    const walker = createWalker(ctx, -20, 12)
    await walker.followWaypoints([[-20, 6.4]])
    await snap('Cap4_Talleres.png', { hideToast: true })

    // 3. Trial 1 · Taller de Platería (-34, -18), interact point (-31.2, -16.2)
    await walker.followWaypoints(
      [
        [-27.5, 6.4],
        [-27.5, -16.2],
        [-31.2, -16.2],
      ],
      /plater[ií]a|peces|yunque|platero/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Taller de Platería (-34, -18)')
    await key('e')
    await stepReal(4)
    await solvePecesTrial(ctx)

    // 4. Trial 2 · Corredor de las Cartas (-34, 18), interact point (-31.0, 16.5)
    await walker.followWaypoints(
      [
        [-27.5, -16.2],
        [-27.5, 16.5],
        [-31.0, 16.5],
      ],
      /cartas|corredor|soledad|correo/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Corredor de las Cartas (-34, 18)')
    await key('e')
    await stepReal(4)
    await solveCartasTrial(ctx)

    // 5. Trial 3 · Torre del Reloj Detenido (-20, -28), interact point (-20, -24.4)
    await walker.followWaypoints(
      [
        [-26.5, 16.5],
        [-26.5, -24.4],
        [-20.0, -24.4],
      ],
      /reloj|torre|p[eé]ndulo/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Torre del Reloj Detenido (-20, -28)')
    await key('e')
    await stepReal(4)
    await solveRelojTrial(ctx)

    // 6. Encanto · Patio de la Platería Secreta (-44, 0), threshold (-40.2, 0)
    await walker.followWaypoints(
      [
        [-27.5, -24.4],
        [-27.5, 0],
        [-40.2, 0],
      ],
      /plater[ií]a secreta|patio|entrar/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Patio de la Platería Secreta (-44, 0)')
    await key('e')
    await stepReal(5)
    await solvePlateriaRoom(ctx)
    walker.setEstimate(-39.5, 0)

    // 7. Epilogue · Fuente del Patio Quieto (-20, -6)
    await walker.followWaypoints(
      [
        [-27.5, 0],
        [-27.5, -6],
        [-23.0, -6],
      ],
      /fuente|ep[ií]logo|despertar|patio quieto/i,
    )
    assert(await getActionText(), 'Expected interaction prompt at Fuente del Patio Quieto (-20, -6)')
    await key('e')
    await stepReal(5)
    assert(await page.isVisible('#story'), 'Expected Época IV Epilogue modal in #story')
    await snap('Cap4_Final.png')

    // Verify persistence in macondo-cronica-v1 and strict Cap. 1 isolation
    const storageCheck = await page.evaluate(() => ({
      chronicle: JSON.parse(localStorage.getItem('macondo-cronica-v1') || 'null'),
      cap1Campaign: localStorage.getItem('macondo-campana-2'),
    }))
    assert(storageCheck.chronicle, 'Expected macondo-cronica-v1 in localStorage')
    const cap4Entry = storageCheck.chronicle.chapters?.[CAP4_SLUG]
    assert(cap4Entry && cap4Entry.completed === true, 'Expected cap-04-tiempo-detenido marked completed')
    assert.equal(
      storageCheck.cap1Campaign,
      cap1Sentinel,
      'Cap. 1 localStorage["macondo-campana-2"] must NOT be polluted by Cap. 4!',
    )
    console.log('[cap4:ok] Epilogue completed & storage isolation verified')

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
      CAP4_SLUG,
      'Expected document.body.dataset.chapter cleared from Cap. 4',
    )

    assert.deepEqual(shaderErrors, [], 'WebGL shader errors detected: ' + shaderErrors.join(' | '))
    assert.deepEqual(errors, [], 'Runtime/console errors detected: ' + errors.join(' | '))

    console.log(
      `\n[VERIFY_CAP_04 OK] 6 screenshots saved to ${OUT_DIR} | 3 trials + Platería Secreta + Epilogue + Época I return | 0 errors`,
    )
  } finally {
    await browser.close()
    if (localServer) localServer.close()
  }
})().catch((err) => {
  console.error('\n[VERIFY_CAP_04 FAILED]', err && err.stack ? err.stack : err)
  process.exit(1)
})
