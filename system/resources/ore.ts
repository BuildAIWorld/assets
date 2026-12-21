import type { Geometry } from '../geometry.js'
export function drawOre(
  g: Pick<Geometry, 'tier'>,
  x: number,
  y: number,
  z: number,
  size: number,
  r: () => number,
) {
  for (let i = 0; i < 5; i++) {
    const a = x + (r() - 0.5) * 0.85,
      b = z + (r() - 0.5) * 0.85,
      w = size * (0.33 + r() * 0.47)
    g.tier(a, y, b, w, w * 0.49, w * 0.83, '#42506a', 6)
    g.tier(a, y + w * 0.49, b, w * 0.83, w * 0.22, w * 0.5, '#98a4ad', 6)
  }
  for (let i = 0; i < 3; i++) {
    const a = x + (i - 1) * 0.23,
      b = z + 0.12 - r() * 0.23,
      h = 0.36 + r() * 0.5
    g.tier(a, y + 0.3, b, 0.18, h, 0.22, '#26c4d4', 5)
    g.tier(a, y + 0.3 + h, b, 0.22, 0.2, 0, '#bdffff', 5)
  }
}
