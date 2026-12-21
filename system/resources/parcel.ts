import { mountainAt } from '../terrain/mountains.js'
import { treeAt, drawTreeModel } from './treeModel.js'
import type { TreeAppearance } from './trees.js'
import type { Geometry } from '../geometry.js'
import { randomSource as seeded } from '../random.js'
import { groundY, type Parcel } from '../terrain/parcel.js'
import { drawTree } from './tree.js'
import { groundAt, rockAt, type Landscape } from '../terrain/appearance.js'
import { drawOre } from './ore.js'
type Node = { x: number; z: number; slot: number; kind: 'wood' | 'ore' }
export function deposit(g: Geometry, n: Node, p: Parcel, style?: TreeAppearance, land?: Landscape) {
  const x = p.dx + n.x,
    z = p.dz + n.z,
    y = groundY(p)
  const r = seeded(
    Math.imul(p.x + 41, 877) ^ Math.imul(p.z - 43, 12973) ^ Math.imul(n.slot + 1, 277363),
  )
  const tree = n.kind === 'wood'
  const size = tree ? 1.28 + r() * 0.68 : 0.88 + r() * 0.52
  g.tier(
    x + size * 0.15,
    y + 0.012,
    z - 0.13,
    size,
    0,
    size,
    mountainAt(land, p)?.colors[1] ??
      groundAt(land, p)?.colors[1] ??
      (tree ? '#628c4d' : '#738e60'),
    9,
    0.72,
  )
  if (!tree) return drawOre(g, x, y, z, size, r, rockAt(land, p))
  if (style && 'models' in style) {
    const selected = treeAt(style, p)
    if (selected)
      return drawTreeModel(
        g,
        selected.model,
        'near',
        x,
        y,
        z,
        size * 1.08,
        size * (1.48 + r() * 0.77),
      )
    return drawTree(g, x, y, z, size, r)
  }
  drawTree(g, x, y, z, size, r, style)
}
