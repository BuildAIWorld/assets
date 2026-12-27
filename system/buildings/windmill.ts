import type { Geometry } from '../geometry.js'

export function windmillBlades(g: Geometry) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const corner = (r: number, w: number): [number, number, number] => [
      Math.cos(a) * r - Math.sin(a) * w,
      Math.sin(a) * r + Math.cos(a) * w,
      0,
    ]
    for (let j = 0; j < 5; j++) {
      const r = 0.1 + j * 0.094,
        w = 0.035 + j * 0.016
      const rail = (u: number, v: number): [number, number, number] => {
        const [x, y] = corner(u, v)
        return [x, y, -0.004]
      }
      g.face(
        [rail(r, -0.016), rail(r + 0.014, -0.016), rail(r + 0.014, w + 0.012), rail(r, w + 0.012)],
        '#ae7446',
      )
      g.face(
        [corner(r, 0.016), corner(r + 0.088, 0.016), corner(r + 0.088, w + 0.016), corner(r, w)],
        j % 2 ? '#ffedbd' : '#fff8dd',
      )
    }
    g.face(
      [corner(0, -0.021), corner(0.6, -0.021), corner(0.6, 0.015), corner(0, 0.015)],
      '#784027',
    )
  }
  g.box(0, -0.031, -0.074, 0.062, 0.062, 0.032, '#ffb948')
  g.box(0, -0.05, 0, 0.1, 0.1, 0.13, '#944927')
}
