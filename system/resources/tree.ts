import type { Geometry } from '../geometry.js'
export function drawTree(
  g: Pick<Geometry, 'tier'>,
  x: number,
  y: number,
  z: number,
  size: number,
  r: () => number,
) {
  const h = size * (1.48 + r() * 0.77)
  g.tier(x, y, z, 0.34, h * 0.65, 0.16, '#765035', 7)
  g.tier(x, y, z, 0.55, 0.34, 0.27, '#805638', 6)
  if (r() < 0.6) {
    const colors =
      r() < 0.5
        ? ['#166254', '#228369', '#46aa73', '#90d66c']
        : ['#245d51', '#377e59', '#57a255', '#aad769']
    colors.forEach((c, i) =>
      g.tier(
        x,
        y + h * (0.23 + i * 0.157),
        z,
        size * (1.06 - 0.17 * i),
        h * 0.35,
        i === 3 ? 0 : size * 0.19,
        c,
        8,
      ),
    )
  } else {
    const colors =
      r() < 0.22 ? ['#b65f2b', '#ef942e', '#ffcc48'] : ['#47853d', '#78af3d', '#b9d84e']
    for (let i = 0; i < 5; i++) {
      const a = x + Math.cos(i * 1.6) * (i === 4 ? 0 : 0.43),
        b = z + Math.sin(i * 1.6) * (i === 4 ? 0 : 0.43)
      const bottom = y + h * (i === 4 ? 0.57 : 0.34 + r() * 0.11)
      g.tier(a, bottom, b, 0.56, 0.55, 1.25, colors[0]!, 7)
      g.tier(a, bottom + 0.55, b, 1.25, 0.55, 0.96, colors[1]!, 7)
      g.tier(a, bottom + 1.1, b, 0.96, 0.3, 0.41, colors[2]!, 7)
    }
  }
}
