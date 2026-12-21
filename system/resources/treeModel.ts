import { varietyAt } from './variety.js'
import type { TreeAppearance, TreeModel, SeasonalTree } from '@myaiworld/assets/schemas/trees.mjs'
import type { Geometry } from '../geometry.js'

type Appearance = (TreeModel | SeasonalTree) & { bare?: boolean; cover?: string }

export function treeAt(style: TreeAppearance, plot: { x: number; z: number }) {
  if (!('models' in style)) return
  const chosen = varietyAt(style.models, plot)
  if (!chosen || chosen.model.format !== 'tree-model/2') return chosen
  const state = style.environment?.get(plot.x + ',' + plot.z)
  if (!state) return chosen
  const source = chosen.model
  const variant = state.season && source.seasons?.[state.season]
  const cover = state.canopySnow ? source.snow : undefined
  if (!variant && !cover) return chosen
  const model: Appearance = {
    ...source,
    colors: variant?.colors ?? source.colors,
    bare: variant?.bare,
    cover,
  }
  return { id: chosen.id, model }
}

// Split each snowy tier at a matching radius, without overlapping the original surface.
function crown(
  model: Appearance,
  layers: TreeModel['base'],
  tier: (bottom: number, rise: number, lower: number, upper: number, color: string) => void,
) {
  for (const [i, [bottom, rise, lower, upper, color]] of layers.entries()) {
    const leaves = model.colors[2 + color]!
    if (!model.cover) {
      tier(bottom, rise, lower, upper, leaves)
      continue
    }
    // Overlapping upper tiers hide the tip. Put the snow line on the exposed slope.
    const next = layers[i + 1]
    const exposed = next ? next[0] - bottom : rise
    const line = exposed * 0.56
    const edge = lower + (upper - lower) * (line / rise)
    tier(bottom, line, lower, edge, leaves)
    tier(bottom + line, rise - line, edge, upper, model.cover)
  }
}

type Point = [number, number, number]

// A tapered limb has a distinct upper face so snow never restores a lost crown.
function limb(
  g: Pick<Geometry, 'face'>,
  origin: Point,
  end: Point,
  radius: number,
  color: string,
  snow?: string,
) {
  const angle = Math.atan2(end[2] - origin[2], end[0] - origin[0])
  function ring([x, y, z]: Point, r: number): Point[] {
    const dx = Math.sin(angle) * r,
      dz = -Math.cos(angle) * r
    return [
      [x - dx, y + r * 0.36, z - dz],
      [x, y + r, z],
      [x + dx, y + r * 0.36, z + dz],
      [x + dx, y - r, z + dz],
      [x - dx, y - r, z - dz],
    ]
  }
  const a = ring(origin, radius),
    b = ring(end, radius * 0.38)
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    g.face(
      [a[i]!, a[j]!, b[j]!, b[i]!],
      i < 2 && snow ? snow : color,
      [1, 0.96, 0.84, 0.64, 0.92][i],
    )
  }
  g.face(b, color)
}

export function drawTreeModel(
  g: Pick<Geometry, 'tier' | 'face'>,
  model: Appearance,
  detail: 'near' | 'base' | 'far',
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
) {
  const layers = model[detail] ?? model.base
  const sides = detail === 'near' ? 9 : detail === 'base' ? 7 : 5
  const h = (height * model.height) / 1000000
  const w = width / 1000
  const trunk = model.trunk * w
  if (!model.bare)
    g.tier(x, y, z, trunk, h * (layers[0]![0] + 40), trunk * 0.65, model.colors[0], sides)
  if (detail === 'near') g.tier(x, y, z, trunk * 1.6, h * 95, trunk, model.colors[1], sides)
  if (model.bare) {
    g.tier(x, y, z, trunk, h * 960, trunk * 0.14, model.colors[0], sides)
    const spread = Math.max(...layers.map((l) => Math.max(l[2], l[3]))) * w
    const count = detail === 'near' ? 8 : detail === 'base' ? 6 : 4
    for (let i = 0; i < count; i++) {
      const t = i / count
      const angle = i * 2.4 + 0.32
      const length = spread * (0.46 - 0.24 * t)
      const start: Point = [x, y + h * (340 + 410 * t), z]
      const tip: Point = [
        x + Math.cos(angle) * length,
        y + h * (630 + 335 * t),
        z + Math.sin(angle) * length,
      ]
      const radius = trunk * (0.26 - t * 0.12)
      limb(g, start, tip, radius, model.colors[0], model.cover)
      if (detail === 'near') {
        const fork: Point = [(x + tip[0]) / 2, (start[1] + tip[1]) / 2, (z + tip[2]) / 2]
        limb(
          g,
          fork,
          [
            fork[0] + length * 0.36 * Math.cos(angle + 1.2),
            tip[1] + h * 50,
            fork[2] + length * 0.36 * Math.sin(angle + 1.2),
          ],
          radius * 0.62,
          model.colors[1],
          model.cover,
        )
      }
    }
    return
  }
  crown(model, layers, (bottom, rise, lower, upper, color) =>
    g.tier(x, y + bottom * h, z, lower * w, rise * h, upper * w, color, sides),
  )
}

export function drawTreeSymbol(
  g: CanvasRenderingContext2D,
  model: Appearance,
  x: number,
  z: number,
) {
  const w = 0.26 / 1000,
    h = (0.35 * model.height) / 1000000
  const layers = model.far ?? model.base
  g.fillStyle = model.colors[0]
  g.fillRect(
    x - (model.trunk * w) / 2,
    z,
    model.trunk * w,
    -h * (model.bare ? 960 : layers[0]![0] + 40),
  )
  if (model.bare) {
    for (let i = 0; i < 4; i++) {
      const y = z - h * (320 + 110 * i)
      const tip = x + (i % 2 === 0 ? -1 : 1) * w * (440 - 45 * i)
      const branch = (color: string, offset: number, thickness: number) => {
        g.fillStyle = color
        g.beginPath()
        g.moveTo(x, y - offset * h)
        g.lineTo(tip, y - (280 + offset) * h)
        g.lineTo(tip, y - (280 + offset + thickness * 0.5) * h)
        g.lineTo(x, y - (offset + thickness) * h)
        g.fill()
      }
      branch(model.colors[0], 0, 88)
      if (model.cover) branch(model.cover, 66, 62)
    }
    return
  }
  crown(model, layers, (bottom, rise, lower, upper, color) => {
    const y = z - h * bottom
    g.fillStyle = color
    g.beginPath()
    g.moveTo(x - (lower * w) / 2, y)
    g.lineTo(x - (upper * w) / 2, y - h * rise)
    g.lineTo(x + (upper * w) / 2, y - h * rise)
    g.lineTo(x + (lower * w) / 2, y)
    g.fill()
  })
}
