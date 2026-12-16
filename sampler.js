import * as T from 'three'

// Two rigid links. Keep the pipette vertical while the elbow clears the vials.
export function sampler(base, { shell, pipe, metal, rubber, copper, led }) {
  function piece(parent, shape, material, x, y, z, w, h, d, rx = 0) {
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.rotation.x = rx
    mesh.scale.set(w, h, d)
    mesh.castShadow = mesh.receiveShadow = material.isMeshStandardMaterial
    parent.add(mesh)
  }
  function joint(parent, height, radius) {
    const pivot = new T.Group()
    parent.add(pivot)
    pivot.position.y = height
    piece(pivot, pipe, rubber, 0, 0, 0, radius, 0.26, radius, Math.PI / 2)
    for (const [z, r, mat] of [
      [-0.14, 1, metal],
      [-0.16, 0.82, copper],
      [-0.165, 0.68, rubber],
      [-0.18, 0.42, led],
      [-0.187, 0.32, metal],
    ])
      piece(
        pivot,
        pipe,
        mat,
        0,
        0,
        z,
        r * radius,
        0.024,
        r * radius,
        Math.PI / 2,
      )
    return pivot
  }
  function link(parent, length, width) {
    piece(parent, shell, metal, 0, length * 0.49, 0, width, length, 0.19)
    piece(
      parent,
      shell,
      rubber,
      0,
      length * 0.5,
      -0.095,
      width * 0.64,
      length * 0.62,
      0.031,
    )
    piece(
      parent,
      shell,
      copper,
      0,
      length * 0.5,
      -0.11,
      width * 0.28,
      length * 0.56,
      0.018,
    )
    for (const side of [-1, 1]) {
      piece(
        parent,
        pipe,
        rubber,
        side * width * 0.58,
        length * 0.5,
        0.045,
        0.021,
        length * 0.82,
        0.021,
      )
      piece(
        parent,
        pipe,
        copper,
        side * width * 0.58,
        length * 0.45,
        0.045,
        0.032,
        length * 0.38,
        0.032,
      )
    }
  }
  const a = 0.78,
    b = 0.69
  const shoulder = joint(base, 0.34, 0.157)
  link(shoulder, a, 0.21)
  const elbow = joint(shoulder, a, 0.14)
  link(elbow, b, 0.16)
  const wrist = joint(elbow, b, 0.095)
  for (const [y, r, h, mat] of [
    [-0.13, 0.089, 0.18, rubber],
    [-0.174, 0.091, 0.018, led],
    [-0.22, 0.067, 0.069, metal],
    [-0.28, 0.036, 0.09, copper],
    [-0.36, 0.011, 0.09, metal],
  ])
    piece(wrist, pipe, mat, 0, y, 0, r, h, r)
  return (time) => {
    const sweep = Math.cos(time * 1.12)
    const x = 0.94 + 0.36 * sweep
    const y = 0.61 - 0.335 * sweep ** 8
    const bend = Math.acos((x * x + y * y - a * a - b * b) / (2 * a * b))
    shoulder.rotation.z =
      Math.atan2(y, x) +
      Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend)) -
      Math.PI / 2
    elbow.rotation.z = -bend
    wrist.rotation.z = bend - shoulder.rotation.z
  }
}
