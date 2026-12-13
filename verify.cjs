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
    async function base() {
      if (await page.locator('#panel').isVisible()) await key('Escape')
      await key('Escape')
      await page.getByText('Volver al puente', { exact: true }).evaluate((b) => b.click())
      await move('', 1)
    }
    async function solve(i) {
      await move('', 1)
      assert(await page.isVisible('#trial canvas.cameo'), 'Retrato del encuentro ' + i)
      await snap('prueba' + i)
      const tile = (i) => click('.board button:nth-of-type(' + (i + 1) + ')')
      if (i === 1) {
        // Inspeccionar primero las sábanas y después agruparlas.
        let byFace = {}
        for (let j = 0; j < 6; j++) {
          await tile(j)
          let face = await page.locator('.board button').nth(j).getAttribute('aria-label')
          ;(byFace[face] ??= []).push(j)
        }
        for (let [a, b] of Object.values(byFace)) {
          if (await page.isVisible('#story')) break
          if (
            await page
              .locator('.board button')
              .nth(a)
              .evaluate((x) => x.className === 'lit')
          )
            continue
          await tile(a)
          await tile(b)
        }
      }
      if (i === 2 || !i)
        for (let j = 0; j < 18 && (await page.isVisible('#trial')); j++) await click('.tools button')
      if (i === 3) {
        for (let j = 0; j < 160 && (await page.isVisible('#trial')); j++) {
          const good = await page.evaluate(
            () =>
              Math.abs(
                parseFloat(document.querySelector('.rail i').style.left) -
                  parseFloat(document.querySelector('.rail b').style.left),
              ) < 9,
          )
          if (good) await key('Space')
          await page.evaluate(() => frame((window.time += 50)))
        }
      }
      if (i === 4) for (let j of [0, 0, 1, 1, 1, 3]) await tile(j)
      if (i === 5) {
        await move('', 90)
        for (let k of '241') await key(k)
        await move('', 125)
        for (let k of '24132') await key(k)
      }
      assert(await page.isVisible('#story'), 'Prueba ' + i + ' inconclusa')
      if (i !== 0) {
        await key('e')
        await move('', 1)
      }
    }
    async function canoe(i) {
      const xs = [
        [0, 2, 4, 1, -3, -4, 0, 3],
        [1, -3, 2, 4, -2, 1, 4, -3],
        [-2, 3, -3, 2, -4, 3, 0, -4],
      ][i]
      await move('', 8)
      await snap('tramo' + i)
      // Remar entre los centros de los arcos, compensando el arrastre.
      await page.evaluate(
        ({ i, xs }) => {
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
          let d = 0,
            x = 0,
            v = 0,
            k = 0
          for (let j = 0; j < 790; j++) {
            if (!document.querySelector('#panel').hidden) break
            if (d > 21 + k * 28) k++
            let target = xs[k] ?? 0
            if (k > 0 && k < 8 && d < 10 + k * 28) target = 4 * Math.round((xs[k] + xs[k - 1]) / 8)
            let dir = j < 8 ? 0 : Math.abs(target - x) < 0.22 ? 0 : Math.sign(target - x)
            for (let code of ['a', 'd'])
              dispatchEvent(
                new KeyboardEvent(
                  (dir === -1 && code === 'a') || (dir === 1 && code === 'd') ? 'keydown' : 'keyup',
                  { key: code },
                ),
              )
            if (j >= 8) frame((window.time += 50))
            d += 0.05 * (7.7 + i * 1.35)
            v += (dir * 8.7 + i * 1.14 * Math.sin(d * 0.157) - v) * (1 - Math.exp(-0.4))
            x += v * 0.05
          }
          for (let code of ['a', 'd']) dispatchEvent(new KeyboardEvent('keyup', { key: code }))
          Object.assign(proto, orig)
          frame((window.time += 50))
        },
        { i, xs },
      )
      let msg = await page.locator('#story').innerText()
      console.log(msg)
      assert(msg.includes('superado') || msg.includes('orilla de los nombres'))
    }
    await move('', 1)
    await snap('cover')
    await click('#start')
    await move('', 1)
    await page.evaluate(() => (document.querySelector('#text').hidden = true))
    await snap('maco')
    await key('j')
    await snap('diario')
    await key('Escape')
    await move('w', 69)
    await move('a', 50)
    await move('s', 12)
    await listen('lavanderas')
    await solve(1)
    await move('w', 12)
    await move('d', 100)
    await move('w', 15)
    await listen('begonias')
    await solve(2)
    await move('s', 15)
    await move('a', 100)
    await move('w', 70)
    await listen('platería')
    await solve(3)
    await move('s', 20)
    await move('d', 50)
    await move('w', 98)
    await listen('hielo')
    await solve(5)
    await move('s', 48)
    await move('d', 73)
    await listen('tendedero')
    await solve(4)
    await move('', 1)
    await page.reload()
    await click('#start')
    await move('', 1)
    assert.equal(await page.locator('#task').textContent(), 'Resuelve un encanto en una casa')
    await key('m')
    assert(await page.locator('#atlas').isVisible())
    await snap('atlas')
    async function trip(route, label, file) {
      await base()
      for (let [k, n] of route) await move(k, n)
      await snap(file)
      await listen(label)
    }
    await trip([['s', 114]], 'mercado', 'market')
    await trip(
      [
        ['w', 109],
        ['a', 110],
        ['w', 10],
        ['a', 104],
      ],
      'alfareros',
      'kiln',
    )
    await trip(
      [
        ['w', 69],
        ['d', 7],
        ['w', 145],
        ['d', 5],
        ['w', 16],
        ['a', 12],
        ['w', 116],
      ],
      'campanario',
      'bell',
    )
    for (let side of ['a', 'd']) {
      await base()
      await move('w', 64)
      await move(side, 215)
      await move('s', 92)
      await page.keyboard.press('m')
      const point = await page.evaluate(() => {
        const ctx = document.querySelector('#atlas').getContext('2d'),
          { width, height } = ctx.canvas,
          data = ctx.getImageData(0, 0, width, height).data
        for (let i = 0; i < data.length; i += 4)
          if (data[i] === 17 && data[i + 1] === 29 && data[i + 2] === 41)
            return [
              ((((i / 4) % width) / width - 0.5) * 600) / 4.38,
              ((Math.floor(i / (4 * width)) / height - 0.5) * 550) / 4.38,
            ]
      })
      console.log('Cruce', side, point)
      assert(point && Math.abs(point[0] - (side === 'a' ? -43 : 43)) < 1.5 && point[1] > 25.6)
    }
    await base()
    await move('w', 64)
    await move('a', 33)
    await listen('Entrar')
    await move('a', 15)
    await move('w', 13)
    await listen('Llamar')
    await move('d', 30)
    await move('w', 4)
    await listen('Abrir')
    await key('Escape')
    await trip(
      [
        ['w', 109],
        ['d', 215],
        ['s', 57],
      ],
      'Embarcar',
      'dock',
    )
    assert.equal(await page.evaluate(() => JSON.parse(localStorage['macondo-visits']).length), 4)
    await key('e')
    for (let i = 0; i < 3; i++) {
      await canoe(i)
      if (i === 0) {
        await page.reload()
        await click('#start')
        await move('', 1)
        await listen('Embarcar')
        assert((await page.locator('#story').innerText()).includes('vuelta del olvido'))
      }
      await key('e')
    }
    await base()
    await move('w', 107)
    await listen('Abrir el cauce')
    await key('e')
    await move('', 8)
    await snap('patio')
    for (let k of 'w aa www aa dd e www sss dd e dd e dd aa e www aa w'.replaceAll(' ', '')) {
      await key(k)
      await move('', 3)
    }
    assert(await page.isVisible('#story'), 'No llegó a la puerta')
    await key('e')
    await snap('fin')
    assert((await page.locator('#story').innerText()).includes('lluvia de los nombres'))
    await key('e')
    await move('', 1)
    await key('e')
    await page.getByText('Soltar el río', { exact: true }).evaluate((b) => b.click())
    assert((await page.locator('#story').innerText()).includes('sin apellidos'))
    await key('e')
    await move('', 1)
    await base()
    await move('w', 64)
    await move('d', 33)
    await listen('Entrar')
    await move('w', 22)
    await listen('grave')
    await move('d', 15)
    await move('s', 5)
    await listen('media')
    await move('a', 30)
    await listen('aguda')
    await key('Escape')
    await base()
    await move('w', 64)
    await move('d', 115)
    await listen('Entrar')
    await move('w', 22)
    await listen('lluvia')
    await move('d', 15)
    await move('s', 5)
    await listen('Regar')
    await move('a', 30)
    await listen('Regar')
    await key('Escape')
    await base()
    await move('w', 107)
    await listen('Abrir el cauce')
    await page.getByText('Sembrar las voces', { exact: true }).evaluate((b) => b.click())
    assert((await page.locator('#story').innerText()).includes('archivo de las semillas'))
    console.log('Los tres finales comprobados')
    await page.reload()
    await click('#start')
    await move('', 1)
    assert.equal(await page.locator('#chapter').textContent(), 'Epílogo')
    await key('Escape')
    await page.getByText('Nueva partida', { exact: true }).evaluate((b) => b.click())
    await page.getByText('Borrar y empezar', { exact: true }).evaluate((b) => b.click())
    await move('', 2)
    assert.equal(await page.locator('#count').textContent(), '0 / 5')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage['macondo-campana-2']).stage), 0)
    assert.deepEqual(errors, [])
    console.log('OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
