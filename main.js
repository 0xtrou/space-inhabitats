import { createCargo } from './cargo.js'
import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createHabitat } from './habitat.js'
import { reflections } from './reflections.js'
import { ground } from './environment.js'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './style.css'

const $ = (selector) => document.querySelector(selector)
document
  .querySelectorAll('button svg')
  .forEach((icon) => icon.setAttribute('viewBox', '0 0 24 24'))
const loading = $('#loading')
const canvas = document.createElement('canvas')
canvas.setAttribute(
  'aria-label',
  'Moon Base in 3D. Select Controls to learn how to move.',
)
const context = canvas.getContext('webgl2', {
  powerPreference: 'high-performance',
})
if (!context) {
  loading.querySelector('span').textContent =
    'Moon Base needs WebGL 2. Enable hardware acceleration and reload.'
  throw new Error(loading.querySelector('span').textContent)
}
const renderer = new T.WebGLRenderer({ canvas, context })
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.98
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
$('main').append(canvas)
const defaultFov = 60
const camera = new T.PerspectiveCamera(defaultFov, 1, 0.06, 1300)
let targetFov = defaultFov
camera.rotation.order = 'YXZ'
const habitat = createHabitat()
const composer = new EffectComposer(renderer)
composer.readBuffer.samples = 4
composer.addPass(new RenderPass(habitat.scene, camera))
composer.readBuffer.depthTexture = new T.DepthTexture(1, 1)
const occlusion = new GTAOPass(
  habitat.scene,
  camera,
  1,
  1,
  { depthTexture: composer.readBuffer.depthTexture },
  { radius: 0.69, thickness: 0.35, samples: 12, distanceFallOff: 0.8 },
  { radius: 5, samples: 8 },
)
occlusion.blendIntensity = 0.83
composer.addPass(occlusion)
composer.addPass(new UnrealBloomPass(new T.Vector2(1, 1), 0.064, 0.38, 1.42))
// Keep a narrow subject in focus even when the centre looks through a gap.
const film = new OutputPass()
film.uniforms.size = { value: new T.Vector2() }
film.uniforms.depth = { value: composer.readBuffer.depthTexture }
film.uniforms.inverseRange = { value: 1 / camera.near - 1 / camera.far }
film.material.fragmentShader = film.material.fragmentShader
  .replace(
    'uniform sampler2D tDiffuse;',
    `
    uniform sampler2D tDiffuse;
    uniform highp sampler2D depth;
    uniform vec2 size;
    uniform float inverseRange;`,
  )
  .replace(
    '// tone mapping',
    `

    float subject=texture2D(depth,vec2(.5)).r;
    for(int i=-1;i<=1;i++){
      vec2 offset=vec2(float(i)*.108,.145);
      subject=min(subject,texture2D(depth,vec2(.5)+offset).r);
      subject=min(subject,texture2D(depth,vec2(.5)-offset).r);
    }
    float here=texture2D(depth,vUv).r;
    float coc=min(5.,max(0.,abs(here-subject)*inverseRange-.13)*4.6)*size.y/1080.;
    if(coc>.55){
      vec3 sum=gl_FragColor.rgb;
      float weight=1.;
      vec2 sampleDir=vec2(1.,0.);
      for(int i=0;i<12;i++){
        sampleDir=mat2(-.7374,.6755,-.6755,-.7374)*sampleDir;
        vec2 coord=vUv+sampleDir*coc*sqrt((float(i)+.5)/12.)/size;
        float w=smoothstep(-.018,0.,texture2D(depth,coord).r-here);
        sum+=w*texture2D(tDiffuse,coord).rgb;
        weight+=w;
      }
      gl_FragColor.rgb=sum/weight;
    }
    vec3 spill=vec3(0.);
    for(int j=1;j<=4;j++){
      float i=float(j);
      vec2 tap=vec2(i*i*2.4/size.x,0.);
      spill+=(max(texture2D(tDiffuse,vUv+tap).rgb-1.6,0.)+
             max(texture2D(tDiffuse,vUv-tap).rgb-1.6,0.))/i;
    }
    gl_FragColor.rgb+=min(spill,vec3(6.))*.012*vec3(1.,.79,.62);
    vec2 offset=vUv-.5;
    gl_FragColor.rgb*=1.-.74*dot(offset,offset);
    float luma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(luma),.186);
    gl_FragColor.rgb*=mix(vec3(.93,.992,1.09),vec3(1.04,1.,.955),smoothstep(.024,1.1,luma));
  `,
  )
  .replace(
    'gl_FragColor = sRGBTransferOETF( gl_FragColor );',
    `
    gl_FragColor=sRGBTransferOETF(gl_FragColor);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb+=(grain-.5)*.019;
  `,
  )
composer.addPass(film)
const cargo = createCargo(habitat, camera)
if (new URLSearchParams(location.search).get('lab') === 'thermal') {
  const url = new URL('physz/runtime.js', document.baseURI).href
  const controller = new AbortController()
  const output = document.createElement('output')
  output.style.cssText = 'position:fixed;bottom:12px;left:12px;background:#101820dd;color:white;padding:8px;pointer-events:none'
  let timer
  window.addEventListener('pagehide', event => {
    if (event.persisted) return
    controller.abort()
    clearInterval(timer)
    cargo.dispose()
    output.remove()
  })
  import(/* @vite-ignore */ url).then(m => m.initialize(controller.signal)).then(sdk => {
    if (controller.signal.aborted) return
    cargo.enableHeat(sdk)
    document.body.append(output)
    timer = setInterval(() => {
      const values = cargo.temperatures().temperaturesK
      output.textContent = 'Cargo · K  ' + values.filter((_, i) => i % 2 === 0).map(v => v.toFixed(1)).join(' / ')
    }, 250)
  }).catch(error => { if (!controller.signal.aborted) console.error(error) })
}
const reflect = reflections(renderer, habitat)
const prompt = document.createElement('div')
prompt.id = 'action'
document.body.append(prompt)
const keys = new Set()
let audio, drag, flight, velocity, grounded
function resize() {
  const pixelRatio = Math.min(devicePixelRatio, 1.5, 2560 / innerWidth)
  renderer.setPixelRatio(pixelRatio)
  composer.setSize(
    Math.round(innerWidth * pixelRatio),
    Math.round(innerHeight * pixelRatio),
  )
  const aoScale = Math.min(pixelRatio, 1080 / innerWidth)
  occlusion.setSize(
    Math.round(innerWidth * aoScale),
    Math.round(innerHeight * aoScale),
  )
  renderer.setSize(innerWidth, innerHeight)
  renderer.getDrawingBufferSize(film.uniforms.size.value)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
onresize = resize
resize()
const pos = camera.position
const eyeHeight = 1.73
function overlaps(b, x, z) {
  const dx = x - b.x,
    dz = z - b.z
  return (
    Math.abs(dx * b.cos - dz * b.sin) < b.w &&
    Math.abs(dz * b.cos + dx * b.sin) < b.d
  )
}
function mode(enabled) {
  if (flight && !enabled) {
    const obstructed = (x, z) =>
      habitat.obstacles.some((b) => overlaps(b, x, z))
    for (let r = 0; obstructed(pos.x, pos.z) && r < 24; r += 0.5) {
      for (let i = 0; i < 16; i++) {
        const x = pos.x + Math.sin((i * Math.PI) / 8) * r
        const z = pos.z + Math.cos((i * Math.PI) / 8) * r
        if (!obstructed(x, z)) {
          pos.x = x
          pos.z = z
          break
        }
      }
    }
    pos.y = ground(pos.x, pos.z) + 1.95
    grounded = true
  }
  flight = enabled
  velocity = 0
  $('#hint').textContent = enabled
    ? 'WASD  Fly     ·     Space  Rise     ·     Q  Descend     ·     Shift  Boost'
    : 'WASD  Move     ·     Mouse  Look     ·     Space  Jump     ·     Shift  Run'
  $('#mode').textContent = enabled ? 'F · Walk' : 'F · Fly'
}
function reset() {
  targetFov = defaultFov
  pos.set(0, 1.95, 39)
  camera.rotation.set(0.121, 0, 0, 'YXZ')
  grounded = true
  mode(false)
}
reset()
$('#mode').onclick = () => mode(!flight)
$('#reset').onclick = reset
function help() {
  if (document.pointerLockElement) document.exitPointerLock()
  $('article').hidden = !$('article').hidden
  keys.clear()
}
$('#help').onclick = $('article button').onclick = help
function look(dx, dy) {
  camera.rotation.y -= dx * 0.003
  camera.rotation.x = T.MathUtils.clamp(
    camera.rotation.x - dy * 0.003,
    -1.54,
    1.54,
  )
}
function tapWater(x, y) {
  const { pool, domes } = habitat
  if (!pool.visible || pos.length() > domes[0].inner) return false
  const ray = new T.Raycaster()
  ray.setFromCamera({ x, y }, camera)
  const hit = ray.intersectObject(pool)[0]
  if (!hit || hit.point.distanceTo(pool.position) > 4.5) return false
  pool.ripple(hit.point.x, hit.point.z)
  return true
}
$('main').onpointerdown = (e) => {
  if (!$('article').hidden) {
    help()
    return
  }
  if (document.pointerLockElement) {
    if (e.button === 0) tapWater(0, 0)
    return
  }
  drag = { x: e.clientX, y: e.clientY }
  $('main').setPointerCapture(e.pointerId)
}
$('main').onpointermove = (e) => {
  if (!drag || document.pointerLockElement) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  look(dx, dy)
  drag = { x: e.clientX, y: e.clientY }
}
$('main').onlostpointercapture = () => (drag = null)
$('main').onwheel = (e) => {
  if ($('article').hidden)
    targetFov = T.MathUtils.clamp(
      targetFov + e.deltaY * (e.deltaMode ? 2 : 0.057),
      28,
      77,
    )
}
$('main').onpointerup = (e) => {
  if (
    e.button === 0 &&
    drag &&
    Math.hypot(e.clientX - startX, e.clientY - startY) < 4
  ) {
    const wet = tapWater(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    )
    if (!wet && e.pointerType === 'mouse')
      canvas.requestPointerLock?.()?.catch(() => {})
  }
  drag = null
}
let startX, startY
$('main').addEventListener('pointerdown', (e) => {
  startX = e.clientX
  startY = e.clientY
})
document.onmousemove = (e) => {
  if (document.pointerLockElement === canvas) look(e.movementX, e.movementY)
}
document.onpointerlockchange = () => {
  keys.clear()
  document.body.classList.toggle('locked', !!document.pointerLockElement)
}
onblur = () => keys.clear()
onkeyup = (e) => keys.delete(e.code)
onkeydown = (e) => {
  if (e.metaKey || e.altKey) return
  if (e.code === 'KeyH' && !$('article').hidden) return
  if (e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyH') document.body.classList.toggle('clean')
  if (e.code === 'Escape') {
    $('article').hidden = true
    document.body.classList.remove('clean')
  }
  if (!$('article').hidden) return
  keys.add(e.code)
  if (e.code === 'KeyE') cargo.interact()
  if (e.code === 'KeyG') cargo.release(0)
  if (e.code === 'KeyR') reset()
  if (e.code === 'KeyF') mode(!flight)
  if (e.code === 'Space' && !flight && grounded) {
    velocity = 2.75
    grounded = false
  }
}
const direction = new T.Vector3()
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b))
function move(dt) {
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
  const distance = dt * (flight ? (sprint ? 34 : 12) : sprint ? 8 : 3.7)
  direction.set(axis('KeyD', 'KeyA'), 0, axis('KeyS', 'KeyW'))
  if (flight) {
    direction.applyQuaternion(camera.quaternion)
    direction.y += axis('Space', 'KeyQ') - Number(keys.has('ControlLeft'))
  } else direction.applyAxisAngle(T.Object3D.DEFAULT_UP, camera.rotation.y)
  direction.normalize().multiplyScalar(distance)
  for (const axis of ['x', 'z']) {
    const before = pos[axis]
    pos[axis] = T.MathUtils.clamp(before + direction[axis], -210, 210)
    if (
      !flight &&
      habitat.obstacles.some(
        (b) =>
          overlaps(b, pos.x, pos.z) && pos.y < b.height + eyeHeight - 0.001,
      )
    ) {
      pos[axis] = before
    }
  }
  let floor = ground(pos.x, pos.z) + 1.95
  if (flight) {
    pos.y = T.MathUtils.clamp(pos.y + direction.y, floor, 180)
    grounded = false
  } else {
    // Once a jump clears the rim, the top supports the player until they step off.
    for (const b of habitat.obstacles) {
      if (overlaps(b, pos.x, pos.z))
        floor = Math.max(floor, b.height + eyeHeight)
    }
    velocity -= 1.62 * dt
    pos.y += velocity * dt
    if (pos.y > 3.1 && habitat.domes.some((dome) => dome.inLab(pos.x, pos.z))) {
      pos.y = 3.1
      velocity = Math.min(0, velocity)
    }
    grounded = pos.y <= floor
    if (grounded) {
      pos.y = floor
      velocity = 0
    }
  }
}
let last = 0
let shadowTime = -Infinity
renderer.shadowMap.autoUpdate = false
renderer.setAnimationLoop((ms) => {
  const delta = Math.min((ms - last) / 1000, 0.15)
  last = ms
  if (!habitat.scene.environment || document.hidden) return
  if (camera.fov !== targetFov) {
    camera.fov =
      Math.abs(camera.fov - targetFov) < 0.02
        ? targetFov
        : T.MathUtils.damp(camera.fov, targetFov, 11, delta)
    camera.updateProjectionMatrix()
  }
  for (let t = 0; t < delta; t += 0.016) move(Math.min(0.016, delta - t))
  const zone = habitat.zones.find(
    (b) => Math.hypot(pos.x - b.x, pos.z - b.z) < b.r,
  )
  const info =
    (flight ? 'FLIGHT   ' + Math.round(pos.y - 1.95) + ' M' : 'ON FOOT') +
    '   /   ' +
    (zone?.name || 'OUTER BASIN') +
    (pos.y < 3.7 && zone?.inLab?.(pos.x, pos.z) ? '  /  LAB' : '')
  if ($('#facts').textContent !== info) $('#facts').textContent = info
  const { message, splash } = cargo.update(delta, flight)
  if (prompt.textContent !== message) prompt.textContent = message
  habitat.update(camera, ms / 1000, splash)
  reflect(camera)
  if (ms - shadowTime >= 1000 / 24) {
    renderer.shadowMap.needsUpdate = true
    shadowTime = ms
  }
  composer.render(delta)
  if (loading.isConnected) loading.remove()
})
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
$('#sound').onclick = async () => {
  if (!audio) {
    audio = new AudioContext()
    const gain = audio.createGain()
    gain.gain.value = 0.025
    gain.connect(audio.destination)
    for (const frequency of [73, 73.3, 110, 146.7]) {
      const osc = audio.createOscillator()
      osc.frequency.value = frequency
      osc.connect(gain)
      osc.start()
    }
    await audio.resume()
  } else if (audio.state === 'running') await audio.suspend()
  else await audio.resume()
  $('#sound').setAttribute('aria-pressed', audio.state === 'running')
}
