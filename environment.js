import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import { Heightfield } from 'cannon-es'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const noise = new ImprovedNoise()
const loader = new T.TextureLoader()
export function colorMap(url) {
  const texture = loader.load(url)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
function elevation(x, z) {
  const radius = Math.hypot(x, z)
  const plateau = T.MathUtils.smoothstep(radius, 55, 120)
  const mountain = T.MathUtils.smoothstep(radius, 110, 230)
  const ridge = 1 - Math.abs(noise.noise(x / 70, z / 70, 15))
  return (
    plateau *
      (noise.noise(x / 32, z / 32, 8) * 10 + noise.noise(x / 8, z / 8, 2) * 2) +
    mountain *
      (ridge * ridge * 48 +
        noise.noise(x / 17, z / 17, 5) * 10 +
        noise.noise(x / 5, z / 5, 4) * 5 +
        noise.noise(x / 2, z / 2, 10) * 2)
  )
}

// Cannon's height axis is +Z, so grid (i,j) corresponds to world (+X,-Z).
export const halfExtent = 450
const cells = 400
const elementSize = (2 * halfExtent) / cells
export const terrainShape = new Heightfield(
  Array.from({ length: cells + 1 }, (_, i) =>
    Float32Array.from({ length: cells + 1 }, (_, j) =>
      elevation(i * elementSize - halfExtent, halfExtent - j * elementSize),
    ),
  ),
  { elementSize },
)
export function ground(x, z) {
  return terrainShape.getHeightAt(x + halfExtent, halfExtent - z, true)
}
export function landscape(scene, random) {
  const haze = 0x354861
  scene.environmentIntensity = 1.3
  scene.fog = new T.FogExp2(haze, 0.0028)
  const sun = new T.DirectionalLight(0xfff2d8, 4.6)
  sun.position.set(51, 24, -85)
  sun.castShadow = true
  sun.shadow.mapSize.set(3072, 3072)
  Object.assign(sun.shadow.camera, {
    left: -62,
    right: 62,
    top: 62,
    bottom: -62,
    far: 200,
  })
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.000075
  scene.add(sun, new T.HemisphereLight(0xa2c6ff, 0x536487, 0.83))
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 64, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { panorama: { value: colorMap(import.meta.env.BASE_URL + 'firmament.jpg') } },
      vertexShader: `varying vec3 ray;
        void main() {
          ray=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec3 ray;
        uniform sampler2D panorama;
        void main(){
          vec3 d=normalize(ray);
          // The distant star plate stays at infinity. The ridgeline in front is terrain.
          vec2 uv=d.xy/max(.01,-d.z)*vec2(.39,1.04)+vec2(.5,.088);
          vec2 feather=smoothstep(vec2(0.),vec2(.12),min(uv,1.-uv));
          vec3 base=vec3(.001,.003,.008)+vec3(.02,.046,.088)*exp(-max(0.,d.y)*11.);
          vec3 c=mix(base,texture2D(panorama,uv).rgb,feather.x*feather.y);
          float sunDistance=length((uv-vec2(.736,.39))*vec2(3.,1.));
          c+=vec3(1.,.82,.64)*(.0011/(sunDistance*sunDistance+.00008));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  scene.add(sky)
  const points = []
  for (let i = 0; i < 6200; i++) {
    const v = new T.Vector3().randomDirection()
    if (
      v.y > 0.04 &&
      (v.z > -0.5 || Math.abs(v.x) > -v.z * 1.2 || v.y > -0.72 * v.z)
    )
      points.push(v.multiplyScalar(850))
  }
  const stars = new T.Points(
    new T.BufferGeometry().setFromPoints(points),
    new T.PointsMaterial({
      size: 1.15,
      sizeAttenuation: false,
      fog: false,
      transparent: true,
      opacity: 0.55,
    }),
  )
  scene.add(stars)
  const terrain = new T.PlaneGeometry(
    2 * halfExtent,
    2 * halfExtent,
    cells,
    cells,
  )
  const { position, uv } = terrain.attributes
  for (let i = 0; i <= cells; i++) {
    for (let j = 0; j <= cells; j++) {
      const x = i * elementSize - halfExtent,
        z = halfExtent - j * elementSize
      const vertex = i * (cells + 1) + j
      position.setXYZ(vertex, x, terrainShape.data[i][j], z)
      uv.setXY(vertex, x / 5.8, z / 5.8)
    }
  }
  terrain.computeVertexNormals()
  const distant = new T.PlaneGeometry(1, 1, cells / 4, cells / 4)
  const grid = cells / 4 + 1
  // Reuse the actual heightfield for the lower-resolution reflection.
  distant.setIndex(
    Array.from(
      distant.index.array,
      (k) => 4 * ((k % grid) + Math.floor(k / grid) * (cells + 1)),
    ),
  )
  distant.attributes = terrain.attributes
  terrain.userData.reflection = distant
  // Moon Dusted 02, Poly Haven (CC0)
  const rock = colorMap(import.meta.env.BASE_URL + 'regolith.webp')
  const normal = loader.load(import.meta.env.BASE_URL + 'regolith-normal.webp')
  for (const texture of [rock, normal]) {
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.anisotropy = 4
  }

  // Bake the soft contact under each rock into a single terrain mask.
  const mask = document.createElement('canvas')
  mask.width = mask.height = 2048
  const ctx = mask.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 2048, 2048)
  ctx.translate(1024, 1024)
  ctx.scale(7, -7)
  const material = new T.MeshStandardMaterial({
    map: rock,
    normalMap: normal,
    normalScale: new T.Vector2(1.18, 1.18),
    roughness: 0.94,
    color: 0xb9cae4,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.contacts = { value: contacts }
    shader.fragmentShader =
      'uniform sampler2D contacts;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #ifndef USE_INSTANCING
        diffuseColor.rgb*=texture2D(contacts,vMapUv*(5.8*7./2048.)+.5).r;
      #endif
      vec3 sampleRock=texture2D(map,vMapUv).rgb;
      float value=dot(sampleRock,vec3(.33,.45,.22));
      float silt=texture2D(map,vMapUv*.13).r;
      float broad=texture2D(map,mat2(.028,.018,-.018,.028)*vMapUv).r;
      float grit=texture2D(map,vMapUv*3.83).r;
      diffuseColor.rgb*=max(.021,value*.79-.049+.41*(silt-.21)+.45*(broad-.21)+.24*(grit-.21));
    `,
      )
  }
  const contacts = new T.CanvasTexture(mask)
  const land = new T.Mesh(terrain, material)
  land.receiveShadow = true
  scene.add(land)
  const groups = [[], [], []]
  const shard = new T.IcosahedronGeometry(1, 1)
  const stones = new T.InstancedMesh(shard, material, 2400)
  const gravel = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    material,
    2400 * 8,
  )
  let boulders = 0,
    grains = 0
  const tint = new T.Color()
  const dummy = new T.Object3D()
  stones.geometry.userData.reflection = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < stones.count; i++) {
    const a = random() * Math.PI * 2,
      r = random() * 126 + 5
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    const inDome = Math.hypot(x, z) < 18 || Math.hypot(Math.abs(x) - 32, z) < 13
    const size = inDome ? 0 : r < 47 ? random() ** 3 * 0.7 : random() ** 5 * 3
    dummy.scale.setScalar(Math.abs(x) < 4 || Math.abs(z) < 3 ? 0 : size)
    dummy.scale.y *= 0.61 + 0.27 * Math.cos(i * 3.3)
    dummy.scale.x *= 1 + 0.52 * Math.sin(i * 4.2)
    dummy.position.set(x, ground(x, z), z)
    dummy.rotation.set(random(), a, random())
    if (dummy.scale.y < 0.012) continue
    // Leave a cleared bed for the elevated railway and its piers.
    if (size > 0.21 && Math.abs(r - 52) < size + 0.86) continue
    dummy.updateMatrix()
    if (size > 0.045) {
      const radius = size * 1.33 + 0.12
      const shade = ctx.createRadialGradient(x, z, 0, x, z, radius)
      shade.addColorStop(0, '#000f')
      shade.addColorStop(0.45, '#000a')
      shade.addColorStop(1, '#0000')
      ctx.fillStyle = shade
      ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2)
    }
    if (size > 0.21) {
      groups[i % 3].push({ x, z, size, i, angle: a, tilt: dummy.rotation.x })
    } else {
      stones.setColorAt(boulders, tint.setScalar(0.86 + 0.34 * Math.sin(i)))
      stones.setMatrixAt(boulders++, dummy.matrix)
    }
    for (let j = 0; j < 8; j++) {
      const angle = i * 7.12 + j * 2.4
      const d = size * (0.83 + 0.13 * j) + j * 0.18
      const sx = x + Math.cos(angle) * d,
        sz = z + Math.sin(angle) * d
      const w =
        0.014 + (0.074 + size * 0.078) * Math.abs(Math.sin(angle * 3)) ** 3
      dummy.scale.set(w, w * 0.4, w * 0.71)
      dummy.position.set(sx, ground(sx, sz), sz)
      dummy.updateMatrix()
      gravel.setMatrixAt(grains++, dummy.matrix)
    }
  }
  stones.castShadow = stones.receiveShadow = true
  stones.count = boulders
  gravel.count = grains
  gravel.receiveShadow = gravel.castShadow = true
  scene.add(stones, gravel)
  const models = new GLTFLoader()
  for (const [index, id] of ['02', '05', '07'].entries()) {
    const placements = groups[index]
    models.load(import.meta.env.BASE_URL + 'moon_rock_' + id + '.glb', ({ scene: source }) => {
      const { geometry, material } = source.children[0]
      geometry.computeBoundingBox()
      const extent = geometry.boundingBox.getSize(new T.Vector3())
      const unit = 1.8 / Math.max(extent.x, extent.z)
      geometry.scale(unit, unit, unit)
      geometry.userData.reflection = new T.IcosahedronGeometry(
        0.85,
        0,
      ).translate(0, 0.54, 0)
      material.normalScale.setScalar(1.67)
      material.onBeforeCompile = (shader) => {
        shader.uniforms.grit = { value: rock }
        shader.fragmentShader =
          'uniform sampler2D grit;\n' +
          shader.fragmentShader
            .replace(
              '#include <map_fragment>',
              `
          #include <map_fragment>
          float dust=dot(diffuseColor.rgb,vec3(.28,.55,.17));
          diffuseColor.rgb=mix(diffuseColor.rgb,dust*vec3(.79,.87,1.),.68);
          vec3 local=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec2 stoneUv=local.xz+local.y*vec2(.66,-.72);
          float sand=texture2D(grit,stoneUv*1.6).r;
          float chips=texture2D(grit,stoneUv*.38).r;
          diffuseColor.rgb*=clamp(.71+dust*2.4+(sand-.21)*2.7+(chips-.21)*1.75,.41,1.84);
        `,
            )
            .replace(
              '#include <opaque_fragment>',
              `
          vec3 bounce=normalize(mat3(viewMatrix)*vec3(-.65,.6,.46));
          outgoingLight+=diffuseColor.rgb*vec3(.11,.14,.18)*saturate(dot(normal,bounce));
          #include <opaque_fragment>
        `,
            )
      }
      material.map.anisotropy = 4
      const rocks = new T.InstancedMesh(geometry, material, placements.length)
      rocks.name = 'Moon rock ' + id
      placements.forEach(({ x, z, size, angle, tilt, i }, slot) => {
        const height = size * (0.42 + 0.44 * tilt)
        dummy.scale.set(size, height, size * (0.72 + 0.23 * Math.sin(i)))
        dummy.position.set(x, ground(x, z) - 0.29 * height, z)
        dummy.rotation.set(
          0.35 * (tilt - 0.5),
          angle + i,
          0.18 * Math.cos(i),
          'YXZ',
        )
        dummy.updateMatrix()
        rocks.setMatrixAt(slot, dummy.matrix)
        rocks.setColorAt(
          slot,
          tint.setRGB(0.6, 0.68, 0.77).multiplyScalar(0.64 + 0.34 * tilt),
        )
      })
      rocks.castShadow = rocks.receiveShadow = true
      scene.add(rocks)
    })
  }
  return (camera) => {
    sky.position.copy(camera.position)
    stars.position.copy(camera.position)
  }
}
