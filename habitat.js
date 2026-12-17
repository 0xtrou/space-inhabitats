import { instruments } from './instruments.js'
import { sampler } from './sampler.js'
import { garden } from './garden.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { landscape, colorMap, ground } from './environment.js'

const tau = Math.PI * 2
const box = new T.BoxGeometry()
const padded = new RoundedBoxGeometry(1, 1, 1, 3, 0.16)
const cylinder = new T.CylinderGeometry(1, 1, 1, 64)
const globe = new T.SphereGeometry(1, 96, 48, 0, tau, 0, Math.PI / 2)
const ring = new T.TorusGeometry(1, 0.012, 6, 80).rotateX(Math.PI / 2)
const arch = new T.TorusGeometry(1, 0.014, 12, 72, Math.PI)
const alloy = colorMap(import.meta.env.BASE_URL + 'alloy.jpg')
function surface(col, row) {
  const map = alloy.clone()
  map.offset.set(col * 0.5 + 0.005, row * 0.5 + 0.005)
  map.repeat.set(0.49, 0.49)
  return map
}
const wear = new T.TextureLoader().load(import.meta.env.BASE_URL + 'wear.jpg')
wear.wrapS = wear.wrapT = T.RepeatWrapping
const plating = surface(0, 1)
const brushed = surface(0, 0)
const grille = surface(1, 1)
const switches = surface(1, 0)
const vent = new T.MeshStandardMaterial({
  map: grille,
  bumpMap: grille,
  bumpScale: 0.015,
  metalness: 0.45,
  roughness: 0.45,
})
const controls = new T.MeshStandardMaterial({
  map: switches,
  bumpMap: switches,
  bumpScale: 0.013,
  roughness: 0.45,
})
const rail = new T.MeshStandardMaterial({
  map: brushed,
  metalness: 0.78,
  roughness: 0.37,
})
const bronze = new T.MeshStandardMaterial({
  map: brushed,
  color: 0xd78341,
  metalness: 0.68,
  roughness: 0.48,
})
const windowGlass = new T.MeshStandardMaterial({
  color: 0xb2cedb,
  metalness: 0.88,
  roughness: 0.105,
  transparent: true,
  opacity: 0.19,
  depthWrite: false,
  side: T.DoubleSide,
})
windowGlass.onBeforeCompile = (shader) => {
  shader.uniforms.wear = { value: wear }
  shader.vertexShader =
    'varying vec2 paneUv;\n' +
    shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\npaneUv=uv;',
    )
  shader.fragmentShader =
    'varying vec2 paneUv;\nuniform sampler2D wear;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec2 edge=min(paneUv,1.-paneUv);
    float seal=1.-smoothstep(.002,.009,min(edge.x,edge.y));
    float dust=texture2D(wear,paneUv*vec2(1.7,1.15)).g;
    float haze=smoothstep(.41,.52,dust)*(.16+.84*exp(-min(edge.x,edge.y)*27.));
    float fresnel=pow(1.-saturate(dot(normal,geometryViewDir)),4.);
    float band=1.-smoothstep(.001,.002,abs(paneUv.y-.26));
    float etch=band*step(.36,fract(paneUv.x*36.))*.52;
    outgoingLight-=reflectedLight.directSpecular;
    outgoingLight+=min(reflectedLight.directSpecular,vec3(1.8))*.32;
    diffuseColor.a=clamp(opacity+haze*.19+seal*.73+fresnel*.68+etch*.32,.0,1.);
    outgoingLight=mix(outgoingLight,vec3(.74,.87,.89),etch+haze*.18);
    outgoingLight=mix(outgoingLight,vec3(.012),seal);
    #include <opaque_fragment>
  `,
    )
}
const pane = new T.PlaneGeometry()
const pipe = new T.CylinderGeometry(1, 1, 1, 24)
pipe.userData.reflection = new T.CylinderGeometry(1, 1, 1, 7)
cylinder.userData.reflection = new T.CylinderGeometry(1, 1, 1, 18)
arch.userData.reflection = new T.TorusGeometry(1, 0.014, 5, 32, Math.PI)
const dial = new T.CircleGeometry(1, 32).rotateY(Math.PI)
const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.05)
const optic = new T.SphereGeometry(1, 15, 10)
const loop = new T.TorusGeometry(1, 0.17, 8, 32)
optic.userData.reflection = new T.SphereGeometry(1, 7, 5)
loop.userData.reflection = new T.TorusGeometry(1, 0.17, 4, 10)
padded.userData.reflection = rounded.userData.reflection = box
ring.userData.reflection = new T.TorusGeometry(1, 0.012, 4, 42).rotateX(
  Math.PI / 2,
)
const openTube = new T.CylinderGeometry(1, 1, 1, 28, 1, true)
const vial = new T.MeshStandardMaterial({
  color: 0xb1cdd2,
  roughness: 0.15,
  metalness: 0.8,
  transparent: true,
  depthWrite: false,
  opacity: 0.29,
  side: T.DoubleSide,
})
const quartz = new T.MeshStandardMaterial({
  color: 0xd2e5f2,
  metalness: 0.94,
  roughness: 0.16,
})
const resin = new T.MeshStandardMaterial({
  map: brushed,
  color: 0xea7036,
  roughness: 0.39,
  metalness: 0.29,
})
const seal = new T.MeshStandardMaterial({
  map: brushed,
  color: 0x192126,
  roughness: 0.68,
})
const petal = new T.MeshStandardMaterial({
  color: 0xda5d2c,
  emissive: 0xae1708,
  roughness: 0.41,
})
const sterile = new T.MeshBasicMaterial({ color: new T.Color(1.7, 2.4, 3.2) })
const deckMap = colorMap(import.meta.env.BASE_URL + 'deck.jpg')
deckMap.anisotropy = 8
const deck = new T.MeshStandardMaterial({
  map: deckMap,
  bumpMap: deckMap,
  bumpScale: 0.028,
  metalness: 0.56,
  roughness: 0.36,
})
const terraceMap = deckMap.clone()
terraceMap.wrapS = terraceMap.wrapT = T.RepeatWrapping
terraceMap.repeat.set(9, 9)
const terrace = new T.MeshStandardMaterial({
  color: 0xb5c9db,
  map: terraceMap,
  bumpMap: terraceMap,
  bumpScale: 0.016,
  roughness: 0.42,
  metalness: 0.52,
})
const steel = new T.MeshStandardMaterial({
  color: 0x516076,
  map: plating,
  metalness: 0.63,
  roughness: 0.36,
  bumpMap: plating,
  bumpScale: 0.013,
})
const porcelain = new T.MeshStandardMaterial({
  color: 0xdbe0e2,
  map: plating,
  roughness: 0.31,
  metalness: 0.35,
  bumpMap: plating,
  bumpScale: 0.012,
})
const black = new T.MeshStandardMaterial({
  color: 0x182333,
  metalness: 0.68,
  roughness: 0.37,
})
const amber = new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.44, 0.42) })
const cyan = new T.MeshBasicMaterial({ color: new T.Color(0.32, 2.3, 3.3) })
const glass = new T.MeshPhysicalMaterial({
  color: 0x376881,
  envMapIntensity: 1.4,
  metalness: 0.78,
  transparent: true,
  opacity: 0.46,
  side: T.DoubleSide,
  roughness: 0.095,
  depthWrite: false,
})
const red = new T.MeshBasicMaterial({ color: 0xff4932 })
const solar = new T.MeshStandardMaterial({
  color: 0x1b2b53,
  metalness: 0.4,
  roughness: 0.22,
})
const lens = new T.SphereGeometry(1, 48, 32)
function sign(text) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111d27'
  ctx.fillRect(0, 0, 1024, 128)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#dbffff'
  ctx.font = 'bold 64px monospace'
  ctx.fillText(text, 512, 86)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map })
}

// Sample the nearest point on the circular ceiling lights instead of adding
// a point light per bay to every draw call.
function ceilingLight(shader) {
  shader.uniforms.wear = { value: wear }
  // Sample in world space so adjacent panels don't repeat the same marks.
  shader.fragmentShader =
    'uniform sampler2D wear;\n' +
    shader.fragmentShader
      .replace(
        '#include <lights_physical_fragment>',
        `
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec2 grain=p.xz+p.y*vec2(.68,-.79);
    float scuff=texture2D(wear,grain*.52).g-.42;
    float patina=texture2D(wear,grain*.121).g-.42;
    roughnessFactor=clamp(roughnessFactor+.035+1.75*scuff+patina,.22,.88);
    diffuseColor.rgb*=clamp(.97-1.4*patina-.81*scuff,.6,1.16);
    #include <lights_physical_fragment>
    `,
      )
      .replace(
        '#include <lights_fragment_end>',
        `
    #include <lights_fragment_end>
    if(p.y<3.7 && abs(p.x)<46. && abs(p.z)<19.) {
      vec2 local=p.xz;
      bool hub=abs(p.x)<18.5;
      if(!hub)local.x-=32.*sign(p.x);
      float r=length(local);
      float offset=r-(hub?15.83:10.83);
      float mask=1.-smoothstep(1.74,2.4,abs(offset));
      if(mask>0.){
        vec3 delta=vec3(-offset*local.x/r,3.43-p.y,-offset*local.y/r);
        IncidentLight strip;
        strip.direction=normalize(mat3(viewMatrix)*delta);
        float bay=mod(atan(local.x,local.y)*7.63944+48.,48.);
        float phase=mod(bay+.5,9.);
        vec3 tint=phase < 1. || phase >= 8. ? vec3(.23,.7,1.) : phase < 5. ? vec3(1.,.58,.31) : vec3(.68,.84,1.);
        float light=mask*(.86+.14*cos(bay*6.283185));
        strip.color=tint*light*6.5/(1.45+dot(delta,delta));
        strip.visible=true;
        RE_Direct(strip,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
        reflectedLight.indirectDiffuse+=material.diffuseColor*tint*.15*light;
      }
    }
    reflectedLight.directSpecular/=1.+.34*reflectedLight.directSpecular;
  `,
      )
}
for (const material of [
  steel,
  porcelain,
  black,
  rail,
  bronze,
  quartz,
  resin,
  seal,
  petal,
  controls,
  vent,
  terrace,
  deck,
]) {
  material.onBeforeCompile = ceilingLight
}

const access = sign('LAB   /   ACCESS')
const sampleLabel = sign('S - 04   /   ASSAY')
const botanyLabel = sign('LUMEN   /   07')
const opticLabel = sign('OPTICS   /   02')
const hose = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    new T.Vector3(-0.38, 0, 0),
    new T.Vector3(-0.36, -0.35, 0.07),
    new T.Vector3(0.15, -0.31, 0.09),
    new T.Vector3(0.34, 0, 0),
  ]),
  24,
  0.017,
  6,
)
const lining = new T.MeshStandardMaterial({
  map: brushed,
  emissiveMap: brushed,
  emissive: 0xf79c4d,
  emissiveIntensity: 1.6,
  metalness: 0.38,
  roughness: 0.38,
})

export function createHabitat() {
  let seed = 45
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const scene = new T.Scene()
  const sky = landscape(scene, random)
  const batches = new Map()
  const galleryDepth = 3.65
  const { monitors, gauge, update: updateMonitors } = instruments()
  const obstacles = []
  const domes = []
  const windows = []
  const samplers = []
  const flora = new T.MeshStandardMaterial({
    color: 0x47a8be,
    emissive: 0x076377,
    roughness: 0.26,
  })
  const planters = []
  const dummy = new T.Object3D()
  function part(shape, material, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    const key = shape.uuid + material.uuid
    if (!batches.has(key)) batches.set(key, { shape, material, matrices: [] })
    batches.get(key).matrices.push(dummy.matrix.clone())
  }
  function block(x, z, w, d, height = 3, bottom = 0, yaw = 0) {
    obstacles.push({
      x,
      z,
      w: w / 2 + 0.32,
      d: d / 2 + 0.32,
      height,
      bottom,
      yaw,
      cos: Math.cos(yaw),
      sin: Math.sin(yaw),
    })
  }
  function lamp(x, y, z, color, power) {
    const light = new T.PointLight(color, power, 15)
    light.position.set(x, y, z)
    scene.add(light)
  }
  function plant(x, z, h) {
    block(x, z, 1.1, 1.1, 1)
    part(cylinder, steel, x, 0.29, z, 0.65, 0.58, 0.65)
    for (let level = 0; level < 4; level++)
      part(
        cylinder,
        level === 3 ? porcelain : black,
        x,
        0.12 + level * 0.135,
        z,
        0.68,
        0.045,
        0.68,
      )
    part(cylinder, black, x, 0.59, z, 0.65, 0.06, 0.65)
    part(cylinder, cyan, x, 0.54, z, 0.66, 0.018, 0.66)
    planters.push({ x, z, h, y: 0.62 })
  }
  function walkway(x, z, length, side = false) {
    for (let i = 0; i < length; i += 2) {
      const px = x + (side ? i : 0),
        pz = z + (side ? 0 : i)
      if (side && Math.abs(px) < 2) continue
      const rotation = side ? Math.PI / 2 : 0
      part(box, deck, px, 0.145, pz, 4, 0.15, 1.989, rotation)
      for (const edge of [-1, 1]) {
        const sx = px + (side ? 0 : edge * 1.59)
        const sz = pz + (side ? edge * 1.59 : 0)
        part(box, black, sx, 0.226, sz, 0.11, 0.014, 1.96, rotation)
        part(box, amber, sx, 0.236, sz, 0.035, 0.008, 0.56, rotation)
      }
      for (const s of [-1, 1]) {
        const ax = px + (side ? 0 : s * 2),
          az = pz + (side ? s * 2 : 0)
        part(box, black, ax, 0.17, az, side ? 2 : 0.24, 0.2, side ? 0.24 : 2)
        part(
          box,
          i % 6 ? porcelain : amber,
          ax,
          0.28,
          az,
          side ? 1.75 : 0.08,
          0.02,
          side ? 0.08 : 1.75,
        )
      }
    }
  }
  walkway(0, 0, 50)
  walkway(-32, 0, 66, true)
  // Local coordinates are tangent, height and outward distance from the dome.
  function radialFrame(x, z, r, a) {
    const sin = Math.sin(a),
      cos = Math.cos(a)
    const centerX = x + sin * r,
      centerZ = z + cos * r
    function fit(shape, material, u, y, d, w, h, depth, rz = 0, rx = 0) {
      part(
        shape,
        material,
        centerX + u * cos + d * sin,
        y,
        centerZ - u * sin + d * cos,
        w,
        h,
        depth,
        a,
        rz,
        rx,
      )
    }
    function wall(d, w, depth, height) {
      block(centerX + d * sin, centerZ + d * cos, w, depth, height, 0, a)
    }
    return { fit, wall, centerX, centerZ }
  }

  function laboratory(x, z, r, i) {
    const step = tau / 48,
      a = i * step
    const { fit, wall, centerX, centerZ } = radialFrame(x, z, r, a)
    const width = 2 * r * Math.tan(step / 2)
    const outside = 2 * (r + galleryDepth) * Math.tan(step / 2)
    function windowAt(y, d, width, height) {
      fit(pane, windowGlass, 0, y, d, width, height, 1)
      const normal = new T.Vector3(Math.sin(a), 0, Math.cos(a))
      const position = new T.Vector3(centerX, y, centerZ).addScaledVector(
        normal,
        d,
      )
      windows.push({ position, normal })
    }
    const doorway = i % 12 === 5 || i % 12 === 7
    const service = (i + Math.floor(i / 7) * 2 + (x < 0 ? 2 : 0)) % 4
    const light = (i + 1) % 9 < 2 ? cyan : i % 9 < 5 ? amber : sterile
    if (doorway) {
      fit(box, access, 0, 3.21, -0.14, width * 0.94, width * 0.145, 0.06)
      fit(box, steel, 0, 3.4, 0, width, 0.38, 0.22)
      for (const side of [-1, 1]) {
        fit(box, rail, side * width * 0.48, 1.89, 0, 0.075, 3.45, 0.28)
        fit(box, light, side * width * 0.48, 1.89, -0.15, 0.024, 3.15, 0.016)
      }
      fit(box, deck, 0, 0.2, 0, width, 0.04, 0.58)
    } else {
      fit(box, steel, 0, 0.55, 0, width + 0.01, 0.72, 0.24)
      fit(box, vent, 0, 0.57, -0.125, width * 0.77, 0.34, 0.035)
      fit(box, rail, 0, 0.94, 0, width, 0.065, 0.36)
      windowAt(2.29, 0, width, 2.68)
      fit(box, steel, width * 0.48, 2.22, 0, 0.08, 2.9, 0.17)
      fit(box, rail, 0, 1.43, 0, width, 0.036, 0.067)
      fit(box, black, 0, 3.42, 0, width, 0.11, 0.16)
      wall(0, width, 0.23, 4.42)
    }
    // Outer glazing and a solid roof enclose a continuous service aisle.
    fit(box, steel, 0, 0.46, galleryDepth, outside, 0.94, 0.3)
    fit(box, porcelain, 0, 0.67, galleryDepth + 0.16, outside * 0.94, 0.4, 0.05)
    windowAt(2.24, galleryDepth, outside, 2.72)
    fit(box, steel, outside * 0.49, 2.26, galleryDepth, 0.093, 2.83, 0.19)
    fit(box, rail, 0, 1.01, galleryDepth, outside, 0.085, 0.32)
    fit(box, black, 0, 3.74, galleryDepth, outside, 0.42, 0.4)
    fit(box, light, 0, 3.66, galleryDepth + 0.205, outside * 0.72, 0.038, 0.03)
    wall(galleryDepth, outside, 0.29, 4)
    fit(box, steel, 0, 3.83, 1.79, outside, 0.27, 3.83)
    fit(box, vent, 0, 4, 2.34, width * 0.79, 0.09, 1.4)
    fit(box, porcelain, 0, 3.95, 3.5, outside, 0.14, 0.31)
    fit(pipe, rail, 0, 4.08, 0.65, 0.067, width + 0.12, 0.067, Math.PI / 2)
    if (i % 3 === 0) fit(box, bronze, 0, 4.08, 0.66, 0.21, 0.17, 0.27)
    fit(box, black, 0, 3.57, 1.83, width * 0.88, 0.16, 0.42)
    fit(box, vent, 0, 3.66, 1.05, width * 0.63, 0.09, 0.45)
    fit(pipe, black, 0, 3.51, 2.64, 0.056, width + 0.35, 0.056, Math.PI / 2)
    for (const u of [-0.27, 0.27]) {
      fit(pipe, bronze, u, 3.59, 2.8, 0.036, 0.35, 0.036)
      fit(pipe, bronze, u, 3.35, 2.8, 0.058, 0.16, 0.058)
    }
    fit(box, light, 0, 3.47, 1.83, width * 0.79, 0.04, 0.24)
    for (const d of [0.4, 0.65, 3.04]) {
      fit(
        pipe,
        d === 0.65 ? bronze : rail,
        0,
        3.48,
        d,
        0.076,
        width + d * 0.135,
        0.076,
        Math.PI / 2,
      )
    }
    fit(box, steel, width * 0.41, 3.31, 0.55, 0.08, 0.09, 0.72)
    fit(box, rail, 0, 0.224, 0.32, width, 0.042, 0.08)
    fit(box, light, 0, 0.249, 0.32, width * 0.45, 0.012, 0.024)
    // Alternate workstations, cultivation trays and gas racks along the rear wall.
    const benchWidth = outside * 0.83
    fit(rounded, steel, 0, 0.66, 2.9, benchWidth, 0.92, 1.02)
    fit(box, vent, 0, 0.57, 3.423, benchWidth * 0.83, 0.46, 0.04)
    fit(box, amber, 0, 0.295, 2.38, benchWidth * 0.69, 0.035, 0.023)
    fit(box, black, 0, 1.07, 2.403, benchWidth, 0.042, 0.14)
    fit(box, rail, 0, 1.15, 2.88, benchWidth + 0.06, 0.072, 1.12)
    fit(box, controls, 0, 0.78, 2.38, benchWidth * 0.33, 0.44, 0.07)
    for (const s of [-1, 1]) {
      fit(
        box,
        vent,
        s * benchWidth * 0.329,
        0.7,
        2.38,
        benchWidth * 0.25,
        0.63,
        0.06,
      )
      fit(box, light, s * benchWidth * 0.329, 1.04, 2.34, 0.16, 0.026, 0.02)
    }
    wall(2.95, benchWidth, 1.1, 2.75)
    if (!x && (i === 24 || i === 6)) {
      const base = new T.Group()
      base.position.set(
        centerX + 2.89 * Math.sin(a) - 0.59 * Math.cos(a),
        1.19,
        centerZ + 2.89 * Math.cos(a) + 0.59 * Math.sin(a),
      )
      base.rotation.y = a
      scene.add(base)
      samplers.push(
        sampler(base, {
          shell: padded,
          pipe,
          metal: porcelain,
          rubber: black,
          copper: resin,
          led: cyan,
        }),
      )
      for (const [y, h, r, mat] of [
        [1.23, 0.09, 0.29, black],
        [1.3, 0.065, 0.267, rail],
        [1.35, 0.031, 0.225, cyan],
        [1.414, 0.112, 0.219, steel],
      ]) {
        fit(pipe, mat, -0.59, y, 2.89, r, h, r)
      }
      fit(rounded, steel, 0.35, 1.224, 2.89, 1.14, 0.076, 0.65)
      fit(box, sampleLabel, 0.35, 1.231, 2.55, 0.64, 0.079, 0.018)
      for (let j = 0; j < 5; j++)
        for (let k = -1; k <= 1; k++) {
          const u = j * 0.18 - 0.01,
            d = 2.89 + k * 0.2
          fit(pipe, black, u, 1.273, d, 0.084, 0.034, 0.084)
          fit(openTube, vial, u, 1.366, d, 0.065, 0.18, 0.065)
          fit(
            pipe,
            (j + k) % 2 ? petal : bronze,
            u,
            1.32,
            d,
            0.059,
            0.059,
            0.059,
          )
          fit(loop, rail, u, 1.455, d, 0.061, 0.061, 0.038, 0, Math.PI / 2)
          fit(box, porcelain, u, 1.36, d - 0.064, 0.062, 0.034, 0.004)
        }
      fit(box, black, 0, 3.09, 2.97, 1.68, 0.11, 0.74)
      fit(box, sterile, 0, 3.02, 2.97, 1.52, 0.035, 0.6)
      lamp(
        centerX + Math.sin(a) * 2.45,
        2.93,
        centerZ + Math.cos(a) * 2.45,
        0xc0e6ff,
        3.3,
      )
    } else if (i % 8 === (x < 0 ? 1 : 0) || (!x && i === 23)) {
      // A suspended branching colony inside a glass bell.
      fit(pipe, steel, 0, 1.33, 2.93, 0.48, 0.29, 0.48)
      fit(box, botanyLabel, 0, 1.32, 2.455, 0.56, 0.085, 0.035)
      fit(openTube, vial, 0, 2.15, 2.93, 0.44, 1.4, 0.44)
      for (const y of [1.49, 2.82]) {
        fit(pipe, rail, 0, y, 2.93, 0.48, 0.095, 0.48)
        fit(pipe, cyan, 0, y, 2.93, 0.485, 0.021, 0.485)
      }
      fit(pipe, steel, 0, 2.93, 2.93, 0.37, 0.17, 0.37)
      fit(pipe, bronze, 0, 3.25, 2.93, 0.107, 0.54, 0.107)
      fit(pipe, black, 0, 2.12, 2.93, 0.034, 1.23, 0.034)
      for (let j = 0; j < 32; j++) {
        const phase = j * 2.4 + i
        const size = 0.16 + 0.143 * Math.sin(j * 0.101)
        const u = Math.sin(phase) * size,
          d = Math.cos(phase) * size,
          y = 1.56 + j * 0.034
        fit(
          optic,
          petal,
          u * 0.5,
          y + 0.084,
          2.93 + d * 0.5,
          0.033,
          Math.hypot(size, 0.18) * 0.5,
          0.033,
          -Math.atan2(u, 0.18),
          Math.atan2(d, Math.hypot(u, 0.18)),
        )
        fit(
          optic,
          j % 3 === 0 ? amber : petal,
          u,
          y + 0.177,
          2.93 + d,
          0.043,
          0.072,
          0.043,
          -u * 3,
        )
      }
    } else if (i % 9 === 4 || (x < 0 && i % 6 === 0)) {
      fit(rounded, porcelain, 0, 1.26, 2.9, 0.84, 0.14, 0.77)
      fit(box, opticLabel, 0, 1.26, 2.51, 0.58, 0.085, 0.014)
      fit(padded, steel, 0, 1.86, 3.14, 0.23, 1.15, 0.24, 0, 0.13)
      fit(rounded, black, 0, 1.65, 2.84, 0.64, 0.062, 0.57)
      fit(pipe, sterile, 0, 1.69, 2.84, 0.111, 0.018, 0.111)
      fit(rounded, porcelain, 0, 2.25, 2.94, 0.38, 0.34, 0.7)
      fit(pipe, black, 0, 2.05, 2.86, 0.15, 0.12, 0.15)
      for (let j = -1; j <= 1; j++) {
        fit(pipe, quartz, j * 0.116, 1.91, 2.86, 0.052, 0.19, 0.052, j * 0.25)
        fit(pipe, black, j * 0.139, 1.818, 2.86, 0.046, 0.042, 0.046, j * 0.25)
      }
      for (const side of [-1, 1]) {
        fit(
          pipe,
          black,
          side * 0.106,
          2.392,
          2.563,
          0.077,
          0.37,
          0.077,
          0,
          -0.84,
        )
        fit(
          pipe,
          quartz,
          side * 0.106,
          2.49,
          2.45,
          0.087,
          0.065,
          0.087,
          0,
          -0.84,
        )
        fit(pipe, black, side * 0.106, 2.53, 2.41, 0.099, 0.06, 0.099, 0, -0.84)
        fit(
          pipe,
          rail,
          side * 0.198,
          1.83,
          3.12,
          0.103,
          0.158,
          0.103,
          Math.PI / 2,
        )
      }
      fit(hose, black, 0, 2.16, 3.16, 0.48, 1.96, 1)
    } else if ((i + Math.abs(x)) % 7 === 3 && service !== 2) {
      // Stacked sample lockers, recessed between two rails.
      for (const side of [-1, 1]) {
        const u = side * benchWidth * 0.235
        const w = benchWidth * 0.45
        fit(box, steel, u, 2.2, 3.08, w, 2, 0.7)
        for (let row = 0; row < 4; row++) {
          const y = 1.44 + row * 0.49
          fit(
            rounded,
            row === 2 ? black : porcelain,
            u,
            y,
            2.7,
            w * 0.96,
            0.465,
            0.14,
          )
          fit(box, rail, u, y, 2.606, w * 0.48, 0.047, 0.055)
          fit(
            box,
            row === 2 ? cyan : amber,
            u + w * 0.38,
            y + 0.14,
            2.62,
            0.043,
            0.019,
            0.016,
          )
        }
        fit(box, vent, u, 3.23, 3, w, 0.1, 0.61)
      }
    } else if (service === 0) {
      for (let j = -1; j <= 1; j++) {
        const u = j * benchWidth * 0.31
        const radius = benchWidth * 0.123
        fit(pipe, j === 0 ? bronze : rail, u, 1.95, 2.95, radius, 1.53, radius)
        for (const y of [1.3, 1.46, 2.44, 2.67])
          fit(pipe, black, u, y, 2.95, radius + 0.018, 0.063, radius + 0.018)
        fit(pipe, bronze, u, 2.84, 2.95, 0.041, 0.32, 0.041)
        fit(pipe, light, u, 2.55, 2.95, radius + 0.012, 0.032, radius + 0.012)
        fit(pipe, steel, u, 2, 2.67, 0.032, 1.52, 0.032)
        fit(pipe, rail, u, 2.11, 2.56, 0.089, 0.19, 0.089, 0, Math.PI / 2)
        fit(pipe, black, u, 2.11, 2.46, 0.075, 0.015, 0.075, 0, Math.PI / 2)
        fit(dial, gauge, u, 2.11, 2.45, 0.067, 0.067, 1)
        const needle = Math.sin(i + j) * 1.2
        fit(
          box,
          black,
          u - 0.02 * Math.sin(needle),
          2.11 + 0.02 * Math.cos(needle),
          2.441,
          0.004,
          0.065,
          0.005,
          needle,
        )
        fit(pipe, black, u, 2.11, 2.435, 0.013, 0.012, 0.013, 0, Math.PI / 2)
        fit(pipe, rail, u, 2.73, 2.95, radius * 0.55, 0.072, radius * 0.55)
        fit(pipe, steel, u, 2.815, 2.95, 0.078, 0.095, 0.078)
        fit(box, black, u, 1.68, 2.95 - radius, radius * 0.94, 0.13, 0.032)
        fit(box, cyan, u, 1.68, 2.93 - radius, radius * 0.62, 0.016, 0.009)
      }
      fit(pipe, bronze, 0, 3, 2.95, 0.052, benchWidth, 0.052, Math.PI / 2)
      fit(hose, black, 0, 3.39, 2.63, 1.4, 1, 1)
    } else if (service === 2) {
      fit(box, black, 0, 1.31, 2.97, benchWidth * 0.84, 0.26, 0.76)
      planters.push({
        x: centerX + Math.sin(a) * 2.87,
        z: centerZ + Math.cos(a) * 2.87,
        y: 1.42,
        h: 0.77 + random() * 0.33,
        spread: 0.115,
      })
      for (const s of [-1, 1])
        fit(pipe, rail, s * benchWidth * 0.43, 2, 3, 0.028, 1.6, 0.028)
      fit(box, black, 0, 2.86, 3, benchWidth, 0.09, 0.84)
      fit(box, amber, 0, 2.8, 3, benchWidth * 0.83, 0.032, 0.28)
    } else {
      const u = service === 1 ? -0.19 : 0.19
      fit(box, steel, u, 1.51, 2.95, 0.12, 0.7, 0.12)
      fit(rounded, black, u, 1.93, 2.82, benchWidth * 0.65, 0.65, 0.1)
      fit(
        box,
        monitors[(i + Math.abs(x)) % monitors.length],
        u,
        1.93,
        2.761,
        benchWidth * 0.59,
        0.57,
        0.025,
      )
      fit(hose, black, u, 2.58, 3.15, 1, 1.32, 1)
      for (const side of [-1, 1])
        fit(pipe, rail, u + side * 0.27, 2.34, 3.24, 0.028, 0.48, 0.028)
      fit(rounded, black, u, 1.22, 2.53, benchWidth * 0.55, 0.088, 0.36)
      fit(box, controls, u, 1.27, 2.53, benchWidth * 0.52, 0.032, 0.34, 0, 0.14)
      for (let k = -2; k <= 2; k++) {
        const knob = u + k * benchWidth * 0.09
        fit(pipe, rail, knob, 1.32, 2.63, 0.038, 0.065, 0.038)
        fit(pipe, black, knob, 1.355, 2.63, 0.032, 0.012, 0.032)
        fit(
          box,
          k === 1 ? light : steel,
          knob,
          1.283,
          2.425,
          0.068,
          0.018,
          0.052,
        )
      }
      fit(box, porcelain, 0, 2.93, 3.15, benchWidth, 0.68, 0.55)
      fit(box, black, 0, 2.87, 2.853, 0.44, 0.037, 0.054)
      fit(box, steel, 0, 2.93, 2.869, 0.013, 0.68, 0.035)
      fit(box, light, 0, 2.56, 3, benchWidth * 0.82, 0.043, 0.18)
      if (width > 1.4) {
        const rack = -u * 3.45
        fit(rounded, steel, rack, 1.265, 2.65, 0.43, 0.16, 0.35)
        fit(box, vent, rack, 1.27, 2.47, 0.36, 0.11, 0.02)
        fit(box, rail, rack, 1.49, 2.65, 0.43, 0.035, 0.35)
        for (const side of [-1, 1]) {
          fit(pipe, rail, rack + side * 0.2, 1.405, 2.65, 0.014, 0.17, 0.014)
          for (let k = -1; k <= 1; k++) {
            const tube = rack + k * 0.124,
              d = 2.65 + side * 0.085
            const fill = 0.04 + 0.16 * random()
            fit(pipe, vial, tube, 1.56, d, 0.047, 0.46, 0.047)
            fit(
              pipe,
              side < 0 ? bronze : steel,
              tube,
              1.345 + fill / 2,
              d,
              0.041,
              fill,
              0.041,
            )
            fit(pipe, porcelain, tube, 1.64, d, 0.048, 0.075, 0.048)
            fit(pipe, black, tube, 1.79, d, 0.052, 0.06, 0.052)
            fit(pipe, light, tube, 1.778, d, 0.053, 0.009, 0.053)
          }
        }
      }
    }
  }

  function dome(x, z, r, label) {
    const y = 4.4
    const outside = r + galleryDepth
    function gap(index) {
      const angle = (index * tau) / 48
      const entrance =
        !x && Math.cos(angle) > 0 && Math.abs(Math.sin(angle) * r) < 2.2
      const link =
        Math.abs(Math.cos(angle) * r) < 2.2 && (!x || x * Math.sin(angle) < 0)
      return entrance || link
    }
    function inLab(px, pz) {
      const dx = px - x,
        dz = pz - z
      const distance = Math.hypot(dx, dz)
      return (
        distance > r &&
        distance < outside &&
        !gap(Math.round((Math.atan2(dx, dz) * 48) / tau))
      )
    }
    domes.push({ x, z, r: outside, inner: r, name: label, inLab })
    part(cylinder, steel, x, 0.07, z, outside, 0.2, outside)
    part(cylinder, terrace, x, 0.18, z, outside, 0.04, outside)
    part(globe, glass, x, y, z, r, r * 0.82, r)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 24
      const width = i % 2 ? 0.22 : 1
      part(arch, i % 2 ? steel : porcelain, x, y, z, r, r * 0.82, r * width, a)
      if (i % 2 === 0) {
        part(arch, steel, x, y, z, r * 0.957, r * 0.785, r * 0.74, a)
        part(arch, amber, x, y, z, r * 0.949, r * 0.778, r * 0.14, a)
      }
    }
    for (const fraction of [0, 0.32, 0.66, 0.94]) {
      const radius = r * Math.sqrt(1 - fraction * fraction)
      part(ring, steel, x, y + fraction * r * 0.82, z, radius, radius, radius)
    }
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48,
        dx = Math.sin(a) * r,
        dz = Math.cos(a) * r
      const px = x + dx,
        pz = z + dz
      const width = (r * tau) / 48
      part(box, porcelain, px, 4.1, pz, width * 1.04, 0.8, 0.65, a)
      part(box, amber, px, 3.65, pz, width * 0.94, 0.075, 0.68, a)
      if (gap(i)) continue
      laboratory(x, z, r, i)
      for (const side of [-1, 1]) {
        if (!gap(i + side)) continue
        const end = radialFrame(x, z, r, ((i + 0.5 * side) * tau) / 48)
        end.fit(box, steel, 0, 1.92, galleryDepth / 2, 0.15, 3.84, galleryDepth)
        end.fit(box, porcelain, -side * 0.081, 1.98, 1.36, 0.05, 3.48, 2.31)
        end.fit(box, amber, -side * 0.115, 3, 1.36, 0.02, 0.04, 1.9)
        end.wall(galleryDepth / 2, 0.16, galleryDepth, 3.84)
      }
    }
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48
      for (const h of [4.48, 4.66]) {
        part(
          box,
          steel,
          x + Math.sin(a) * (r + 0.12),
          h,
          z + Math.cos(a) * (r + 0.12),
          (r * tau) / 47,
          0.09,
          0.26,
          a,
        )
      }
      if (i % 2 === 0) {
        part(
          box,
          black,
          x + Math.sin(a) * (r + 0.38),
          4.12,
          z + Math.cos(a) * (r + 0.38),
          0.3,
          0.55,
          0.06,
          a,
        )
      }
    }
    const plaque = sign(label)
    part(box, plaque, x, 4.22, z + r + 0.5, 4.9, 0.61, 0.08)
    if (!x) {
      for (const side of [-1, 1]) {
        const jamb = x + side * 2.32
        part(box, steel, jamb, 1.93, z + r, 0.65, 3.86, 1.6)
        part(box, porcelain, jamb, 1.9, z + r + 0.81, 0.46, 3.55, 0.19)
        part(
          box,
          cyan,
          jamb - side * 0.16,
          1.9,
          z + r + 0.91,
          0.043,
          3.28,
          0.035,
        )
        block(jamb, z + r, 0.65, 1.6, 4)
      }
      part(box, steel, x, 3.68, z + r, 5.35, 0.28, 2.2)
      part(box, amber, x, 3.52, z + r + 0.86, 3.8, 0.04, 0.19)
    }
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        const px = x + s * r * 0.44,
          pz = z + t * r * 0.44
        plant(px, pz, x === 0 ? 3.25 : 1.38)
        if (x === 0) {
          part(cylinder, steel, px, 0.4, pz, 1.05, 0.4, 1.05)
          part(cylinder, porcelain, px, 0.56, pz, 1.08, 0.13, 1.08)
        }
        block(px, pz, 1.8, 1.8, 2)
      }
    }
    lamp(x + 1.8, 5.9, z + 1.7, 0xffbe82, 45)
    if (!x) {
      lamp(x, 3, z + r + 1, 0xffb16d, 86)
      lamp(x, 4, z - 8, 0x62dfff, 18)
    }
    part(cylinder, steel, x, y + r * 0.82, z, r * 0.2, 0.52, r * 0.2)
    part(cylinder, cyan, x, y + r * 0.82 + 0.3, z, r * 0.19, 0.12, r * 0.19)
    for (let i = 0; i < 5; i++) {
      const dx = (i - 2) * r * 0.055
      const height = i === 2 ? 3.8 : 1.3 + Math.cos(i * 4) * 0.6
      part(
        cylinder,
        steel,
        x + dx,
        y + r * 0.82 + 0.4 + height * 0.5,
        z,
        0.055,
        height,
        0.055,
      )
      part(
        cylinder,
        red,
        x + dx,
        y + r * 0.82 + 0.44 + height,
        z,
        0.053,
        0.12,
        0.053,
      )
    }
  }
  // Suspended orbital exhibit leaves both paths through the atrium open.
  part(cylinder, steel, 0, 12, 0, 0.12, 7, 0.12)
  part(lens, flora, 0, 7, 0, 2, 2, 2)
  for (let i = 0; i < 5; i++) {
    const r = 2.6 + i * 0.38
    part(ring, i % 2 ? cyan : amber, 0, 7, 0, r, r, r, i * 0.65, 0.48)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * (14 + i * 1.7)
      part(arch, porcelain, x, 1.75, 0, 2.55, 2.55, 2.55, Math.PI / 2)
      for (const t of [-1, 1]) {
        part(box, steel, x, 0.9, t * 2.55, 1.72, 1.85, 0.25)
        part(box, cyan, x, 1.82, t * 2.55, 1.6, 0.04, 0.26)
        block(x, t * 2.55, 1.72, 0.25, 1.85)
      }
    }
    const canopy = new T.CylinderGeometry(
      2.55,
      2.55,
      10,
      32,
      1,
      true,
      -Math.PI / 2,
      Math.PI,
    )
      .rotateZ(Math.PI / 2)
      .rotateX(-Math.PI / 2)
    part(canopy, glass, s * 18.7, 1.75, 0, 1, 1, 1)
  }
  dome(0, 0, 14, '01  /  ATRIUM')
  dome(-32, 0, 9, '02  /  CULTURE')
  dome(32, 0, 9, '03  /  QUARTERS')
  const fabric = new T.MeshStandardMaterial({
    color: 0x57727a,
    roughness: 1,
    bumpMap: deckMap,
    bumpScale: 0.025,
  })
  const blanket = new T.MeshStandardMaterial({
    color: 0xb9592d,
    roughness: 0.93,
    bumpMap: deckMap,
    bumpScale: 0.02,
  })
  const linen = new T.MeshStandardMaterial({ color: 0xd9cfc3, roughness: 0.93 })
  const quilt = new RoundedBoxGeometry(1, 1, 1, 12, 0.23)
  const cloth = quilt.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i),
      y = cloth.getY(i),
      z = cloth.getZ(i)
    const fold = Math.sin(29 * x + Math.sin(10 * z)) + Math.cos(37 * z - 4 * x)
    cloth.setY(
      i,
      y +
        (0.5 + y) * (0.09 * fold + 0.04 * Math.sin(46 * x + 26 * z)) -
        0.29 * (2 * z) ** 6,
    )
  }
  quilt.computeVertexNormals()
  const curtain = new T.PlaneGeometry(1, 1, 48, 8)
  const folds = curtain.attributes.position
  for (let i = 0; i < folds.count; i++) {
    const x = folds.getX(i),
      y = folds.getY(i)
    folds.setZ(i, 0.042 * Math.sin(47 * x + 1.5 * y) + 0.012 * Math.cos(9 * y))
    folds.setX(i, x * (1 + 0.15 * Math.cos(y * 6)))
  }
  curtain.computeVertexNormals()
  const canvas = new T.MeshStandardMaterial({
    color: 0x39606a,
    side: T.DoubleSide,
    roughness: 1,
  })
  for (const s of [-1, 1]) {
    const z = s * 5.8
    part(box, steel, 32, 1.98, s * 6.72, 5.55, 3.56, 0.15)
    part(box, black, 32, 0.4, z, 5.22, 0.47, 1.85)
    for (const side of [-1, 1]) {
      const x = 32 + side * 2.55
      part(padded, porcelain, x, 1.95, z, 0.27, 3.6, 1.97)
      part(box, steel, x, 1.8, s * 4.8, 0.16, 3, 0.07)
      part(box, cyan, x, 3.14, s * 4.76, 0.062, 0.14, 0.012)
      part(box, black, 32 + side * 0.42, 1.26, s * 4.78, 0.063, 2.1, 0.05)
      part(box, steel, -32 + side * 4.1, 1.63, z, 0.16, 2.86, 0.21)
      part(box, cyan, -32 + side * 4.1, 2.64, s * 5.67, 0.06, 0.36, 0.055)
    }
    for (let j = 0; j < 7; j++)
      part(
        cylinder,
        porcelain,
        32,
        0.4 + j * 0.28,
        s * 4.78,
        0.036,
        0.84,
        0.036,
        0,
        Math.PI / 2,
      )
    for (let i = 0; i <= 2; i++) {
      const y = 0.56 + i * 1.53
      part(padded, porcelain, 32, y, z, 5.2, 0.19, 1.96)
      part(box, black, 32, y, s * 4.815, 4.5, 0.085, 0.025)
      if (i === 2) continue
      for (const side of [-1, 1]) {
        const x = 32 + side * 1.25
        part(padded, fabric, x, y + 0.21, z, 2.42, 0.24, 1.64)
        part(
          quilt,
          linen,
          x + side * 0.79,
          y + 0.426,
          z,
          0.55,
          0.184,
          1.17,
          0.035 * s,
        )
        part(
          quilt,
          side * s > 0 ? blanket : fabric,
          x - side * 0.38,
          y + 0.413,
          z,
          1.38,
          0.174,
          1.715,
          i * Math.PI + side * 0.025,
        )
        part(
          box,
          monitors[(i + (side + 1)) % 3],
          x,
          y + 0.946,
          s * 6.501,
          0.614,
          0.318,
          0.024,
        )
        part(
          pipe,
          rail,
          x,
          y + 1.348,
          s * 4.91,
          0.022,
          2.31,
          0.022,
          0,
          Math.PI / 2,
        )
        const width = side * s === (i === 0 ? 1 : -1) ? 0.84 : 0.41
        part(
          curtain,
          canvas,
          x + side * (1.08 - width / 2),
          y + 0.796,
          s * 4.91,
          width,
          1.08,
          1,
        )
        for (let k = 0; k < 7; k++)
          part(
            loop,
            rail,
            x + side * (1.08 - (width * k) / 6),
            y + 1.34,
            s * 4.91,
            0.031,
            0.031,
            0.044,
            Math.PI / 2,
          )
        const shelf = x + side * 0.814
        part(rounded, rail, shelf, y + 0.662, s * 6.416, 0.652, 0.046, 0.385)
        for (let k = 0; k < 3; k++) {
          const bx = shelf + 0.179 - k * 0.078
          part(
            rounded,
            [resin, linen, black][k],
            bx,
            y + 0.852,
            s * 6.433,
            0.067,
            0.331,
            0.201,
            0,
            k === 2 ? 0.128 : 0,
          )
          part(box, steel, bx, y + 0.944, s * 6.329, 0.056, 0.048, 0.01)
        }
        part(
          pipe,
          porcelain,
          shelf - 0.174,
          y + 0.762,
          s * 6.421,
          0.066,
          0.151,
          0.066,
        )
        part(
          loop,
          porcelain,
          shelf - 0.239,
          y + 0.766,
          s * 6.421,
          0.044,
          0.048,
          0.05,
        )
        part(pipe, seal, shelf - 0.174, y + 0.839, s * 6.421, 0.06, 0.004, 0.06)
        if (i === 1) {
          part(
            pipe,
            rail,
            x,
            y + 0.588,
            s * 4.899,
            0.022,
            1.182,
            0.022,
            0,
            Math.PI / 2,
          )
          for (const k of [-1, 1])
            part(
              pipe,
              rail,
              x + k * 0.572,
              y + 0.324,
              s * 4.899,
              0.022,
              0.555,
              0.022,
            )
        }
        part(box, amber, x, y + 1.42, z, 1.97, 0.055, 0.09)
        part(box, steel, x, y + 0.87, s * 6.62, 2.32, 0.89, 0.08)
        part(box, black, x, y + 0.94, s * 6.55, 0.66, 0.38, 0.08)
      }
      part(box, steel, 32, y + 0.81, z, 0.095, 1.41, 1.8)
    }
    block(32, z, 5.45, 2.1, 3.75)
    part(box, porcelain, -32, 3.04, z, 8.4, 0.16, 1.32)
    part(box, black, -32, 0.58, z, 8.28, 0.62, 1.46)
    for (const edge of [-0.42, 0.42])
      part(box, amber, -32, 2.915, z + edge, 8.1, 0.09, 0.084)
    for (let i = -2; i <= 2; i++) {
      const x = -32 + i * 1.55
      planters.push({ x, z, y: 0.98, h: 1.3 + random() * 0.69 })
      part(cylinder, steel, x, 0.87, z, 0.63, 0.21, 0.63)
      part(cylinder, cyan, x, 0.95, z, 0.64, 0.024, 0.64)
      part(box, steel, x, 0.62, s * 5.03, 1.3, 0.32, 0.05)
      part(box, cyan, x, 0.65, s * 4.99, 0.35, 0.021, 0.024)
    }
    block(-32, z, 8.3, 1.48, 3.12)
    for (let i = 0; i < 5; i++) {
      const z = 20.5 + i * 5.5
      if (s < 0 || i !== 2)
        plant(s * (4 + random() * 1.7), z, 1.55 + random() * 1.47)
      part(box, steel, s * 2.4, 1, z, 0.18, 2, 0.18)
      part(box, cyan, s * 2.4, 1.95, z, 0.205, 0.1, 0.205)
      part(box, steel, s * 2.4, 2.08, z, 0.23, 0.14, 0.23)
      block(s * 2.4, z, 0.2, 0.2, 2.12)
    }
  }
  function rover(x, z, yaw, id) {
    const { fit } = radialFrame(x, z, 0, yaw)
    block(x, z, 4.74, 2.86, 2.85, 0, yaw)
    const badge = sign('SELENE   /   ' + id)
    fit(padded, black, 0, 0.89, 0, 4.43, 0.64, 1.87)
    fit(padded, porcelain, 0, 1.35, 0, 4.52, 0.76, 2.13)
    fit(padded, steel, -1.31, 1.685, 0, 1.85, 0.23, 2.06)
    fit(box, steel, -0.47, 2.09, 0, 0.141, 0.94, 1.97)
    fit(box, vent, -0.551, 2.18, 0, 0.032, 0.29, 1.54)
    fit(box, vial, -2.104, 2.097, 0, 0.026, 0.921, 1.976, -0.344)
    fit(box, rail, -2.116, 2.097, 0, 0.052, 0.935, 0.057, -0.344)
    fit(rounded, black, -1.98, 1.813, 0, 0.384, 0.231, 1.91)
    fit(box, sterile, -0.92, 2.47, 0, 0.148, 0.029, 1.56)
    fit(padded, black, -1.24, 2.56, 0, 1.72, 0.17, 2.14)
    fit(padded, porcelain, -1.24, 2.64, 0, 1.85, 0.147, 2.09)
    fit(rounded, vent, -2.254, 1.43, 0, 0.067, 0.33, 0.92)
    fit(rounded, black, -2.31, 0.98, 0, 0.23, 0.21, 2.28)
    for (const s of [-1, 1]) {
      fit(box, vial, -1.281, 2.108, s * 0.97, 1.367, 0.812, 0.025)
      fit(box, steel, -2.014, 2.093, s * 0.991, 0.227, 0.993, 0.093, -0.344)
      fit(box, porcelain, -2.116, 2.09, s * 0.995, 0.066, 0.958, 0.099, -0.344)
      fit(box, steel, -0.934, 2.086, s * 0.99, 0.069, 0.831, 0.08)
      fit(box, steel, -0.547, 2.06, s * 0.99, 0.155, 1.07, 0.08, -0.07)
      fit(padded, seal, -0.894, 1.995, s * 0.49, 0.23, 0.561, 0.6, -0.12)
      fit(padded, seal, -0.855, 2.31, s * 0.49, 0.245, 0.2, 0.427)
      fit(box, monitors[1], -1.81, 1.965, s * 0.493, 0.072, 0.189, 0.54, -0.12)
      fit(box, amber, -2.184, 1.865, s * 0.7, 0.033, 0.038, 0.356)
      fit(
        pipe,
        rail,
        -1.752,
        1.852,
        s * 1.094,
        0.032,
        0.252,
        0.032,
        0,
        Math.PI / 2,
      )
      fit(padded, steel, -1.752, 1.962, s * 1.246, 0.209, 0.351, 0.093)
      fit(box, quartz, -1.644, 1.962, s * 1.246, 0.012, 0.271, 0.068)
      fit(rounded, resin, -1.11, 1.548, s * 1.036, 2.065, 0.31, 0.117)
      fit(box, badge, -1.11, 1.551, s * 1.104, 1.16, 0.186, 0.011)
      fit(padded, black, -2.24, 1.49, s * 0.762, 0.146, 0.219, 0.54)
      fit(rounded, sterile, -2.322, 1.51, s * 0.769, 0.02, 0.077, 0.407)
      fit(box, amber, -2.31, 1.388, s * 0.901, 0.036, 0.031, 0.136)
      fit(box, red, 2.258, 1.37, s * 0.856, 0.06, 0.25, 0.096)
      for (let j = 0; j < 3; j++) {
        const u = j * 1.63 - 1.63
        fit(pipe, steel, u, 0.67, s * 0.947, 0.127, 0.57, 0.127, 0, Math.PI / 2)
        fit(
          pipe,
          seal,
          u,
          0.593,
          s * 1.226,
          0.574,
          0.404,
          0.574,
          0,
          Math.PI / 2,
        )
        for (let k = 0; k < 32; k++) {
          const a = (k * tau) / 32
          fit(
            box,
            seal,
            u + 0.571 * Math.sin(a),
            0.593 + 0.571 * Math.cos(a),
            s * 1.226,
            0.088,
            0.049,
            0.445,
            -a,
          )
          if (k % 4 === 0)
            fit(
              pipe,
              rail,
              u + 0.26 * Math.sin(a),
              0.593 + 0.26 * Math.cos(a),
              s * 1.461,
              0.029,
              0.042,
              0.029,
              0,
              Math.PI / 2,
            )
        }
        fit(
          pipe,
          steel,
          u,
          0.593,
          s * 1.43,
          0.354,
          0.047,
          0.354,
          0,
          Math.PI / 2,
        )
        fit(loop, rail, u, 0.593, s * 1.441, 0.327, 0.327, 0.127)
        fit(
          pipe,
          black,
          u,
          0.593,
          s * 1.46,
          0.183,
          0.069,
          0.183,
          0,
          Math.PI / 2,
        )
        fit(
          pipe,
          resin,
          u,
          0.593,
          s * 1.498,
          0.123,
          0.033,
          0.123,
          0,
          Math.PI / 2,
        )
        fit(rounded, steel, u, 1.239, s * 1.18, 1.305, 0.099, 0.656)
        fit(box, amber, u, 1.238, s * 1.518, 0.18, 0.039, 0.023)
      }
      fit(pipe, rail, 1.041, 1.751, s * 0.947, 0.046, 2.189, 0.046, Math.PI / 2)
      fit(rounded, vent, 1.23, 1.506, s * 1.06, 1.611, 0.243, 0.062)
      fit(pipe, black, 2.06, 2.36, 0.726 * s, 0.021, 1.93, 0.021)
      fit(pipe, red, 2.06, 3.33, 0.726 * s, 0.038, 0.084, 0.038)
    }
    for (let j = 0; j < 3; j++) {
      const u = 0.25 + j * 0.643
      fit(padded, j === 1 ? resin : porcelain, u, 1.917, 0, 0.6, 0.52, 1.68)
      for (const s of [-1, 1])
        fit(rounded, black, u, 1.923, s * 0.55, 0.611, 0.536, 0.092)
      for (const s of [-1, 1])
        fit(box, controls, u, 1.92, 0.851 * s, 0.39, 0.205, 0.029)
    }
    fit(pipe, steel, -0.84, 2.94, 0, 0.072, 0.51, 0.072)
    fit(padded, porcelain, -0.84, 3.192, 0, 0.47, 0.348, 0.892)
    fit(padded, black, -1.063, 3.19, 0, 0.085, 0.255, 0.843)
    for (const s of [-1, 1]) {
      fit(pipe, rail, -1.114, 3.19, 0.217 * s, 0.103, 0.092, 0.103, Math.PI / 2)
      fit(
        pipe,
        s === 1 ? cyan : quartz,
        -1.163,
        3.19,
        0.217 * s,
        0.064,
        0.019,
        0.064,
        Math.PI / 2,
      )
    }
  }
  rover(6.58, 31.5, 0.57, '09')
  rover(5.2, -23, -0.15, '12')
  lamp(3.74, 1.66, 33.3, 0xb4d9ff, 5.8)
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      const x = -35 + 8 * i,
        z = 17 + j * 6
      part(box, steel, x, 1, z, 0.32, 2, 0.32)
      block(x, z, 6.6, 4, 3)
      part(box, porcelain, x, 2, z, 6.6, 0.16, 4, 0, 0, 0.4)
      for (let k = -3; k <= 3; k++)
        part(box, solar, x + k * 0.92, 2.1, z, 0.89, 0.08, 3.95, 0, 0, 0.4)
    }
  }
  const zones = [...domes, { name: '04  /  SOLAR FIELD', x: -27, z: 26, r: 16 }]
  function tower(x, z, h, r) {
    const base = Math.min(-1, ground(x, z) - 2)
    block(x, z, r * 2, r * 2, h, base)
    const core = r * 0.42
    part(cylinder, steel, x, (h + base) / 2, z, core, h - base, core)
    part(cylinder, steel, x, base / 2, z, r * 0.95, -base, r * 0.95)
    for (let level = 3; level < h; level += 3) {
      part(cylinder, porcelain, x, level, z, r, 0.46, r)
      part(cylinder, steel, x, level - 2.61, z, r * 0.935, 0.8, r * 0.935)
      const count = 24
      const width = 2 * r * 0.92 * Math.tan(Math.PI / count)
      for (let j = 0; j < count; j++) {
        const a = (j * tau) / count
        const { fit } = radialFrame(x, z, r * 0.92, a)
        const light = random() > 0.22 ? amber : cyan
        fit(pane, windowGlass, 0, level - 1.2, 0, width, 2.04, 1)
        fit(box, steel, width * 0.49, level - 1.2, 0, 0.055, 2.06, 0.12)
        fit(box, rail, 0, level - 0.45, -0.19, width, 0.1, 0.4)
        if (j % 3 !== 0)
          fit(box, light, 0, level - 0.51, -0.2, width * 0.78, 0.038, 0.09)
        if (j % 4 === 0) {
          fit(box, bronze, 0, level - 1.2, -r * 0.2, 0.1, 2.04, r * 0.42)
        } else {
          fit(
            box,
            steel,
            0,
            level - 1.91,
            -r * 0.23,
            width * 0.72,
            0.83,
            r * 0.22,
          )
          fit(
            box,
            lining,
            0,
            level - 1.27,
            -r * 0.39,
            width * 0.64,
            1.76,
            0.062,
          )
          fit(
            box,
            random() > 0.5 ? controls : vent,
            0,
            level - 1.27,
            -r * 0.23,
            width * 0.57,
            0.52,
            0.16,
          )
          fit(
            box,
            light,
            0,
            level - 1.3,
            -r * 0.23 + 0.1,
            width * 0.28,
            0.04,
            0.04,
          )
        }
      }
    }
    for (let j = 0; j < 5; j++) {
      const height = random() * 10 + 2
      part(
        cylinder,
        steel,
        x + j * 0.57,
        h + height / 2,
        z,
        0.085,
        height,
        0.085,
      )
      part(cylinder, red, x + j * 0.57, h + height, z, 0.11, 0.22, 0.11)
    }
  }
  tower(-18, -26, 27, 4)
  tower(19, -25, 19, 5)
  tower(34, 24, 14, 4)
  for (let i = 0; i < 22; i++) {
    const a = (i * tau) / 22
    tower(
      Math.cos(a) * 82,
      Math.sin(a) * 82,
      6 + random() * 23,
      2 + random() * 4,
    )
  }
  block(-5.6, -8, 0.6, 0.6, 5)
  block(5.6, -8, 0.6, 0.6, 5)
  const { pool, update: wind } = garden(scene, random, planters)
  for (let i = 0; i < 40; i++) {
    block(
      4.6 * Math.sin((i * tau) / 40),
      -7.7 + 4.6 * Math.cos((i * tau) / 40),
      0.65,
      0.65,
      0.7,
    )
  }
  const route = 52
  part(ring, steel, 0, 7, 0, route, route, route)
  part(ring, amber, 0, 7.5, 0, route, 0.9, route)
  for (let i = 0; i < 28; i++) {
    const a = (tau * (i + 0.5)) / 28,
      x = Math.sin(a) * route,
      z = Math.cos(a) * route
    part(box, porcelain, x, 3.5, z, 1, 7, 1.2, a)
    block(x, z, 1, 1.2, 7)
  }
  function placeParts(parent) {
    for (const { shape, material, matrices } of batches.values()) {
      const mesh = new T.InstancedMesh(shape, material, matrices.length)
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
      mesh.castShadow = mesh.receiveShadow =
        material.isMeshStandardMaterial && !material.transparent
      parent.add(mesh)
    }
    batches.clear()
  }
  placeParts(scene)
  const train = new T.Group()
  train.name = 'Selene Express'
  const line = sign('01   /   SELENE')
  for (let j = 0; j < 5; j++) {
    const { fit } = radialFrame(0, 0, route, j * 0.092)
    fit(padded, black, 0, 7.74, 0, 4.77, 0.48, 1.53)
    fit(padded, porcelain, 0, 8.09, 0, 4.58, 0.76, 2.18)
    fit(padded, steel, 0, 9.66, 0, 4.57, 0.35, 2.15)
    fit(padded, vent, 0, 9.85, 0, 2.6, 0.164, 1.47)
    fit(box, sterile, 0, 9.45, 0, 3.85, 0.049, 0.32)
    fit(padded, seal, 0, 8.95, 0, 4.41, 1.18, 0.26)
    for (const s of [-1, 1]) {
      fit(box, lining, 0, 9.09, s * 0.22, 4.11, 0.713, 0.13)
      fit(box, j % 3 ? amber : sterile, 0, 9.304, s * 0.307, 4.11, 0.234, 0.037)
      fit(box, amber, 0, 8.22, s * 1.094, 4.25, 0.082, 0.023)
      fit(box, black, 0, 8.39, s * 1.083, 4.36, 0.093, 0.038)
      fit(box, vial, 0, 8.964, s, 4.36, 1.08, 0.034)
      fit(box, line, 0.23, 7.972, 1.093 * s, 1.26, 0.153, 0.019)
      fit(rounded, steel, 2.113 * s, 8.964, 0, 0.175, 1.12, 2.08)
      for (let k = -2; k <= 2; k++) {
        fit(padded, seal, k * 0.79, 8.594, s * 0.632, 0.539, 0.555, 0.34)
        fit(box, black, k * 0.79 + 0.39, 8.96, s * 1.023, 0.066, 1.114, 0.092)
        fit(pipe, rail, k * 0.79 - 0.24, 9.31, s * 0.713, 0.015, 0.31, 0.015)
        fit(loop, black, k * 0.79 - 0.24, 9.067, s * 0.713, 0.079, 0.088, 0.08)
      }
      if (j === 4) {
        fit(padded, quartz, 2.21, 8.96, 0, 0.266, 1.069, 1.86)
        fit(rounded, sterile, 2.31, 8.17, s * 0.636, 0.09, 0.15, 0.48)
      }
      if (j === 0) fit(rounded, red, -2.295, 8.06, s * 0.69, 0.076, 0.14, 0.401)
    }
  }
  placeParts(train)
  scene.add(train)
  return {
    scene,
    plating,
    shipping: sign('SELENE    /    COLD STORAGE    +04 C'),
    windows,
    windowGlass,
    pool,
    zones,
    domes,
    obstacles,
    update(camera, time, splash) {
      updateMonitors(time)
      samplers.forEach((sample, i) => sample(time + i * 3))
      sky(camera)
      wind(camera, time, splash)
      train.rotation.y = time * 0.14
    },
  }
}
