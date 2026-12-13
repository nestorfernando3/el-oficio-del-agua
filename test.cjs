const fs = require('fs'),
  { chromium } = require('playwright'),
  assert = require('assert')
;(async () => {
  let browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 650 } }),
      errors = []
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    await page.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.frame = f)
    })
    await page.context().setOffline(true)
    await page.goto('file://' + process.cwd() + '/Macondo.html')
    const move = async (key, n) => {
      if (key) await page.keyboard.down(key)
      await page.evaluate((n) => {
        let proto = WebGL2RenderingContext.prototype,
          orig = {}
        for (let name of [
          'drawElements',
          'drawArrays',
          'drawElementsInstanced',
          'drawArraysInstanced',
          'clear',
        ]) {
          orig[name] = proto[name]
          proto[name] = () => {}
        }
        for (let i = 1; i < n; i++) frame((window.time = (window.time || performance.now()) + 50))
        Object.assign(proto, orig)
        frame((window.time = (window.time || performance.now()) + 50))
      }, n)
      if (key) await page.keyboard.up(key)
    }
    async function listen(name) {
      let label = await page.locator('#action').innerText()
      console.log(label)
      if (!label.includes(name)) {
        await page.keyboard.press('m')
        await page.screenshot({ path: '/tmp/atlas.png' })
      }
      assert(label.includes(name) && (await page.locator('#action').isVisible()), name)
      await page.keyboard.press('e')
      await move('', 1)
    }
    const click = (selector) =>
      page
        .locator(selector)
        .first()
        .evaluate((b) => b.click())
    const key = (k) => page.keyboard.press(k)
    const snap = (name) => page.screenshot({ path: '/tmp/' + name + '.png' })
    await move('', 1)
    await snap('menu')
    await click('#practice')
    await key('e')
    await move('', 11)
    await key('Escape')
    const before = await page.locator('#target').textContent()
    await move('', 40)
    assert.equal(await page.locator('#target').textContent(), before)
    await key('Escape')
    await move('', 675)
    assert((await page.locator('#story').innerText()).includes('Faltaron luces'))
    await page.getByText('Probar en fácil', { exact: true }).evaluate((b) => b.click())
    await move('', 680)
    assert((await page.locator('#story').innerText()).includes('superado'))
    await page
      .getByText('Salir', { exact: true })
      .last()
      .evaluate((b) => b.click())
    assert.equal(await page.evaluate(() => localStorage['macondo-campana-2']), undefined)
    console.log('Pausa, derrota, reintento y práctica comprobados')
    await page.setViewportSize({ width: 390, height: 844 })
    await move('', 1)
    await snap('mobilemenu')
    await click('#start')
    await move('', 1)
    await snap('mobilegame')
    await move('w', 69)
    await move('a', 50)
    await move('s', 12)
    await listen('lavanderas')
    await snap('mobiletrial')
    await key('Escape')
    await key('m')
    await snap('mobilemap')
    await key('Escape')
    await key('Escape')
    await page.getByText('Volver al puente', { exact: true }).evaluate((b) => b.click())
    await move('w', 64)
    await move('a', 33)
    await listen('Entrar')
    await snap('mobileroom')
    assert.deepEqual(errors, [])
    console.log('OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
