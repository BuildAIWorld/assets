import { channel, ease, mix, type SurveyPlot } from './channel.js'
import { groundPaint, type Landscape } from './appearance.js'
import { mountainPaint } from './mountains.js'
import { waterPaint } from './water.js'
import { drawCover, surfacePalette } from './cover.js'
import type { Geometry } from '../geometry.js'
import { blend } from '../materials/surfaces.js'

type Point = [number, number, number]
type Vertex = { position: Point; normal: Point; color: string; bank: number }
export type WaterVertex = {
  position: Point
  // metres per second, water depth and aeration
  current: [number, number, number, number]
}
type Node = Vertex & { depth: number; vx: number; vz: number; foam: number }
const stride = 17
function interpolate(a: Node, b: Node, t: number): WaterVertex {
  const depth = Math.max(0, mix(a.depth, b.depth, t))
  return {
    position: [
      mix(a.position[0], b.position[0], t),
      mix(a.position[1], b.position[1], t) + depth,
      mix(a.position[2], b.position[2], t),
    ],
    current: [mix(a.vx, b.vx, t), mix(a.vz, b.vz, t), depth, mix(a.foam, b.foam, t)],
  }
}
// Clip against the same linear zero-depth contour used by the walking sampler.
function flood(water: WaterVertex[], face: Node[]) {
  const polygon: WaterVertex[] = []
  let prev = face[2]!
  for (const v of face) {
    if ((prev.depth < 0 && v.depth > 0) || (prev.depth > 0 && v.depth < 0))
      polygon.push(interpolate(prev, v, prev.depth / (prev.depth - v.depth)))
    if (v.depth >= 0) polygon.push(interpolate(v, v, 0))
    prev = v
  }
  for (let i = 2; i < polygon.length; i++) water.push(polygon[0]!, polygon[i - 1]!, polygon[i]!)
}

export type SurveyedTile = {
  x: number
  z: number
  ground: Node[]
  indices: number[]
  water: WaterVertex[]
  paint: ReturnType<typeof waterPaint>
  details: (g: Pick<Geometry, 'face' | 'tier'>, far?: boolean) => void
  sample: (
    x: number,
    z: number,
  ) => {
    height: number
    dx: number
    dz: number
    depth: number
    water: number | null
    bank: number
    vx: number
    vz: number
  }
}

function surface(
  p: SurveyPlot,
  slope: ReturnType<typeof channel>,
  datum: number,
  land?: Landscape,
): SurveyedTile {
  const { cornersDm: h } = p
  const site = { ...p, elevation: p.terrain }
  const grass = groundPaint(land, { ...site, elevation: p.terrain === 2 ? 2 : 1 })
  const rock = mountainPaint(land, site)
  const state = land?.environment?.get(p.x + ',' + p.z)
  const style = p.terrain === -2 ? 'river' : p.terrain === -1 ? 'lake' : 'sea'
  const paint =
    p.terrain > 0
      ? undefined
      : waterPaint(
          state?.waterStyle
            ? land
            : {
                water: land?.water,
                environment: new Map([[p.x + ',' + p.z, { ...state, waterStyle: style }]]),
              },
          site,
        )
  const ground: Node[] = [],
    indices: number[] = [],
    water: WaterVertex[] = []
  const palette = surfacePalette(p, grass, rock)
  const mean = h.reduce((a, b) => a + b, 0) / 40
  for (let z = -8; z <= 8; z++)
    for (let x = -8; x <= 8; x++) {
      const u = (x + 8) / 16,
        v = (z + 8) / 16
      let y = mix(mix(h[0]!, h[1]!, u), mix(h[2]!, h[3]!, u), v) / 10
      const edge = Math.max(Math.abs(x), Math.abs(z))
      if (p.prepared) y = mix(mean, y, ease((edge - 4) / 4))
      const { bed, ...flow } = slope(x, z, y)
      const color = palette.color(x, z, bed, flow.bank)
      const position: Point = [x, bed - datum, z]
      ground.push({ position, normal: [0, 1, 0], color, ...flow })
    }
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const a = j * stride + i
      indices.push(a, a + stride, a + 1, a + stride + 1, a + 1, a + stride)
    }
  for (let i = 0; i < indices.length; i += 3) {
    const a = ground[indices[i]!]!,
      b = ground[indices[i + 1]!]!,
      c = ground[indices[i + 2]!]!
    if (Math.max(a.depth, b.depth, c.depth) > 0) flood(water, [a, b, c])
  }

  function sample(x: number, z: number) {
    if (!(Math.abs(x) <= 8 && Math.abs(z) <= 8)) throw RangeError('Outside surveyed plot')
    const i = Math.min(15, Math.floor(x + 8)),
      j = Math.min(15, Math.floor(z + 8))
    const u = x + 8 - i,
      v = z + 8 - j,
      upper = u + v > 1,
      k = j * stride + i
    const a = ground[k + (upper ? 18 : 0)]!,
      b = ground[k + (upper ? 17 : 1)]!,
      c = ground[k + (upper ? 1 : 17)]!
    const sign = upper ? -1 : 1
    const dx = sign * (b.position[1] - a.position[1]),
      dz = sign * (c.position[1] - a.position[1])
    const s = upper ? 1 - u : u,
      t = upper ? 1 - v : v
    const height = a.position[1] + sign * (dx * s + dz * t)
    const field = (key: 'depth' | 'vx' | 'vz' | 'bank') =>
      a[key] * (1 - s - t) + b[key] * s + c[key] * t
    const depth = Math.max(0, field('depth'))
    return {
      height,
      dx,
      dz,
      depth,
      water: depth > 0 ? height + depth : null,
      bank: field('bank'),
      vx: depth ? field('vx') : 0,
      vz: depth ? field('vz') : 0,
    }
  }
  // Baked into the host ground batch. Decoration never changes a harvest slot.
  function details(g: Pick<Geometry, 'face' | 'tier'>, far = false) {
    drawCover(g, p, sample, grass, rock, datum, far)
  }
  return { x: p.x, z: p.z, ground, indices, water, paint, sample, details }
}

// Build normals over the rendered window. The extra halo only resolves edge records.
// Coordinates stay plot-local so recentering does not quantize shorelines.
export function surveyedSurface(
  plots: readonly SurveyPlot[],
  datum = 0,
  land?: Landscape,
  halo: readonly SurveyPlot[] = [],
) {
  const key = (x: number, z: number) => x + z * 1048579
  const byKey = new Map([...plots, ...halo].map((p) => [key(p.x, p.z), p]))
  if (byKey.size !== plots.length + halo.length || !Number.isFinite(datum))
    throw Error('Invalid survey window')
  const lookup = (x: number, z: number) => byKey.get(key(x, z))
  const tiles = plots.map((p) => surface(p, channel(p, lookup), datum, land))
  const field = new Map<number, number>()
  const seams = new Map<number, Node[]>()
  const address = (x: number, z: number) => x + z * 16777217
  for (const tile of tiles)
    for (const v of tile.ground) {
      const [x, y, z] = v.position
      const id = address(tile.x * 16 + x, tile.z * 16 + z)
      const other = field.get(id)
      if (other !== undefined && Math.abs(other - y) > 1e-6)
        throw Error('Inconsistent shared height')
      field.set(id, y)
      if (Math.abs(x) === 8 || Math.abs(z) === 8) {
        const group = seams.get(id) ?? []
        group.push(v)
        seams.set(id, group)
      }
    }
  for (const group of seams.values()) {
    if (group.length === 1) continue
    const colors = group.map((v) => v.color).sort()
    const tint = colors.reduce((sum, c, i) => blend(sum, c, 1 / (i + 1)))
    for (const v of group) v.color = tint
  }
  // Extend border colours into irregular transition bands. Preserve the actual
  // waterline and keep prepared centres free of neighbouring ground colours.
  for (const tile of tiles)
    for (const vertex of tile.ground) {
      const [x, y, z] = vertex.position
      const id = address(tile.x * 16 + x, tile.z * 16 + z)
      const edge = Math.max(Math.abs(x), Math.abs(z))
      if (edge < 8 && edge > 4 && vertex.bank < -2.5) {
        const border =
          tile.ground[
            (z + 8) * 17 +
              x +
              8 +
              (Math.abs(x) > Math.abs(z) ? Math.sign(x) : Math.sign(z) * 17) * (8 - edge)
          ]!
        const width = 3.7 + 0.66 * Math.sin((16 * tile.x + x) * 0.78 + (16 * tile.z + z) * 0.59)
        vertex.color = blend(vertex.color, border.color, 0.89 * ease(1 - (8 - edge) / width))
      }
      const dx = ((field.get(id + 1) ?? y) - (field.get(id - 1) ?? y)) * 0.5
      const dz = ((field.get(id + 16777217) ?? y) - (field.get(id - 16777217) ?? y)) * 0.5
      // Darken concave cuts only. Neighbours supply the same occlusion on both sides.
      const delta =
        ((field.get(id + 1) ?? y) +
          (field.get(id - 1) ?? y) +
          (field.get(id + 16777217) ?? y) +
          (field.get(id - 16777217) ?? y)) *
          0.25 -
        y
      vertex.color = blend(vertex.color, '#273649', 0.28 * ease(delta * 2.5))
      const n = Math.hypot(dx, 1, dz)
      vertex.normal = [-dx / n, 1 / n, -dz / n]
    }
  return tiles
}
