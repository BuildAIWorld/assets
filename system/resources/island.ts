import { smallRock } from './ore.js'
import { rockAt, type Landscape } from '../terrain/appearance.js'
import { treeAt, drawTreeModel } from './treeModel.js'
import { builtInTree, treePalette, type TreeAppearance } from './trees.js'
import type { Geometry } from '../geometry.js'
import { key } from '@myaiworld/game-core'
import type { Plot } from '@myaiworld/protocol'
export function drawResources(
  g: Pick<Geometry, 'box' | 'tier' | 'face'>,
  heights: ReadonlyMap<string, number>,
  sites: readonly Pick<Plot, 'x' | 'z' | 'wood' | 'ore'>[],
  sunny: boolean,
  style: TreeAppearance = builtInTree,
  land?: Landscape,
) {
  const [trunk, , low, mid, , tip] = treePalette(style, sunny ? 'sunny' : 'island')
  const foliage = [low, mid, tip]
  for (const site of sites) {
    const { x, z, wood, ore } = site
    const y = heights.get(key(site))
    if (y === undefined || y < 0.1) continue
    if (wood > 0) {
      const h = 0.52 + wood / 60
      const selected = treeAt(style, site)
      if (selected) drawTreeModel(g, selected.model, 'far', x - 0.08, y, z + 0.06, 0.62 * h, h)
      else {
        g.box(x - 0.08, y, z + 0.06, 0.085, h * 0.4, 0.085, trunk)
        foliage.forEach((color, i) =>
          g.tier(
            x - 0.08,
            y + h * (0.18 + i * 0.22),
            z + 0.06,
            (0.62 - 0.1 * i) * h,
            h * 0.48,
            0,
            color,
            7,
          ),
        )
      }
    }
    const rock = ore > 0 && rockAt(land, site)
    if (rock) smallRock(g, rock, x + 0.23, y, z - 0.18, 0.23 + Math.min(ore, 20) * 0.008)
    else if (ore > 0)
      g.tier(x + 0.23, y, z - 0.18, 0.23 + Math.min(ore, 20) * 0.008, 0.23, 0.15, '#765e53', 6)
  }
}
