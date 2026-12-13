#!/usr/bin/env node
/**
 * Blocking pre-push hygiene, privacy, size & license gate for the public
 * open-source repository (oficio-del-agua/).
 *
 * Uses a generic email allowlist (zero personal or institutional domains
 * hardcoded in public source) and verifies Git top-level isolation.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const CWD = process.cwd()
const MAX_FILE_BYTES = 25 * 1024 * 1024 // 25 MB

const REQUIRED_FILES = [
  'LICENSE',
  'LICENSE-ASSETS',
  'CREDITS.md',
  'README.md',
  'ROADMAP.md',
  '.gitignore',
  '.github/workflows/pages.yml',
]

const FORBIDDEN_PATH_RE = [
  /\.epub$/i,
  /\.blend1?$/i,
  /(^|\/)\.local(\/|$)/,
  /(^|\/)node_modules(\/|$)/,
  /(^|\/)dist(\/|$)/,
  /(^|\/)blender-preview(\/|$)/,
  /(^|\/)\.qa_out(\/|$)/,
  /^Macondo\.html$/,
]

const TEXT_EXTS = new Set([
  '.js',
  '.cjs',
  '.mjs',
  '.json',
  '.html',
  '.css',
  '.md',
  '.py',
  '.yml',
  '.yaml',
  '.txt',
  '.sh',
  '.gitignore',
])

const EMAIL_ALLOWLIST_FILES = new Set([
  'LICENSE',
  'LICENSE-ASSETS',
  'CREDITS.md',
  'package-lock.json',
])

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
const ALLOWED_EMAIL_DOMAIN_RE = /@users\.noreply\.github\.com$/i

// Build local-path regexes dynamically so this scanner never self-triggers
const LOCAL_PATH_RE = new RegExp(
  '(?:' + ['/' + 'Users/', '/' + 'home/', '[A-Za-z]:\\\\' + 'Users\\\\'].join('|') + ')[^\\s\'"`]+',
)

const SECRET_PATTERNS = [
  ['github_token', new RegExp('\\b(?:' + 'gho_' + '|' + 'ghp_' + ')[A-Za-z0-9_]{20,}')],
  ['google_api_key', new RegExp('\\b' + 'AIza' + '[0-9A-Za-z\\-_]{30,}')],
  ['private_key', new RegExp('BEGIN (?:RSA |OPENSSH |EC )?' + 'PRIVATE KEY')],
  ['kaggle_secret', /\b(?:KAGGLE_KEY|KAGGLE_API_TOKEN)\s*=\s*['"][^'"]+['"]/i],
  ['api_secret_assign', /\b(?:API_SECRET|ACCESS_TOKEN)\s*=\s*['"][^'"]{12,}['"]/i],
]

const SCANNER_SELF_FILES = new Set([
  'scripts/prepush_audit.mjs',
  'blender/kaggle_job/audit_staging.py',
])

function git(args) {
  return execFileSync('git', args, { cwd: CWD, encoding: 'utf8' }).trim()
}

function main() {
  const findings = []

  // 1. Safeguard against parent .git
  let top = ''
  try {
    top = git(['rev-parse', '--show-toplevel'])
  } catch (e) {
    findings.push(`Git repository not initialized inside oficio-del-agua/: ${e.message}`)
  }
  if (top && path.basename(top) !== 'oficio-del-agua') {
    findings.push(`Git top-level is "${path.basename(top)}" instead of "oficio-del-agua" (parent .git safeguard)`)
  }

  // 2. Required open-source showcase & CI files
  for (const req of REQUIRED_FILES) {
    if (!fs.existsSync(path.join(CWD, req))) {
      findings.push(`Missing required repository file: ${req}`)
    }
  }

  // 3. Collect all tracked + untracked non-ignored files
  let files = []
  if (top && path.basename(top) === 'oficio-del-agua') {
    const raw = git(['ls-files', '--cached', '--others', '--exclude-standard'])
    files = raw ? raw.split('\n').filter(Boolean) : []
  }

  for (const rel of files) {
    const full = path.join(CWD, rel)
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue

    // Forbidden path/extension check
    for (const pat of FORBIDDEN_PATH_RE) {
      if (pat.test(rel)) {
        findings.push(`Forbidden tracked/staged path: ${rel}`)
        break
      }
    }

    // File size check (<= 25 MB)
    const size = fs.statSync(full).size
    if (size > MAX_FILE_BYTES) {
      findings.push(`File exceeds 25 MB limit: ${rel} (${(size / (1024 * 1024)).toFixed(2)} MB)`)
    }

    // Text content scan
    const ext = path.extname(rel).toLowerCase()
    const isText = TEXT_EXTS.has(ext) || path.basename(rel) === '.gitignore' || path.basename(rel).startsWith('LICENSE')
    if (!isText) continue

    const text = fs.readFileSync(full, 'utf8')
    const lines = text.split('\n')
    const isSelf = SCANNER_SELF_FILES.has(rel)
    const emailAllowedFile =
      EMAIL_ALLOWLIST_FILES.has(rel) || (rel.startsWith('assets/fonts/') && rel.endsWith('.txt'))

    lines.forEach((line, idx) => {
      const lineNo = idx + 1
      if (!isSelf) {
        const pm = LOCAL_PATH_RE.exec(line)
        if (pm) findings.push(`${rel}:${lineNo}: local workstation path (${pm[0]})`)
      }
      if (!isSelf) {
        for (const [label, pat] of SECRET_PATTERNS) {
          if (pat.test(line)) findings.push(`${rel}:${lineNo}: secret pattern (${label})`)
        }
      }
      if (!emailAllowedFile && !isSelf) {
        const emails = line.match(EMAIL_RE) || []
        for (const em of emails) {
          if (!ALLOWED_EMAIL_DOMAIN_RE.test(em)) {
            findings.push(`${rel}:${lineNo}: non-allowlisted email (${em})`)
          }
        }
      }
    })
  }

  if (findings.length > 0) {
    console.error(`[PREPUSH_AUDIT FAILED] ${findings.length} finding(s):`)
    for (const f of findings) console.error('  - ' + f)
    process.exit(1)
  }

  console.log(`[PREPUSH_AUDIT OK] ${files.length} file(s) scanned | top-level=oficio-del-agua | 0 findings`)
}

main()
