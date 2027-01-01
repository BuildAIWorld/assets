import { blend } from '../materials/surfaces.js'
import {
  atlasGradient,
  atlasGround,
  hash,
  type Landscape,
  type TerrainPlot,
} from '../terrain/appearance.js'
import { waterPaint } from '../terrain/water.js'
import type { TreeAppearance } from '../resources/trees.js'
import { badge, cover, type Tenure } from './markers.js'
import { drawSymbols } from './tiles.js'

type Quad = readonly [number, number, number, number]
type Context = CanvasRenderingContext2D
export type AtlasStyle = 'natural' | 'relief' | 'ink' | 'contour'
export interface AtlasLayer {
  mode: AtlasStyle
  // Screen ordinates in tile units, NW, NE, SW, SE. Projection stays with the caller.
  rows?: Quad
  cornersDm?: Quad
  vertex?: (x: number, z: number) => number | undefined
  ports?: number
  outlet?: number
  banks?: number
}

const plane: Quad = [0, 0, 1, 1]
const edges = [
  [0, 0.5],
  [1, 0.5],
  [0.5, 0],
  [0.5, 1],
] as const
function bilinear([a, b, c, d]: Quad, x: number, z: number) {
  return (a + (b - a) * x) * (1 - z) + (c + (d - c) * x) * z
}

// Four triangles sharing a centre handle saddles without joining opposite corners.
// Each edge uses only its two measured endpoints, even across sector boundaries.
export function contours(
  h: Quad,
  step: number,
  segment: (level: number, x: number, z: number, u: number, v: number) => void,
) {
  const low = Math.min(...h),
    high = Math.max(...h)
  if (step <= 0 || !Number.isFinite(low + high)) return
  const center = bilinear(h, 0.5, 0.5)
  for (let level = (Math.floor(low / step) + 1) * step; level <= high; level += step) {
    for (const [i, j] of [
      [0, 1],
      [1, 3],
      [3, 2],
      [2, 0],
    ] as const) {
      const a = h[i],
        b = h[j]
      const x = i % 2,
        z = i >> 1,
        u = j % 2,
        v = j >> 1
      const left = a < level,
        right = b < level,
        mid = center < level
      if (left === right && left === mid) continue
      const i0 = left !== mid ? i : j
      const t = (level - center) / (h[i0]! - center)
      const px = 0.5 + ((i0 % 2) - 0.5) * t,
        pz = 0.5 + ((i0 >> 1) - 0.5) * t
      if (left === right) {
        const k = (level - center) / (b - center)
        segment(level, px, pz, 0.5 + (u - 0.5) * k, 0.5 + (v - 0.5) * k)
      } else {
        const k = (level - a) / (b - a)
        segment(level, px, pz, x + (u - x) * k, z + (v - z) * k)
      }
    }
  }
}

function terrainLight(
  g: Context,
  base: string,
  p: TerrainPlot,
  layer: AtlasLayer,
  land: Landscape | undefined,
  owner: Tenure,
) {
  const { cornersDm: h, vertex, mode } = layer
  if (!h) return base
  const light = (i: number) => {
    const x = p.x + (i % 2),
      z = p.z + (i >> 1)
    const gradient = (prev: number | undefined, next: number | undefined, along: number) => {
      if (prev !== undefined && next !== undefined) return (next - prev) / 320
      return (h[i | along]! - h[i & ~along]!) / 160
    }
    const dx = gradient(vertex?.(x - 1, z), vertex?.(x + 1, z), 1)
    const dz = gradient(vertex?.(x, z - 1), vertex?.(x, z + 1), 2)
    return (0.69 * dx + 0.72 * dz + 0.72) / Math.hypot(1, dx, dz) - 0.72
  }
  const a = light(0),
    b = light(1),
    c = light(2),
    d = light(3)
  const colors = atlasGradient(land, p)
  const tone = (i: number, k: number) => {
    let color = base
    if (colors) {
      const raw = colors[i]!
      color = cover(
        mode === 'ink'
          ? blend(raw, '#f9dfad', 0.53)
          : mode === 'contour'
            ? blend(raw, '#f4efce', 0.44)
            : raw,
        owner,
      )
    }
    return blend(
      color,
      k > 0 ? '#fff4ab' : '#18364c',
      Math.min(0.52, Math.abs(k) * (mode === 'contour' ? 0.34 : mode === 'ink' ? 0.46 : 0.85)),
    )
  }
  const nw = tone(0, a),
    ne = tone(1, b),
    sw = tone(2, c),
    se = tone(3, d)
  const value = (color: string) => parseInt(color.slice(1, 3), 16) + parseInt(color.slice(3, 5), 16)
  const dx = value(ne) + value(se) - value(nw) - value(sw)
  const dz = value(sw) + value(se) - value(nw) - value(ne)
  const span = Math.max(Math.abs(dx), Math.abs(dz))
  if (span < 6) return blend(blend(nw, ne, 0.5), blend(sw, se, 0.5), 0.5)
  const u = dx / span / 2,
    v = dz / span / 2
  const ramp = g.createLinearGradient(0.5 - u, 0.5 - v, 0.5 + u, 0.5 + v)
  const sample = (x: number, z: number) => blend(blend(nw, ne, x), blend(sw, se, x), z)
  ramp.addColorStop(0, sample(0.5 - u, 0.5 - v))
  ramp.addColorStop(1, sample(0.5 + u, 0.5 + v))
  return ramp
}

function channel(g: Context, layer: AtlasLayer, y: (x: number, z: number) => number, r: number) {
  const { ports = 0, outlet, banks = 0 } = layer
  for (let i = 0; i < 4; i++) {
    if (!(banks & (1 << i)) || ports & (1 << i)) continue
    const x = i < 2 ? i : 0,
      z = i < 2 ? 0 : i - 2
    const u = i < 2 ? x : 1,
      v = i < 2 ? 1 : z
    g.beginPath()
    g.moveTo(x, y(x, z))
    g.lineTo(u, y(u, v))
    g.strokeStyle = layer.mode === 'ink' ? '#44594e' : '#b0f7d7'
    g.lineWidth = 1.6 / r
    g.stroke()
  }
  if (!ports) return
  const open = edges.filter((_, i) => ports & (1 << i))
  g.lineCap = 'round'
  g.beginPath()
  if (open.length === 2) {
    const [x, z] = open[0]!,
      [u, v] = open[1]!
    g.moveTo(x, y(x, z))
    g.quadraticCurveTo(0.5, y(0.5, 0.5), u, y(u, v))
  } else
    for (const [x, z] of open) {
      g.moveTo(0.5, y(0.5, 0.5))
      g.lineTo(x, y(x, z))
    }
  g.strokeStyle = '#13577868'
  g.lineWidth = 0.35
  g.stroke()
  g.strokeStyle = '#8ceaea9c'
  g.lineWidth = 0.16
  g.stroke()
  if (outlet === undefined || !edges[outlet] || !(ports & (1 << outlet)) || r < 24) return
  const [x, z] = edges[outlet]!
  const dx = x - 0.5,
    dy = y(x, z) - y(0.5, 0.5)
  g.translate(x - dx * 0.28, y(x, z) - dy * 0.28)
  g.rotate(Math.atan2(dy, dx))
  g.beginPath()
  g.moveTo(-0.08, -0.09)
  g.lineTo(0.04, 0)
  g.lineTo(-0.08, 0.09)
  g.lineWidth = 0.068
  g.strokeStyle = '#205974aa'
  g.stroke()
  g.lineWidth = 0.034
  g.strokeStyle = '#edffef'
  g.stroke()
}

export function drawAtlasTile(
  g: Context,
  p: TerrainPlot,
  a: number,
  b: number,
  r: number,
  owner: Tenure,
  trees: TreeAppearance,
  land: Landscape | undefined,
  layer: AtlasLayer,
) {
  const { mode, rows = plane, cornersDm } = layer
  const water = waterPaint(land, p)
  const y = (x: number, z: number) => bilinear(rows, x, z)
  let base = water?.summary ?? atlasGround(land, p)
  if (mode === 'ink') base = blend(base, water ? '#97c5be' : '#f9dfad', water ? 0.52 : 0.53)
  if (mode === 'contour') base = blend(base, water ? '#4daaca' : '#f4efce', 0.44)
  base = cover(base, owner)
  if (r < 9) {
    g.fillStyle = base
    g.fillRect(a, b, r, r)
    return
  }
  g.save()
  g.translate(a, b)
  g.scale(r, r)
  g.beginPath()
  g.moveTo(0, rows[0])
  g.lineTo(1, rows[1])
  g.lineTo(1, rows[3])
  g.lineTo(0, rows[2])
  g.closePath()
  g.fillStyle = water ? base : terrainLight(g, base, p, layer, land, owner)
  g.fill()
  const owned = owner === 'mine' || owner === 'owned'
  g.strokeStyle = owned ? (owner === 'mine' ? '#75ffeb' : '#e8d6ff') : '#19362d2b'
  g.lineWidth = (owned ? 1.6 : 0.65) / r
  g.stroke()
  if (r >= 17) {
    g.save()
    g.clip()
    if (mode === 'contour' && cornersDm && !water) {
      contours(cornersDm, 100, (level, x, z, u, v) => {
        g.beginPath()
        g.moveTo(x, z)
        g.lineTo(u, v)
        g.strokeStyle = level % 500 === 0 ? '#754d35b0' : '#80633d88'
        g.lineWidth = (level % 500 === 0 ? 1.55 : 0.9) / r
        g.lineCap = 'round'
        g.stroke()
      })
    } else if (mode === 'relief' && !water && cornersDm) {
      g.fillStyle = '#3f432711'
      g.beginPath()
      g.moveTo(0, rows[0])
      g.lineTo(1, rows[3])
      g.lineTo(0, rows[2])
      g.fill()
    } else if (!water && !p.prepared) {
      for (let i = 0; i < (mode === 'ink' ? 14 : 6); i++) {
        const x = hash(p.x + i, p.z),
          z = hash(p.z - i, p.x)
        g.fillStyle = i % 2 ? '#ffffff36' : '#283f301f'
        g.fillRect(x, z, 0.035 + hash(i, p.id) * 0.068, 0.018)
      }
    }
    drawSymbols(g, p, r, owner, trees, land, water, undefined, mode, y)
    if (water && water.ice < 1) channel(g, layer, y, r)
    g.restore()
    if (owned && r >= 30) {
      g.translate(0, rows[0])
      badge(g, owner, r)
    }
  }
  g.restore()
}
