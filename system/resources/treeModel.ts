import { blend, facet } from '../materials/surfaces.js'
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
  surveyed = false,
) {
  const layers = model[detail] ?? model.base
  const sides = detail === 'near' ? 9 : detail === 'base' ? 7 : 5
  const h = (height * model.height) / 1000000
  // Break up repeated silhouettes without rerolling the stock or species.
  if (surveyed) width *= 1.03 + 0.16 * Math.cos(seed * 3.4)
  const w = width / 1000
  const trunk = model.trunk * w
  const crooked = surveyed && detail === 'near' && !model.bare
  if (crooked) {
    const top = layers[0]![0] + 76
    const trunkRing = (v: number, r: number): Point[] =>
      Array.from({ length: 7 }, (_, i) => {
        const angle = seed + (i * Math.PI * 2) / 7
        const lean = trunk * Math.sin(v * 3.8) * 0.29
        return [
          x + lean * Math.sin(seed) + Math.cos(angle) * r * trunk,
          y + v * h * top,
          z + lean * Math.cos(seed) + Math.sin(angle) * r * trunk,
        ]
      })
    const rings = [
      trunkRing(0, 0.67),
      trunkRing(0.33, 0.49),
      trunkRing(0.72, 0.4),
      trunkRing(1, 0.32),
    ]
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1]!,
        b = rings[k]!
      for (let i = 0; i < 7; i++) {
        const j = (i + 1) % 7
        g.face(
          [a[i]!, b[i]!, b[j]!, a[j]!],
          model.colors[i % 3 ? 0 : 1],
          0.82 + 0.19 * Math.sin(seed + i),
        )
      }
    }
  } else if (!model.bare)
    g.tier(x, y, z, trunk, h * (layers[0]![0] + 40), trunk * 0.65, model.colors[0], sides)
  if (detail === 'near' && !crooked)
    g.tier(x, y, z, trunk * 1.6, h * 95, trunk, model.colors[1], sides)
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
        if (crooked) {
          const knee: Point = [
            x + reach * Math.cos(a),
            y + h * (start - 28 + 23 * i),
            z + reach * Math.sin(a),
          ]
          limb(g, [x, y + h * start * (0.44 + 0.063 * i), z], knee, trunk * 0.24, model.colors[0])
          for (const fork of [-1, 1]) {
            const b = a + 0.53 * fork
            const end: Point = [
              knee[0] + reach * 0.91 * Math.cos(b),
              knee[1] + h * (117 + 37 * fork),
              knee[2] + reach * 0.91 * Math.sin(b),
            ]
            limb(g, knee, end, trunk * 0.105, model.colors[1], model.cover)
          }
          continue
        }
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
      const angle = i * 2.4 + 0.32 + seed
      const length = spread * (0.49 - 0.23 * t + 0.042 * Math.sin(angle * 3))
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
      const lean = level * (surveyed ? 0.000128 : 0.000059) * width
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
      const facing = Math.sin(seed + ((i + 0.5) * Math.PI * 2) / sides - 1.1)
      const light = 0.86 + 0.097 * facing + 0.045 * Math.sin(i * 7 + bottom)
      g.face(
        upper ? [low[i]!, low[j]!, high[j]!, high[i]!] : [low[i]!, low[j]!, high[i]!],
        i === 0 ? color : facet(color, facing),
        light,
      )
    }
    if (upper && bottom + rise >= layers.at(-1)![0] + layers.at(-1)![1]) g.face(high, color)
    if (lower > upper && conifer) g.face(low, color, 0.58)
  })
  for (let i = 0; i < layers.length; i++) {
    const [bottom, rise, lower, upper, slot] = layers[i]!
    const ink = model.colors[2 + slot]!
    const count = conifer ? 6 : 4
    for (let j = 0; j < count; j++) {
      const a = seed + i * 2.4 + (j * Math.PI * 2) / count
      const r = w * Math.max(lower, upper)
      const offset =
        r * (0.396 + 0.047 * Math.sin(a * 4.3) + (surveyed ? 0.088 * Math.cos(i + a * 2) : 0))
      const u = x + offset * Math.cos(a),
        v = z + offset * Math.sin(a)
      const base = y + h * (bottom + rise * (conifer ? -0.054 : 0.15) + 22 * Math.sin(a * 2))
      const size = r * (0.39 + 0.19 * Math.cos(a * 3.36 + i) ** 2)
      const sun = model.colors[Math.min(5, 3 + slot)]!
      const leaf = blend(ink, sun, 0.16 + 0.13 * (j % 3))
      if (conifer) {
        // A low spray fans out from the branch, with a crease along its spine.
        const fan = (length: number, side: number, lift: number): Point => [
          x + r * (length * Math.cos(a) - side * Math.sin(a)),
          base + h * rise * lift,
          z + r * (length * Math.sin(a) + side * Math.cos(a)),
        ]
        const tip = fan(0.56 + 0.079 * Math.sin(2 * a), 0, -0.048),
          shoulder = fan(0.26, 0, 0.51)
        const left = fan(0.38, -0.18, 0.032),
          right = fan(0.38, 0.18, 0.032)
        g.face([left, tip, shoulder], model.cover ?? leaf, 0.84)
        g.face([tip, right, shoulder], model.cover ?? leaf)
        if (surveyed && (i + j) % 2 === 0) {
          const lip = fan(0.47, 0.032, 0.14)
          g.face([left, lip, fan(0.61, -0.084, -0.11)], model.cover ?? sun, 0.97)
          g.face([right, fan(0.62, 0.12, -0.07), lip], model.cover ?? leaf, 0.85)
        }
        const collar = fan(0.21, 0, 0.12)
        g.face([left, collar, tip], ink, 0.58)
        g.face([collar, right, tip], ink, 0.72)
        g.face([left, fan(0.53, -0.13, -0.069), shoulder], leaf, 0.72)
        g.face([right, shoulder, fan(0.51, 0.14, -0.047)], leaf, 0.89)
      } else {
        // One offset bud per branch, with a dark underside and a broken lit rim.
        const riseY = h * rise * (0.72 + 0.14 * Math.sin(a * 2.1))
        if (surveyed) {
          const k = size * 0.23
          const twig: Point = [u + k * Math.cos(a), base + riseY * 0.44, v + k * Math.sin(a)]
          for (let b = 0; b < 4; b++) {
            const d = a + b * 1.57
            g.face(
              [
                twig,
                [u + k * Math.cos(d), base + riseY * 0.69, v + k * Math.sin(d)],
                [
                  twig[0] + k * 1.34 * Math.cos(d),
                  base + riseY * (0.74 + 0.18 * b),
                  twig[2] + k * 1.34 * Math.sin(d),
                ],
              ],
              model.cover ?? (b % 2 ? leaf : sun),
            )
          }
        }
        const bottomTip: Point = [u, base - riseY * 0.29, v]
        const top: Point = [
          u - size * 0.15 * Math.cos(a),
          base + riseY,
          v - size * 0.15 * Math.sin(a),
        ]
        const bud = (j: number, high: boolean): Point => {
          const angle = a + (j * Math.PI) / 3
          const radius = size * (high ? 0.31 : 0.51) * (1 + 0.12 * Math.cos(3 * angle))
          return [
            u + radius * Math.cos(angle),
            base + riseY * ((high ? 0.72 : 0.13) + 0.13 * Math.cos(2 * angle)),
            v + radius * Math.sin(angle),
          ]
        }
        for (let k = 0; k < 6; k++) {
          const l = bud(k, false),
            r = bud(k + 1, false),
            a1 = bud(k, true),
            b1 = bud(k + 1, true)
          const facing = Math.sin(a + (k * Math.PI) / 3 - 0.58)
          g.face([l, r, bottomTip], ink, 0.63 + 0.1 * facing)
          g.face([l, r, b1, a1], facet(leaf, facing), 0.86 + 0.12 * facing)
          g.face([a1, b1, top], model.cover ?? sun, 0.91 + 0.09 * facing)
        }
      }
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
    g.fillStyle = '#1832513b'
    g.beginPath()
    g.moveTo(x, y - h * rise)
    g.lineTo(x + (upper * w) / 2, y - h * rise)
    g.lineTo(x + (lower * w) / 2, y)
    g.lineTo(x + lower * w * 0.096, y)
    g.fill()
  })
}
