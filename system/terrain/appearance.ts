import { blend } from '../materials/surfaces.js'
import groundSample from './ground.json' with { type: 'json' }
import { landscapePart } from '@myaiworld/assets/schemas/landscape.mjs'
import type {
  Environment,
  Ground,
  Rock,
  Mountain,
  Water,
} from '@myaiworld/assets/schemas/landscape.mjs'
import { varietyAt } from '../resources/variety.js'

export interface Landscape {
  readonly water?: ReadonlyMap<string, Water>
  readonly mountains?: readonly { id: string; model: Mountain }[]
  readonly ground?: Ground
  readonly rocks?: readonly { id: string; model: Rock }[]
  readonly environment?: ReadonlyMap<string, Environment>
}

function frostTint(hex: string) {
  const c = parseInt(hex.slice(1), 16)
  return (
    '#' +
    [213, 236, 255]
      .map((channel, i) =>
        Math.round(((c >> (16 - i * 8)) & 255) * 0.66 + channel * 0.34)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

export function groundAt(
  style: Landscape | undefined,
  plot: { x: number; z: number; elevation: number; prepared?: boolean },
) {
  if (!style?.ground || (plot.elevation !== 1 && plot.elevation !== 2)) return
  const state = style.environment?.get(plot.x + ',' + plot.z)
  const surface = plot.prepared ? 'soil' : (state?.surface ?? 'grass')
  const palette = style.ground[surface]
  const snow = state?.groundSnow ? palette.snow : undefined
  const wet = state?.wet ? palette.wet : undefined
  const season = state?.season ? palette[state.season] : undefined
  const colors = wet ?? season ?? palette.base
  return {
    surface,
    colors: snow ?? (state?.frost ? (colors.map(frostTint) as unknown as typeof colors) : colors),
    snow: !!snow,
    height: style.ground.grassHeight / 1000,
  }
}

export function rockAt(style: Landscape | undefined, plot: { x: number; z: number }) {
  return style?.rocks && varietyAt(style.rocks, plot)?.model
}

// Renderers only need public terrain fields.
export type TerrainPlot = {
  id: number
  x: number
  z: number
  wood: number
  ore: number
  elevation: number
  prepared: boolean
}
export function terrain(p: TerrainPlot) {
  if (p.prepared) return '#dca568'
  if (p.elevation <= 0) return p.elevation < -1 ? '#247aa8' : '#38b9c6'
  if (p.elevation >= 3) return p.elevation > 3 ? '#e1eef4' : '#a2b4a8'
  return p.wood >= 14 ? '#45aa78' : '#a3cf6a'
}
export function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Shared by the floating relief and the static birthplace miniature.
export function plainDetails(p: TerrainPlot) {
  const trees = Array.from({ length: Math.min(3, Math.ceil(p.wood / 7)) }, (_, j) => ({
    x: [-0.18, 0.22, 0.14][j]!,
    z: [0.13, 0.22, -0.24][j]!,
    height: 0.55 + 0.32 * hash(p.id, j),
  }))
  const rocks = Array.from({ length: Math.min(3, p.ore) }, (_, j) => ({
    x: -0.37 + j * 0.13,
    z: -0.32,
  }))
  return { trees, rocks }
}

// A water-only snapshot must not tint a built-in land fallback.
export function landClimate(style: Landscape | undefined, p: { x: number; z: number }) {
  const climate = style?.environment
  return climate?.get(p.x + ',' + p.z)?.waterStyle === undefined ? climate : undefined
}

const groundSampleModel = landscapePart(
  new TextEncoder().encode(JSON.stringify(groundSample)),
  'ground',
)
// Smooth bands in original plot space. No dependencies on weather, stock,
// stream order or unrevealed neighbours. Explicit materials always win.
function sandWeight(x: number, z: number, spread = 0.36) {
  const dry =
    0.58 * Math.sin(0.49 * x + 0.34 * z) +
    0.34 * Math.sin(0.82 * z - 0.17 * x) -
    0.22 * Math.cos(0.96 * x - 0.31 * z) +
    0.07 * Math.sin(2.24 * x + z)
  const t = Math.max(0, Math.min(1, (dry - 0.24) / spread))
  return t * t * (3 - 2 * t)
}

export function groundPaint(style: Landscape | undefined, p: Parameters<typeof groundAt>[1]) {
  if (p.elevation !== 1 && p.elevation !== 2) return
  const environment = landClimate(style, p)
  const state = environment?.get(p.x + ',' + p.z)
  const ground =
    style?.ground ?? (groundSampleModel.kind === 'ground' ? groundSampleModel : undefined)
  const material = groundAt({ ground, environment }, p)
  if (!material || !ground || p.prepared || state?.surface) return material
  const dry = sandWeight(p.x, p.z)
  if (dry === 0) return material
  const sand =
    (state?.groundSnow && ground.sand.snow) || (state?.wet && ground.sand.wet) || ground.sand.base
  const colors = material.colors.map((c, i) =>
    i < 3 ? blend(c, state?.frost && !state.groundSnow ? frostTint(sand[i]!) : sand[i]!, dry) : c,
  )
  return { ...material, surface: dry >= 0.5 ? ('sand' as const) : ('grass' as const), colors }
}

// The atlas material is independent of relief. Leave the survey and island rules intact.
export function atlasGround(land: Landscape | undefined, p: TerrainPlot) {
  const state = land?.environment?.get(p.x + ',' + p.z)
  const material = groundPaint(land, { ...p, elevation: 1 })
  const base = material?.colors[0] ?? '#82b462'
  if (p.prepared || material?.snow) return base
  if (state?.slopeSnow) return '#e2edf0'
  if (state?.surface || land?.ground || state?.wet || state?.frost) return base
  return atlasTint(p.x, p.z)
}

// Continuous coordinates in the same dry regions as the ground material.
// A wider transition keeps adjacent light and dark grass patches readable.
function atlasTint(x: number, z: number) {
  const dry = sandWeight(x, z, 0.5)
  const meadow = blend('#579872', '#adca68', 0.5 + 0.5 * Math.cos(x * 0.56 - z * 0.35))
  const ochre = 0.5 + 0.5 * Math.sin(x * 0.23 - z * 0.37)
  return blend(meadow, blend('#eacd78', '#b77c53', ochre * 0.79), dry)
}

export function atlasGradient(land: Landscape | undefined, p: TerrainPlot) {
  const state = land?.environment?.get(p.x + ',' + p.z)
  if (
    p.prepared ||
    land?.ground ||
    state?.surface ||
    state?.wet ||
    state?.frost ||
    state?.slopeSnow ||
    state?.groundSnow
  )
    return
  const nw = atlasTint(p.x - 0.5, p.z - 0.5),
    ne = atlasTint(p.x + 0.5, p.z - 0.5)
  const sw = atlasTint(p.x - 0.5, p.z + 0.5),
    se = atlasTint(p.x + 0.5, p.z + 0.5)
  return [nw, ne, sw, se] as const
}
