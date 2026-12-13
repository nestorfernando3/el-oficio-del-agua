#!/usr/bin/env node
/**
 * Unified parallel QA runner for Macondo · El oficio del agua.
 * Builds dual output (dist/ modular + Macondo.html offline), runs all Playwright
 * suites in parallel batches across both builds, writes telemetry, and syncs
 * verified showcase captures into docs/capturas/.
 */
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'

const CWD = process.cwd()
const DIST_DIR = path.join(CWD, 'dist')
const GALLERY_DIR = path.join(CWD, 'docs', 'capturas')
const QA_OUT = path.join(CWD, '.qa_out')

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

function runNode(script, { env = {}, label = script } = {}) {
  return new Promise((resolve) => {
    const start = Date.now()
    const child = spawn(process.execPath, [script], {
      cwd: CWD,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d.toString()))
    child.stderr.on('data', (d) => (err += d.toString()))
    child.on('close', (code) => {
      const ms = Date.now() - start
      resolve({ label, script, code: code ?? 1, ms, out, err })
    })
  })
}

function startDistServer() {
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

async function runBatch(tasks) {
  const results = await Promise.all(tasks.map((t) => runNode(t.script, t)))
  for (const r of results) {
    const icon = r.code === 0 ? 'PASS' : 'FAIL'
    console.log(`[${icon}] ${r.label.padEnd(28)} ${(r.ms / 1000).toFixed(1)}s`)
    if (r.code !== 0) {
      if (r.out.trim()) console.error(`--- stdout (${r.label}) ---\n${r.out.trim().slice(-1500)}`)
      if (r.err.trim()) console.error(`--- stderr (${r.label}) ---\n${r.err.trim().slice(-1500)}`)
    }
  }
  return results
}

async function main() {
  fs.mkdirSync(GALLERY_DIR, { recursive: true })
  fs.mkdirSync(QA_OUT, { recursive: true })

  console.log('=== Paso 1 · Compilación Dual ===')
  const buildRes = await runNode('build.cjs', { label: 'build.cjs (dual)' })
  console.log(buildRes.out.trim())
  if (buildRes.code !== 0) {
    console.error(buildRes.err)
    process.exit(1)
  }

  const { server, url } = await startDistServer()
  console.log(`\n=== Paso 2 · Batería Playwright en paralelo (dist @ ${url}) ===`)

  const allResults = [buildRes]
  try {
    const batch1 = await runBatch([
      { script: 'verify.cjs', label: 'verify.cjs (offline)' },
      { script: 'interiores.cjs', label: 'interiores.cjs (offline)' },
      { script: 'test.cjs', label: 'test.cjs (offline)' },
      { script: 'live.cjs', label: 'live.cjs (offline)' },
    ])
    allResults.push(...batch1)

    const batch2 = await runBatch([
      { script: 'reparto.cjs', label: 'reparto.cjs (offline)' },
      { script: 'menus.cjs', label: 'menus.cjs (6 viewports)' },
      {
        script: 'retratos.cjs',
        label: 'retratos.cjs (Rostros)',
        env: { OUT_PATH: path.join(GALLERY_DIR, 'Rostros.png') },
      },
      {
        script: 'qa_visual.cjs',
        label: 'qa_visual.cjs (offline)',
        env: { OUT_DIR: path.join(QA_OUT, 'offline') },
      },
    ])
    allResults.push(...batch2)

    const chapterTests = []
    const testsDir = path.join(CWD, 'tests')
    if (fs.existsSync(testsDir)) {
      for (const f of fs.readdirSync(testsDir).sort()) {
        if (f.startsWith('verify_') && f.endsWith('.cjs')) {
          chapterTests.push({
            script: path.join('tests', f),
            label: f,
            env: { TARGET_URL: url, OUT_DIR: path.join(QA_OUT, 'chapters') },
          })
        }
      }
    }

    const batch3 = await runBatch([
      {
        script: 'qa_visual.cjs',
        label: 'qa_visual.cjs (dist modular)',
        env: { TARGET_URL: url, OUT_DIR: path.join(QA_OUT, 'modular') },
      },
      ...chapterTests,
    ])
    allResults.push(...batch3)
  } finally {
    await new Promise((res) => server.close(res))
  }

  const failed = allResults.filter((r) => r.code !== 0)
  if (failed.length > 0) {
    console.error(`\n[QA FAILED] ${failed.length} suite(s) failed: ${failed.map((f) => f.label).join(', ')}`)
    process.exit(1)
  }

  // Sync verified modular captures & chapter captures into docs/capturas/
  const modularOut = path.join(QA_OUT, 'modular')
  const chaptersOut = path.join(QA_OUT, 'chapters')
  let copied = 0
  for (const dir of [modularOut, chaptersOut]) {
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir).sort()) {
      if (f.endsWith('.png')) {
        fs.copyFileSync(path.join(dir, f), path.join(GALLERY_DIR, f))
        copied++
      }
    }
  }
  const telPath = path.join(modularOut, 'telemetry.json')
  const tel = fs.existsSync(telPath) ? JSON.parse(fs.readFileSync(telPath, 'utf8')) : null
  console.log(
    `\n[QA_ALL OK] ${allResults.length}/${allResults.length} suites passed | ${copied} captures synced to docs/capturas/ (+ Rostros.png)`,
  )
  if (tel) {
    console.log(
      `[TELEMETRY] core=${tel.bundle.coreMB}MB | chunks=${tel.bundle.chapterChunks.map((c) => `${c.slug}:${c.mb}MB`).join(', ')} | dcl=${tel.load?.domContentLoadedMs}ms | firstFrame=${tel.load?.firstWebGLFrameMs}ms`,
    )
  }
}

main().catch((e) => {
  console.error('[QA_ALL ERROR]', e)
  process.exit(1)
})
