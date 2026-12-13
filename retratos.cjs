// Render all eighteen saga meshes (Épocas I–VI) in one crisp 6x3 contact sheet (2400x1500),
// using the campaign's materials and per-character dynamic framing so wide/tall hats never clip.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')

const OUT_PATH = process.env.OUT_PATH || path.join('docs', 'capturas', 'Rostros.png')
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true })

const names = [
  'viajero',
  'elena',
  'ines',
  'saul',
  'tomasa',
  'jacinta',
  'remero',
  'alfarera',
  'melchor',
  'candelaria',
  'amparo',
  'mateo',
  'coronel',
  'soledad',
  'maquinista',
  'proyeccionista',
  'archivista',
  'pregonero',
]
const labels = [
  'El viajero',
  'Elena',
  'Inés',
  'Saúl',
  'Tomasa',
  'Jacinta',
  'El remero',
  'La alfarera',
  'Melchor',
  'Candelaria',
  'Amparo',
  'Mateo',
  'El Platero',
  'Soledad',
  'El Maquinista',
  'La Proyeccionista',
  'La Archivista',
  'El Pregonero',
]
const all = require('./empaquetar.cjs')()
const cast = Object.fromEntries(names.map((n) => [n, all[n]]))
for (const name of names) {
  const head = cast[name][name + '_head']
  const kind = Buffer.from(head[4], 'base64')
  assert(kind.includes(4) && kind.includes(5) && kind.length > 20000, name)
}
const code = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import * as T from 'three'
    import {inhabitant} from './modelos.js'
    const gl=new T.WebGLRenderer({antialias:true})
    gl.setSize(2400,1500)
    document.body.prepend(gl.domElement)
    const scene=new T.Scene()
    const sun=new T.DirectionalLight(0xffeee2,2.24)
    const rim=new T.DirectionalLight(0xffd098,2.85)
    sun.position.set(-4,4,5)
    rim.position.set(4,3,-2)
    scene.add(sun,rim,new T.HemisphereLight(0xe1eeff,0xffd1bf,1.31))
    const cam=new T.OrthographicCamera(-.2,.2,.25,-.25,.1,20)
    gl.setScissorTest(true)
    const people=${JSON.stringify(names)}.map(n=>inhabitant(scene,n,0,0))
    const aspect=400/500
    const yaws=[.23,.13,-.17,-.12,.19,.12,-.11,-.14,.16,-.15,.14,-.16,.15,-.13,.14,-.15,.13,-.16]
    const bgs=[0x1b3f41,0x173139,0x254747,0x183637,0x1f3d42,0x173139,0x254747,0x183637,0x1b2e52,0x1c4146,0x1a2748,0x1f3d42,0x2b241c,0x20383a,0x1c344a,0x2d2432,0x173847,0x223642]
    people.forEach(({root,head},i)=>{
       people.forEach((actor,j)=>actor.root.visible=i===j)
       root.rotation.y=Math.PI+yaws[i]
       head.rotation.z=.035*Math.cos(4.4*i)
       root.updateMatrixWorld(true)
       const box=new T.Box3().setFromObject(head)
       const topY=box.max.y+0.036
       const baseHalfH=0.256
       const needVert=(topY-1.36)*0.52
       const needHoriz=((box.max.x-box.min.x)*0.515)/aspect
       const halfH=Math.min(0.312,Math.max(baseHalfH,needVert,needHoriz))
       const halfW=halfH*aspect
       cam.left=-halfW
       cam.right=halfW
       cam.top=halfH
       cam.bottom=-halfH
       cam.updateProjectionMatrix()
       const centerX=(box.min.x+box.max.x)*0.5
       const idealY=1.605
       const maxSafeY=topY-halfH+0.008
       const centerY=Math.max(idealY,maxSafeY)
       cam.position.set(centerX,centerY,6)
       const col=i%6,row=Math.floor(i/6)
       const x=col*400,y=(2-row)*500
       gl.setViewport(x,y,400,500)
       gl.setScissor(x,y,400,500)
       scene.background=new T.Color(bgs[i])
       gl.render(scene,cam)
    })`,
  },
  bundle: true,
  write: false,
  minify: true,
  define: { MODELOS: JSON.stringify(cast) },
}).outputFiles[0].text
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })
  try {
    const page = await b.newPage({ viewport: { width: 2400, height: 1500 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.context().setOffline(true)
    await page.setContent(
      `<style>body{margin:0;background:#0b2324;color:#fff2cf}canvas{display:block}main{position:absolute;inset:0;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,1fr)}div{text-align:center;display:flex;align-items:end;justify-content:center;font:28px Georgia,serif;padding-bottom:26px;background:linear-gradient(transparent 66%,#061717e6)}</style><main>${labels.map((n) => '<div>' + n + '</div>').join('')}</main>`,
    )
    await page.addScriptTag({ content: code })
    assert.deepEqual(errors, [])
    assert(await page.isVisible('canvas'))
    await page.screenshot({ path: OUT_PATH })
    console.log('[retratos] Saved', OUT_PATH)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
