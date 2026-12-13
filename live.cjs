const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 260))
    })
    await page.context().setOffline(true)
    await page.goto('file://' + process.cwd() + '/Macondo.html')
    await page.waitForTimeout(1250)
    await page.screenshot({ path: '/tmp/phone.png' })
    await page.tap('#practice')
    await page.tap('#story .primary')
    await page.waitForTimeout(1150)
    await page.screenshot({ path: '/tmp/phoneboat.png' })
    await page.tap('#helpBtn')
    await page.getByText('Portada', { exact: true }).tap()
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(950)
    await page.screenshot({ path: '/tmp/portada-hd.png' })
    await page.click('#start')
    await page.waitForTimeout(1300)
    await page.keyboard.down('w')
    await page.waitForTimeout(1400)
    await page.keyboard.up('w')
    console.log(await page.locator('#target').textContent())
    await page.click('#mapBtn')
    assert(await page.isVisible('#atlas'))
    await page.keyboard.press('Escape')
    await page.keyboard.press('j')
    assert(await page.isVisible('#journal'))
    assert.deepEqual(errors, [])
    console.log('Vista móvil y escritorio OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
