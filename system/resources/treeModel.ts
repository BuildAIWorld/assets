import { blend } from '../materials/surfaces.js'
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
  seed = 0,
  floor?: (x: number, z: number) => number,
) {
  const layers = model[detail] ?? model.base
  const sides = detail === 'near' ? 9 : detail === 'base' ? 7 : 5
  const h = (height * model.height) / 1000000
  const w = width / 1000
  const trunk = model.trunk * w
  if (!model.bare)
    g.tier(x, y, z, trunk, h * (layers[0]![0] + 40), trunk * 0.65, model.colors[0], sides)
  if (detail === 'near') g.tier(x, y, z, trunk * 1.6, h * 95, trunk, model.colors[1], sides)
  if (detail === 'near') {
    const tone = blend(model.colors[0], model.colors[1], 0.5)
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + seed,
        c = Math.cos(a),
        s = Math.sin(a)
      const end: Point = [x + c * trunk * 1.72, y - 0.045, z + s * trunk * 1.72]
      if (floor) end[1] = floor(end[0], end[2]) - 0.045
      limb(g, [x + c * trunk * 0.21, y + h * 113, z + s * trunk * 0.21], end, trunk * 0.32, tone)
      // Long wedge-shaped fissures follow the trunk taper.
      const edge = (k: number, b: number, r: number): Point => [
        x + trunk * r * Math.cos(a + k),
        y + h * b,
        z + trunk * r * Math.sin(a + k),
      ]
      g.face(
        [
          edge(0, 78, 0.493),
          edge(0.25, 78, 0.493),
          edge(0.11, layers[0]![0], model.bare ? 0.42 : 0.344),
        ],
        model.colors[1],
        0.86,
      )
    }
    if (!model.bare) {
      const start = layers[0]![0]
      for (let i = 0; i < 5; i++) {
        const a = seed + i * 2.4
        const reach = width * (0.16 + 0.026 * (i % 3))
        limb(
          g,
          [x, y + h * start * 0.63, z],
          [x + reach * Math.cos(a), y + h * (start + 88), z + reach * Math.sin(a)],
          trunk * 0.218,
          model.colors[0],
        )
      }
    }
  }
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
  if (detail !== 'near') {
    crown(model, layers, (bottom, rise, lower, upper, color) =>
      g.tier(x, y + bottom * h, z, lower * w, rise * h, upper * w, color, sides),
    )
    return
  }
  const conifer = layers[0]![2] > layers[0]![3]
  // Matching radii and offsets at the split keep snow welded to the leaf mass.
  function ring(level: number, radius: number): Point[] {
    return Array.from({ length: sides }, (_, i) => {
      const a = (i * Math.PI * 2) / sides + seed
      const d =
        radius * w * (0.48 + 0.052 * Math.sin(3 * a + level * 0.008) + 0.031 * Math.cos(5 * a))
      const lean = level * 0.000059 * width
      return [
        x + Math.cos(a) * d + lean * Math.sin(seed),
        y + h * level + (conifer && radius > 250 ? d * 0.092 * Math.cos(4 * a) : 0),
        z + Math.sin(a) * d + lean * Math.cos(seed),
      ]
    })
  }
  crown(model, layers, (bottom, rise, lower, upper, color) => {
    const low = ring(bottom, lower),
      high = ring(bottom + rise, upper)
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const light = 0.82 + 0.14 * Math.cos(i * 0.71 - 1.4) + 0.053 * Math.sin(i * 7 + bottom)
      g.face(
        upper ? [low[i]!, low[j]!, high[j]!, high[i]!] : [low[i]!, low[j]!, high[i]!],
        color,
        light,
      )
    }
    if (upper && bottom + rise >= layers.at(-1)![0] + layers.at(-1)![1]) g.face(high, color)
    if (lower > upper && conifer) g.face(low, color, 0.58)
  })
  for (let i = 0; i < layers.length; i++) {
    const [bottom, rise, lower, upper, slot] = layers[i]!
    const ink = model.colors[2 + slot]!
    for (let j = 0; j < 3; j++) {
      const a = seed + i * 2.4 + j * 2.094
      const r = w * Math.max(lower, upper)
      const offset = r * (0.396 + 0.047 * Math.sin(a * 4.3))
      const u = x + offset * Math.cos(a),
        v = z + offset * Math.sin(a)
      const base = y + h * (bottom + rise * (conifer ? -0.054 : 0.15) + 22 * Math.sin(a * 2))
      const size = r * (conifer ? 0.39 : 0.53)
      const high = conifer ? 0 : size * 0.65
      const sun = model.colors[Math.min(5, 3 + slot)]!
      const leaf = blend(ink, sun, 0.16 + 0.13 * (j % 3))
      if (conifer) {
        // A low spray fans out from the branch, with a crease along its spine.
        const fan = (length: number, side: number, lift: number): Point => [
          x + r * (length * Math.cos(a) - side * Math.sin(a)),
          base + h * rise * lift,
          z + r * (length * Math.sin(a) + side * Math.cos(a)),
        ]
        const tip = fan(0.633, 0, -0.04),
          shoulder = fan(0.26, 0, 0.51)
        const left = fan(0.38, -0.18, 0.032),
          right = fan(0.38, 0.18, 0.032)
        g.face([left, tip, shoulder], model.cover ?? leaf, 0.84)
        g.face([tip, right, shoulder], model.cover ?? leaf)
        g.face([left, right, tip], ink, 0.63)
      } else {
        g.tier(u, base - 0.19 * h * rise, v, size * 0.59, h * rise * 0.19, size, ink, 5, 0.91)
        g.tier(u, base, v, size, rise * h * 0.54, high, leaf, 5, 0.91)
      }
      if (!conifer)
        g.tier(
          u,
          base + h * rise * 0.54,
          v,
          high,
          h * rise * 0.28,
          size * 0.29,
          model.cover ?? sun,
          5,
          0.91,
        )
    }
  }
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
