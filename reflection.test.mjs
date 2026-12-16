import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { createServer } from 'vite'

test('the gallery reflects trains and the pool responds to wind, taps and cargo', async (t) => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  await server.listen()
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || chromium.executablePath(),
    args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.testScene={camera,renderer,habitat,composer,reflect}',
    })
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.testScene?.habitat.scene.environment)
  assert.equal(await page.locator('small').textContent(), 'Moon Base')
  await page.waitForSelector('#loading', { state: 'detached' })
  const result = await page.evaluate(() => {
    const { camera, renderer, habitat, composer, reflect } = window.testScene
    renderer.setAnimationLoop(null)
    const scans = habitat.scene.children
      .filter((mesh) =>
        /^(Moon rock |fern_02|calathea_orbifolia_01)/.test(mesh.name),
      )
      .map((mesh) => ({
        name: mesh.name,
        count: mesh.count,
        textured: !!mesh.material.normalMap?.image,
      }))
    const train = habitat.scene.getObjectByName('Selene Express')
    const a = Math.PI / 8
    camera.rotation.set(0.185, a, 0, 'YXZ')
    camera.position.set(Math.sin(a) * 19.4, 1.98, Math.cos(a) * 19.4)
    habitat.update(camera, 0)
    const gl = renderer.getContext()
    // Keep lighting, time and camera fixed. Only the train beyond the viewer moves.
    function draw(angle) {
      train.rotation.y = angle
      for (let i = 0; i < 3; i++) reflect(camera)
      composer.render(1 / 60)
      const rgba = new Uint8Array(256 * 80 * 4)
      gl.readPixels(352, 230, 256, 80, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
      return rgba
    }
    draw(0)
    const empty = draw(a - 1),
      passing = draw(a - 0.184),
      clear = draw(a - 1)
    const changes = (frame, baseline = empty) =>
      frame.reduce((n, v, i) => n + Number(Math.abs(baseline[i] - v) > 20), 0)
    const { pool } = habitat
    const { windHeight, eye } = pool.material.uniforms
    camera.position.set(0, 1.95, -2)
    camera.rotation.set(-0.4, 0, 0)
    habitat.update(camera, 1)
    draw(0)
    const initial = windHeight.value.image.data.slice()
    habitat.update(camera, 1.6)
    const usual = draw(0)
    const moving = windHeight.value.image.data.some((v, i) => v !== initial[i])
    // Compare the same instant with and without an earlier cargo impact.
    habitat.update(camera, 1, { x: 0, z: -5.45 })
    habitat.update(camera, 1.6)
    const disturbed = changes(draw(0), usual)
    return {
      scans,
      moving,
      disturbed,
      waterEye: eye.value.toArray(),
      appears: changes(passing),
      clears: changes(clear),
      error: gl.getError(),
    }
  })
  await page.mouse.click(480, 270)
  const hits = await page.evaluate(() =>
    window.testScene.habitat.pool.material.uniforms.impacts.value
      .filter((hit) => hit.w > 0)
      .map((hit) => hit.toArray()),
  )
  assert.equal(hits.length, 2)
  assert.ok(Math.abs(hits[1][0]) < 0.01 && Math.abs(hits[1][1] + 5.45) < 0.03)
  assert.ok(hits[1][3] < hits[0][3])
  assert.ok(result.moving)
  assert.ok(result.disturbed > 100)
  assert.deepEqual(errors, [])
  assert.equal(result.error, 0)
  for (const [prefix, variants] of [
    ['Moon rock ', 3],
    ['fern_02', 4],
    ['calathea_orbifolia_01', 5],
  ]) {
    const group = result.scans.filter((m) => m.name.startsWith(prefix))
    assert.equal(group.length, variants)
    assert.ok(group.every((m) => m.count > 0 && m.textured))
  }
  assert.deepEqual(result.waterEye, [0, 1.95, -2])
  assert.ok(result.appears > 100)
  assert.ok(result.clears < result.appears * 0.05)
})
