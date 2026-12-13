#!/usr/bin/env node
/**
 * Macondo · El oficio del agua — Visual & Functional QA Harness
 *
 * Launches offline Playwright Chromium against Macondo.html, captures all 21
 * showcase screenshots into OUT_DIR, and programmatically asserts:
 *  - Zero pageerror, zero console.error, zero WebGL shader compile/link errors
 *  - Macondo.html bundle size budget (warn > 36 MB, fail > 45 MB)
 *  - Embedded audio assets present & valid base64 MP3 frames
 *  - Player chevron exact #111d29 detection on #atlas
 *  - "Llamar la memoria" (Space) triggers cleanly without errors
 *  - Pause menu Graphics Quality toggle switches cleanly without errors
 *
 * Usage:
 *   OUT_DIR=/path/to/dir node qa_visual.cjs
 *   BASELINE=1 OUT_DIR=/path/to/dir node qa_visual.cjs   # soft-check Wave-2-only features on baseline
 */
const fs = require('fs')
const path = require('path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

const CWD = process.cwd()
const HTML_PATH = path.join(CWD, 'Macondo.html')
const DIST_DIR = path.join(CWD, 'dist')
const TARGET_URL = process.env.TARGET_URL || ''
const IS_MODULAR = Boolean(TARGET_URL)
const DEFAULT_OUT = path.join(CWD, '.qa_out')
const OUT_DIR = process.env.OUT_DIR || DEFAULT_OUT
const IS_BASELINE = process.env.BASELINE === '1'

fs.mkdirSync(OUT_DIR, { recursive: true })

function inspectModularDist() {
  assert(fs.existsSync(path.join(DIST_DIR, 'index.html')), 'dist/index.html not found in ' + CWD)
  assert(fs.existsSync(path.join(DIST_DIR, 'manifest.json')), 'dist/manifest.json not found')
  const manifest = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'manifest.json'), 'utf8'))
  const fontDir = path.join(DIST_DIR, 'fonts')
  let fontBytes = 0
  if (fs.existsSync(fontDir)) {
    for (const f of fs.readdirSync(fontDir)) {
      if (f.endsWith('.woff2')) fontBytes += fs.statSync(path.join(fontDir, f)).size
    }
  }
  const coreBytes =
    fs.statSync(path.join(DIST_DIR, 'index.html')).size +
    fs.statSync(path.join(DIST_DIR, 'app.js')).size +
    fs.statSync(path.join(DIST_DIR, 'styles.css')).size +
    fontBytes
  const coreMB = coreBytes / (1024 * 1024)
  console.log(`[bundle:modular] core size: ${coreMB.toFixed(2)} MB (limit < 2.00 MB)`)
  assert(coreMB < 2.0, `dist/ core exceeds 2.00 MB hard budget: ${coreMB.toFixed(2)} MB`)

  const chapterChunks = []
  for (const ch of manifest.chapters || []) {
    const chPath = path.join(DIST_DIR, ch.modelsUrl.replace(/^\.\//, ''))
    assert(fs.existsSync(chPath), `Missing chapter chunk: ${chPath}`)
    const bytes = fs.statSync(chPath).size
    const mb = bytes / (1024 * 1024)
    assert(mb <= 15.0, `Chapter chunk ${ch.slug} exceeds 15.00 MB hard budget: ${mb.toFixed(2)} MB`)
    chapterChunks.push({ slug: ch.slug, mb: Number(mb.toFixed(2)), bytes })
  }

  const audioDir = path.join(DIST_DIR, 'assets', 'audio')
  assert(fs.existsSync(audioDir), 'Missing dist/assets/audio')
  const mp3Files = fs.readdirSync(audioDir).filter((f) => f.endsWith('.mp3')).sort()
  let validMp3 = 0
  let totalAudioBytes = 0
  for (const f of mp3Files) {
    const buf = fs.readFileSync(path.join(audioDir, f))
    totalAudioBytes += buf.length
    const isId3 = buf.length >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33
    const isMpegSync = buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0
    assert(buf.length > 8192 && (isId3 || isMpegSync), `Invalid MP3 in dist/assets/audio/${f}`)
    validMp3++
  }
  assert(validMp3 >= 4, `Expected >= 4 valid MP3 tracks in dist/assets/audio, found ${validMp3}`)
  console.log(
    `[bundle:modular] ${chapterChunks.length} chapter chunk(s) OK | ${validMp3} valid MP3 (${(totalAudioBytes / 1024).toFixed(1)} KB)`,
  )
  return {
    mode: 'modular',
    sizeMB: Number(coreMB.toFixed(2)),
    coreMB: Number(coreMB.toFixed(2)),
    chapterChunks,
    validMp3,
  }
}

function inspectBundle() {
  if (IS_MODULAR) return inspectModularDist()
  assert(fs.existsSync(HTML_PATH), 'Macondo.html not found in ' + CWD)
  const stat = fs.statSync(HTML_PATH)
  const sizeMB = stat.size / (1024 * 1024)
  console.log(`[bundle] Macondo.html size: ${sizeMB.toFixed(2)} MB (${stat.size} bytes)`)
  if (sizeMB > 36) {
    console.warn(`[bundle] WARNING: Macondo.html exceeds 36 MB soft budget (${sizeMB.toFixed(2)} MB)`)
  }
  assert(
    sizeMB <= 45,
    `Macondo.html exceeds 45 MB hard budget: ${sizeMB.toFixed(2)} MB`,
  )

  const html = fs.readFileSync(HTML_PATH, 'utf8')
  const mp3Matches = [...html.matchAll(/data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)/g)]
  const webpMatches = [...html.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)]
  const jpgMatches = [...html.matchAll(/data:image\/jpeg;base64,([A-Za-z0-9+/=]+)/g)]

  console.log(
    `[bundle] Embedded assets: ${mp3Matches.length} MP3 audio, ${webpMatches.length} WebP images, ${jpgMatches.length} JPEG textures`,
  )

  let validMp3 = 0
  let totalAudioBytes = 0
  for (let i = 0; i < mp3Matches.length; i++) {
    const buf = Buffer.from(mp3Matches[i][1], 'base64')
    totalAudioBytes += buf.length
    const isId3 = buf.length >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33
    const isMpegSync = buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0
    assert(
      buf.length > 8192 && (isId3 || isMpegSync),
      `Embedded MP3 #${i + 1} has invalid header or is too small (${buf.length} bytes, head=${buf.subarray(0, 4).toString('hex')})`,
    )
    validMp3++
  }

  if (IS_BASELINE && validMp3 === 0) {
    console.warn('[bundle] BASELINE mode: 0 embedded MP3 tracks (expected prior to Wave 2 audio integration)')
  } else {
    assert(
      validMp3 >= 4,
      `Expected >= 4 valid embedded MP3 tracks in Macondo.html, found ${validMp3}`,
    )
    console.log(
      `[bundle] Audio verified: ${validMp3} valid MP3 tracks (${(totalAudioBytes / 1024).toFixed(1)} KB decoded)`,
    )
  }

  return { sizeMB, validMp3, webpCount: webpMatches.length, jpgCount: jpgMatches.length }
}

async function setupControlledPage(browser, { width = 1280, height = 800, hasTouch = false, seedStorage = null } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch })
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
      if (window.__seeded) return
      window.__seeded = true
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, seedStorage)
  } else {
    await page.addInitScript(() => {
      if (window.__cleared) return
      window.__cleared = true
      localStorage.clear()
    })
  }

  const pageUrl = IS_MODULAR ? TARGET_URL : 'file://' + HTML_PATH
  if (!IS_MODULAR) await page.context().setOffline(true)
  const navStart = Date.now()
  await page.goto(pageUrl, { waitUntil: 'domcontentloaded' })
  const domContentLoadedMs = Date.now() - navStart
  if (IS_MODULAR) {
    await page.waitForFunction(
      () => !document.getElementById('boot-loader') && Boolean(window.__MACONDO_TELEMETRY__),
      null,
      { polling: 100, timeout: 25000 },
    )
  }
  await page.evaluate(() => document.fonts.ready)
  // Allow async Image/TextureLoader decoding before rendering frames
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

  const move = async (key, n) => {
    if (key) await page.keyboard.down(key)
    await page.evaluate((n) => {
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
      for (let i = 1; i < n; i++) {
        window.time = (window.time || performance.now()) + 50
        window.frame(window.time)
      }
      Object.assign(proto, orig)
      window.time = (window.time || performance.now()) + 50
      window.frame(window.time)
    }, n)
    if (key) await page.keyboard.up(key)
  }

  const click = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((b) => b.click())

  const key = (k) => page.keyboard.press(k)

  const listen = async (expected) => {
    const label = await page.locator('#action').innerText()
    const visible = await page.locator('#action').isVisible()
    assert(
      visible && label.includes(expected),
      `Expected #action to be visible and include "${expected}", got visible=${visible} text="${label}"`,
    )
    await key('e')
    await stepReal(2)
  }

  const telemetryShots = []
  const snap = async (filename, { hideToast = false } = {}) => {
    await page.waitForTimeout(120)
    await stepReal(2)
    if (hideToast) {
      await page.evaluate(() => {
        const t = document.querySelector('#text')
        if (t) t.hidden = true
      })
    }
    const dest = path.join(OUT_DIR, filename)
    await page.screenshot({ path: dest })
    const bytes = fs.statSync(dest).size
    const renderInfo = await page.evaluate(() => {
      const tel = window.__MACONDO_TELEMETRY__
      if (!tel) return null
      return {
        render: tel.getRenderInfo ? tel.getRenderInfo() : null,
        firstFrameMs: tel.getFirstFrameMs ? tel.getFirstFrameMs() : null,
        chapter: tel.getActiveChapter ? tel.getActiveChapter() : null,
      }
    })
    telemetryShots.push({
      shot: filename,
      bytes,
      drawCalls: renderInfo?.render?.calls ?? null,
      triangles: renderInfo?.render?.triangles ?? null,
      geometries: renderInfo?.render?.geometries ?? null,
      textures: renderInfo?.render?.textures ?? null,
      chapter: renderInfo?.chapter ?? null,
    })
    console.log(
      `[snap] ${filename.padEnd(22)} ${(bytes / 1024).toFixed(1).padStart(7)} KB` +
        (renderInfo?.render ? `  calls=${renderInfo.render.calls} tris=${renderInfo.render.triangles}` : ''),
    )
    return dest
  }

  const resetToBridge = async () => {
    if (await page.locator('#panel').isVisible()) await key('Escape')
    await key('Escape')
    await page.getByText('Volver al puente', { exact: true }).evaluate((b) => b.click())
    await stepReal(2)
  }

  const setStorageAndReload = async (storageObj) => {
    await page.evaluate((seed) => {
      localStorage.clear()
      for (const [k, v] of Object.entries(seed)) {
        localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
      }
    }, storageObj)
    // Reload without wiping storage via init script
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded' })
    if (IS_MODULAR) {
      await page.waitForFunction(
        () => !document.getElementById('boot-loader') && Boolean(window.__MACONDO_TELEMETRY__),
        null,
        { polling: 100, timeout: 25000 },
      )
    }
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(250)
    await stepReal(3)
  }

  await stepReal(4)
  const firstWebGLFrameMs = await page.evaluate(() => {
    const tel = window.__MACONDO_TELEMETRY__
    if (!tel || !tel.getFirstFrameMs) return null
    const f = tel.getFirstFrameMs()
    return f !== null ? Math.max(0, Math.round(f - (tel.bootStartMs || 0))) : null
  })

  return {
    page,
    errors,
    shaderErrors,
    telemetryShots,
    loadStats: { domContentLoadedMs, firstWebGLFrameMs },
    stepReal,
    move,
    click,
    key,
    listen,
    snap,
    resetToBridge,
    setStorageAndReload,
  }
}

;(async () => {
  const bundleStats = inspectBundle()
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })

  const allErrors = []
  const allShaderErrors = []
  const captured = []
  const allTelemetry = []
  let primaryLoadStats = null

  try {
    // 1. Mobile Cover (390x844)
    {
      const ctx = await setupControlledPage(browser, { width: 390, height: 844, hasTouch: true })
      captured.push(await ctx.snap('Portada-movil.png'))
      allTelemetry.push(...ctx.telemetryShots)
      allErrors.push(...ctx.errors)
      allShaderErrors.push(...ctx.shaderErrors)
      await ctx.page.close()
    }

    // 2. Desktop Main Session (1280x800)
    const ctx = await setupControlledPage(browser, { width: 1280, height: 800 })
    primaryLoadStats = ctx.loadStats
    const { page, stepReal, move, click, key, listen, snap, resetToBridge } = ctx

    // --- Portada.png ---
    captured.push(await snap('Portada.png'))

    // --- Cronica.png (Crónica por Épocas selector) ---
    if ((await page.locator('#cronica').count()) > 0) {
      await click('#cronica')
      await stepReal(3)
      assert(await page.isVisible('#chronicle'), 'Expected #chronicle modal visible')
      const epochCount = await page.locator('#chronicle .epoch-card').count()
      assert.equal(epochCount, 6, `Expected 6 epoch cards in #chronicle, got ${epochCount}`)
      captured.push(await snap('Cronica.png'))
      await key('Escape')
      await stepReal(2)
      assert(await page.isVisible('#cover'), 'Expected return to #cover after closing #chronicle')
      console.log('[check] Crónica de épocas verified (6 epochs)')
    }

    // --- 3D Cast Gallery: Viajero.png & Elena.png ---
    await click('#rostros')
    await stepReal(4)
    assert.equal(await page.locator('#reparto h2').textContent(), 'El viajero')
    captured.push(await snap('Viajero.png'))

    await click('#siguiente')
    await stepReal(4)
    assert.equal(await page.locator('#reparto h2').textContent(), 'Elena')
    captured.push(await snap('Elena.png'))

    await click('#cerrarReparto')
    await stepReal(2)

    // --- Puente.png (Arrival across bridge) ---
    await click('#start')
    await stepReal(5)
    captured.push(await snap('Puente.png', { hideToast: true }))

    // --- Plaza_Pulso.png (Walk into plaza & trigger Space "Llamar la memoria") ---
    await move('w', 69)
    await key('Space')
    await stepReal(6, 55)
    captured.push(await snap('Plaza_Pulso.png', { hideToast: true }))
    console.log('[check] Memory Call (Space) triggered cleanly')

    // --- Lavanderas.png (Elena's embroidered memory trial) ---
    await move('a', 50)
    await move('s', 12)
    await listen('lavanderas')
    assert(await page.isVisible('#trial canvas.cameo'), 'Expected Elena cameo portrait in #trial')
    // Flip first card so embroidered emblem artwork is visible next to stitched linen backs
    await click('.board button:nth-of-type(1)')
    await stepReal(3)
    captured.push(await snap('Lavanderas.png'))
    await key('Escape')
    await stepReal(2)

    // --- Mercado.png (Southern fruit market) ---
    await resetToBridge()
    await move('s', 114)
    captured.push(await snap('Mercado.png', { hideToast: true }))

    // --- 3 Magic House Interiors: Rio.png, Horas.png, Primavera.png ---
    const interiors = [
      { dir: 'a', steps: 33, file: 'Rio.png' },
      { dir: 'd', steps: 33, file: 'Horas.png' },
      { dir: 'd', steps: 115, file: 'Primavera.png' },
    ]
    for (const room of interiors) {
      await resetToBridge()
      await move('w', 64)
      await move(room.dir, room.steps)
      await listen('Entrar')
      await stepReal(6)
      captured.push(await snap(room.file, { hideToast: true }))
      await key('Escape')
      await stepReal(2)
    }

    allErrors.push(...ctx.errors)
    allShaderErrors.push(...ctx.shaderErrors)
    await page.close()

    // 3. Mid-Campaign UI Showcase: Cuaderno.png, Mapa.png, Pausa.png (+ Graphics Quality toggle check)
    {
      const uiCtx = await setupControlledPage(browser, {
        width: 1280,
        height: 800,
        seedStorage: {
          'macondo-agua-1': { f: [1, 2, 3], d: false },
          'macondo-visits': [6, 7],
          'macondo-magic': [0],
          'macondo-campana-2': {
            stage: 0,
            ending: '',
            totals: [],
            manual: null,
            p: [0, 12, 0],
            assist: false,
            sound: true,
          },
        },
      })
      await uiCtx.click('#start')
      await uiCtx.stepReal(4)

      // Cuaderno.png
      await uiCtx.key('j')
      assert(await uiCtx.page.isVisible('#journal'), '#journal must be visible')
      captured.push(await uiCtx.snap('Cuaderno.png'))

      // Mapa.png + verify #111d29 chevron pixel invariant
      await uiCtx.key('m')
      assert(await uiCtx.page.isVisible('#atlas'), '#atlas must be visible')
      await uiCtx.page.waitForTimeout(200)
      await uiCtx.stepReal(2)
      const chevronPoint = await uiCtx.page.evaluate(() => {
        const ctx2d = document.querySelector('#atlas').getContext('2d')
        const { width, height } = ctx2d.canvas
        const data = ctx2d.getImageData(0, 0, width, height).data
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] === 17 && data[i + 1] === 29 && data[i + 2] === 41) {
            return [
              ((((i / 4) % width) / width - 0.5) * 600) / 4.38,
              ((Math.floor(i / (4 * width)) / height - 0.5) * 550) / 4.38,
            ]
          }
        }
        return null
      })
      assert(chevronPoint !== null, '#atlas must contain player chevron pixel RGB(17,29,41)')
      console.log(
        `[check] #atlas chevron detected cleanly at world (${chevronPoint[0].toFixed(1)}, ${chevronPoint[1].toFixed(1)})`,
      )
      captured.push(await uiCtx.snap('Mapa.png'))

      // Pausa.png + Graphics Quality toggle verification
      await uiCtx.key('Escape')
      await uiCtx.key('Escape')
      assert(await uiCtx.page.isVisible('#help'), '#help (Pause menu) must be visible')
      captured.push(await uiCtx.snap('Pausa.png'))

      const qualBtn = uiCtx.page.locator('#help button', { hasText: /Calidad/i })
      const qualCount = await qualBtn.count()
      if (qualCount === 0 && IS_BASELINE) {
        console.warn('[check] BASELINE mode: Graphics Quality toggle not yet in #help')
      } else {
        assert(qualCount >= 1, 'Expected Graphics Quality toggle button matching /Calidad/i in #help')
        const beforeText = (await qualBtn.first().innerText()).trim()
        await qualBtn.first().evaluate((b) => b.click())
        await uiCtx.stepReal(2)
        const afterText = (await qualBtn.first().innerText()).trim()
        assert.notEqual(afterText, beforeText, 'Graphics Quality toggle label must change on click')
        // Toggle back to initial quality
        await qualBtn.first().evaluate((b) => b.click())
        await uiCtx.stepReal(2)
        const restoredText = (await qualBtn.first().innerText()).trim()
        assert.equal(restoredText, beforeText, 'Graphics Quality toggle must cycle back cleanly')
        console.log(`[check] Graphics Quality toggle verified: "${beforeText}" <-> "${afterText}"`)
      }

      allErrors.push(...uiCtx.errors)
      allShaderErrors.push(...uiCtx.shaderErrors)
      await uiCtx.page.close()
    }

    // 4. Act II Reaches: Cienaga.png, Relojes.png, Cielo_Sumergido.png
    const reachFiles = ['Cienaga.png', 'Relojes.png', 'Cielo_Sumergido.png']
    for (let stageIdx = 0; stageIdx < 3; stageIdx++) {
      const rCtx = await setupControlledPage(browser, {
        width: 1280,
        height: 800,
        seedStorage: {
          'macondo-agua-1': { f: [1, 2, 3, 4, 5], d: false },
          'macondo-magic': [0, 1, 2],
          'macondo-visits': [6, 7, 8, 9],
          'macondo-campana-2': {
            stage: stageIdx,
            ending: '',
            totals: [8, 8, 8].slice(0, stageIdx),
            manual: null,
            p: [43, 14, 0],
            assist: false,
            sound: true,
          },
        },
      })
      await rCtx.click('#start')
      await rCtx.stepReal(3)
      await rCtx.listen('Embarcar')
      await rCtx.page.getByText('Zarpar', { exact: true }).evaluate((b) => b.click())
      // Advance into the reach so canoe, wake ribbon, arches, and reach landmarks are framed
      await rCtx.move('', 26)
      await rCtx.stepReal(3)
      captured.push(await rCtx.snap(reachFiles[stageIdx]))
      allErrors.push(...rCtx.errors)
      allShaderErrors.push(...rCtx.shaderErrors)
      await rCtx.page.close()
    }

    // 5. Act III Patio: Patio.png (collect first memory to show courtyard + Memory Vision!)
    {
      const pCtx = await setupControlledPage(browser, {
        width: 1280,
        height: 800,
        seedStorage: {
          'macondo-agua-1': { f: [1, 2, 3, 4, 5], d: false },
          'macondo-magic': [0, 1, 2],
          'macondo-visits': [6, 7, 8, 9],
          'macondo-campana-2': {
            stage: 3,
            ending: '',
            totals: [8, 8, 8],
            manual: null,
            p: [0, 2.5, 0],
            assist: false,
            sound: true,
          },
        },
      })
      await pCtx.click('#start')
      await pCtx.stepReal(3)
      await pCtx.listen('Abrir el cauce')
      await pCtx.page.getByText('Bajar al pozo', { exact: true }).evaluate((b) => b.click())
      await pCtx.stepReal(6)
      // Walk to first memory star (0, 4) -> triggers Memory Vision #vision!
      for (const k of 'waawwwaa') {
        await pCtx.key(k)
        await pCtx.move('', 3)
      }
      await pCtx.stepReal(4)
      const visionCount = await pCtx.page.locator('#vision').count()
      if (visionCount > 0) {
        const visVisible = await pCtx.page.locator('#vision').isVisible()
        console.log(`[check] Act III #vision present (visible=${visVisible})`)
      } else if (!IS_BASELINE) {
        console.warn('[check] #vision element not found in DOM during Act III Patio')
      }
      captured.push(await pCtx.snap('Patio.png'))
      allErrors.push(...pCtx.errors)
      allShaderErrors.push(...pCtx.shaderErrors)
      await pCtx.page.close()
    }

    // 6. All 3 Illustrated Ending Tableaux: Fin_Lluvia.png, Fin_Rio.png, Fin_Memoria.png
    {
      const eCtx = await setupControlledPage(browser, {
        width: 1280,
        height: 800,
        seedStorage: {
          'macondo-agua-1': { f: [1, 2, 3, 4, 5], d: true },
          'macondo-magic': [0, 1, 2],
          'macondo-visits': [6, 7, 8, 9],
          'macondo-campana-2': {
            stage: 3,
            ending: 'lluvia',
            totals: [8, 8, 8],
            manual: null,
            p: [0, 2.5, 0],
            assist: false,
            sound: true,
          },
        },
      })
      await eCtx.click('#start')
      await eCtx.stepReal(3)

      const endingSpecs = [
        { btn: 'Hacer llover', file: 'Fin_Lluvia.png', expect: 'lluvia de los nombres' },
        { btn: 'Soltar el río', file: 'Fin_Rio.png', expect: 'sin apellidos' },
        { btn: 'Sembrar las voces', file: 'Fin_Memoria.png', expect: 'archivo de las semillas' },
      ]

      for (const spec of endingSpecs) {
        await eCtx.key('e')
        await eCtx.stepReal(2)
        await eCtx.page.getByText(spec.btn, { exact: true }).evaluate((b) => b.click())
        await eCtx.page.waitForTimeout(200)
        await eCtx.stepReal(3)
        const storyText = await eCtx.page.locator('#story').innerText()
        assert(
          storyText.includes(spec.expect),
          `Expected #story to contain "${spec.expect}", got: ${storyText.slice(0, 140)}`,
        )
        captured.push(await eCtx.snap(spec.file))
        // Return to village to pick next ending at the well
        await eCtx.page.getByText('Seguir explorando', { exact: true }).evaluate((b) => b.click())
        await eCtx.stepReal(2)
      }

      allTelemetry.push(...ctx.telemetryShots, ...eCtx.telemetryShots)
      allErrors.push(...eCtx.errors)
      allShaderErrors.push(...eCtx.shaderErrors)
      await eCtx.page.close()
    }

    assert.deepEqual(allShaderErrors, [], 'WebGL shader errors detected: ' + allShaderErrors.join(' | '))
    assert.deepEqual(allErrors, [], 'Runtime/console errors detected: ' + allErrors.join(' | '))
    const expectedShots = IS_BASELINE ? 21 : 22
    assert.equal(captured.length, expectedShots, `Expected ${expectedShots} screenshots, got ${captured.length}`)

    const telemetryReport = {
      generatedAt: new Date().toISOString(),
      mode: IS_MODULAR ? 'modular' : 'offline',
      targetUrl: IS_MODULAR ? TARGET_URL : 'file://Macondo.html',
      bundle: bundleStats,
      load: primaryLoadStats,
      screenshots: captured.length,
      errors: 0,
      shaderErrors: 0,
      scenes: allTelemetry,
    }
    fs.writeFileSync(path.join(OUT_DIR, 'telemetry.json'), JSON.stringify(telemetryReport, null, 2))

    console.log(
      `\n[QA_VISUAL OK] ${captured.length}/${expectedShots} screenshots saved to ${OUT_DIR} | mode=${telemetryReport.mode} | size=${bundleStats.sizeMB.toFixed(2)} MB | load=${primaryLoadStats?.domContentLoadedMs ?? '?'}ms | 0 errors`,
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error('[QA_VISUAL FAILED]', e)
  process.exit(1)
})
