import type { Mountain } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Geometry } from '../geometry.js'
import { varietyAt } from '../resources/variety.js'
import type { Landscape } from './appearance.js'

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
    const r = width * (j % 2 ? 0.42 : 0.49)
    return [Math.cos(angle) * r, Math.sin(angle) * r] as const
  })
  function ring(t: number): Point[] {
    const radius = profile(top, t)
    return rays.map(([a, b]) => [x + a * radius + width * 0.09 * t, y + t * h, z + b * radius])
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

// Walkable parcels use low scree, flat strata and exposed side walls.
export function rockFloor(
  g: Geometry,
  s: Slope,
  x: number,
  y: number,
  z: number,
  random: () => number,
) {
  const { model, colors, snow } = s
  const step = 3 / model.layers
  for (let i = 0; i < model.layers; i++) {
    g.box(
      x,
      y - 3 + i * step,
      z,
      16,
      step,
      16,
      i === model.layers - 1 ? colors[0] : colors[1 + (i % 2)]!,
    )
  }
  for (let i = 0; i < 112; i++) {
    const u = x + (random() - 0.5) * 13.8,
      v = z + (random() - 0.5) * 13.8
    const width = 0.35 + random() * 1.65
    // Assign a fixed relative height to each stratum, regardless of the active weather.
    const level = random()
    const covered = snow && level >= model.snowLine / 1000
    g.tier(
      u,
      y + 0.001 + i * 0.00005,
      v,
      width,
      0,
      width,
      covered ? snow[i % 2 ? 0 : 1] : colors[1 + (i % 3)]!,
      model.facets,
      0.18 + model.summit / 2200,
    )
    if (i % 4 === 0) drawPeak(g, s, u, y + 0.008, v, 0.32 + random() * 0.42, 0.09 + random() * 0.1)
  }
}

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
  peak(0.29, 0.72, 0.24, (0.34 * model.height) / 1000)
  peak(0.59, 0.8, 0.34, (0.56 * model.height) / 1000)
}
