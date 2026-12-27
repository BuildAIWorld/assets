import { blend } from '../materials/surfaces.js'
import generic from './default.json' with { type: 'json' }
import river from './river.json' with { type: 'json' }
import lake from './lake.json' with { type: 'json' }
import sea from './sea.json' with { type: 'json' }
import ocean from './ocean.json' with { type: 'json' }
import { waterModel } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Water } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Geometry } from '../geometry.js'
import { randomSource } from '../random.js'
import type { Landscape } from './appearance.js'

type Point = [number, number]
type Paint = (points: Point[], color: string, layer: number) => void

const defaults = new Map(
  Object.entries({ default: generic, river, lake, sea, ocean }).map(
    ([id, data]) => [id, waterModel(new TextEncoder().encode(JSON.stringify(data)))] as const,
  ),
)

export function waterPaint(
  land: Landscape | undefined,
  p: { x: number; z: number; elevation: number },
) {
  if (p.elevation > 0) return
  return waterAt(land?.water ? land : { water: defaults, environment: land?.environment }, p)
}

export function waterAt(
  land: Landscape | undefined,
  p: { x: number; z: number; elevation: number },
) {
  if (!land?.water || !Number.isInteger(p.elevation) || p.elevation > 0 || p.elevation < -3) return
  const state = land.environment?.get(p.x + ',' + p.z)
  const model: Water | undefined =
    land.water.get(state?.waterStyle ?? 'default') ?? land.water.get('default')
  if (!model) return
  const colors = (state?.season && model.palette[state.season]) ?? model.palette.base
  const ice = (state?.waterIce ?? 0) / 10000
  const snow = ice >= 0.1 ? (state?.iceSnow ?? 0) / 10000 : 0
  const open = blend(colors[0], colors[1], -p.elevation / 3)
  const base = ice === 1 ? model.ice[0] : open
  const summary = blend(open, blend(model.ice[1], model.snow[1], snow), ice)
  const seed = Math.imul(p.x + 17, 73856093) ^ Math.imul(p.z - 31, 19349663)
  // The shader uses 0 for streams, 1 for ripples and 1.6–2.6 for swells.
  const motion =
    model.pattern === 'stream' ? 0 : model.pattern === 'ripple' ? 1 : 1 + model.length / 1000
  return { model, colors, ice, snow, base, summary, seed, motion }
}
type Surface = NonNullable<ReturnType<typeof waterAt>>

// Coordinates are fractions of the same revealed tile in every view.
function waves(s: Surface, near: boolean, paint: Paint) {
  const random = randomSource(s.seed)
  const { model, colors } = s
  const count = model.density * (near ? 5 : 1)
  for (let i = 0; i < count; i++) {
    const x = 0.16 + 0.68 * random(),
      z = 0.1 + 0.8 * random()
    const w = ((near ? 0.056 : 0.11) * (0.52 + random() * 0.48) * model.length) / 1000
    const d = near ? 0.0022 : 0.016
    const tone = colors[i % 3 === 0 ? 2 : i % 3 === 1 ? 3 : 4]
    const ink = near ? blend(s.base, tone, model.pattern === 'stream' ? 0.56 : 0.49) : tone
    const layer = 1 + i / count
    if (near && model.pattern === 'stream') {
      const reach = w * 0.98
      // A split taper with curved wakes in alternating local currents.
      const bend = (i % 2 ? 1 : -1) * w * 0.23
      paint(
        [
          [x - bend, z - reach],
          [x + d, z],
          [x + bend, z + reach],
          [x - d, z + d],
        ],
        ink,
        layer,
      )
      paint(
        [
          [x + d * 1.6, z],
          [x + bend + d * 2, z + reach * 0.68],
          [x + bend + d, z + reach * 0.43],
        ],
        colors[3],
        layer + 0.02,
      )
      continue
    }
    if (model.pattern === 'stream') {
      paint(
        [
          [x - w, z + w * 0.43],
          [x + w * 0.63, z - w * 0.45],
          [x + w, z - w * 0.5],
          [x - w * 0.3, z + w * 0.2 + d],
        ],
        ink,
        layer,
      )
    } else if (model.pattern === 'swell') {
      paint(
        [
          [x - w, z],
          [x - 0.25 * w, z - 2 * d],
          [x + w, z + d],
          [x - 0.25 * w, z],
        ],
        ink,
        layer,
      )
      paint(
        [
          [x - 0.38 * w, z + d],
          [x + 0.52 * w, z + 2 * d],
          [x + 0.08 * w, z + 3 * d],
        ],
        colors[3],
        layer,
      )
    } else {
      paint(
        [
          [x - w, z],
          [x - w * 0.25, z - d],
          [x + w, z],
          [x + w * 0.2, z + d],
        ],
        ink,
        layer,
      )
    }
  }
}

// Clip the tile to the points nearest this seed. Each floe is convex, so
// shrinking it about its seed keeps even the thickest snow inside the ice.
function iceCell(center: Point, sites: Point[]) {
  let polygon: Point[] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
  for (const site of sites) {
    if (site === center) continue
    const dx = site[0] - center[0],
      dz = site[1] - center[1]
    const midX = center[0] + dx * 0.5,
      midZ = center[1] + dz * 0.5
    const side = ([x, z]: Point) => (x - midX) * dx + (z - midZ) * dz
    const clipped: Point[] = []
    let a = polygon[polygon.length - 1]!,
      da = side(a)
    for (const b of polygon) {
      const db = side(b)
      if (da > 0 !== db > 0) {
        const t = da / (da - db)
        clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      }
      if (db <= 0) clipped.push(b)
      a = b
      da = db
    }
    polygon = clipped
  }
  return polygon
}

function floes(s: Surface, near: boolean, paint: Paint) {
  const { model, ice, snow } = s
  const random = randomSource(s.seed ^ 0x71e51)
  const columns = near ? 5 : 3,
    rows = near ? 5 : 2
  const sites = Array.from({ length: columns * rows }, (_, i): Point => [
    ((i % columns) + 0.1 + 0.8 * random()) / columns,
    (Math.floor(i / columns) + 0.1 + 0.8 * random()) / rows,
  ])
  const amount = ice * sites.length
  for (let i = 0; i < amount; i++) {
    // 13 is coprime with both sample counts. Ice grows without reshuffling old floes.
    const center = sites[(i * 13 + (s.seed >>> 0)) % sites.length]!
    const rim = iceCell(center, sites)
    const size = Math.sqrt(Math.min(1, amount - i))
    const inset = (scale: number) =>
      rim.map(([x, z]): Point => [
        center[0] + (x - center[0]) * scale * size,
        center[1] + (z - center[1]) * scale * size,
      ])
    if (ice < 1) paint(inset(0.985), model.ice[0], 3)
    const plate = inset(ice === 1 ? 0.985 : 0.91)
    paint(plate, model.ice[i % 3 ? 1 : 2], 4)
    paint([plate[0]!, plate[1]!, center], model.ice[i % 3 ? 2 : 1], 5)
    if (near) {
      // Two faces meet at the beveled lip. Keep the seam below the snow cap.
      const inner = inset(ice === 1 ? 0.917 : 0.845)
      paint([plate[1]!, plate[2]!, inner[2]!, inner[1]!], model.ice[2], 5.2)
      paint([plate[2]!, plate[3] ?? plate[0]!, inner[2]!], model.ice[0], 5.3)
    }
    if (snow > 0) {
      const cover = inset((ice === 1 ? 0.94 : 0.86) * Math.sqrt(snow))
      paint(cover, model.snow[1], 6)
      paint([cover[1]!, cover[2]!, center], model.snow[0], 7)
    }
  }
}

function details(s: Surface, near: boolean, paint: Paint) {
  if (s.ice < 1) waves(s, near, paint)
  if (s.ice > 0) floes(s, near, paint)
}

export function drawWater(
  g: Pick<Geometry, 'face'>,
  s: Surface,
  x: number,
  y: number,
  z: number,
  near = false,
) {
  const width = near ? 16 : 0.99
  details(s, near, (points, color, layer) => {
    g.face(
      points.map(([u, v]) => [x + (u - 0.5) * width, y + layer * 0.001, z + (v - 0.5) * width]),
      color,
    )
  })
}

// Sample the same irregular shoreline used by the current shader. No
// geometry or foam is inferred on a side that still borders fog.
export function drawBank(g: Geometry, x: number, y: number, z: number, sx: number, sz: number) {
  const section = (t: number) => {
    const width =
      0.46 + 0.153 * Math.sin(1.48 * t) + 0.136 * Math.cos(0.72 * t) + 0.066 * Math.cos(4 * t)
    const point = (d: number, h: number): [number, number, number] => [
      x + sx * (8 - d) + sz * t,
      h,
      z + sz * (8 - d) + sx * t,
    ]
    return {
      lip: point(0, -0.009),
      gravel: point(width * 0.55, -0.126 + 0.051 * Math.sin(t * 1.9)),
      wet: point(width * 0.87, y + 0.066 + 0.019 * Math.cos(3 * t)),
      edge: point(width, y - 0.002),
      width,
    }
  }
  let a = section(-8)
  for (let i = 1; i <= 40; i++) {
    const t = i * 0.4 - 8,
      b = section(t)
    g.face(
      [a.lip, b.lip, b.gravel, a.gravel],
      i % 3 ? '#be996a' : '#caa67c',
      0.91 + 0.08 * Math.cos(t * 2),
    )
    g.face(
      [a.gravel, b.gravel, b.wet, a.wet],
      i % 5 ? '#8d795f' : '#958669',
      0.87 + 0.12 * Math.sin(t * 3),
    )
    g.face(
      [a.wet, b.wet, b.edge, a.edge],
      i % 4 ? '#495958' : '#606758',
      0.91 + 0.076 * Math.cos(t),
    )
    if (i % 7 === 3 || i % 7 === 4) {
      const d = b.width * (i % 2 ? 0.9 : 0.67)
      const u = x + sx * (8 - d) + sz * t,
        v = z + sz * (8 - d) + sx * t
      const w = 0.23 + 0.17 * Math.cos(t * 3.4)
      g.tier(u, y - 0.06, v, w, 0.13 + w * 0.21, w * 0.66, '#546461', 5, 0.76)
      g.tier(u, y + 0.07 + w * 0.21, v, w * 0.66, w * 0.2, w * 0.38, '#96a298', 5, 0.76)
    }
    a = b
  }
}

export function waterSymbol(g: CanvasRenderingContext2D, s: Surface) {
  details(s, false, (points, color) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(...points[0]!)
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]!)
    g.fill()
  })
}
