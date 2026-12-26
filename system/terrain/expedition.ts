import { waterPaint, drawWater } from './water.js'
import { mountainPaint, drawPeak } from './mountains.js'
import { smallRock } from '../resources/ore.js'
import { groundPaint, rockAt, type Landscape } from './appearance.js'
import { treeAt, drawTreeModel } from '../resources/treeModel.js'
import { builtInTree, treePalette, type TreeAppearance } from '../resources/trees.js'
import type { Geometry } from '../geometry.js'
import { randomSource } from '../random.js'
const zones = ['zone0', 'zone1', 'zone2'] as const
const palettes = [
  ['#90c963', '#abd765', '#218366', '#5affdc'],
  ['#de9953', '#f0ba5d', '#e46832', '#ffbf61'],
  ['#82c4bb', '#c1e7d5', '#247e8e', '#88e4ff'],
] as const

export function parcel(
  g: Geometry,
  x: number,
  z: number,
  y: number,
  zone: number,
  seed: number,
  owned: boolean,
  wood: number,
  ore: number,
  float: boolean,
  detail: boolean,
  prepared = false,
  style: TreeAppearance = builtInTree,
  source?: { x: number; z: number; elevation?: number },
  land?: Landscape,
) {
  const [base, grass, middle, light] = palettes[zone % 3]!
  const rand = randomSource(seed)
  const water = y < 0.08
  const origin = source && { ...source, elevation: source.elevation ?? 0, prepared }
  // Known plots share materials with the walking and atlas views.
  const material = origin && groundPaint(land, origin)
  // Standalone exploration also renders legacy scenes with a zone palette.
  const ground = land?.ground || material?.surface === 'sand' ? material : undefined
  const slope = origin && mountainPaint(land, origin)
  const waterStyle =
    water && source?.elevation !== undefined && origin ? waterPaint(land, origin) : undefined
  const fallback = prepared ? '#c99c63' : water ? '#32bcce' : rand() < 0.52 ? base : grass
  const top = waterStyle?.base ?? slope?.colors[0] ?? ground?.colors[0] ?? fallback
  if (!detail) {
    g.box(x, 0, z, 1, y, 1, waterStyle?.summary ?? top)
    return
  }
  if (float) {
    const depth = 0.48 + rand() * 0.49
    g.tier(x, -depth, z, 0.62 + rand() * 0.2, depth - 0.14, 0.99, '#384868')
    g.tier(x, -depth - 0.24 - rand() * 0.25, z, 0.06, 0.5, 0.65, '#233956')
    if (rand() < 0.44) g.tier(x + 0.22, -depth - 0.54, z + 0.14, 0.02, 0.32, 0.13, light, 5)
  }
  g.box(
    x,
    -0.15,
    z,
    0.998,
    y + 0.1,
    0.998,
    waterStyle?.colors[1] ?? slope?.colors[1] ?? (water ? '#1484a5' : '#92694f'),
  )
  g.box(
    x,
    y - 0.084,
    z,
    0.998,
    0.055,
    0.998,
    waterStyle?.colors[2] ?? slope?.colors[2] ?? (water ? '#45e1e8' : '#cf9763'),
  )
  g.box(x, y - 0.046, z, 0.992, 0.046, 0.992, top)
  if (waterStyle) return drawWater(g, waterStyle, x, y, z)
  if (water) {
    for (let i = 0; i < 6; i++)
      g.box(
        x + rand() * 0.72 - 0.36,
        y + 0.004,
        z + rand() * 0.8 - 0.4,
        0.06 + rand() * 0.15,
        0,
        0.013,
        '#b4faff',
      )
    return
  }
  if (slope) drawPeak(g, slope, x + 0.304, y, z + 0.055, 0.32, 0.415)
  if (prepared) {
    for (let i = -2; i <= 2; i++)
      g.box(x + i * 0.13, y, z, 0.11, 0.027, 0.65, i % 2 ? '#9e653d' : '#af794e')
    for (const dx of [-0.4, 0.4]) {
      for (const dz of [-0.4, 0.4]) g.box(x + dx, y, z + dz, 0.056, 0.19, 0.056, '#734326')
      g.box(x + dx, y + 0.09, z, 0.035, 0.049, 0.81, '#f5d492')
    }
  }
  const flecks = slope?.colors ?? ground?.colors
  const scale = ground?.surface === 'grass' && !ground.snow ? ground.height : flecks ? 0.15 : 1
  for (let i = 0; i < (prepared ? 0 : 16); i++) {
    const a = x + rand() * 0.9 - 0.45,
      b = z + rand() * 0.9 - 0.45
    g.tier(
      a,
      y + 0.003,
      b,
      0.025 + rand() * 0.09,
      (0.01 + rand() * 0.06) * scale,
      0,
      flecks ? flecks[1 + (i % 2)]! : i % 4 === 0 ? '#ffeb9e' : i % 2 ? grass : middle,
      5,
    )
  }
  if (wood && !prepared) {
    const selected = treeAt(style, source ?? { x, z })
    const [trunk, , low, mid, , tip] = treePalette(style, zones[zone % 3]!)
    for (let i = 0; i < Math.min(4, 1 + Math.floor(wood / 7)); i++) {
      const u = x + [-0.14, 0.23, -0.31, 0.27][i]!,
        v = z + [0.12, 0.24, -0.24, -0.15][i]!
      const h = (0.55 + rand() * 0.46) * (i ? 0.63 : 1)
      g.tier(
        u + 0.05,
        y + 0.007,
        v + 0.01,
        0.47 * h,
        0,
        0.47 * h,
        slope?.colors[1] ?? ground?.colors[1] ?? '#547d52',
        7,
        0.82,
      )
      if (selected) {
        drawTreeModel(g, selected.model, 'far', u, y, v, h * 0.52, h)
        continue
      }
      g.box(u, y, v, 0.06, h * 0.42, 0.06, trunk)
      ;[low, mid, tip].forEach((c, j) =>
        g.tier(u, y + h * (0.19 + 0.207 * j), v, h * (0.52 - 0.087 * j), 0.435 * h, 0, c, 7),
      )
    }
  }
  const rock = ore && source && rockAt(land, source)
  if (ore)
    for (let i = 0; i < Math.min(ore, 3); i++) {
      const u = x + 0.12 + i * 0.102,
        v = z - 0.33 + rand() * 0.066,
        tipHeight = 0.08 + rand() * 0.16
      if (rock) {
        smallRock(g, rock, u, y, v, 0.19)
        continue
      }
      g.tier(u, y, v, 0.19, 0.095, 0.124, '#637684', 6)
      g.tier(u, y + 0.08, v, 0.107, tipHeight, 0, i ? light : '#e6f3ee', 5)
    }
  if (owned) {
    g.box(x - 0.385, y, z - 0.345, 0.028, 0.71, 0.028, '#563b2c')
    g.box(x - 0.274, y + 0.51, z - 0.345, 0.23, 0.15, 0.026, '#ff5042')
  }
}
