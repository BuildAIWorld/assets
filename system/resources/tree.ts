import { builtInTree, treePalette, type TreeStyle } from './trees.js'
import type { Geometry } from '../geometry.js'
export function drawTree(
  g: Pick<Geometry, 'tier'>,
  x: number,
  y: number,
  z: number,
  size: number,
  r: () => number,
  style: TreeStyle = builtInTree,
) {
  const h = size * (1.48 + r() * 0.77)
  const conifer = r() < 0.6
  const view = conifer ? (r() < 0.5 ? 'cone' : 'pine') : r() < 0.22 ? 'gold' : 'round'
  const [trunk, root, low, mid, high, tip] = treePalette(style, view)
  g.tier(x, y, z, 0.34, h * 0.65, 0.16, trunk, 7)
  g.tier(x, y, z, 0.55, 0.34, 0.27, root, 6)
  if (conifer) {
    const colors = [low, mid, high, tip]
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
    for (let i = 0; i < 5; i++) {
      const a = x + Math.cos(i * 1.6) * (i === 4 ? 0 : 0.43),
        b = z + Math.sin(i * 1.6) * (i === 4 ? 0 : 0.43)
      const bottom = y + h * (i === 4 ? 0.57 : 0.34 + r() * 0.11)
      g.tier(a, bottom, b, 0.56, 0.55, 1.25, low, 7)
      g.tier(a, bottom + 0.55, b, 1.25, 0.55, 0.96, mid, 7)
      g.tier(a, bottom + 1.1, b, 0.96, 0.3, 0.41, tip, 7)
    }
  }
}
