import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { initialize } from './public/physz/runtime.js'
import { createCargo } from './cargo.js'
import { cargoThermal } from './cargo-thermal.js'

const sdk = await initialize()
test('one tick delayed contact and no transfer after separation', () => {
  const box = { mass: 5 }
  const heat = cargoThermal(sdk, [{box}])
  const contact = {bi:box,bj:{mass:0},enabled:true}
  heat.afterStep([contact,contact])
  assert.equal(heat.read().temperaturesK[0],350)
  heat.afterStep([])
  const held = heat.read().temperaturesK[0]
  assert.ok(held < 350)
  heat.afterStep([])
  assert.equal(heat.read().temperaturesK[0],held)
  heat.dispose()
})
test('actual Cannon contacts cool supported cases at the host clock rate', () => {
  const camera = new PerspectiveCamera()
  camera.position.set(-3,1.95,4)
  const cargo = createCargo({scene:new Scene(),domes:[{x:0,z:0,r:14}],obstacles:[]},camera)
  cargo.enableHeat(sdk)
  for(let i=0;i<120;i++)cargo.update(1/60,false)
  const {tick,temperaturesK}=cargo.temperatures()
  assert.equal(tick,120)
  assert.ok(temperaturesK[6]<350)
  cargo.dispose()
})
