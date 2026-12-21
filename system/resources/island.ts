import type { Geometry } from '../geometry.js'
import { key } from '@myaiworld/game-core'
import type { Plot } from '@myaiworld/protocol'
export function drawResources(
  g: Pick<Geometry, 'box' | 'tier'>,
  heights: ReadonlyMap<string, number>,
  sites: readonly Pick<Plot, 'x' | 'z' | 'wood' | 'ore'>[],
  sunny: boolean,
) {
  const foliage = sunny ? ['#b75129', '#dd7e2f', '#ffab3b'] : ['#167560', '#229368', '#42ad6b']
  for (const site of sites) {
    const { x, z, wood, ore } = site
    const y = heights.get(key(site))
    if (y === undefined || y < 0.1) continue
    if (wood > 0) {
      const h = 0.52 + wood / 60
      g.box(x - 0.08, y, z + 0.06, 0.085, h * 0.4, 0.085, '#885132')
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
    if (ore > 0)
      g.tier(x + 0.23, y, z - 0.18, 0.23 + Math.min(ore, 20) * 0.008, 0.23, 0.15, '#765e53', 6)
  }
}
