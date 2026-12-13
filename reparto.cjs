const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/opt/homebrew/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
  })
  try {
    const page = await b.newPage({ viewport: { width: 1080, height: 750 } })
    const errors = []
    page.on('pageerror', (e) => {
      console.log(e)
      errors.push(e.message)
    })
    await page.context().setOffline(true)
    await page.goto('file://' + process.cwd() + '/Macondo.html')
    await page.click('#rostros')
    assert(await page.isVisible('#reparto'))
    await page.click('#cerrarReparto')
    assert(await page.isVisible('#cover'))
    await page.click('#start')
    await page.keyboard.press('j')
    await page.getByText('Ver habitantes en 3D').click({ timeout: 4500 })
    const names = [
      'El viajero',
      'Elena',
      'Inés',
      'Saúl',
      'Tomasa',
      'Jacinta',
      'El remero',
      'La alfarera',
    ]
    assert.equal(await page.locator('#detalle').innerText(), 'Cuerpo entero')
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(170)
      assert.equal(await page.locator('#reparto h2').textContent(), names[i])
      await page.screenshot({ path: '/tmp/reparto' + i + '.png' })
      await page.click('#siguiente')
    }
    await page.click('#detalle')
    await page.screenshot({ path: '/tmp/retrato.png' })
    await page.click('#detalle')
    await page.keyboard.press('ArrowRight')
    await page.mouse.move(740, 391)
    await page.mouse.down()
    await page.mouse.move(808, 391, { steps: 6 })
    await page.mouse.up()
    await page.waitForTimeout(160)
    await page.screenshot({ path: '/tmp/perfil.png' })
    await page.click('#siguiente')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(270)
    await page.screenshot({ path: '/tmp/rostro-movil.png' })
    await page.keyboard.press('Escape')
    assert(await page.isVisible('#journal'))
    assert.deepEqual(errors, [])
    console.log('Ocho primeros planos, cuerpo entero, giro y vista móvil OK')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
