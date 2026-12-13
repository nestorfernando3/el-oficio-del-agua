const fs = require('fs')
const path = require('path')
const zlib = require('zlib')
const assert = require('node:assert/strict')
const esbuild = require('esbuild')

const args = new Set(process.argv.slice(2))
const pagesOnly = args.has('--pages-only')
const offlineOnly = args.has('--offline-only')

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
}

function readDataMap(dir, exts) {
  if (!fs.existsSync(dir)) return {}
  const out = {}
  for (const file of fs.readdirSync(dir).sort()) {
    const ext = path.extname(file).toLowerCase()
    if (!exts.includes(ext)) continue
    const full = path.join(dir, file)
    if (!fs.statSync(full).isFile()) continue
    const key = path.basename(file, ext)
    out[key] = 'data:' + MIME[ext] + ';base64,' + fs.readFileSync(full, 'base64')
  }
  return out
}

function copyAssetMap(srcDir, distSubDir, exts) {
  if (!fs.existsSync(srcDir)) return {}
  const targetDir = path.join('dist', distSubDir)
  fs.mkdirSync(targetDir, { recursive: true })
  const out = {}
  for (const file of fs.readdirSync(srcDir).sort()) {
    const ext = path.extname(file).toLowerCase()
    if (!exts.includes(ext)) continue
    const full = path.join(srcDir, file)
    if (!fs.statSync(full).isFile()) continue
    fs.copyFileSync(full, path.join(targetDir, file))
    const key = path.basename(file, ext)
    out[key] = './' + path.posix.join(distSubDir.split(path.sep).join('/'), file)
  }
  return out
}

function formatMB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2)
}

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const modelos = require('./empaquetar.cjs')()
const typeDir = 'assets/fonts/'
const licenses = fs
  .readdirSync(typeDir)
  .filter((f) => f.endsWith('.txt'))
  .sort()
  .map((f) => fs.readFileSync(typeDir + f, 'utf8'))
  .join('\n')
const threeLicense = fs.readFileSync('node_modules/three/LICENSE', 'utf8')

function buildModularPages() {
  fs.rmSync('dist', { recursive: true, force: true })
  fs.mkdirSync('dist/chapters', { recursive: true })
  fs.mkdirSync('dist/fonts', { recursive: true })

  // 1. Copy raw static assets (zero +33% base64 bloat on HTTP)
  const distAssets = {
    ...copyAssetMap('assets', 'assets/base', ['.jpg', '.jpeg', '.webp', '.png']),
    ...copyAssetMap('assets/textures', 'assets/textures', ['.webp', '.jpg', '.jpeg', '.png']),
    ...copyAssetMap('assets/pbr', 'assets/pbr', ['.webp', '.jpg', '.jpeg', '.png']),
  }
  const distArt = copyAssetMap('assets/art', 'assets/art', ['.webp', '.jpg', '.jpeg', '.png'])
  const distAudio = copyAssetMap('assets/audio', 'assets/audio', ['.mp3', '.ogg', '.wav'])

  let fontBytes = 0
  for (const file of fs.readdirSync(typeDir).sort()) {
    const full = path.join(typeDir, file)
    if (!fs.statSync(full).isFile()) continue
    fs.copyFileSync(full, path.join('dist/fonts', file))
    if (file.endsWith('.woff2')) fontBytes += fs.statSync(full).size
  }

  // 2. Partition GLBs into reusable per-chapter modular chunks (<= 15 MB hard budget each).
  // Cap. 1 stays first in manifest.chapters so the initial boot loader only fetches Cap. 1.
  const CHAPTER_MODEL_GROUPS = {
    'cap-02-caravana-del-hielo': [
      'carpa_caravana_feria',
      'cofre_hielo_cristal',
      'imanes_lingotes_carro',
      'lupa_solar_pedestal',
      'taller_alquimista_mesa',
      'astrolabio_esfera_armilar',
      'farol_caravana_arco',
      'melchor',
      'candelaria',
    ],
    'cap-03-vigilia-de-los-nombres': [
      'letrero_vigilia_arco',
      'botica_nocturna_puesto',
      'pizarra_nombres_plaza',
      'farol_luna_insomnio',
      'mesa_tintas_etiquetas',
      'telar_memoria_bastidor',
      'altar_olvido_reloj',
      'amparo',
      'mateo',
    ],
    'cap-04-tiempo-detenido': [
      'reloj_plaza_detenido',
      'taller_plateria_yunque',
      'peces_oro_vitrina',
      'corredor_arcos_solar',
      'banca_cartas_correo',
      'prensa_imprenta_volantes',
      'fuente_patio_quieto',
      'coronel',
      'soledad',
    ],
    'cap-05-tren-amarillo': [
      'locomotora_tren_amarillo',
      'estacion_anden_madera',
      'carpa_cinematografo',
      'proyector_manivela_cine',
      'torre_agua_ferrocarril',
      'semaforo_via_ferrea',
      'quiosco_flores_amarillas',
      'maquinista',
      'proyeccionista',
    ],
    'cap-06-diluvio-y-pergaminos': [
      'pasarela_lluvia_tablas',
      'mesa_pergaminos_luz',
      'estanteria_manuscritos',
      'veleta_viento_final',
      'barca_refugio_diluvio',
      'farol_tormenta_bronce',
      'monolito_circulo_agua',
      'archivista',
      'pregonero',
    ],
  }

  const assignedToExtra = new Set()
  const extraChapterDefs = []
  for (const [slug, names] of Object.entries(CHAPTER_MODEL_GROUPS)) {
    const chunkModels = {}
    for (const name of names) {
      if (modelos[name]) {
        chunkModels[name] = modelos[name]
        assignedToExtra.add(name)
      }
    }
    if (Object.keys(chunkModels).length > 0) {
      extraChapterDefs.push({ slug, models: chunkModels })
    }
  }

  const cap1Models = {}
  for (const [name, val] of Object.entries(modelos)) {
    if (!assignedToExtra.has(name)) cap1Models[name] = val
  }

  const chapterDefs = [{ slug: 'cap-01-aldea-del-agua', models: cap1Models }, ...extraChapterDefs]
  const manifestChapters = []
  for (const { slug, models: chunkModels } of chapterDefs) {
    const chunkRel = `chapters/${slug}.json`
    const chunkJson = JSON.stringify(chunkModels)
    fs.writeFileSync(path.join('dist', chunkRel), chunkJson)
    const bytes = Buffer.byteLength(chunkJson)
    const mb = bytes / (1024 * 1024)
    assert(
      mb <= 15,
      `Modular chapter chunk ${chunkRel} exceeds 15 MB hard budget: ${mb.toFixed(2)} MB`,
    )
    manifestChapters.push({
      slug,
      modelsUrl: './' + chunkRel,
      bytes,
      models: Object.keys(chunkModels).length,
    })
  }

  const manifest = {
    version: pkg.version,
    defaultChapter: 'cap-01-aldea-del-agua',
    ASSETS: distAssets,
    ART: distArt,
    AUDIO: distAudio,
    chapters: manifestChapters,
  }
  fs.writeFileSync('dist/manifest.json', JSON.stringify(manifest))

  // 3. Bundle lean modular JS app (< 2 MB core budget with CSS + fonts + index.html)
  const appJs = esbuild.buildSync({
    entryPoints: ['game.js'],
    define: {
      MODELOS: 'globalThis.__MACONDO_BUNDLE__.MODELOS',
      ASSETS: 'globalThis.__MACONDO_BUNDLE__.ASSETS',
      ART: 'globalThis.__MACONDO_BUNDLE__.ART',
      AUDIO: 'globalThis.__MACONDO_BUNDLE__.AUDIO',
    },
    bundle: true,
    minify: true,
    write: false,
    legalComments: 'inline',
  }).outputFiles[0].text
  fs.writeFileSync('dist/app.js', `/* ${threeLicense.trim()} */\n` + appJs)

  // 4. Write external stylesheet pointing to ./fonts/*.woff2
  const stylesCss =
    fs
      .readFileSync('menus.css', 'utf8')
      .replace(/url\(([-a-z0-9]+\.woff2)\)/g, (_, name) => `url(./fonts/${name})`) +
    '\n/*\n' +
    licenses +
    '\n*/\n'
  fs.writeFileSync('dist/styles.css', stylesCss)

  // 5. Write dist/index.html with warm atmospheric loader (no white flash)
  const loaderCss = `<link rel="stylesheet" href="./styles.css"><style>#boot-loader{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:radial-gradient(circle at 50% 35%,#114240 0%,#041a1b 74%);color:#ffebc2;font-family:Georgia,serif;transition:opacity .28s ease}#boot-loader h2{margin:0;font-size:clamp(1.7rem,4vw,2.6rem);font-weight:600;letter-spacing:.02em;color:#ffebc2}#boot-loader p{margin:0;font:500 .95rem/1.4 system-ui,sans-serif;color:#ffe2a3;opacity:.9}#boot-bar{width:min(280px,72vw);height:6px;border-radius:999px;background:#0f3332;overflow:hidden;border:1px solid #ffd37444}#boot-bar i{display:block;height:100%;width:12%;background:linear-gradient(90deg,#e6ac64,#ffbb14);transition:width .2s ease}</style>`

  const loaderMarkup = `<div id="boot-loader" role="status" aria-live="polite"><h2>Macondo · El oficio del agua</h2><p id="boot-status">Despertando la aldea del agua…</p><div id="boot-bar"><i id="boot-fill"></i></div></div>`

  const bootScript = `(async()=>{const t0=performance.now();const fill=document.getElementById('boot-fill');const st=document.getElementById('boot-status');const setP=(p,msg)=>{if(fill)fill.style.width=p+'%';if(st&&msg)st.textContent=msg};try{setP(22,'Cargando cuaderno de recursos…');const mRes=await fetch('./manifest.json');if(!mRes.ok)throw new Error('manifest '+mRes.status);const manifest=await mRes.json();const ch=manifest.chapters[0];setP(48,'Abriendo modelos de la aldea…');const cRes=await fetch(ch.modelsUrl);if(!cRes.ok)throw new Error('chapter '+cRes.status);const modelos=await cRes.json();setP(86,'Preparando escena WebGL 2…');globalThis.__MACONDO_BUNDLE__={MODELOS:modelos,ASSETS:manifest.ASSETS,ART:manifest.ART,AUDIO:manifest.AUDIO,manifest,bootStartMs:t0};await new Promise((res,rej)=>{const s=document.createElement('script');s.src='./app.js';s.onload=res;s.onerror=()=>rej(new Error('app.js failed'));document.body.appendChild(s)});setP(100,'Listo');const el=document.getElementById('boot-loader');if(el)el.remove()}catch(err){console.error('[boot]',err);if(st)st.textContent='No se pudo cargar Macondo ('+err.message+'). Recarga la página.'}})();`

  const indexHtml = fs
    .readFileSync('page.html', 'utf8')
    .replace('<style>/*MENUS*/</style>', () => loaderCss)
    .replace('<body>', () => '<body>' + loaderMarkup)
    .replace('<script>/*GAME*/</script>', () => `<script>${bootScript}</script>`)

  fs.writeFileSync('dist/index.html', indexHtml)
  fs.writeFileSync('dist/.nojekyll', '')

  const coreBytes =
    fs.statSync('dist/index.html').size +
    fs.statSync('dist/app.js').size +
    fs.statSync('dist/styles.css').size +
    fontBytes
  const coreMB = coreBytes / (1024 * 1024)
  assert(coreMB < 2.0, `Modular core exceeds 2.00 MB hard budget: ${coreMB.toFixed(2)} MB`)

  const chunkSummary = manifestChapters
    .map((c) => `${c.slug} ${formatMB(c.bytes)} MB (${c.models} GLBs)`)
    .join(' · ')
  console.log(
    `Built dist/ modular · core ${formatMB(coreBytes)} MB (< 2.00 MB) · chunks: ${chunkSummary} (<= 15.00 MB each) · total GLBs: ${Object.keys(modelos).length} · ASSETS: ${Object.keys(distAssets).length} · ART: ${Object.keys(distArt).length} · AUDIO: ${Object.keys(distAudio).length}`,
  )
}

const SYNC_GUNZIP_SRC = `function _gunzip(u8){
  let n=u8.length,f=u8[3],bp=10;
  if(f&4)bp+=2+(u8[bp]|(u8[bp+1]<<8));
  if(f&8)while(u8[bp++]);
  if(f&16)while(u8[bp++]);
  if(f&2)bp+=2;
  const end=n-8,isize=(u8[n-4]|(u8[n-3]<<8)|(u8[n-2]<<16)|(u8[n-1]<<24))>>>0;
  let out=new Uint8Array(isize||65536),op=0,bb=0,bc=0;
  const bits=(k)=>{while(bc<k){bb|=u8[bp++]<<bc;bc+=8}const v=bb&((1<<k)-1);bb>>>=k;bc-=k;return v};
  const mkTbl=(lens)=>{
    let mb=0;for(let i=0;i<lens.length;i++)if(lens[i]>mb)mb=lens[i];
    if(!mb)return{t:new Int32Array(1),m:0,b:1};
    const bl=new Int32Array(mb+1),nc=new Int32Array(mb+1);
    for(let i=0;i<lens.length;i++)if(lens[i])bl[lens[i]]++;
    for(let b=1,c=0;b<=mb;b++){c=(c+bl[b-1])<<1;nc[b]=c}
    const sz=1<<mb,t=new Int32Array(sz);
    for(let s=0;s<lens.length;s++){
      const l=lens[s];if(!l)continue;
      let c=nc[l]++,r=0;
      for(let i=0;i<l;i++){r=(r<<1)|(c&1);c>>>=1}
      const e=(l<<16)|s,st=1<<l;
      for(let j=r;j<sz;j+=st)t[j]=e;
    }
    return{t,m:sz-1,b:mb};
  };
  const dec=(tbl)=>{
    while(bc<tbl.b&&bp<end){bb|=u8[bp++]<<bc;bc+=8}
    const e=tbl.t[bb&tbl.m],l=e>>>16;
    bb>>>=l;bc-=l;return e&65535;
  };
  const fl=new Uint8Array(288);
  fl.fill(8,0,144);fl.fill(9,144,256);fl.fill(7,256,280);fl.fill(8,280,288);
  const fLit=mkTbl(fl),fDist=mkTbl(new Uint8Array(32).fill(5));
  const ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  const DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  const grow=(need)=>{if(op+need<=out.length)return;const nxt=new Uint8Array(Math.max(out.length*2,op+need));nxt.set(out);out=nxt};
  for(;;){
    const fin=bits(1),bt=bits(2);
    if(bt===0){
      bp-=bc>>3;bb=0;bc=0;
      const len=u8[bp]|(u8[bp+1]<<8);bp+=4;
      grow(len);out.set(u8.subarray(bp,bp+len),op);bp+=len;op+=len;
    }else{
      let lt=fLit,dt=fDist;
      if(bt===2){
        const hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,cl=new Uint8Array(19);
        for(let i=0;i<hc;i++)cl[ORD[i]]=bits(3);
        const ct=mkTbl(cl),al=new Uint8Array(hl+hd);
        for(let i=0;i<hl+hd;){
          const s=dec(ct);
          if(s<16)al[i++]=s;
          else if(s===16){const r=3+bits(2),v=al[i-1];al.fill(v,i,i+r);i+=r}
          else if(s===17){i+=3+bits(3)}
          else{i+=11+bits(7)}
        }
        lt=mkTbl(al.subarray(0,hl));dt=mkTbl(al.subarray(hl));
      }
      for(;;){
        const s=dec(lt);
        if(s<256){grow(1);out[op++]=s}
        else if(s===256)break;
        else{
          const li=s-257,len=LB[li]+(LE[li]?bits(LE[li]):0),di=dec(dt),dist=DB[di]+(DE[di]?bits(DE[di]):0);
          grow(len);
          for(let i=0;i<len;i++){out[op]=out[op-dist];op++}
        }
      }
    }
    if(fin)break;
  }
  return out.subarray(0,op);
}`

function buildOfflineSingleFile() {
  const assets = {
    ...readDataMap('assets', ['.jpg', '.jpeg', '.webp', '.png']),
    ...readDataMap('assets/textures', ['.webp', '.jpg', '.jpeg', '.png']),
    ...readDataMap('assets/pbr', ['.webp', '.jpg', '.jpeg', '.png']),
  }
  const art = readDataMap('assets/art', ['.webp', '.jpg', '.jpeg', '.png'])
  const audio = readDataMap('assets/audio', ['.mp3', '.ogg', '.wav'])

  const modelosJson = JSON.stringify(modelos)
  const modelosGzBuf = zlib.gzipSync(Buffer.from(modelosJson, 'utf8'), { level: 9 })
  const modelosGzB64 = modelosGzBuf.toString('base64')

  // Build-time byte-for-byte verification of our synchronous RFC 1951 gunzip decoder
  const testGunzip = new Function(`${SYNC_GUNZIP_SRC}; return _gunzip;`)()
  const roundTripped = Buffer.from(testGunzip(new Uint8Array(modelosGzBuf))).toString('utf8')
  assert.equal(roundTripped, modelosJson, 'Sync gunzip round-trip mismatch on MODELOS')

  const gunzipMin = esbuild.transformSync(SYNC_GUNZIP_SRC, { minify: true }).code.trim()

  const js = esbuild.buildSync({
    entryPoints: ['game.js'],
    define: {
      MODELOS: 'globalThis.__MACONDO_BUNDLE__.MODELOS',
      ASSETS: JSON.stringify(assets),
      ART: JSON.stringify(art),
      AUDIO: JSON.stringify(audio),
    },
    bundle: true,
    minify: true,
    write: false,
    legalComments: 'inline',
  }).outputFiles[0].text

  const offlineBoot = `(()=>{${gunzipMin}const _b=atob("${modelosGzB64}"),_u=new Uint8Array(_b.length);for(let i=0;i<_b.length;i++)_u[i]=_b.charCodeAt(i);globalThis.__MACONDO_BUNDLE__={MODELOS:JSON.parse(new TextDecoder().decode(_gunzip(_u)))}})();\n`

  const menus = fs
    .readFileSync('menus.css', 'utf8')
    .replace(
      /url\(([-a-z0-9]+\.woff2)\)/g,
      (_, name) => 'url(data:font/woff2;base64,' + fs.readFileSync(typeDir + name, 'base64') + ')',
    )

  const html = fs
    .readFileSync('page.html', 'utf8')
    .replace('/*MENUS*/', () => menus + '\n/*' + licenses + '*/')
    .replace('<body>', '<body><!--' + threeLicense + '-->')
    .replace('/*GAME*/', () => `${offlineBoot}${js.replaceAll('</script', '<\\/script')}`)

  fs.writeFileSync('Macondo.html', html)
  const bytes = Buffer.byteLength(html)
  const mb = bytes / (1024 * 1024)
  if (mb > 36) console.warn(`[build] WARNING: Macondo.html exceeds 36 MB soft budget (${mb.toFixed(2)} MB)`)
  assert(mb <= 45, `Macondo.html exceeds 45 MB hard budget (${mb.toFixed(2)} MB)`)

  console.log(
    `Built Macondo.html (${formatMB(bytes)} MB, MODELOS gzip ${formatMB(Buffer.byteLength(modelosGzB64))} MB b64 vs ${formatMB(Buffer.byteLength(modelosJson))} MB raw) · GLBs: ${Object.keys(modelos).length} · ASSETS: ${Object.keys(assets).length} · ART: ${Object.keys(art).length} · AUDIO: ${Object.keys(audio).length}`,
  )
}

if (!offlineOnly) buildModularPages()
if (!pagesOnly) buildOfflineSingleFile()
