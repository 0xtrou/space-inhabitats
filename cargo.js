import { cargoThermal } from './cargo-thermal.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as C from 'cannon-es'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ground, terrainShape, halfExtent } from './environment.js'

export function createCargo(
  { scene, obstacles, domes, plating = null, shipping },
  camera,
) {
  const world = new C.World({
    gravity: new C.Vec3(0, -1.62, 0),
    allowSleep: true,
  })
  world.broadphase = new C.SAPBroadphase(world)
  world.defaultContactMaterial.friction = 0.54
  world.defaultContactMaterial.restitution = 0.24
  function body(x, y, z, w, h, d, mass = 0) {
    const item = new C.Body({
      mass,
      collisionFilterGroup: mass ? 2 : 1,
      shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)),
      position: new C.Vec3(x, y, z),
    })
    world.addBody(item)
    return item
  }
  const floor = new C.Body({
    shape: terrainShape,
    position: new C.Vec3(-halfExtent, 0, halfExtent),
  })
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(floor)
  body(0, 0.11, 24, 4, 0.22, 50)
  body(0, 0.11, 0, 66, 0.22, 4)
  for (const { x, z, r } of domes) {
    world.addBody(
      new C.Body({
        shape: new C.Cylinder(r, r, 0.2, 48),
        position: new C.Vec3(x, 0.1, z),
      }),
    )
  }
  for (const b of obstacles) {
    const collider = body(
      b.x,
      (b.height + b.bottom) / 2,
      b.z,
      2 * b.w - 0.64,
      b.height - b.bottom,
      2 * b.d - 0.64,
    )
    if (b.yaw) collider.quaternion.setFromEuler(0, b.yaw, 0)
  }
  const cargo = new T.Group()
  const casing = new T.MeshStandardMaterial({
    color: 0xce6726,
    map: plating,
    bumpMap: plating,
    bumpScale: 0.012,
    metalness: 0.36,
    roughness: 0.58,
  })
  const rubber = new T.MeshStandardMaterial({ color: 0x20262c })
  const lock = new T.MeshStandardMaterial({
    color: 0x939894,
    metalness: 0.72,
    roughness: 0.38,
  })
  const led = new T.MeshBasicMaterial({ color: 0x95ffff })
  const panels = new Map()
  function panel(x, y, z, w, h, d, mat) {
    if (!panels.has(mat)) panels.set(mat, [])
    panels
      .get(mat)
      .push(new RoundedBoxGeometry(w, h, d, 1, 0.025).translate(x, y, z))
  }
  panel(0, 0, 0, 0.79, 0.72, 0.75, casing)
  for (const side of [-1, 1]) {
    panel(side * 0.29, 0, 0, 0.085, 0.78, 0.8, rubber)
    panel(0, 0.266, side * 0.374, 0.78, 0.016, 0.018, rubber)
    panel(0, 0.36, side * 0.196, 0.34, 0.015, 0.038, rubber)
    for (const x of [-0.29, 0.29]) {
      panel(x, 0.15, side * 0.4, 0.095, 0.156, 0.023, lock)
      panel(x, 0.164, side * 0.414, 0.059, 0.08, 0.015, rubber)
    }
    panel(0, 0.04, side * 0.38, 0.36, 0.2, 0.025, rubber)
    panel(0, 0.07, side * 0.4, 0.2, 0.04, 0.02, led)
    for (let i = -2; i <= 2; i++)
      panel(side * 0.4, 0, i * 0.1, 0.025, 0.44, 0.045, rubber)
  }
  for (const [material, parts] of panels) {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.castShadow = mesh.receiveShadow = true
    cargo.add(mesh)
  }
  if (shipping) {
    const label = new T.Mesh(new T.PlaneGeometry(0.42, 0.063), shipping)
    label.position.set(0, 0.361, 0.081)
    label.rotation.x = -Math.PI / 2
    cargo.add(label)
  }
  const starts = [
    [1.1, 36.8],
    [1, 35.6],
    [-1.4, 17],
    [-3, 2],
    [29, 1],
    [-29, -1],
  ]
  const cases = starts.map(([x, z]) => {
    const mesh = cargo.clone()
    scene.add(mesh)
    return { mesh, box: body(x, 0.56, z, 0.81, 0.78, 0.8, 5), x, z }
  })
  let thermal
  let held, nearby
  const forward = new T.Vector3()
  const target = new T.Vector3()
  const player = camera.position
  function release(force) {
    if (!held) return
    camera.getWorldDirection(forward)
    held.allowSleep = true
    held.wakeUp()
    held.velocity.set(
      forward.x * force,
      forward.y * force + force * 0.24,
      forward.z * force,
    )
    held.angularVelocity.set(force * 0.25, 0, force * 0.17)
    held = null
  }
  function interact() {
    if (held) release(6)
    else if (nearby) {
      held = nearby
      held.allowSleep = false
      held.wakeUp()
    }
  }
  const ray = new C.RaycastResult()
  let splash
  // Apply buoyancy on each physics step, independent of display refresh rate.
  world.addEventListener('preStep', () => {
    for (const { box } of cases) {
      const p = box.position
      const wet =
        box !== held && Math.hypot(p.x, p.z + 7.7) < 4.45 && p.y < 0.89
      if (wet) {
        if (!box.wet) {
          splash = { x: p.x, z: p.z }
          box.velocity.scale(0.36, box.velocity)
        }
        box.angularVelocity.scale(Math.exp(-world.dt * 4), box.angularVelocity)
        box.force.y += box.mass * ((0.89 - p.y) * 11 - box.velocity.y * 5.6)
        const drag = Math.exp(-world.dt * 1.6)
        box.velocity.x *= drag
        box.velocity.z *= drag
      }
      box.wet = wet
    }
  })
  const from = new C.Vec3()
  const lastTarget = new T.Vector3()
  const step = 1 / 60
  let remainder = 0
  function update(dt, flight) {
    from.copy(player)
    splash = undefined
    nearby = null
    let best = 3.5
    camera.getWorldDirection(forward)
    target.copy(player).addScaledVector(forward, 1.8)
    target.y = Math.max(ground(target.x, target.z) + 0.65, target.y - 0.52)
    for (const { box, x, z } of cases) {
      const p = box.position
      if (
        p.y < ground(p.x, p.z) - 4 ||
        Math.max(Math.abs(p.x), Math.abs(p.z)) > 213
      ) {
        if (held === box) release(0)
        p.set(x, 1, z)
        box.previousPosition.copy(p)
        box.velocity.setZero()
        box.angularVelocity.setZero()
        box.wakeUp()
      }
      const dx = p.x - player.x,
        dz = p.z - player.z
      const distance = Math.hypot(dx, dz)
      if (box === held) {
        if (flight || distance > 4) {
          release(0)
          continue
        }
        continue
      }
      if (flight || Math.abs(p.y - player.y) > 2.2) continue
      if (
        distance < best &&
        dx * forward.x + dz * forward.z > 0.55 * distance &&
        !world.raycastAny(from, p, { collisionFilterMask: 1 }, ray)
      ) {
        nearby = box
        best = distance
      }
      if (distance < 0.84 && distance > 0.001) {
        box.wakeUp()
        box.velocity.x = (dx / distance) * 3
        box.velocity.z = (dz / distance) * 3
      }
    }
    // Sample the hand at each physics tick, even when a frame spans several ticks.
    remainder += dt
    while (remainder >= step) {
      remainder -= step
      if (held) {
        const t = 1 - remainder / dt
        for (const axis of ['x', 'y', 'z']) {
          const hand = T.MathUtils.lerp(lastTarget[axis], target[axis], t)
          held.velocity[axis] = T.MathUtils.clamp(
            (hand - held.position[axis]) * 16,
            -14,
            14,
          )
        }
        held.angularVelocity.scale(0.8, held.angularVelocity)
      }
      world.step(step)
      thermal?.afterStep(world.contacts)
    }
    lastTarget.copy(target)
    const alpha = remainder / step
    for (const { mesh, box } of cases) {
      mesh.position.lerpVectors(box.previousPosition, box.position, alpha)
      box.previousQuaternion.slerp(box.quaternion, alpha, box.interpolatedQuaternion)
      mesh.quaternion.copy(box.interpolatedQuaternion)
    }
    const message = held
      ? 'E   Throw     ·     G   Drop'
      : nearby
        ? 'E   Lift cargo'
        : ''
    return { message, splash }
  }
  return { interact, release, update,
    enableHeat(sdk) { thermal ??= cargoThermal(sdk, cases) },
    temperatures() { return thermal?.read() },
    dispose() { thermal?.dispose(); thermal = undefined },
  }
}
