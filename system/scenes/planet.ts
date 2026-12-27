import type { Geometry } from '../geometry.js'
import { randomSource } from '../random.js'

// Coordinates share the valley's tangent plane. The renderer applies the curvature.
export function ocean(g: Geometry) {
  const random = randomSource(923)
  const colors = ['#1e91c9', '#1587bf', '#1d9bd2', '#1c8bc4', '#168bc8']
  const point = (x: number, z: number): [number, number, number] => [x, -0.61, z]
  for (let z = -60; z < 60; z += 3)
    for (let x = -60; x < 60; x += 3) {
      const a = point(x, z),
        b = point(x + 3, z),
        c = point(x + 3, z + 3),
        d = point(x, z + 3)
      const depth =
        0.5 + 0.23 * Math.cos(x * 0.164 + Math.sin(z * 0.24)) + 0.21 * Math.sin(z * 0.26 - x * 0.07)
      const tint = () => colors[Math.min(4, Math.floor(depth * 3.2 + random() * 1.85))]!
      g.face([a, b, c], tint())
      g.face([a, c, d], tint())
    }
}

export function archipelago(g: Geometry) {
  for (const [x, z, size] of [
    [-17, -23, 9],
    [19, -19, 6],
    [4, -31, 8],
    [-30, 9, 6],
    [28, 14, 8],
    [3, 29, 10],
  ] as const) {
    g.tier(x, -0.627, z, size * 1.32, 0.092, size * 1.29, '#51c5cb', 8, 0.743)
    g.tier(x, -0.535, z, size * 1.19, 0.081, size * 1.154, '#9ee6ce', 7, 0.746)
    g.tier(x, -1.4, z, size + 1, 1.6, size, '#ffda85', 7, 0.72)
    g.tier(x, 0.2, z, size, 0.73, size * 0.86, '#8dc946', 7, 0.71)
    g.tier(x, 0.92, z, size * 0.74, 1.43, size * 0.37, '#598f57', 8, 0.68)
    g.tier(x, 0.174, z, size * 1.065, 0.041, size * 1.03, '#f8dc9c', 7, 0.73)
    for (const side of [-1, 1]) {
      const u = x + size * 0.18 * side
      g.tier(u, 0.863, z + size * 0.16, 0.28 * size, 0.86, 0.132 * size, '#6aa54d', 6, 0.79)
      g.tier(u, 0.93, z, 2.5, 2.7, 0.1, '#107562', 6)
      g.tier(u, 2.1, z, 1.9, 2, 0.05, '#31bc73', 6)
    }
  }
}

// High-altitude cloud banks stay off the road and clear the camera on descent.
export function cirrus(g: Geometry) {
  for (const [x, z] of [
    [-21, 10],
    [19, 14],
    [12, -18],
    [-12, -14],
    [-4, 23],
    [30, -8],
    [-32, -8],
  ] as const) {
    for (let i = -2; i <= 2; i++) {
      const h = 2.6 - Math.abs(i) * 0.65
      g.tier(x + i * 1.7, 5, z + Math.cos(i * 2) * 0.45, 3.4, h * 0.55, 3.7, '#b4e0f5', 7, 0.82)
      g.tier(
        x + i * 1.7,
        5 + h * 0.55,
        z + Math.cos(i * 2) * 0.45,
        3.7,
        h * 0.65,
        1.9,
        '#ffffff',
        7,
        0.82,
      )
    }
  }
}
