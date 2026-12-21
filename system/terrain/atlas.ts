import { randomSource } from '../random.js'
export type Point = [number, number]
// Clockwise coastlines in the shared x/z plane. The two outer regions extend
// past the viewport so the chart reads as part of a larger world.
const outline: Record<'Vara' | 'Ethereum' | 'BSC', Point[]> = {
  Vara: [
    [-13, -3],
    [-11, -1],
    [-9, -0.7],
    [-8, 1],
    [-6, 1.4],
    [-5, 3],
    [-3, 3.6],
    [-3.6, 5.6],
    [-2, 7],
    [0.2, 6.5],
    [2, 5],
    [4, 6],
    [6, 5],
    [8, 5.6],
    [9, 4],
    [11, 4.3],
    [13, 3],
    [12, 1.7],
    [13, 0.3],
    [11, -1],
    [10, -2.6],
    [8, -2.3],
    [7, -3.5],
    [8, -5],
    [6.6, -6],
    [5, -4.7],
    [4, -3],
    [2, -2.7],
    [0.4, -3.6],
    [1, -5.1],
    [-1, -5.7],
    [-3, -5.2],
    [-5, -6.6],
    [-7, -6],
    [-7.5, -4.7],
    [-9, -4.4],
    [-10, -5.6],
    [-11.5, -5],
    [-11.4, -4],
  ],
  Ethereum: [
    [-25, -1],
    [-28, 3],
    [-38, 2],
    [-42, 35],
    [-7, 38],
    [-8, 25],
    [-4, 21],
    [-2, 17],
    [-5, 14],
    [-4, 10],
    [-6, 8],
    [-5.4, 6],
    [-6.5, 4.5],
    [-8, 4],
    [-10, 1.3],
    [-12, 1.6],
    [-14, -0.3],
    [-17, 0.2],
    [-19, -2.6],
  ],
  BSC: [
    [6, -36],
    [3, -26],
    [8, -22],
    [6, -18],
    [10, -15],
    [9, -11],
    [8, -9],
    [10, -7],
    [10.4, -5],
    [12, -4],
    [14, -1.7],
    [16, -2.2],
    [18, 2],
    [22, 1],
    [26, 5],
    [40, 3],
    [42, -38],
  ],
}
// Break up long straight edges, preserving a common shoreline for surf and picking.
function shoreline(ring: Point[]) {
  const random = randomSource(570)
  const result: Point[] = []
  ring.forEach(([x, z], i) => {
    const [a, b] = ring[(i + 1) % ring.length]!
    const dx = a - x,
      dz = b - z,
      length = Math.hypot(dx, dz)
    const steps = Math.max(2, Math.round(length / 0.54))
    for (let j = 0; j < steps; j++) {
      const t = (j + 0.32) / steps
      const r = ((random() - 0.5) * 0.26) / length
      result.push([x + t * dx + r * dz, z + t * dz - r * dx])
    }
  })
  return result
}
export const coast = {
  Vara: shoreline(outline.Vara),
  Ethereum: shoreline(outline.Ethereum),
  BSC: shoreline(outline.BSC),
}
export const desert: Point[] = [
  [4, -1.6],
  [5, 0.2],
  [4.4, 1.7],
  [6, 3],
  [7.8, 4.7],
  [9, 3.3],
  [11, 3.7],
  [12.3, 2.9],
  [11.4, 1.6],
  [12.2, 0.5],
  [10.4, -0.6],
  [9.8, -2],
  [7.8, -1.7],
  [6.5, -2.7],
]
export const river: Point[] = [
  [1, 3],
  [1.5, 2],
  [0.5, 1.2],
  [0.7, 0.2],
  [0.05, -0.6],
  [0.1, -1.8],
  [-0.55, -2.6],
  [0.25, -3.7],
  [0.8, -4.1],
]
export const roads: Point[][] = [
  [
    [-11, -3],
    [-8, -2.6],
    [-6, -3.8],
    [-4, -4.1],
    [-2, -3],
    [-1, -1.5],
    [2, -1.5],
    [4, -0.6],
    [6, -1],
    [9, 1],
    [11, 1.8],
  ],
  [
    [-8, -2.6],
    [-7, -0.9],
    [-7, 1],
    [-7.5, 1.1],
  ],
  [
    [-2, -3],
    [-1, -4.4],
    [0.35, -4.6],
  ],
  [
    [2, -1.5],
    [3, 0.6],
    [5, 1],
    [6, 3.5],
    [8, 4],
  ],
  [
    [-1, 5],
    [-2, 3.6],
    [-4, 2.2],
    [-6, 1],
    [-7, 1],
  ],
]
