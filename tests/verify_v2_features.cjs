#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — v2.0.0 Feature & Quality Verification E2E Suite
 *
 * Runs Chromium (--enable-unsafe-swiftshader --no-sandbox) against TARGET_URL
 * (or serves ./dist on 127.0.0.1:0 automatically when TARGET_URL is unset),
 * captures Album_Estampas.png & Modo_Postal.png (1280×800) into OUT_DIR, and asserts:
 *  1. Álbum de Estampas (#albumBtn):
 *     - Opens from Cover, renders all 50 original WebP cards with naturalWidth > 0
 *     - Accessible filter pills (>= 44×44 px, 0 horizontal overflow), Época VI -> 6 cards
 *     - Inline lightbox opens cleanly, «Descargar postal (PNG)» generates valid PNG (> 20 KB)
 *     - Captures Album_Estampas.png (1280×800)
 *  2. Cap. 1 Village + Pilar 1 3D LOD + Modo Postal (P):
 *     - telemetry.getRenderInfo().triangles < 900000
 *     - Pressing 'P' hides #hud, shows #postal-ui (>= 44×44 px controls, 0 overflow)
 *     - Triggering capture generates non-blank live 3D PNG (> 20 KB with visual pixel variance)
 *     - Captures Modo_Postal.png (1280×800)
 *     - Pressing 'Escape' exits Modo Postal cleanly (#postal-ui hidden, #hud visible)
 *  3. Spatial ConvolverNode Reverb (audio.getReverbLevel):
 *     - Hook exposed on telemetry, low outdoors (<= 0.05), engages inside Casa del Río (>= 0.2),
 *       and dries back outdoors (<= 0.05) on exit
 *  4. Poetic Epoch Transition (epochCurtain) + getNextEpoch Continuity:
 *     - getNextEpoch chains cap-01 -> cap-02 -> ... -> cap-06 -> null
 *     - Transitions cleanly Época I -> Época II with 0 pageerror, 0 console.error, 0 shader errors
 *
 * Usage:
 *   node tests/verify_v2_features.cjs
 *   TARGET_URL=http://127.0.0.1:8080/ OUT_DIR=.qa_out/v2 node tests/verify_v2_features.cjs
 */

const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const OUT_DIR = process.env.OUT_DIR || path.join(CWD, '.qa_out', 'v2')
const CAP1_SLUG = 'cap-01-aldea-del-agua'
const CAP2_SLUG = 'cap-02-caravana-del-hielo'
const CAP5_SLUG = 'cap-05-tren-amarillo'
const CAP6_SLUG = 'cap-06-diluvio-y-pergaminos'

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

function decodePngDataUrlBytes(dataUrl) {
  assert(typeof dataUrl === 'string', 'Expected PNG dataUrl string')
  assert(
    dataUrl.startsWith('data:image/png;base64,'),
    `Expected data:image/png;base64, prefix, got: ${dataUrl.slice(0, 48)}`,
  )
  const b64 = dataUrl.slice('data:image/png;base64,'.length)
  return Buffer.from(b64, 'base64')
}

async function analyzePngVariance(page, dataUrl) {
  return page.evaluate(
    (url) =>
      new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          const c = document.createElement('canvas')
          c.width = img.naturalWidth
          c.height = img.naturalHeight
          const ctx = c.getContext('2d')
          ctx.drawImage(img, 0, 0)
          // Sample artwork viewport window (inside postcard border)
          const sx = Math.floor(c.width * 0.08)
          const sy = Math.floor(c.height * 0.1)
          const sw = Math.floor(c.width * 0.84)
          const sh = Math.floor(c.height * 0.62)
          const data = ctx.getImageData(sx, sy, sw, sh).data
          let sumL = 0
          let sumL2 = 0
          let nonDark = 0
          let count = 0
          const step = 16 * 4
          for (let i = 0; i < data.length; i += step) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
            sumL += lum
            sumL2 += lum * lum
            if (lum > 18) nonDark++
            count++
          }
          const mean = sumL / Math.max(1, count)
          const variance = sumL2 / Math.max(1, count) - mean * mean
          resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
            mean: Number(mean.toFixed(2)),
            stdDev: Number(Math.sqrt(Math.max(0, variance)).toFixed(2)),
            nonDarkRatio: Number((nonDark / Math.max(1, count)).toFixed(3)),
          })
        }
        img.onerror = () => reject(new Error('Failed to decode generated PNG dataUrl'))
        img.src = url
      }),
    dataUrl,
  )
}

async function setupControlledPage(browser, targetUrl) {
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
    if (!window.__clearedV2) {
      window.__clearedV2 = true
      localStorage.clear()
    }
  })

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => !document.getElementById('boot-loader') && Boolean(window.__MACONDO_TELEMETRY__),
    null,
    { polling: 100, timeout: 25000 },
  )
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(250)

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

  const snap = async (filename) => {
    await page.waitForTimeout(120)
    await stepReal(2)
    const dest = path.join(OUT_DIR, filename)
    await page.screenshot({ path: dest })
    const bytes = fs.statSync(dest).size
    assert(bytes > 5000, `Screenshot ${filename} unexpectedly small (${bytes} bytes)`)
    console.log(`[v2:snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`)
    return dest
  }

  const checkLayoutAccessibility = async (scopeSelector) => {
    const issues = await page.evaluate((sel) => {
      const root = document.querySelector(sel)
      if (!root) return [`Missing ${sel}`]
      const els = [root, ...root.querySelectorAll('button, h2, h3, p')].filter(
        (el) => el.getClientRects().length > 0,
      )
      return els.flatMap((el) => {
        const r = el.getBoundingClientRect()
        if (r.left < -0.5 || r.right > innerWidth + 0.5) {
          return [`overflow-x:${el.tagName}:${(el.innerText || el.id).slice(0, 24)}`]
        }
        if (el.scrollWidth > el.clientWidth + 2) {
          return [`scroll-x:${el.tagName}:${(el.innerText || el.id).slice(0, 24)}`]
        }
        if (el.tagName === 'BUTTON' && (r.width < 43.9 || r.height < 43.9)) {
          return [`small-btn:${r.width.toFixed(1)}x${r.height.toFixed(1)}:${el.innerText.slice(0, 24)}`]
        }
        return []
      })
    }, scopeSelector)
    assert.deepEqual(issues, [], `Layout/a11y issues in ${scopeSelector}: ${issues.join(', ')}`)
  }

  await stepReal(4)

  return { page, errors, shaderErrors, stepReal, move, snap, checkLayoutAccessibility }
}

;(async () => {
  let localServer = null
  let targetUrl = process.env.TARGET_URL || ''

  if (!targetUrl) {
    const started = await startDistServer()
    localServer = started.server
    targetUrl = started.url
    console.log(`[v2:server] Serving dist/ at ${targetUrl}`)
  }

  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  try {
    const { page, errors, shaderErrors, stepReal, move, snap, checkLayoutAccessibility } =
      await setupControlledPage(browser, targetUrl)

    // ── 1. Álbum de Estampas (50 plates + filter + lightbox + PNG postcard) ──
    assert(
      (await page.locator('#albumBtn').count()) > 0,
      'Expected #albumBtn on Cover to open Álbum de Estampas',
    )
    await page.locator('#albumBtn').first().evaluate((b) => b.click())
    await page.waitForSelector('#album .album-card', { state: 'visible', timeout: 10000 })

    // Wait for all 50 plates to finish loading with naturalWidth > 0
    await page.waitForFunction(
      () => {
        const imgs = [...document.querySelectorAll('#album .album-card img')]
        return imgs.length === 50 && imgs.every((im) => im.complete && im.naturalWidth > 0)
      },
      null,
      { polling: 100, timeout: 15000 },
    )

    const albumStats = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#album .album-card')]
      const loaded = cards.filter((c) => {
        const im = c.querySelector('img')
        return im && im.naturalWidth > 0
      }).length
      return { total: cards.length, loaded }
    })
    assert.equal(albumStats.total, 50, `Expected 50 cards in Álbum de Estampas, got ${albumStats.total}`)
    assert.equal(albumStats.loaded, 50, `Expected all 50 plate images loaded, got ${albumStats.loaded}`)
    await checkLayoutAccessibility('#album')

    // Capture Album_Estampas.png (1280×800)
    await snap('Album_Estampas.png')
    console.log('[v2:ok] Álbum de Estampas opened: 50/50 cards rendered with naturalWidth > 0')

    // Test Epoch VI filter -> 6 cards
    await page.locator('#album .album-pill[data-era="cap-06"]').first().evaluate((b) => b.click())
    const cap6Filter = await page.evaluate(() => ({
      pressed: document.querySelector('#album .album-pill[data-era="cap-06"]')?.getAttribute('aria-pressed'),
      cards: document.querySelectorAll('#album .album-card').length,
    }))
    assert.equal(cap6Filter.pressed, 'true', 'Expected Época VI filter pill aria-pressed="true"')
    assert.equal(cap6Filter.cards, 6, `Expected 6 cards for Época VI filter, got ${cap6Filter.cards}`)
    console.log('[v2:ok] Epoch filter verified: Época VI -> 6 cards')

    // Open lightbox on first Época VI card and click «Descargar postal (PNG)»
    await page.locator('#album .album-card').first().evaluate((b) => b.click())
    await page.waitForSelector('#album .album-lightbox', { state: 'visible', timeout: 5000 })
    await page.waitForFunction(
      () => {
        const im = document.querySelector('#album .album-lb-img')
        return im && im.complete && im.naturalWidth > 0
      },
      null,
      { polling: 50, timeout: 8000 },
    )
    await checkLayoutAccessibility('#album')

    await page.locator('#album [data-action="download-album-postcard"]').first().evaluate((b) => b.click())
    await page.waitForFunction(
      () =>
        Boolean(
          window.__MACONDO_LAST_ALBUM_POSTCARD__ ||
            window.__MACONDO_TELEMETRY__?.getAlbumLastPostcard?.(),
        ),
      null,
      { polling: 50, timeout: 5000 },
    )
    const albumPngDataUrl = await page.evaluate(
      () =>
        window.__MACONDO_LAST_ALBUM_POSTCARD__ ||
        window.__MACONDO_TELEMETRY__?.getAlbumLastPostcard?.() ||
        '',
    )
    const albumPngBuf = decodePngDataUrlBytes(albumPngDataUrl)
    assert(
      albumPngBuf.length > 20 * 1024,
      `Expected Album postcard PNG > 20 KB, got ${(albumPngBuf.length / 1024).toFixed(1)} KB`,
    )
    const albumPngMetrics = await analyzePngVariance(page, albumPngDataUrl)
    assert.equal(albumPngMetrics.width, 1200, 'Expected 1200px postcard width')
    assert.equal(albumPngMetrics.height, 800, 'Expected 800px postcard height')
    assert(albumPngMetrics.stdDev > 8, `Album postcard PNG looks blank (stdDev=${albumPngMetrics.stdDev})`)
    console.log(
      `[v2:ok] Album lightbox PNG downloaded: ${(albumPngBuf.length / 1024).toFixed(1)} KB (${albumPngMetrics.width}×${albumPngMetrics.height}, stdDev=${albumPngMetrics.stdDev})`,
    )

    // Return to grid & close panel back to Cover
    await page.locator('#album [data-action="back-to-album"]').first().evaluate((b) => b.click())
    assert.equal(await page.locator('#album .album-card').count(), 6, 'Expected return to filtered grid')
    await page.keyboard.press('Escape')
    await stepReal(2)
    assert(await page.locator('#cover').isVisible(), 'Expected Cover visible after closing Álbum')

    // ── 2. Cap. 1 Village + Pilar 1 3D LOD + Modo Postal (P) ─────────────────
    await page.locator('#start').first().evaluate((b) => b.click())
    await stepReal(6)
    assert(await page.locator('#hud').isVisible(), 'Expected #hud visible inside Cap. 1 village')

    const renderInfo = await page.evaluate(() => window.__MACONDO_TELEMETRY__.getRenderInfo())
    console.log(
      `[v2:lod] Cap. 1 village render stats: triangles=${renderInfo.triangles.toLocaleString()} calls=${renderInfo.calls}`,
    )
    assert(
      renderInfo.triangles > 0 && renderInfo.triangles < 900000,
      `Expected Pilar 1 LOD triangles < 900,000, got ${renderInfo.triangles}`,
    )

    // Enter Modo Postal via 'P'
    await page.keyboard.press('p')
    await stepReal(2)

    const postalEntered = await page.evaluate(() => ({
      hasClass: document.body.classList.contains('postal-mode'),
      hudHidden: getComputedStyle(document.getElementById('hud')).display === 'none',
      postalVisible: !document.getElementById('postal-ui')?.hidden,
    }))
    assert(postalEntered.hasClass, 'Expected body.postal-mode class after pressing P')
    assert(postalEntered.hudHidden, 'Expected #hud hidden in Modo Postal')
    assert(postalEntered.postalVisible, 'Expected #postal-ui visible in Modo Postal')
    assert(await page.locator('#hud').isHidden(), 'Expected Playwright #hud.isHidden() in Modo Postal')
    assert(await page.locator('#postal-ui').isVisible(), 'Expected Playwright #postal-ui.isVisible()')
    await checkLayoutAccessibility('#postal-ui')

    // Capture Modo_Postal.png (1280×800) with crisp golden viewfinder over 3D village
    await snap('Modo_Postal.png')

    // Trigger live 3D postcard capture and verify non-blank PNG > 20 KB
    await page.locator('#postal-ui [data-action="capture-postal"]').first().evaluate((b) => b.click())
    await page.waitForFunction(
      () =>
        Boolean(
          window.__MACONDO_LAST_MODO_POSTCARD__ ||
            window.__MACONDO_TELEMETRY__?.getPostalLastPostcard?.(),
        ),
      null,
      { polling: 50, timeout: 5000 },
    )
    const modoPngDataUrl = await page.evaluate(
      () =>
        window.__MACONDO_LAST_MODO_POSTCARD__ ||
        window.__MACONDO_TELEMETRY__?.getPostalLastPostcard?.() ||
        '',
    )
    const modoPngBuf = decodePngDataUrlBytes(modoPngDataUrl)
    assert(
      modoPngBuf.length > 20 * 1024,
      `Expected Modo Postal 3D PNG > 20 KB, got ${(modoPngBuf.length / 1024).toFixed(1)} KB`,
    )
    const modoPngMetrics = await analyzePngVariance(page, modoPngDataUrl)
    assert.equal(modoPngMetrics.width, 1200, 'Expected 1200px 3D postcard width')
    assert.equal(modoPngMetrics.height, 800, 'Expected 800px 3D postcard height')
    assert(
      modoPngMetrics.stdDev > 8 && modoPngMetrics.nonDarkRatio > 0.25,
      `Modo Postal 3D PNG looks blank or black (mean=${modoPngMetrics.mean}, stdDev=${modoPngMetrics.stdDev}, nonDark=${modoPngMetrics.nonDarkRatio})`,
    )
    console.log(
      `[v2:ok] Modo Postal 3D PNG captured: ${(modoPngBuf.length / 1024).toFixed(1)} KB (mean=${modoPngMetrics.mean}, stdDev=${modoPngMetrics.stdDev}, nonDark=${modoPngMetrics.nonDarkRatio})`,
    )

    // Exit Modo Postal cleanly via Escape
    await page.keyboard.press('Escape')
    await stepReal(2)
    assert(
      !(await page.evaluate(() => document.body.classList.contains('postal-mode'))),
      'Expected body.postal-mode removed after Esc',
    )
    assert(await page.locator('#postal-ui').isHidden(), 'Expected #postal-ui hidden after Esc')
    assert(await page.locator('#hud').isVisible(), 'Expected #hud visible again after exiting Modo Postal')
    console.log('[v2:ok] Modo Postal exited cleanly via Esc')

    // ── 3. Spatial ConvolverNode Reverb (audio.getReverbLevel) ───────────────
    const reverbHook = await page.evaluate(() => {
      const tel = window.__MACONDO_TELEMETRY__
      const fn =
        typeof tel?.audio?.getReverbLevel === 'function'
          ? tel.audio.getReverbLevel
          : typeof tel?.getReverbLevel === 'function'
            ? tel.getReverbLevel
            : null
      return { exists: Boolean(fn), outdoor: fn ? fn() : null }
    })
    assert(reverbHook.exists, 'Expected audio.getReverbLevel hook on __MACONDO_TELEMETRY__')
    assert(
      typeof reverbHook.outdoor === 'number' && reverbHook.outdoor <= 0.05,
      `Expected outdoor reverb level <= 0.05, got ${reverbHook.outdoor}`,
    )

    // Walk into Casa del Río (Cap. 1 Encanto) and confirm indoor reverb rises
    await move('w', 64)
    await move('a', 33)
    const doorLabel = await page.evaluate(() => document.getElementById('action')?.textContent || '')
    assert(doorLabel.includes('Entrar'), `Expected Entrar prompt at Casa del Río door, got "${doorLabel}"`)
    await page.keyboard.press('e')
    await stepReal(4)

    const indoorReverb = await page.evaluate(() => {
      const tel = window.__MACONDO_TELEMETRY__
      const fn = tel?.audio?.getReverbLevel || tel?.getReverbLevel
      return fn()
    })
    assert(
      typeof indoorReverb === 'number' && indoorReverb >= 0.2,
      `Expected indoor Encanto reverb level >= 0.20, got ${indoorReverb}`,
    )

    // Exit Casa del Río and confirm reverb dries back out
    await page.keyboard.press('Escape')
    await stepReal(4)
    const exitReverb = await page.evaluate(() => {
      const tel = window.__MACONDO_TELEMETRY__
      const fn = tel?.audio?.getReverbLevel || tel?.getReverbLevel
      return fn()
    })
    assert(
      typeof exitReverb === 'number' && exitReverb <= 0.05,
      `Expected reverb level back <= 0.05 after leaving Encanto, got ${exitReverb}`,
    )
    console.log(
      `[v2:ok] Spatial reverb verified: outdoor=${reverbHook.outdoor.toFixed(2)} -> indoor=${indoorReverb.toFixed(2)} -> exit=${exitReverb.toFixed(2)}`,
    )

    // ── 4. Poetic Epoch Transition (epochCurtain) + getNextEpoch Continuity ──
    const nextChain = await page.evaluate(
      ({ c1, c5, c6 }) => {
        const tel = window.__MACONDO_TELEMETRY__
        return {
          hasFn: typeof tel?.getNextEpoch === 'function',
          after1: tel?.getNextEpoch?.(c1) || null,
          after5: tel?.getNextEpoch?.(c5) || null,
          after6: tel?.getNextEpoch?.(c6),
        }
      },
      { c1: CAP1_SLUG, c5: CAP5_SLUG, c6: CAP6_SLUG },
    )
    assert(nextChain.hasFn, 'Expected getNextEpoch exposed on __MACONDO_TELEMETRY__')
    assert.equal(nextChain.after1?.slug, CAP2_SLUG, 'Expected Cap. 1 -> Cap. 2 next epoch')
    assert.equal(nextChain.after5?.slug, CAP6_SLUG, 'Expected Cap. 5 -> Cap. 6 next epoch')
    assert.equal(nextChain.after6, null, 'Expected Cap. 6 next epoch to be null')

    // Trigger Época I -> Época II transition (exercises epochCurtain 1.2s + chunk load)
    await page.evaluate(async (nextSlug) => {
      await window.__MACONDO_TELEMETRY__.selectChapter(nextSlug)
    }, CAP2_SLUG)
    await stepReal(6)

    const afterTransition = await page.evaluate(() => ({
      active: window.__MACONDO_TELEMETRY__?.getActiveChapter?.(),
      dataset: document.body.dataset.chapter || '',
      curtainExists: Boolean(document.getElementById('epoch-curtain')),
      curtainHidden: Boolean(document.getElementById('epoch-curtain')?.hidden ?? true),
    }))
    assert.equal(afterTransition.active, CAP2_SLUG, 'Expected active chapter to be Época II after transition')
    assert.equal(afterTransition.dataset, CAP2_SLUG, 'Expected body.dataset.chapter === cap-02-caravana-del-hielo')
    assert(afterTransition.curtainExists, 'Expected #epoch-curtain overlay mounted in DOM')
    assert(afterTransition.curtainHidden, 'Expected #epoch-curtain hidden after 1.2s transition finished')
    console.log('[v2:ok] Poetic epochCurtain + getNextEpoch transition Época I -> Época II verified')

    assert.deepEqual(shaderErrors, [], 'WebGL shader errors detected: ' + shaderErrors.join(' | '))
    assert.deepEqual(errors, [], 'Runtime/console errors detected: ' + errors.join(' | '))

    console.log(
      `\n[VERIFY_V2_FEATURES OK] Album_Estampas.png + Modo_Postal.png saved to ${OUT_DIR} | 50 plates + PNG postcard + LOD (${renderInfo.triangles} tris) + Modo Postal + Reverb + Epoch Curtain | 0 errors`,
    )
  } finally {
    await browser.close()
    if (localServer) localServer.close()
  }
})().catch((err) => {
  console.error('\n[VERIFY_V2_FEATURES FAIL]', err.stack || err.message || err)
  process.exit(1)
})
