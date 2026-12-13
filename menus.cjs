const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('fs')
const { pathToFileURL } = require('url')
const out = process.env.SNAPS || '/tmp/macondo-menus'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })
  try {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [320, 568],
      [844, 390],
      [768, 1024],
      [1024, 768],
    ]) {
      const mobile = width <= 844
      const p = await b.newPage({
        viewport: { width, height },
        hasTouch: mobile,
        reducedMotion: 'reduce',
      })
      const errors = []
      p.setDefaultTimeout(4500)
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
      await p.context().setOffline(true)
      await p.goto(pathToFileURL(process.cwd() + '/Macondo.html').href)
      await p.evaluate(() => document.fonts.ready)
      const key = (k) => p.keyboard.press(k),
        click = (s) => (mobile ? p.tap(s) : p.click(s))
      const shot = async (id) => {
        const issues = await p.evaluate(() => {
          const check = [
            ...document.querySelectorAll(
              'button,h1,h2,h3,p,dt,dd,#panel,#cover,#reparto,.row,.legend,#target,#task',
            ),
          ].filter((el) => el.getClientRects().length)
          return check.flatMap((el) => {
            const r = el.getBoundingClientRect()
            return r.left < -0.5 ||
              r.right > innerWidth + 0.5 ||
              el.scrollWidth > el.clientWidth + 2 ||
              (el.tagName === 'BUTTON' && (r.width < 43.9 || r.height < 43.9))
              ? [el.id || el.innerText.slice(0, 32)]
              : []
          })
        })
        assert.deepEqual(issues,[],width+' · '+id+' · '+issues.join(', '))
        await p.screenshot({ path: out + '/' + width + '-' + id + '.png' })
      }
      await shot('portada')
      if ((await p.locator('#cronica').count()) > 0) {
        await click('#cronica')
        await shot('cronica')
        await key('Escape')
      }
      await click('#rostros')
      await shot('galeria')
      await key('f')
      await click('#siguiente')
      await shot('elena')
      await key('Escape')
      await click('#start')
      await shot('pueblo')
      await click('#sound')
      assert.equal(await p.getAttribute('#sound','aria-pressed'),'false')
      await click('#sound')
      await click('#book')
      await shot('cuaderno')
      await key('Shift+Tab')
      assert(await p.evaluate(() => document.activeElement.closest('#panel') !== null))
      await key('Tab')
      assert.equal(await p.evaluate(() => document.activeElement.id), 'close')
      for (let i = 2; i <= 4; i++) await click('.sections button:nth-child(' + i + ')')
      await shot('cienaga')
      await key('m')
      assert(await p.isVisible('#map'))
      await shot('mapa')
      await click('#places button:nth-child(3)')
      assert(await p.isHidden('#panel'))
      await click('#helpBtn')
      await shot('pausa')
      await key('Escape')
      await key('j')
      await click('#destinations .row:nth-child(2) button')
      await key('Escape')
      await p.getByRole('button', { name: 'Portada', exact: true }).click()
      await click('#practice')
      await shot('viaje')
      await p.getByRole('button', { name: 'Volver', exact: true }).click()
      assert(await p.isVisible('#cover'))
      assert.deepEqual(errors, [])
      console.log(width, height, 'OK')
      await p.close()
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
