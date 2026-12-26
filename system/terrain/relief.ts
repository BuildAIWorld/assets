import { cover, type Tenure } from '../maps/markers.js'
import { waterPaint, drawWater } from './water.js'
import { mountainPaint, drawPeak } from './mountains.js'
import { treeAt, drawTreeModel } from '../resources/treeModel.js'
import { builtInTree, treePalette, type TreeAppearance } from '../resources/trees.js'
import type { Geometry } from '../geometry.js'
import { smallRock } from '../resources/ore.js'
import {
  groundPaint,
  rockAt,
  type Landscape,
  terrain,
  hash,
  plainDetails,
  type TerrainPlot,
} from './appearance.js'

export type Area = { x: number; z: number; plot: TerrainPlot; tenure?: Tenure }[]
export function model<G extends Geometry>(
  g: G,
  tiles: Area,
  style: TreeAppearance = builtInTree,
  land?: Landscape,
) {
  const [trunk, , low, , , tip] = treePalette(style, 'relief')
  for (const { x, z: row, plot: p, tenure } of tiles) {
    const z = -row,
      y = Math.max(0, p.elevation) * 0.17
    const water = p.elevation <= 0
    const waterStyle = waterPaint(land, p)
    const slope = mountainPaint(land, p)
    const ground = groundPaint(land, p)
    const depth = 0.52 + hash(p.x, p.z) * 0.43
    g.tier(x, -depth, z, 0.64, depth - 0.2, 1, '#264761')
    g.box(
      x,
      -0.2,
      z,
      1,
      y + 0.14,
      1,
      waterStyle?.colors[1] ?? slope?.colors[1] ?? (water ? '#15789a' : '#925b42'),
    )
    g.box(
      x,
      y - 0.07,
      z,
      0.998,
      0.07,
      0.998,
      cover(waterStyle?.base ?? slope?.colors[0] ?? ground?.colors[0] ?? terrain(p), tenure),
    )
    if (waterStyle) drawWater(g, waterStyle, x, y, z)
    else if (water) {
      for (let j = 0; j < 4; j++)
        g.box(
          x + hash(p.x, j) * 0.7 - 0.35,
          0.005,
          z + hash(p.z, j) * 0.8 - 0.4,
          0.18,
          0,
          0.019,
          '#9de9f5',
        )
    } else if (p.prepared) {
      for (let j = -2; j <= 2; j++) g.box(x + j * 0.16, y, z, 0.11, 0.04, 0.78, '#986744')
    } else if (slope) {
      drawPeak(g, slope, x - 0.23, y, z + 0.14, 0.47, 0.44, true)
      drawPeak(g, slope, x + 0.09, y, z - 0.04, 0.75, 0.85, true)
    } else if (p.elevation >= 3) {
      g.tier(x, y, z, 0.94, 0.65, 0.36, '#778b9e', 7)
      g.tier(x, y + 0.64, z, 0.38, 0.26, 0.06, '#f5faff', 7)
    } else {
      const { trees, rocks } = plainDetails(p)
      const selected = trees.length ? treeAt(style, p) : undefined
      for (const tree of trees) {
        const u = x + tree.x,
          v = z + tree.z,
          h = tree.height
        g.tier(u, y + 0.006, v, 0.42, 0, 0.42, ground?.colors[1] ?? '#528850', 7, 0.72)
        if (selected) {
          drawTreeModel(g, selected.model, 'base', u, y, v, 0.47, h)
          continue
        }
        g.box(u, y, v, 0.065, 0.19, 0.065, trunk)
        g.tier(u, y + 0.13, v, 0.47, h * 0.66, 0, low, 7)
        g.tier(u, y + h * 0.43, v, 0.34, h * 0.62, 0, tip, 7)
      }
      const mineral = rocks.length && rockAt(land, p)
      for (const rock of rocks)
        if (mineral) smallRock(g, mineral, x + rock.x, y, z + rock.z, 0.16)
        else g.tier(x + rock.x, y, z + rock.z, 0.16, 0.13, 0.09, '#acbac4', 6)
    }
    if (!x && !z) {
      for (const d of [-0.48, 0.48]) {
        g.box(d, y + 0.01, 0, 0.04, 0.025, 1, '#ffe589')
        g.box(0, y + 0.01, d, 1, 0.025, 0.04, '#ffe589')
      }
    }
    if (tenure === 'mine') {
      g.box(x - 0.36, y, z + 0.36, 0.034, 1.17, 0.034, '#ffefac')
      g.face(
        [
          [x - 0.36, y + 1.17, z + 0.36],
          [x + 0.18, y + 1.03, z + 0.36],
          [x - 0.36, y + 0.86, z + 0.36],
        ],
        '#ff4329',
      )
    }
  }
  return g
}
