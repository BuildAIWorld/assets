import type { Geometry } from '../geometry.js'

export function windmillBlades(g: Geometry) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const corner = (r: number, w: number): [number, number, number] => [
      Math.cos(a) * r - Math.sin(a) * w,
      Math.sin(a) * r + Math.cos(a) * w,
      0,
    ]
    g.face([corner(0.1, 0), corner(0.57, 0), corner(0.57, 0.115), corner(0.1, 0.035)], '#fff7d5')
    g.face(
      [corner(0, -0.021), corner(0.6, -0.021), corner(0.6, 0.015), corner(0, 0.015)],
      '#784027',
    )
  }
  g.box(0, -0.05, 0, 0.1, 0.1, 0.13, '#944927')
}
