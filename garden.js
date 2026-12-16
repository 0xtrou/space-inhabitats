import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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

function grove(scene, planters, random, clock) {
  const fronds = [],
    leaves = [],
    limbs = []
  const add = (list, x, y, z, width, height, angle, tilt, tint) =>
    list.push({ x, y, z, width, height, angle, tilt, tint })
  for (const { x, y, z, h } of planters) {
    const a = 2.4 * x + z
    const blue = x > -23 || Math.abs(z) > 9
    const color = blue ? 0x87dfff : 0xffc780
    add(leaves, x, y, z, h * 0.68, h * 0.88, a, 0, color)
    if (h > 1.12) {
      for (let k = 0; k < 3; k++) {
        const b = a + 2.09 * k
        add(
          leaves,
          x + 0.18 * Math.cos(b),
          y,
          z + 0.18 * Math.sin(b),
          h * 0.58,
          h * (0.47 + 0.11 * k),
          b,
          0.36,
          blue ? 0x7acbea : 0xadffac,
        )
      }
    }
    for (let j = 0; j < 3; j++) {
      const b = a + j * 2.09
      add(
        fronds,
        x + 0.16 * h * Math.cos(b),
        y,
        z + 0.16 * h * Math.sin(b),
        h * 0.63,
        h * (0.23 + 0.2 * random()),
        b,
        0.16,
        blue ? 0x71eafe : 0xffea97,
      )
    }
  }
  for (let i = 0; i < 123; i++) {
    const a = 0.71 + (i * (2 * Math.PI - 1.42)) / 122
    const r = 5.13 + random() * 0.22
    const h = 0.39 + random() ** 2 * 0.89
    add(
      i % 3 ? fronds : leaves,
      Math.sin(a) * r,
      0.4,
      Math.cos(a) * r - 7.7,
      0.61 + random() * 0.52,
      h,
      a + i * 2.4,
      random() * 0.22,
      i % 4 ? 0x96f3ce : 0xe8ed89,
    )
  }

  // A curved, fluted branch tapers down to its growing tip.
  function branch(points, root, tip, segments) {
    const curve = new T.CatmullRomCurve3(points)
    const tube = new T.TubeGeometry(curve, segments, 1, 12)
    const { position, uv } = tube.attributes
    const p = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const t = uv.getX(i),
        u = uv.getY(i)
      const centre = curve.getPointAt(t)
      const radius =
        T.MathUtils.lerp(root, tip, Math.sqrt(t)) *
        (1 + 0.11 * Math.sin(u * Math.PI * 12 + 5 * t))
      p.fromBufferAttribute(position, i)
        .sub(centre)
        .multiplyScalar(radius)
        .add(centre)
      position.setXYZ(i, p.x, p.y, p.z)
      uv.setXY(i, u, (t * curve.getLength()) / 1.6)
    }
    tube.computeVertexNormals()
    limbs.push(tube)
    return curve
  }
  for (const side of [-1, 1]) {
    const x = 5.6 * side
    const at = (dx, y, dz) => new T.Vector3(x + side * dx, y, dz - 8)
    const trunk = branch(
      [
        at(0, 0.12, 0),
        at(0.27, 1.5, -0.14),
        at(-0.16, 3, -0.32),
        at(0.38, 4.1, -0.14),
        at(0.09, 5.35, 0.55),
      ],
      0.44,
      0.044,
      40,
    )
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + side,
        base = trunk.getPointAt(0.36 + 0.049 * i)
      const reach = (1.58 + random() * 1.18) * (1 - i * 0.035)
      const end = base
        .clone()
        .add(
          new T.Vector3(
            Math.sin(a) * reach,
            0.65 + random() * 0.77,
            Math.cos(a) * reach,
          ),
        )
      const bend = base.clone().lerp(end, 0.53)
      bend.y -= 0.34
      const fork = branch([base, bend, end], 0.118 - i * 0.004, 0.018, 12)
      add(fronds, end.x, end.y, end.z, 1.28, 0.86, a, 0.51, 0xb7e099)
      for (let j = 0; j < 4; j++) {
        const start = fork.getPointAt(0.3 + j * 0.19)
        const tip = start
          .clone()
          .add(
            new T.Vector3(
              0.39 * Math.sin(a + j * 2),
              0.18 + random() * 0.34,
              0.46 * Math.cos(a + j * 2),
            ),
          )
        branch([start, tip], 0.034, 0.008, 4)
        add(
          j % 3 ? leaves : fronds,
          tip.x,
          tip.y,
          tip.z,
          0.85 + random() * 0.75,
          0.52 + random() * 0.65,
          a + j * 2,
          random() * 0.92,
          j % 3 ? 0xbbf8b6 : 0x7adfd6,
        )
      }
    }
  }
  const maps = ['/bark.webp', '/bark-normal.webp'].map((path) => {
    const map = new T.TextureLoader().load(path)
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
  })
  maps[0].colorSpace = T.SRGBColorSpace
  const trunk = new T.Mesh(
    mergeGeometries(limbs),
    new T.MeshStandardMaterial({
      map: maps[0],
      normalMap: maps[1],
      roughness: 0.87,
    }),
  )
  trunk.castShadow = trunk.receiveShadow = true
  scene.add(trunk)

  const models = new GLTFLoader()
  for (const [id, spots] of [
    ['fern_02', fronds],
    ['calathea_orbifolia_01', leaves],
  ]) {
    models.load('/' + id + '.glb', ({ scene: source }) => {
      const variants = source.children
      const { material } = variants[0]
      material.alphaTest = 0.43
      material.map.anisotropy = 4
      material.alphaToCoverage = true
      material.onBeforeCompile = (shader) => {
        shader.uniforms.clock = clock
        shader.vertexShader =
          'uniform float clock;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          vec3 transformed=position;
          vec3 root=instanceMatrix[3].xyz;
          if(length(vec2(abs(root.x)-32.,root.z))<12.55 || length(root.xz)<17.5){
            float phase=clock*1.45+root.x*.72+root.z*.49;
            transformed.xz+=position.y*position.y*vec2(.21*sin(phase)+.076*sin(2.2*phase+position.z*16.),.095*cos(phase));
          }
        `,
          )
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
          float chlorophyll=diffuseColor.g;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(chlorophyll),.47);
          diffuseColor.rgb*=vec3(1.18,1.45,1.68);
          #include <color_fragment>
        `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
          float rim=pow(1.-saturate(dot(normal,geometryViewDir)),2.);
          vec3 sunDir=mat3(viewMatrix)*normalize(vec3(51.,24.,-85.));
          float scatter=pow(saturate(dot(-geometryViewDir,sunDir)),3.)*abs(dot(normal,sunDir));
          outgoingLight+=diffuseColor.rgb*(.22+.62*rim+(!gl_FrontFacing ? .42 : .0)+scatter*1.95);
          #include <opaque_fragment>
        `,
          )
      }
      variants.forEach(({ geometry }, k) => {
        geometry.computeBoundingBox()
        const size = geometry.boundingBox.getSize(new T.Vector3())
        const group = spots.filter((_, i) => i % variants.length === k)
        const plants = new T.InstancedMesh(geometry, material, group.length)
        plants.name = id + ' / ' + k
        const stem = new T.Object3D()
        group.forEach(({ x, y, z, width, height, angle, tilt, tint }, i) => {
          stem.position.set(x, y, z)
          stem.rotation.set(tilt, angle, 0.08 * Math.sin(i), 'YXZ')
          stem.scale.set(width / size.x, height / size.y, width / size.x)
          stem.updateMatrix()
          plants.setMatrixAt(i, stem.matrix)
          plants.setColorAt(
            i,
            new T.Color(tint).multiplyScalar(1.2 + 0.32 * Math.cos(i * 2.7)),
          )
        })
        plants.castShadow = plants.receiveShadow = true
        scene.add(plants)
      })
    })
  }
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
  grove(scene, planters, random, clock)
  const pollen = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 390 },
        () =>
          new T.Vector3(random() * 12 - 6, random() * 4, random() * 7 - 3.5),
      ),
    ),
    new T.PointsMaterial({
      size: 0.014,
      color: 0xffda92,
      transparent: true,
      opacity: 0.75,
    }),
  )
  scene.add(pollen)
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
