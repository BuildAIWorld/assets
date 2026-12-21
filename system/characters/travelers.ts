import type { Geometry } from '../geometry.js'

export function walkerBody(g: Geometry, shirt?: string) {
  if (shirt) {
    g.tier(0, 0.13, 0, 0.166, 0.16, 0.135, shirt, 7)
    g.box(-0.078, 0.16, 0, 0.076, 0.117, 0.128, '#794128')
    g.tier(0, 0.285, 0, 0.14, 0.114, 0.149, '#f5ad74', 8)
    g.tier(0, 0.38, 0, 0.24, 0.022, 0.24, '#df9028', 9)
    g.tier(0, 0.402, 0, 0.16, 0.066, 0.115, '#ffcc51', 9)
    for (const s of [-1, 1]) g.box(0.064, 0.343, 0.029 * s, 0.013, 0.017, 0.014, '#35232a')
  } else {
    g.tier(0, 0.085, 0, 0.27, 0.09, 0.38, '#f7ebd6', 9, 0.69)
    g.tier(0, 0.175, 0, 0.38, 0.095, 0.22, '#fffdf2', 9, 0.69)
    g.box(0.17, 0.134, 0, 0.125, 0.123, 0.13, '#423439')
    g.tier(0.165, 0.25, 0, 0.175, 0.045, 0.12, '#fff6e7', 7)
    g.box(0.143, 0.221, 0, 0.063, 0.037, 0.22, '#493a35')
    g.box(-0.173, 0.173, 0, 0.066, 0.057, 0.058, '#ffffff')
  }
}

export function walkerStride(g: Geometry, side: number, shirt?: string) {
  const z = side * (shirt ? 0.045 : 0.069)
  if (!shirt) {
    for (const x of [-0.1, 0.1]) g.box(x, -0.13, z, 0.04, 0.134, 0.039, '#443437')
  } else {
    g.box(0, -0.135, z, 0.055, 0.14, 0.055, '#293347')
    g.box(0.014, -0.14, z, 0.08, 0.042, 0.06, '#422824')
    g.box(0, 0.026, -side * 0.09, 0.053, 0.105, 0.049, shirt)
  }
}

export function contact(g: Geometry, sheep: boolean) {
  g.tier(
    0.025,
    0,
    0,
    sheep ? 0.42 : 0.24,
    0,
    sheep ? 0.42 : 0.24,
    sheep ? '#689342' : '#b7915b',
    9,
    0.59,
  )
}

export function gullBody(g: Geometry) {
  g.tier(0, 0, 0, 0.23, 0.064, 0.12, '#fff9e7', 6, 0.4)
}

export function gullWing(g: Geometry, side: number) {
  g.face(
    [
      [0.09, 0.04, 0],
      [-0.065, 0.04, 0],
      [-0.04, 0.105, side * 0.19],
      [0.04, 0.12, side * 0.19],
    ],
    '#ffffff',
  )
  g.face(
    [
      [0.04, 0.12, side * 0.19],
      [-0.04, 0.105, side * 0.19],
      [-0.159, 0.035, side * 0.355],
    ],
    '#eeeef4',
  )
}
