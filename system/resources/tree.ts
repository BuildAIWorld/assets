import { drawTreeModel } from './treeModel.js'
import { builtInTree, treePalette, type TreeStyle } from './trees.js'
import type { Geometry } from '../geometry.js'
export function drawTree(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  size: number,
  r: () => number,
  style: TreeStyle = builtInTree,
  detail: 'near' | 'far' | 'hit' = 'near',
  floor?: (x: number, z: number) => number,
  surveyed = false,
) {
  const h = size * (1.48 + r() * 0.77)
  const conifer = r() < 0.6
  const view = conifer ? (r() < 0.5 ? 'cone' : 'pine') : r() < 0.22 ? 'gold' : 'round'
  const [trunk, root, low, mid, high, tip] = treePalette(style, view)
  if (detail !== 'hit') {
    const seed = r() * 6.28
    // Built-in variants use the original slot for both distances. Public
    // catalogues retain their own model profiles and palettes.
    const narrow = surveyed && style === builtInTree && seed < 2.2
    const birch = narrow && !conifer && view === 'round'
    if (birch && detail === 'near') {
      for (let j = 0; j < 5; j++) {
        const y0 = y + h * (0.09 + 0.054 * j)
        g.tier(x, y0, z, size * (0.159 - j * 0.01), 0.024, size * (0.153 - j * 0.01), '#635e54', 6)
      }
    }
    return drawTreeModel(
      g,
      {
        format: 'tree-model/1',
        height: 1000,
        trunk: conifer ? 143 : 169,
        colors: birch
          ? ['#e3d8b9', '#a39880', low, mid, high, tip]
          : [trunk, root, low, mid, high, tip],
        base: birch
          ? [
              [365, 231, 244, 810, 0],
              [596, 214, 810, 530, 1],
              [810, 190, 530, 113, 3],
            ]
          : conifer
            ? [
                [235, 375, 960, 95, 0],
                [436, 369, 780, 82, 1],
                [651, 349, 535, 0, 3],
              ]
            : [
                [319, 243, 330, 940, 0],
                [562, 291, 940, 772, 1],
                [853, 147, 772, 236, 3],
              ],
        near:
          narrow && conifer
            ? [
                [164, 372, 846, 184, 0],
                [304, 340, 805, 167, 1],
                [457, 325, 632, 96, 1],
                [624, 285, 478, 33, 2],
                [776, 224, 334, 0, 3],
              ]
            : conifer
              ? [
                  [228, 317, 970, 146, 0],
                  [389, 296, 847, 114, 1],
                  [544, 278, 673, 92, 1],
                  [705, 219, 488, 56, 2],
                  [808, 192, 387, 0, 3],
                ]
              : undefined,
      },
      detail,
      x,
      y,
      z,
      size * (narrow ? 0.9 : 1.08),
      h,
      seed,
      floor,
      surveyed,
    )
  }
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
