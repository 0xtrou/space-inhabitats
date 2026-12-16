import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { createCargo } from './cargo.js'
import { ground } from './environment.js'

function setup(x, z, obstacles = []) {
  const camera = new PerspectiveCamera()
  camera.position.set(x, 1.95, z)
  const scene = new Scene()
  const cargo = createCargo(
    { scene, domes: [{ x: 0, z: 0, r: 14 }], obstacles },
    camera,
  )
  assert.match(cargo.update(1 / 60, false).message, /Lift/)
  cargo.interact()
  return { cargo, camera, scene }
}

test('a rotated glass wall blocks pickup only across the pane', () => {
  const wall = {
    x: -2.3,
    z: 3,
    w: 1.32,
    d: 0.42,
    bottom: 0,
    height: 4,
    yaw: Math.PI / 2,
  }
  const { cargo } = setup(-3, 4, [wall])
  assert.match(cargo.update(1 / 60, false).message, /Throw/)
  const camera = new PerspectiveCamera()
  camera.position.set(-3, 1.95, 4)
  const blocked = createCargo(
    { scene: new Scene(), domes: [], obstacles: [{ ...wall, yaw: 0 }] },
    camera,
  )
  assert.equal(blocked.update(1 / 60, false).message, '')
})

test('carried box lands on lunar terrain outside the settlement', () => {
  const { cargo, camera, scene } = setup(1.1, 39)
  for (let i = 0; i < 900; i++) {
    camera.position.z += 0.07
    camera.position.y = ground(camera.position.x, camera.position.z) + 1.95
    cargo.update(1 / 60, false)
  }
  cargo.release(0)
  for (let i = 0; i < 240; i++) cargo.update(1 / 60, false)
  const box = scene.children[0].position
  assert.ok(box.z > 95)
  // A tumbling cube can rest on a face, edge or corner.
  const clearance = box.y - ground(box.x, box.z)
  assert.ok(clearance >= 0.37 && clearance < 0.75)
})

for (const fps of [30, 120]) {
  test('cargo splashes and floats at ' + fps + ' FPS', () => {
    const { cargo, camera, scene } = setup(-3, 4)
    camera.rotation.x = -0.16
    for (let i = 0; i < fps * 2; i++) {
      camera.position.x = Math.min(0, camera.position.x + 3 / fps)
      camera.position.z = Math.max(0, camera.position.z - 4 / fps)
      cargo.update(1 / fps, false)
    }
    cargo.interact()
    let wet = false
    for (let i = 0; i < fps * 6; i++) {
      if (cargo.update(1 / fps, false).splash) wet = true
    }
    assert.ok(wet)
    const box = scene.children[3].position
    assert.ok(Math.abs(box.y - 0.74) < 0.06)
  })
}

test('held cargo follows a sprint and turn between physics steps', () => {
  const { cargo, camera, scene } = setup(-3, 4)
  const box = scene.children[3]
  let previous, jitter = 0
  for (let i = 0; i < 240; i++) {
    camera.position.x += 8 / 120
    camera.rotation.y = i / 240
    assert.match(cargo.update(1 / 120, false).message, /Throw/)
    assert.ok(Math.abs(box.quaternion.length() - 1) < 0.001)
    const offset = box.position.x - camera.position.x
    if (i > 120) jitter = Math.max(jitter, Math.abs(offset - previous))
    previous = offset
  }
  assert.ok(jitter < 0.012, 'largest relative step in metres ' + jitter)
})
