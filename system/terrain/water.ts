import type { Water } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Geometry } from '../geometry.js'
import { randomSource } from '../random.js'
import type { Landscape } from './appearance.js'

type Point = [number, number]
type Paint = (points: Point[], color: string, layer: number) => void

function blend(a: string, b: string, t: number) {
  if (t <= 0) return a
  if (t >= 1) return b
  const from = parseInt(a.slice(1), 16),
    to = parseInt(b.slice(1), 16)
  let rgb = 0
  for (const shift of [16, 8, 0]) {
    const x = (from >> shift) & 255
    rgb |= Math.round(x + (((to >> shift) & 255) - x) * t) << shift
  }
  return '#' + rgb.toString(16).padStart(6, '0')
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
  return { model, colors, ice, snow, base, summary, seed }
}
type Surface = NonNullable<ReturnType<typeof waterAt>>

// Coordinates are fractions of the same revealed tile in every view.
function waves(s: Surface, near: boolean, paint: Paint) {
  const random = randomSource(s.seed)
  const { model, colors } = s
  const count = model.density * (near ? 9 : 1)
  for (let i = 0; i < count; i++) {
    const x = 0.16 + 0.68 * random(),
      z = 0.1 + 0.8 * random()
    const w = ((near ? 0.056 : 0.11) * (0.52 + random() * 0.48) * model.length) / 1000
    const d = near ? 0.006 : 0.016
    const ink = colors[i % 3 === 0 ? 2 : i % 3 === 1 ? 3 : 4]
    const layer = 1 + i / count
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

export function waterSymbol(g: CanvasRenderingContext2D, s: Surface) {
  details(s, false, (points, color) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(...points[0]!)
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]!)
    g.fill()
  })
}
