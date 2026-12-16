import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

function waterNormals() {
  const noise = new ImprovedNoise()
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < 256 * 256; i++) {
    const x = i % 256,
      y = Math.floor(i / 256)
    pixels.set(
      [
        128 +
          noise.noise(x * 0.14, y * 0.14, 3) * 23 +
          noise.noise(x * 0.44, y * 0.44, 6) * 6,
        128 +
          noise.noise(x * 0.14, y * 0.14, 8) * 23 +
          noise.noise(x * 0.44, y * 0.44, 7) * 6,
        248,
        255,
      ],
      i * 4,
    )
  }
  const map = new T.DataTexture(pixels, 256, 256)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// A ruffled fan with pleats that catch the light at grazing angles.
function fanLeaf(widthSegments, heightSegments) {
  const shape = new T.PlaneGeometry(1, 1, widthSegments, heightSegments)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const t = uv.getY(i),
      u = uv.getX(i) * 2 - 1
    const rib = 0.5 + 0.5 * Math.cos(u * 33)
    const width = Math.sin(t * 1.56) * (1 - 0.18 * t ** 5)
    const height =
      t *
      (1 -
        0.36 * u * u +
        0.058 * Math.sin(14 * u + t) -
        0.18 * t ** 4 * (1 - rib) ** 3)
    position.setXYZ(
      i,
      u * width * 0.57,
      height,
      t * t * (0.48 + 0.24 * u * u + 0.13 * Math.sin(7 * u + 4 * t)) +
        width * 0.052 * rib,
    )
  }
  shape.computeVertexNormals()
  return shape
}
function fans(scene, planters, random, clock) {
  const surface = document.createElement('canvas')
  surface.width = surface.height = 512
  const ctx = surface.getContext('2d')
  const tint = ctx.createLinearGradient(0, 0, 0, 512)
  tint.addColorStop(0, '#e8f8ff')
  tint.addColorStop(0.035, '#a9efea')
  tint.addColorStop(0.23, '#548e92')
  tint.addColorStop(0.66, '#244b4e')
  tint.addColorStop(1, '#020b13')
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 280; i++) {
    const x = random() * 512
    ctx.strokeStyle = 'rgba(102,247,255,' + random() * 0.8 + ')'
    ctx.lineWidth = random() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.quadraticCurveTo(x + random() * 16 - 8, 130, x, random() * 512)
    ctx.stroke()
  }
  for (let i = 0; i < 390; i++) {
    ctx.fillStyle = 'rgba(234,255,252,' + random() + ')'
    ctx.fillRect(random() * 512, random() ** 2 * 240, random() * 3, 2)
  }
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  const membrane = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    bumpMap: map,
    bumpScale: 0.006,
    roughness: 0.48,
    emissiveMap: map,
    emissive: 0x82b8c8,
    emissiveIntensity: 0.11,
  })
  membrane.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      if(length(instanceMatrix[3].xz)<17.5 || length(vec2(abs(instanceMatrix[3].x)-32.,instanceMatrix[3].z))<12.55){
        transformed.z+=uv.y*uv.y*.085*sin(windTime*1.65+instanceMatrix[3].x*.74+uv.x);
      }
    `,
      )
  }
  const count = 13
  const fans = new T.InstancedMesh(
    fanLeaf(34, 10),
    membrane,
    planters.length * count,
  )
  fans.geometry.userData.reflection = fanLeaf(9, 4)
  const stem = new T.Object3D()
  const color = new T.Color()
  let index = 0
  for (const { x, z, h, y, spread = 0.28 } of planters) {
    const variety = 0.5 + 0.5 * Math.sin(x * 2.3 + z * 4.6)
    for (let j = 0; j < count; j++) {
      const a = j * 2.4 + x
      const height = h * (0.36 + (0.56 * j) / count) * (0.8 + 0.35 * random())
      stem.position.set(x + spread * Math.sin(a), y, z + spread * Math.cos(a))
      stem.rotation.set(
        0.93 - (1.34 * j) / count - 0.21 * variety,
        a,
        random() * 0.32 - 0.16,
        'YXZ',
      )
      stem.scale.set(
        height * (0.23 + 0.35 * variety),
        height * (1 - 0.27 * variety),
        height * 0.73,
      )
      stem.updateMatrix()
      const nursery = x < -23 && Math.abs(z) < 9
      color.setHSL(
        nursery
          ? 0.08 + random() * 0.16
          : 0.33 + 0.27 * variety + random() * 0.1,
        0.58,
        0.4 + random() * 0.3,
      )
      fans.setColorAt(index, color)
      fans.setMatrixAt(index++, stem.matrix)
    }
  }
  fans.castShadow = fans.receiveShadow = true
  scene.add(fans)
}

export function garden(scene, random, planters) {
  const pond = new Water(new T.CircleGeometry(4.6, 128), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: waterNormals(),
    waterColor: 0x0d494f,
    sunColor: 0xffefd0,
    distortionScale: 0.74,
    sunDirection: new T.Vector3(0.4, 0.8, -0.4).normalize(),
  })
  pond.material.uniforms.size.value = 9
  const impact = new T.Vector3(0, 0, -100)
  pond.material.uniforms.impact = { value: impact }
  pond.material.fragmentShader =
    'uniform vec3 impact;\n' +
    pond.material.fragmentShader
      .replace(
        'vec3 surfaceNormal =',
        `
    float age=time/.55-impact.z;
    vec2 radial=worldPosition.xz-impact.xy;
    float delta=length(radial)-age*1.7;
    noise.xy+=radial/max(.01,length(radial))*cos(delta*13.)*exp(-delta*delta*2.-age)*.8;
    vec3 surfaceNormal =`,
      )
      .replace(
        'vec3 outgoingLight = albedo;',
        `
      // Refract the tiled liner through the disturbed surface.
      vec2 bed=worldPosition.xz+.26*surfaceNormal.xz-.38*eyeDirection.xz;
      float radius=length(bed-vec2(.0,-7.7));
      vec2 cell=abs(fract(bed*2.65)-.5);
      float grout=smoothstep(.47,.5,max(cell.x,cell.y));
      float ripple=texture2D(normalSampler,bed*.09+time*.015).x+
                   texture2D(normalSampler,bed*.18-time*.022).y-1.;
      vec3 floorColor=waterColor*(.64+smoothstep(3.35,4.6,radius)*1.45+
            .44*exp(-abs(ripple)*80.)-.19*grout);
      vec3 outgoingLight=mix(floorColor*(.25+.75*theta), reflectionSample, reflectance+.076)
          +specularLight*.13;
    `,
      )
  pond.rotation.x = -Math.PI / 2
  pond.position.set(0, 0.49, -7.7)
  scene.add(pond)
  const liner = new T.Mesh(
    new T.CylinderGeometry(4.94, 5.22, 0.34, 128),
    new T.MeshStandardMaterial({
      color: 0x18252d,
      metalness: 0.64,
      roughness: 0.35,
    }),
  )
  liner.position.set(0, 0.298, -7.7)
  scene.add(liner)
  const edge = new T.Mesh(
    new T.TorusGeometry(4.6, 0.082, 16, 128),
    new T.MeshStandardMaterial({
      color: 0x678593,
      roughness: 0.22,
      metalness: 0.84,
    }),
  )
  edge.rotation.x = Math.PI / 2
  edge.position.copy(pond.position)
  scene.add(edge)
  const rim = new T.Mesh(
    new T.TorusGeometry(4.68, 0.022, 8, 128),
    new T.MeshBasicMaterial({ color: new T.Color(0.05, 1.8, 2.3) }),
  )
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, 0.528, -7.7)
  scene.add(rim)
  const strips = new T.InstancedMesh(
    new T.BoxGeometry(0.48, 0.095, 0.23),
    edge.material,
    56,
  )
  const tile = new T.Object3D()
  for (let i = 0; i < strips.count; i++) {
    const a = (i * Math.PI * 2) / strips.count
    tile.position.set(Math.sin(a) * 4.86, 0.54, Math.cos(a) * 4.86 - 7.7)
    tile.rotation.y = a
    tile.updateMatrix()
    strips.setMatrixAt(i, tile.matrix)
  }
  strips.receiveShadow = true
  scene.add(strips)
  const clock = { value: 0 }
  fans(scene, planters, random, clock)
  function frond(rows, columns) {
    const blade = new T.PlaneGeometry(1, 1, columns, rows)
    const pos = blade.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) + 0.5,
        x = pos.getX(i)
      pos.setXYZ(
        i,
        (x + 0.065 * Math.sin(t * 6.2)) *
          Math.sin(t * Math.PI) ** 0.83 *
          (1 - 0.19 * Math.sin(t * 38 + x) ** 8),
        t - 0.58 * t * t + 0.065 * x * Math.sin(t * 8),
        t * t * 0.78 +
          Math.abs(x) *
            (0.22 + 0.06 * Math.cos(39 * t)) *
            Math.sin(t * Math.PI),
      )
    }
    blade.computeVertexNormals()
    return blade
  }
  const blade = frond(16, 4)
  blade.userData.reflection = frond(6, 2)
  const surface = document.createElement('canvas')
  surface.width = 256
  surface.height = 512
  const context = surface.getContext('2d')
  const gradient = context.createLinearGradient(0, 0, 0, 512)
  gradient.addColorStop(0, '#c7ffff')
  gradient.addColorStop(0.45, '#9fd1b5')
  gradient.addColorStop(1, '#324249')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 512)
  for (let y = 0; y < 600; y += 8) {
    context.strokeStyle = 'rgba(220,255,229,' + (0.12 + random() * 0.36) + ')'
    context.beginPath()
    context.moveTo(0, y - 66)
    context.quadraticCurveTo(100, y - 30, 128, y)
    context.quadraticCurveTo(156, y - 30, 256, y - 66)
    context.stroke()
  }
  for (let y = 0; y < 512; y++) {
    context.fillStyle = 'rgba(16,42,35,.28)'
    context.fillRect(128 + 126 * Math.cos(y * 4.851), y, 2, 3)
  }
  context.fillStyle = '#c2ffdb'
  context.fillRect(126, 0, 4, 512)
  const veins = new T.CanvasTexture(surface)
  const leaf = new T.MeshStandardMaterial({
    map: veins,
    bumpMap: veins,
    bumpScale: 0.012,
    side: T.DoubleSide,
    roughness: 0.45,
    emissiveMap: veins,
    emissive: 0x07170f,
  })
  leaf.map.colorSpace = T.SRGBColorSpace
  leaf.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      float phase=windTime*1.8+instanceMatrix[3].x*.64+instanceMatrix[3].z*.42;
      transformed.x+=position.y*position.y*(.36*sin(phase)+.12*sin(phase*2.4));
    `,
      )
  }
  const plants = new T.InstancedMesh(blade, leaf, 1400)
  const stem = new T.Object3D()
  const color = new T.Color()
  for (let i = 0; i < plants.count; i++) {
    const angle = 0.71 + (Math.floor(i / 20) / 69) * (2 * Math.PI - 1.42)
    const radius = 4.96 + random() * 0.21
    const height = random() ** 2 * 1.52 + 0.35
    stem.position.set(
      radius * Math.sin(angle),
      0.32,
      -7.7 + radius * Math.cos(angle),
    )
    stem.rotation.set(
      random() * 0.79 - 0.63,
      i * 2.4,
      0.32 * Math.sin(i * 3.7),
      'YXZ',
    )
    stem.scale.set(height * (0.16 + 0.063 * Math.cos(i)), height, height * 0.73)
    stem.updateMatrix()
    plants.setMatrixAt(i, stem.matrix)
    plants.setColorAt(
      i,
      color.setHSL(0.235 + random() * 0.23, 0.42, 0.16 + random() * 0.31),
    )
  }
  plants.castShadow = plants.receiveShadow = true
  scene.add(plants)
  const pollen = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 390 },
        () =>
          new T.Vector3(random() * 12 - 6, random() * 4, random() * 7 - 3.5),
      ),
    ),
    new T.PointsMaterial({
      size: 0.026,
      color: 0xffda92,
      transparent: true,
      opacity: 0.75,
    }),
  )
  scene.add(pollen)
  const wood = new T.MeshStandardMaterial({
    color: 0x635449,
    roughness: 0.82,
    bumpMap: leaf.bumpMap,
    bumpScale: 0.026,
  })
  const crown = new T.InstancedMesh(blade, leaf, 360)
  for (const side of [-1, 1]) {
    const x = side * 5.6,
      z = -8
    const path = new T.CatmullRomCurve3([
      new T.Vector3(x, 0, z),
      new T.Vector3(x + 0.3, 2, z - 0.5),
      new T.Vector3(x - 0.3, 3.5, z),
      new T.Vector3(x, 5, z),
    ])
    const bark = new T.TubeGeometry(path, 48, 1, 16)
    const position = bark.attributes.position
    const offset = new T.Vector3()
    for (let row = 0; row <= 48; row++) {
      const t = row / 48,
        centre = path.getPointAt(t)
      for (let col = 0; col <= 16; col++) {
        const i = row * 17 + col
        const width =
          0.085 +
          0.16 * (1 - t) +
          0.16 * Math.exp(-t * 13) +
          0.019 * Math.sin(col * Math.PI * 0.75 + 6 * t)
        offset
          .fromBufferAttribute(position, i)
          .sub(centre)
          .multiplyScalar(width)
          .add(centre)
        position.setXYZ(i, offset.x, offset.y, offset.z)
      }
    }
    bark.computeVertexNormals()
    const trunk = new T.Mesh(bark, wood)
    trunk.castShadow = true
    scene.add(trunk)
    const branches = []
    for (let n = 0; n < 9; n++) {
      const base = path.getPointAt(0.5 + 0.05 * n)
      const tip = new T.Vector3(
        x + Math.cos(n * 2.4) * 1.12,
        3.55 + 0.19 * n,
        z + Math.sin(n * 2.4) * 1.12,
      )
      const limb = new T.Mesh(
        new T.CylinderGeometry(0.033, 0.105, base.distanceTo(tip), 8),
        wood,
      )
      limb.position.lerpVectors(base, tip, 0.5)
      limb.quaternion.setFromUnitVectors(
        T.Object3D.DEFAULT_UP,
        tip.clone().sub(base).normalize(),
      )
      scene.add(limb)
      branches.push(tip)
    }
    for (let j = 0; j < 180; j++) {
      const i = j + (side === 1 ? 180 : 0)
      stem.position.copy(branches[j % 9])
      stem.position.y += random() * 0.12
      stem.rotation.set(random() * 1.5 - 0.55, i * 2.4, 0, 'YXZ')
      stem.scale.set(
        0.31 + Math.cos(i) * 0.105,
        1.3 + random(),
        1.46 + Math.sin(i * 1.7) * 0.4,
      )
      stem.updateMatrix()
      crown.setMatrixAt(i, stem.matrix)
      crown.setColorAt(
        i,
        color.setHSL(0.31 + random() * 0.17, 0.57, 0.23 + random() * 0.25),
      )
    }
  }
  crown.castShadow = true
  scene.add(crown)
  return (camera, time, splash) => {
    if (splash) impact.set(splash.x, splash.z, time)
    pond.visible = camera.position.length() < 24 || camera.position.y > 3
    clock.value = time
    pond.material.uniforms.time.value = time * 0.55
    pollen.position.set(
      Math.sin(time * 0.62),
      1 + Math.sin(time * 0.84) * 0.35,
      -7,
    )
  }
}
