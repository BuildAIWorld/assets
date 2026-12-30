import { blend, facet } from '../materials/surfaces.js'
import { parcelSurface, mountainPaint } from '../terrain/mountains.js'
import { treeAt, drawTreeModel } from './treeModel.js'
import type { TreeAppearance } from './trees.js'
import type { Geometry } from '../geometry.js'
import { randomSource as seeded } from '../random.js'
import type { SurveyedTile } from '../terrain/survey.js'
import type { Parcel } from '../terrain/parcel.js'
import { drawTree } from './tree.js'
import { groundPaint, rockAt, type Landscape } from '../terrain/appearance.js'
import { drawOre } from './ore.js'
type Node = { x: number; z: number; slot: number; kind: 'wood' | 'ore' }
export function deposit(
  g: Geometry,
  n: Node,
  p: Parcel,
  style?: TreeAppearance,
  land?: Landscape,
  detail: 'near' | 'far' | 'hit' = 'near',
  surveyed?: SurveyedTile,
) {
  const x = p.dx + n.x,
    z = p.dz + n.z,
    surface = surveyed
      ? {
          sloped: true,
          sample: (u: number, v: number) =>
            surveyed.sample(Math.max(-8, Math.min(8, u)), Math.max(-8, Math.min(8, v))),
        }
      : parcelSurface(p, land),
    y = surface.sample(n.x, n.z).height
  const floor = surface.sloped
    ? (a: number, b: number) => surface.sample(a - p.dx, b - p.dz).height
    : undefined
  const r = seeded(
    Math.imul(p.x + 41, 877) ^ Math.imul(p.z - 43, 12973) ^ Math.imul(n.slot + 1, 277363),
  )
  const tree = n.kind === 'wood'
  const size = tree ? 1.28 + r() * 0.68 : 0.88 + r() * 0.52
  const shadow =
    mountainPaint(land, p)?.colors[1] ??
    groundPaint(land, p)?.colors[1] ??
    (tree ? '#628c4d' : '#738e60')
  if (surface.sloped && detail !== 'hit') {
    const shade = surveyed
      ? blend(
          surveyed.ground[Math.round(n.z + 8) * 17 + Math.round(n.x + 8)]!.color,
          '#21353b',
          0.24,
        )
      : shadow
    const point = (a: number, k: number): [number, number, number] => {
      const u = n.x + size * (0.15 + 0.5 * k * Math.cos(a)),
        v = n.z - 0.13 + size * 0.36 * k * Math.sin(a)
      return [p.dx + u, surface.sample(u, v).height + 0.022, p.dz + v]
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        b = ((i + 1) * Math.PI) / 5
      if (surveyed && detail === 'near') {
        const radius = (t: number) => 1.14 + 0.14 * Math.cos(3 * t + n.slot)
        g.face([point(0, 0), point(a, 0.69), point(b, 0.69)], blend(shade, '#233945', 0.27))
        g.face([point(a, 0.69), point(a, radius(a)), point(b, radius(b)), point(b, 0.69)], shade)
      } else g.face([point(0, 0), point(a, 1), point(b, 1)], shade)
    }
  } else g.tier(x + size * 0.15, y + 0.012, z - 0.13, size, 0, size, shadow, 9, 0.72)
  if (detail === 'near' && !surface.sloped) {
    const occlusion = facet(shadow, -1)
    g.tier(
      x,
      y + 0.015,
      z,
      size * (tree ? 0.67 : 1.1),
      0,
      size * (tree ? 0.67 : 1.1),
      occlusion,
      8,
      0.82,
    )
    if (tree)
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + n.slot
        const w = size * (0.39 + 0.07 * (j % 3))
        g.tier(
          x + size * (0.24 + 0.38 * Math.cos(a)),
          y + 0.013 + j * 0.00027,
          z + size * (0.27 * Math.sin(a) - 0.14),
          w,
          0,
          w,
          shadow,
          6,
          0.75,
        )
      }
  }
  if (!tree)
    return drawOre(
      g,
      x,
      y,
      z,
      size,
      r,
      detail === 'hit' ? undefined : rockAt(land, p),
      detail,
      floor,
      !!surveyed,
    )
  if (detail === 'hit') return drawTree(g, x, y, z, size, r, undefined, detail)
  if (style && 'models' in style) {
    const selected = treeAt(style, p)
    if (selected)
      return drawTreeModel(
        g,
        selected.model,
        detail,
        x,
        y,
        z,
        size * 1.08,
        size * (1.48 + r() * 0.77),
        r() * 6.28,
        floor,
        !!surveyed,
      )
    return drawTree(g, x, y, z, size, r, undefined, detail, floor, !!surveyed)
  }
  drawTree(g, x, y, z, size, r, style, detail, floor, !!surveyed)
}
