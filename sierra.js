// Adapted from Sierra Water by Rehan (f154e61), MIT. See public/licenses/sierra-water.txt.
// The atrium has one prevailing air current, a short fetch and lunar gravity.
import * as T from 'three'

function rand(seed) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let v = Math.imul(s ^ (s >>> 15), 1 | s)
    v ^= v + Math.imul(v ^ (v >>> 7), 61 | v)
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}
export const periods = [12.8, 3.05]
const waveBands = [
  { length: periods[0], peak: 2.15, heading: 0.48, spread: 3.9, rms: 0.081 },
  { length: periods[1], peak: 0.46, heading: 0.26, spread: 2.25, rms: 0.051 },
]
const tau = 2 * Math.PI,
  cutoff = 0.45
const dispersion = (k) => Math.sqrt(1.62 * k + 0.000074 * k ** 3)
const spatialFrequency = (i, n) => (i < n / 2 ? i : i - n)

// Both bands use the long sea's peak for direction. The second band
// resolves the short tail while keeping its own radial energy spectrum.
const peakK = tau / waveBands[0].peak,
  peakRate = dispersion(peakK)
// Match the integrated power of max(cos(theta),0)^spread. Integrate one
// quadrant once at startup. Divide by sqrt(2*pi) for each Gaussian.
const branchMass = waveBands.map(({ spread }) => {
  const step = Math.PI / 1024
  let sum = 0
  for (let i = 0; i < 512; i++) sum += Math.cos((i + 0.5) * step) ** spread
  return (sum * step) / Math.sqrt(tau)
})

// Directional density relative to the band heading. The existing peak and
// return lobe survive. Shorter waves turn either side of the wind, using
// the wrapped pair in Grainger et al. (2023), Eq. 2.4 and Appendix A.
// The crossfade, finite split and widths are art-directed for this lake.
function windSpread(ca, k, band) {
  const { spread } = waveBands[band]
  let forward = Math.max(0, ca) ** spread
  const weight = T.MathUtils.smoothstep(k / peakK, 1.15, 2.75)
  if (weight > 0) {
    const inv = peakRate / dispersion(k)
    // At 45 degrees the pair contributes equal along- and crosswind
    // slope variance. Wider angles would make crosswind slopes dominate.
    const angle = Math.min(Math.PI / 4, 2 * Math.exp(-2.12 * inv))
    const width = 0.43 - (0.145 / 3) * (4 * inv * inv - inv ** 8)
    const theta = Math.acos(Math.min(1, Math.max(-1, ca)))
    const a = (theta - angle) / width,
      b = (theta + angle) / width
    const c = (theta + angle - tau) / width // nearest wrap on [0,pi]
    const pair =
      ((Math.exp(-0.5 * a * a) +
        Math.exp(-0.5 * b * b) +
        Math.exp(-0.5 * c * c)) *
        branchMass[band]) /
      width
    forward += weight * (pair - forward)
  }
  return 0.012 + 0.96 * forward + 0.08 * Math.max(0, -ca) ** (spread * 0.53)
}

function waveSeeds(n) {
  const data = new Float32Array(4 * n * n),
    random = rand(3847103)

  waveBands.forEach(({ length, peak, heading, rms }, band) => {
    const step = length / n,
      frequency = tau / length,
      kp = tau / peak
    let slopeVariance = 0
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = spatialFrequency(i, n),
          z = spatialFrequency(j, n)
        const m = Math.hypot(x, z)
        if (!m || m >= n * cutoff) continue
        const k = frequency * m,
          ca = (Math.cos(heading) * z + Math.sin(heading) * x) / m
        const directional = windSpread(ca, k, band)
        // The two bands overlap gently. Suppress the high-frequency edge
        // before the Nyquist limit, where differences underresolve the slope.
        const taper = 1 - T.MathUtils.smoothstep(m / n, 0.24, cutoff)
        const density =
          (directional * taper * taper * Math.exp(-1.28 * (kp / k) ** 2)) /
          k ** 4
        const amp = Math.sqrt(-2 * Math.log(Math.max(1e-7, random())) * density)
        const phase = tau * random(),
          idx = 4 * (i + j * n) + 2 * band
        data[idx] = amp * Math.cos(phase)
        data[idx + 1] = amp * Math.sin(phase)
        const dx = Math.sin((tau * x) / n) / step,
          dz = Math.sin((tau * z) / n) / step
        slopeVariance += 0.5 * amp * amp * (dx * dx + dz * dz)
      }
    const factor = rms / Math.sqrt(slopeVariance)
    for (let i = band * 2; i < data.length; i += 4) {
      data[i] *= factor
      data[i + 1] *= factor
    }
  })
  return data
}

const n = 64,
  size = n * n,
  mask = n - 1

// Reverse the three base-four digits while scattering frequency pairs.
// Each axis then needs three in-place radix-four stages in natural order.
const reverse = (i) => ((i & 3) << 4) | (i & 12) | ((i >> 4) & 3)

function twiddles() {
  const w = new Float64Array((n / 4) * 6)
  for (let k = 0; k < n / 4; k++)
    for (let p = 1; p <= 3; p++) {
      const a = (tau * k * p) / n,
        i = 6 * k + 2 * (p - 1)
      w[i] = Math.cos(a)
      w[i + 1] = Math.sin(a)
    }
  return w
}
const turns = twiddles()

// Positive-exponent transform. Keep the sum unscaled as in the shader.
function transform(f, step, line) {
  for (let row = 0; row < n; row++) {
    const start = row * line,
      end = start + n * step
    // A length-four butterfly needs three complex twiddle factors.
    // The 16- and 4-point stages use a subset of the 64-point table.
    for (let group = 1; group < n; group *= 4) {
      const stride = group * step,
        delta = turns.length / group
      for (let base = start; base < end; base += 4 * stride) {
        for (let k = 0, a = base; k < turns.length; k += delta, a += step) {
          const b = a + stride,
            c = b + stride,
            d = c + stride
          const br = f[b] * turns[k] - f[b + 1] * turns[k + 1],
            bi = f[b] * turns[k + 1] + f[b + 1] * turns[k]
          const cr = f[c] * turns[k + 2] - f[c + 1] * turns[k + 3],
            ci = f[c] * turns[k + 3] + f[c + 1] * turns[k + 2]
          const dr = f[d] * turns[k + 4] - f[d + 1] * turns[k + 5],
            di = f[d] * turns[k + 5] + f[d + 1] * turns[k + 4]
          const er = f[a] + cr,
            ei = f[a + 1] + ci,
            fr = f[a] - cr,
            fi = f[a + 1] - ci
          const or = br + dr,
            oi = bi + di,
            gr = br - dr,
            gi = bi - di
          f[a] = er + or
          f[a + 1] = ei + oi
          f[c] = er - or
          f[c + 1] = ei - oi
          f[b] = fr - gi
          f[b + 1] = fi + gr
          f[d] = fr + gi
          f[d + 1] = fi - gr
        }
      }
    }
  }
}

// Frequencies k and -k share a dispersion rate. Store half the lattice
// grouped by squared radius, with a single rotation per shell and band.
function plan(seed) {
  const layers = []
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const index = i + j * n,
        other = (-i & mask) + (-j & mask) * n
      // Both bands and directions use the same radial support.
      if (other <= index || !(seed[4 * index] || seed[4 * index + 1])) continue
      const r = spatialFrequency(i, n) ** 2 + spatialFrequency(j, n) ** 2
      ;(layers[r] ??= []).push(index)
    }
  const shells = [],
    coords = [],
    pairs = []
  for (let r = 1; r < layers.length; r++) {
    if (!layers[r]) continue
    for (const index of layers[r]) {
      const x = index & mask,
        z = Math.floor(index / n)
      coords.push(
        2 * (reverse(x) + n * reverse(z)),
        2 * (reverse(-x) + n * reverse(-z)),
      )
      const i = 4 * index,
        j = 4 * ((-x & mask) + n * (-z & mask))
      // Project the two independent travelling directions onto one
      // Hermitian pair with H(k)=.5*(A(k,t)+conj(A(-k,t))).
      for (let b = 0; b < 4; b += 2) {
        const p = i + b,
          q = j + b
        pairs.push(
          0.5 * (seed[p] + seed[q]),
          0.5 * (seed[p + 1] + seed[q + 1]),
          0.5 * (seed[p + 1] - seed[q + 1]),
          0.5 * (seed[q] - seed[p]),
        )
      }
    }
    const k = tau * Math.sqrt(r)
    shells.push({
      end: coords.length,
      long: dispersion(k / periods[0]),
      short: dispersion(k / periods[1]),
    })
  }
  const indices = new Uint16Array(coords),
    modes = new Float64Array(pairs)
  return function project(f, t) {
    f.fill(0)
    let index = 0,
      p = 0
    for (let i = 0; i < shells.length; i++) {
      const { end, long, short } = shells[i]
      const c = Math.cos(t * long),
        s = Math.sin(t * long)
      const u = Math.cos(t * short),
        v = Math.sin(t * short)
      for (; index < end; p += 8) {
        const a = indices[index++],
          b = indices[index++]
        const x = c * modes[p] + s * modes[p + 1],
          y = c * modes[p + 2] + s * modes[p + 3]
        const z = u * modes[p + 4] + v * modes[p + 5],
          w = u * modes[p + 6] + v * modes[p + 7]
        // H_long + i H_short. One complex inverse FFT yields two heights.
        f[a] = x - w
        f[a + 1] = y + z
        f[b] = x + w
        f[b + 1] = z - y
      }
    }
  }
}

// Keep both fields on the CPU so that float render targets and extra scene
// passes are unnecessary. The two slope pairs share one mipmapped texture.
export function createSpectrum() {
  const project = plan(waveSeeds(n))
  const f = new Float64Array(size * 2)
  const heightData = new Uint16Array(size)
  const slopes = new Uint8ClampedArray(4 * size)
  const height = new T.DataTexture(
    heightData,
    n,
    n,
    T.RedFormat,
    T.HalfFloatType,
  )
  const normals = new T.DataTexture(new Uint8Array(slopes.buffer), n, n)
  for (const map of [height, normals]) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.minFilter = map.magFilter = T.LinearFilter
  }
  normals.minFilter = T.LinearMipmapLinearFilter
  normals.generateMipmaps = true
  const long = (255 * 1.1 * n) / periods[0],
    short = (255 * 1.1 * n) / periods[1]
  let last
  function update(time) {
    if (time === last) return
    last = time
    project(f, time)
    transform(f, 2, 2 * n)
    transform(f, 2 * n, 2)
    for (let i = 0; i < size; i++) {
      const x = i & mask,
        p = i * 2
      const a = x === 0 ? p + 2 * mask : p - 2,
        b = x === mask ? p - 2 * mask : p + 2
      const c = (p - 2 * n) & (2 * size - 1),
        d = (p + 2 * n) & (2 * size - 1)
      heightData[i] = T.DataUtils.toHalfFloat(f[p])
      slopes[2 * p] = 127.5 + long * (f[a] - f[b])
      slopes[2 * p + 1] = 127.5 + long * (f[c] - f[d])
      slopes[2 * p + 2] = 127.5 + short * (f[a + 1] - f[b + 1])
      slopes[2 * p + 3] = 127.5 + short * (f[c + 1] - f[d + 1])
    }
    height.needsUpdate = normals.needsUpdate = true
  }
  return { height, normals, update }
}
