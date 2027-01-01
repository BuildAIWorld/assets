import spire from './spire.json' with { type: 'json' }
import mesa from './mesa.json' with { type: 'json' }
import { mountainModel } from '@myaiworld/assets/schemas/landscape.mjs'
import { hash, landClimate } from './appearance.js'
import { blend, facet } from '../materials/surfaces.js'
import type { Mountain } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Geometry } from '../geometry.js'
import { varietyAt } from '../resources/variety.js'
import type { Landscape } from './appearance.js'

const defaults = Object.entries({ spire, mesa }).map(([id, data]) => ({
  id,
  model: mountainModel(new TextEncoder().encode(JSON.stringify(data))),
}))

export function mountainPaint(
  land: Landscape | undefined,
  p: { x: number; z: number; elevation?: number; prepared?: boolean },
) {
  if (p.prepared || (p.elevation !== 3 && p.elevation !== 4)) return
  const slope = mountainAt(
    land?.mountains ? land : { mountains: defaults, environment: landClimate(land, p) },
    p,
  )
  if (!slope || land?.mountains || !meadowSlope(p, slope.model)) return slope
  // Vegetation is a surface treatment. Keep the selected rock strata and snow.
  const colors: [string, string, string, string] = [...slope.colors]
  colors[0] = blend(colors[0]!, '#7fa657', 0.72)
  colors[2] = blend(colors[2]!, '#557b4f', 0.54)
  return { ...slope, colors }
}

function meadowSlope(p: { x: number; z: number; elevation?: number }, model: Mountain) {
  return p.elevation === 3 && model.summit < 400 && hash(p.x + 21, p.z - 17) > 0.36
}

export function mountainAt(
  style: Landscape | undefined,
  plot: { x: number; z: number; elevation?: number; prepared?: boolean },
) {
  if (!style?.mountains || plot.prepared || (plot.elevation !== 3 && plot.elevation !== 4)) return
  const selected = varietyAt(style.mountains, plot)
  if (!selected) return
  const state = style.environment?.get(plot.x + ',' + plot.z)
  const model: Mountain = selected.model
  const palette = model.palette
  const wet = state?.wet ? palette.wet : undefined
  const season = state?.season ? palette[state.season] : undefined
  return {
    id: selected.id,
    model,
    colors: wet ?? season ?? palette.base,
    snow: state?.slopeSnow ? model.snow : undefined,
  }
}

type Slope = NonNullable<ReturnType<typeof mountainAt>>
type Point = [number, number, number]

function profile(top: number, t: number) {
  return 1 - (1 - top) * t - Math.sin(t * Math.PI) * 0.08
}

// Keep the same rings in both weather states. Snow replaces the upper faces.
export function drawPeak(
  g: Pick<Geometry, 'face'>,
  s: Slope,
  x: number,
  y: number,
  z: number,
  width: number,
  rise: number,
  detail = false,
) {
  const { model, colors, snow } = s
  const line = model.snowLine / 1000,
    top = model.summit / 1000,
    h = (rise * model.height) / 1000
  const sides = detail ? model.facets : Math.min(6, model.facets)
  const cuts = [0, line, 1]
  if (detail)
    for (let i = 1; i < model.layers; i++) {
      const level = i / model.layers
      if (Math.abs(level - line) > 0.02) cuts.push(level)
    }
  cuts.sort((a, b) => a - b)
  const rays = Array.from({ length: sides }, (_, j) => {
    const angle = (2 * Math.PI * j) / sides + 0.24
    const r = width * (j % 2 ? 0.42 : 0.49) * (0.92 + 0.13 * Math.cos(3 * angle))
    return [Math.cos(angle) * r, Math.sin(angle) * r] as const
  })
  function ring(t: number): Point[] {
    const radius = profile(top, t)
    return rays.map(([a, b]) => [
      x + a * radius + width * 0.09 * t,
      y + t * h,
      z + b * radius + width * 0.046 * Math.sin(Math.PI * t),
    ])
  }
  let base = ring(0)
  for (let i = 1; i < cuts.length; i++) {
    const level = cuts[i]!
    const cap = ring(level)
    const covered = snow && cuts[i - 1]! >= line
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      const light = 0.79 + 0.17 * Math.cos((2 * Math.PI * j) / sides + 0.8)
      const color = covered ? snow[j % 2 ? 0 : 1] : colors[j % 3 === 0 ? 1 : i % 2 ? 2 : 3]
      if (level === 1 && !top) g.face([base[j]!, cap[j]!, base[k]!], color, light)
      else g.face([base[j]!, cap[j]!, cap[k]!, base[k]!], color, light)
    }
    base = cap
  }
  if (top > 0) g.face(base, snow?.[1] ?? colors[3])
}

// Compatibility for drawTile only. The continuous atlas never requests a peak.
export function mountainSymbol(g: CanvasRenderingContext2D, s: Slope) {
  const { colors, model, snow } = s
  function peak(x: number, y: number, w: number, h: number) {
    const width = (t: number) => w * profile(model.summit / 1000, t)
    function side(a: number, b: number, dir: number, color: string) {
      g.fillStyle = color
      g.beginPath()
      g.moveTo(x, y - a * h)
      g.lineTo(x + dir * width(a), y - a * h)
      g.lineTo(x + dir * width(b), y - b * h)
      g.lineTo(x, y - b * h)
      g.fill()
    }
    const line = model.snowLine / 1000
    side(0, line, -1, colors[3])
    side(0, line, 1, colors[1])
    side(line, 1, -1, snow?.[1] ?? colors[3])
    side(line, 1, 1, snow?.[0] ?? colors[1])
  }
  g.fillStyle = colors[2]
  g.beginPath()
  g.moveTo(0.052, 0.758)
  g.lineTo(0.468, 0.52)
  g.lineTo(0.934, 0.823)
  g.lineTo(0.332, 0.846)
  g.fill()
  peak(0.29, 0.72, 0.24, (0.34 * model.height) / 1000)
  peak(0.59, 0.8, 0.34, (0.56 * model.height) / 1000)
}

// One metre between samples. All four borders end at the shared survey level.
type Site = { x: number; z: number; elevation: number; prepared: boolean }
const surfaces = new WeakMap<Site, { key: string; grid: Point[] }>()

function gridFor(p: Site, model: Mountain) {
  const key = [p.x, p.z, p.elevation, model.height, model.summit].join('/')
  const old = surfaces.get(p)
  if (old?.key === key) return old.grid
  const angle = hash(p.x, p.z) * Math.PI * 2,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const grid: Point[] = []
  const hill = meadowSlope(p, model)
  const mesa = model.summit >= 400
  for (let z = -8; z <= 8; z++)
    for (let x = -8; x <= 8; x++) {
      const u = x * c - z * s,
        v = x * s + z * c
      const d = Math.hypot((u - 1.45 * Math.sin(v * 0.5)) * 0.165, v * 0.108)
      const border = Math.min(1, Math.pow((8 - Math.max(Math.abs(x), Math.abs(z))) / 3, 1.6))
      const crest = Math.min(1, Math.max(0, 1.07 - d) / (1 - model.summit * 0.00082))
      const shoulder = 0.25 * Math.max(0, 1 - Math.hypot(u + 3.5, v - 1.7) / 5)
      const noise = hash(p.x * 16 + x, p.z * 16 + z)
      const rise = (p.elevation === 4 ? 2.95 : 2.06) * model.height * 0.001
      // Broad shoulders on grass, a stepped escarpment under a level cap
      // on mesas, and a sharp spine with secondary buttresses on bare peaks.
      const rib = 0.5 + 0.5 * Math.cos(3 * Math.atan2(u, v) + 0.83 * v)
      const profile = hill
        ? (0.81 * crest ** 1.23 + 0.76 * shoulder) * (0.98 + noise * 0.02)
        : mesa
          ? crest > 0.965
            ? 1
            : crest * 0.83 +
              (Math.floor(crest * model.layers) * 0.14) / model.layers +
              shoulder * 0.41
          : (crest + 0.79 * shoulder) * (0.9 + 0.12 * noise + 0.16 * rib * (1 - crest))
      const h = border * (rise * profile + 0.047 + 0.056 * noise)
      grid.push([x, h, z])
    }
  surfaces.set(p, { key, grid })
  return grid
}

export function parcelSurface(p: Site, land?: Landscape) {
  const slope = mountainPaint(land, p)
  const grid = slope && gridFor(p, slope.model)
  const level = p.elevation <= 0 ? -0.36 : 0
  function sample(x: number, z: number) {
    if (!grid || Math.abs(x) > 8 || Math.abs(z) > 8) return { height: level, dx: 0, dz: 0 }
    const a = Math.min(15, Math.floor(x + 8)),
      b = Math.min(15, Math.floor(z + 8)),
      i = b * 17 + a
    const u = x + 8 - a,
      v = z + 8 - b,
      upper = u + v > 1
    const base = grid[i + (upper ? 18 : 0)]![1]
    const dx = upper ? base - grid[i + 17]![1] : grid[i + 1]![1] - base
    const dz = upper ? base - grid[i + 1]![1] : grid[i + 17]![1] - base
    return { height: base + dx * (upper ? u - 1 : u) + dz * (upper ? v - 1 : v), dx, dz }
  }
  function triangles(visit: (a: Point, b: Point, c: Point) => void) {
    if (!grid) return
    for (let i = 0; i < 272; i++)
      if (i % 17 !== 16) {
        visit(grid[i]!, grid[i + 17]!, grid[i + 1]!)
        visit(grid[i + 18]!, grid[i + 1]!, grid[i + 17]!)
      }
  }
  return { sample, triangles, sloped: !!grid }
}

export function rockFloor(
  g: Geometry,
  p: Site & { dx: number; dz: number },
  land: Landscape | undefined,
  s: Slope,
  random: () => number,
) {
  const { model, colors, snow } = s
  const { dx: x, dz: z } = p
  const surface = parcelSurface(p, land)
  const rise = (p.elevation === 4 ? 2.95 : 2.06) * model.height * 0.001
  const line = (rise * model.snowLine) / 1000
  const step = 3 / model.layers
  for (let j = 0; j < model.layers; j++)
    g.box(
      x,
      -3 + j * step,
      z,
      16,
      step - (j === model.layers - 1 ? 0.002 : 0),
      16,
      colors[j === model.layers - 1 ? 0 : 1 + (j % 2)]!,
    )
  const shift = ([u, h, v]: Point): Point => [x + u, h, z + v]
  const middle = blend(colors[0], colors[2], 0.55)
  const grass = meadowSlope(p, model)
  surface.triangles((a, b, c) => {
    const u = (a[0] + b[0] + c[0]) / 3,
      v = (a[2] + b[2] + c[2]) / 3
    const { height, dx, dz } = surface.sample(u, v)
    const gradient = Math.hypot(dx, dz)
    const band = Math.floor(
      (height * 0.94 + 0.052 * u + 0.13 * Math.sin(v * 0.74)) * model.layers * 1.8,
    )
    const tone =
      gradient > 0.58
        ? colors[1]
        : gradient > 0.32
          ? colors[2]
          : band % 3 === 0
            ? middle
            : colors[0]
    const facing = (dx * 0.84 - dz * 0.58) / Math.sqrt(0.19 + gradient * gradient)
    const sheltered = gradient < 0.52 || (gradient < 0.91 && dx < 0.28)
    const cap = snow && height >= line && sheltered
    const stratum = gradient > 0.32 && band % 3 === 0 ? blend(tone, colors[3], 0.32) : tone
    const color = cap ? snow[facing > 0 ? 1 : 0] : stratum
    // Preserve every sampled vertex. The two tints meet at the actual ridge.
    const tint = facet(color, facing * (cap ? 0.46 : 0.88))
    g.face([shift(a), shift(b), shift(c)], tint, 0.9 + 0.096 * facing + random() * 0.04)
  })
  // Angular talus and exposed seams follow the same local facets as the ground.
  for (let i = 0; i < 68; i++) {
    const u = random() * 14 - 7,
      v = random() * 14 - 7
    const { height: h, dx, dz } = surface.sample(u, v)
    const w = 0.12 + random() * 0.47
    const tone = snow && h >= line && Math.hypot(dx, dz) < 0.85 ? snow[0] : colors[(i % 3) + 1]!
    if (Math.max(Math.abs(x), Math.abs(z)) > 16 && i % 3) continue
    if (grass && Math.hypot(dx, dz) < 0.43) {
      for (let j = -2; j <= 2; j++) {
        const a = u + j * 0.054,
          b = v + 0.04 * Math.cos(j)
        const base = surface.sample(a, b).height
        g.face(
          [
            [x + a - 0.038, base - 0.028, z + b],
            [x + a + 0.043, base - 0.02, z + b],
            [x + a + j * 0.048, base + 0.13 + w * 0.29, z + b + 0.04],
          ],
          snow && h >= line ? snow[j % 2 ? 0 : 1] : j % 2 ? '#bed77a' : '#587a3f',
        )
      }
    } else if (i % 3 === 0 && h < rise * 0.62) {
      g.tier(x + u, h - 0.13, z + v, w, 0.15 + w * 0.18, w * 0.46, tone, 5, 0.71)
      // Smaller chips lie downhill, sampled independently on the next facet.
      const k = 0.41 / (Math.hypot(dx, dz) || 1)
      const a = u - k * dx + 0.1,
        b = v - k * dz - 0.08
      g.tier(
        x + a,
        surface.sample(a, b).height - 0.06,
        z + b,
        w * 0.43,
        0.076 + w * 0.065,
        w * 0.29,
        facet(tone, -0.53),
        5,
        0.65,
      )
    } else {
      const k = w / (Math.hypot(dx, dz) || 1)
      const point = (a: number, b: number): Point => [
        x + a,
        surface.sample(a, b).height + 0.012,
        z + b,
      ]
      if (dx || dz)
        g.face(
          [
            point(u - dz * k, v + dx * k),
            point(u + dz * k * 0.7, v - dx * k * 0.7),
            point(u + 0.093, v + 0.065),
          ],
          tone,
        )
    }
  }
}
