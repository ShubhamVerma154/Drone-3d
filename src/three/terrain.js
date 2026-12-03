// Procedural mountain heightfield shared by the mesh and the hotspot pins.

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

export function vnoise(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1
}

function ridged(x, y, oct = 5) {
  let sum = 0
  let amp = 0.5
  let freq = 1
  let prev = 1
  for (let o = 0; o < oct; o++) {
    let n = 1 - Math.abs(vnoise(x * freq, y * freq))
    n *= n
    sum += n * amp * prev
    prev = n
    freq *= 2.03
    amp *= 0.5
  }
  return sum
}

const g = (x, z, cx, cz, sx, sz) => Math.exp(-((x - cx) ** 2 / sx + (z - cz) ** 2 / sz))

export const EXTENT = { x0: -14, x1: 14, z0: -13, z1: 8 }

export function heightAt(x, z) {
  const mass =
    6.2 * g(x, z, 0.4, -3.6, 30, 18) +
    3.4 * g(x, z, 6.4, -6.5, 16, 12) +
    1.5 * g(x, z, -8, -4.5, 22, 16) +
    0.9 * g(x, z, -3.5, 4.2, 22, 8) +
    0.8 * g(x, z, 7, 3, 18, 10)
  // light domain warp so ridges bend like eroded rock rather than a grid
  const wx = x + 1.4 * vnoise(x * 0.12 + 11, z * 0.12)
  const wz = z + 1.4 * vnoise(x * 0.12, z * 0.12 + 5)
  // big ridges shape the massif, fine ridges add gullies without spiky peaks
  const big = ridged(wx * 0.11 + 3.1, wz * 0.11 + 7.7, 3)
  const fine = ridged(wx * 0.32 + 1.3, wz * 0.32 + 4.1, 4)
  return (mass * (1.0 + 0.9 * big) + big * 1.4 + fine * (0.55 + 0.16 * mass)) * 1.2 - 1
}
