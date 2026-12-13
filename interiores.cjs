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
    page.on('pageerror', (e) => errors.push(e.message))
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
    async function enter(dir, steps, name) {
      await page.reload()
      await page.locator('#start').evaluate((b) => b.click())
      await page.keyboard.press('Escape')
      await page.getByText('Volver al puente', { exact: true }).evaluate((b) => b.click())
      await move('w', 64)
      await move(dir, steps)
      await listen('Entrar')
      await page.screenshot({ path: '/tmp/' + name + '.png' })
    }
    async function back() {
      assert.equal(await page.locator('#task').textContent(), 'Vuelve al patio')
      await page.keyboard.press('Escape')
      await move('', 1)
      assert((await page.locator('#action').innerText()).includes('Entrar'))
    }
    await enter('a', 33, 'rio')
    await move('a', 15)
    await move('w', 13)
    await listen('Llamar')
    await move('d', 30)
    await move('w', 4)
    await listen('Abrir')
    await back()
    await enter('d', 33, 'horas')
    await move('w', 22)
    await listen('grave')
    await move('d', 15)
    await move('s', 5)
    await listen('media')
    await move('a', 30)
    await listen('aguda')
    await back()
    await enter('d', 115, 'primavera')
    await move('w', 22)
    await listen('lluvia')
    await move('d', 15)
    await move('s', 5)
    await listen('Regar')
    await move('a', 30)
    await listen('Regar')
    await page.screenshot({ path: '/tmp/flores.png' })
    await back()
    await page.reload()
    await move('', 1)
    assert.equal(await page.evaluate(() => JSON.parse(localStorage['macondo-magic']).length), 3)
    assert.deepEqual(errors, [])
    console.log('OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
