import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Keep the diffuse bounce stable. Only the specular lobe uses the live capture.
const lighting =
  `
uniform samplerCube localColour;
uniform highp samplerCube localDepth;
uniform bool reflecting;
uniform vec2 captureRange;
#ifdef GALLERY
uniform sampler2D mirrorMap;
uniform mat4 mirrorVP;
uniform vec4 mirrorPlane;
#endif
` +
  T.ShaderChunk.envmap_physical_pars_fragment.replace(
    'return envMapColor.rgb * envMapIntensity;',
    `
  if (reflecting) {
    vec3 origin = -vViewPosition * mat3(viewMatrix);
    float z = textureLod(localDepth,reflectVec,0.).r;
    vec3 face = abs(reflectVec);
    float depth = captureRange.x / (1.-z*captureRange.y) / max(face.x,max(face.y,face.z));
    vec3 side = origin - dot(origin,reflectVec)*reflectVec;
    // Bound the correction where neighbouring samples cross a depth edge.
    vec3 hit = reflectVec + side / (depth+2.*length(origin))*(1.-smoothstep(4.,13.,length(origin)));
    float lod = log2(1.+roughness*roughness*220.);
    vec3 dynamicLight = textureLod(localColour,hit,lod).rgb;
    #ifdef GALLERY
      vec3 N = normal * mat3(viewMatrix);
      float align = abs(dot(N,mirrorPlane.xyz));
      if(align>.94){
        vec4 clip = mirrorVP*vec4(reflectVec,0.);
        vec2 uv = .5+.5*clip.xy/max(.001,clip.w);
        vec2 edge = min(uv,1.-uv);
        float w = smoothstep(.94,1.,align) * smoothstep(.0,.10,min(edge.x,edge.y));
        float gap = abs(dot(origin+cameraPosition,mirrorPlane.xyz)+mirrorPlane.w);
        w *= (1.-smoothstep(.02,.5,gap))*(1.-smoothstep(6.,10.,length(origin)));
        dynamicLight=mix(dynamicLight,textureLod(mirrorMap,uv,0.).rgb,w);
      }
    #endif
    envMapColor.rgb = mix(envMapColor.rgb,dynamicLight,1.-smoothstep(.32,.74,roughness));
  }
  return envMapColor.rgb * envMapIntensity;
  `,
  )

export function reflections(renderer, { scene, windows, windowGlass }) {
  const size = 320,
    near = 0.065,
    far = 1250
  const target = new T.WebGLCubeRenderTarget(size, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.CubeDepthTexture(size),
  })
  const probe = new T.CubeCamera(near, far, target)
  let face = 0
  const mirror = new Reflector(new T.PlaneGeometry(), {
    textureWidth: 1024,
    textureHeight: 576,
    multisample: 0,
    clipBias: 0.001,
  })
  const look = new T.Vector3(),
    delta = new T.Vector3(),
    normal = new T.Vector3()
  const pool = scene.children.find((child) => child.isWater)
  // Draw water while the cheaper reflection meshes are bound, before the main pass.
  const drawWater = pool.onBeforeRender
  const frustum = new T.Frustum()
  const vp = new T.Matrix4()
  pool.onBeforeRender = () => {}
  const uniforms = {
    localColour: { value: null },
    localDepth: { value: null },
    reflecting: { value: false },
    captureRange: { value: new T.Vector2(near, 1 - near / far) },
    mirrorPlane: { value: new T.Vector4() },
    mirrorVP: { value: new T.Matrix4() },
    mirrorMap: { value: null },
  }
  const materials = new Set()
  const simplified = []
  scene.traverse((mesh) => {
    const { material } = mesh
    if (material?.metalness > 0.25) materials.add(material)
  })
  for (const material of materials) {
    if (material === windowGlass) material.defines.GALLERY = 1
    const compile = material.onBeforeCompile
    const key = 'local' + material.customProgramCacheKey()
    material.customProgramCacheKey = () => key
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <envmap_physical_pars_fragment>',
        lighting,
      )
    }
  }
  T.DefaultLoadingManager.onLoad = () => {
    simplified.length = 0
    scene.traverse((mesh) => {
      const { geometry } = mesh
      if (geometry?.userData.reflection) simplified.push({ mesh, geometry })
    })
    const pmrem = new T.PMREMGenerator(renderer)
    const visible = pool.visible
    pool.visible = false
    try {
      scene.environment = pmrem.fromScene(scene, 0, near, far, {
        position: new T.Vector3(0, 2.5, 8),
      }).texture
    } finally {
      pool.visible = visible
      pmrem.dispose()
    }
  }
  return (camera) => {
    camera.getWorldDirection(look)
    let closest = 0,
      pane
    for (const candidate of windows) {
      delta.subVectors(candidate.position, camera.position)
      const distance = delta.length()
      if (distance > 10) continue
      const score =
        (delta.dot(look) / Math.max(0.01, distance) - 0.58) / (distance + 1)
      if (score > closest) {
        pane = candidate
        closest = score
      }
    }
    const movement = probe.position.distanceToSquared(camera.position)
    probe.position.copy(camera.position)
    const visible = pool.visible
    // The water has its own mirror pass. Avoid recursive captures and feedback.
    pool.visible = false
    uniforms.reflecting.value = false
    uniforms.mirrorMap.value =
      uniforms.localColour.value =
      uniforms.localDepth.value =
        null
    uniforms.mirrorPlane.value.set(0, 0, 0, 0)
    const autoUpdate = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    for (const { mesh, geometry } of simplified)
      mesh.geometry = geometry.userData.reflection
    const previous = renderer.getRenderTarget()
    try {
      // At rest, only moving objects need to propagate through the cubemap.
      if (probe.coordinateSystem === null || movement > 9)
        probe.update(renderer, scene)
      else {
        probe.updateMatrixWorld()
        const faces = movement < 0.0001 ? 1 : 2
        for (let i = 0; i < faces; i++) {
          target.texture.mipmapsAutoUpdate = i === faces - 1
          renderer.setRenderTarget(target, face)
          renderer.render(scene, probe.children[face])
          face = (face + 1) % 6
        }
        renderer.setRenderTarget(previous)
      }
      if (visible) {
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        if (frustum.setFromProjectionMatrix(vp).intersectsObject(pool)) {
          drawWater.call(pool, renderer, scene, camera)
          pool.visible = false
        }
      }
      if (pane) {
        normal.copy(pane.normal)
        if (delta.subVectors(camera.position, pane.position).dot(normal) < 0)
          normal.negate()
        mirror.position.copy(pane.position)
        mirror.rotation.y = Math.atan2(normal.x, normal.z)
        mirror.updateMatrixWorld()
        mirror.onBeforeRender(renderer, scene, camera)
        const reflected = mirror.getReflectionCamera(camera)
        uniforms.mirrorVP.value.multiplyMatrices(
          reflected.projectionMatrix,
          reflected.matrixWorldInverse,
        )
        uniforms.mirrorPlane.value.set(
          normal.x,
          normal.y,
          normal.z,
          -normal.dot(pane.position),
        )
        uniforms.mirrorMap.value = mirror.getRenderTarget().texture
      }
    } finally {
      renderer.setRenderTarget(previous)
      for (const { mesh, geometry } of simplified) mesh.geometry = geometry
      renderer.shadowMap.autoUpdate = autoUpdate
      pool.visible = visible
    }
    uniforms.localColour.value = target.texture
    uniforms.localDepth.value = target.depthTexture
    uniforms.reflecting.value = true
  }
}
