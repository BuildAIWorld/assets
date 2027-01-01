import { blend, facet } from '../materials/surfaces.js'
import { randomSource } from '../random.js'
import { hash, type groundPaint } from './appearance.js'
import { ease, type SurveyPlot } from './channel.js'
import type { mountainPaint } from './mountains.js'
import type { SurveyedTile } from './survey.js'
import type { Geometry } from '../geometry.js'

type Point = [number, number, number]
type Brush = Pick<Geometry, 'face' | 'tier'>
type Sample = SurveyedTile['sample']
type Ground = ReturnType<typeof groundPaint>
type Rock = ReturnType<typeof mountainPaint>

// Keep the patch distribution independent of streaming offsets and detail level.
function patch(x: number, z: number) {
  return (
    0.48 +
    0.24 * Math.sin(0.47 * x + 0.21 * z + Math.cos(0.54 * z)) +
    0.21 * Math.sin(0.28 * z - 0.35 * x) +
    0.11 * Math.cos(0.87 * x - 0.57 * z)
  )
}

export function surfacePalette(plot: SurveyPlot, grass: Ground, rock: Rock) {
  const h = plot.cornersDm
  const low = Math.min(...h) / 10,
    high = Math.max(...h) / 10
  const snowLine = low + ((high - low) * (rock?.model.snowLine ?? 500)) / 1000
  function snow(y: number, steep: number, noise: number) {
    return rock?.snow ? ease(0.61 + (y - snowLine) * 0.95 - 0.54 * steep + 0.42 * (noise - 0.5)) : 0
  }
  function color(x: number, z: number, y: number, bank: number) {
    const a = plot.x * 16 + x,
      b = plot.z * 16 + z
    const u = (x + 8) / 16,
      v = (z + 8) / 16
    const dx = ((1 - v) * (h[1]! - h[0]!) + v * (h[3]! - h[2]!)) / 160
    const dz = ((1 - u) * (h[2]! - h[0]!) + u * (h[3]! - h[1]!)) / 160
    const steep = Math.hypot(dx, dz)
    const grain = hash(a, b),
      field = patch(a, b)
    const shades = grass?.colors ?? ['#80b35b', '#518854', '#b7ce6b']
    let ink = blend(shades[0]!, shades[1]!, ease(field - 0.13) * 0.86)
    ink = blend(ink, shades[2]!, ease(0.9 - field) * 0.63)
    if (grass?.surface === 'grass' && !grass.snow && !plot.prepared) {
      ink = blend(ink, '#376c4f', ease(0.9 - field) * 0.37)
      ink = blend(ink, '#aa854e', ease((field - 0.8) * 4) * 0.52)
    }
    if (rock) {
      // Repeated strata follow absolute height, independent of the camera datum.
      const seam = Math.sin(y * 3.7 + 0.22 * a + 0.18 * b + 0.48 * Math.sin(0.52 * b))
      const mask = ease(0.07 + steep * 1.96 + 0.42 * (field - 0.5) + grain * 0.25)
      let stone = blend(rock.colors[0], rock.colors[2], 0.36 + 0.26 * seam + 0.31 * grain)
      stone = blend(stone, rock.colors[1], ease(-seam) * 0.39)
      ink = blend(ink, stone, mask)
      if (rock.snow)
        ink = blend(
          ink,
          blend(rock.snow[0], rock.snow[1], 0.69 + 0.28 * seam),
          snow(y, steep, grain),
        )
    }
    const gravel = blend('#b49b71', '#685648', grain)
    const shore = blend(gravel, '#385955', ease(bank + 0.74))
    return blend(facet(ink, 0.33 * (grain - 0.5)), shore, ease((bank + 1.24 + grain * 0.83) / 1.19))
  }
  return { color, snow }
}

// Shore gravel on water and lowland plots.
function slab(
  g: Brush,
  sample: Sample,
  x: number,
  z: number,
  angle: number,
  w: number,
  h: number,
  color: string,
  cap: string,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const y = sample(x, z).height
  const rim: Point[] = [],
    foot: Point[] = []
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3,
      u = w * Math.cos(a) * (0.8 + 0.18 * Math.sin(4 * a + angle)),
      v = w * 0.51 * Math.sin(a)
    const X = x + u * c - v * s,
      Z = z + u * s + v * c
    const base = sample(X, Z).height
    foot.push([X, base - 0.07, Z])
    rim.push([
      x + (X - x) * 0.72 - 0.11 * w * s,
      Math.max(y + h + 0.42 * h * Math.sin(a + angle), base + 0.03),
      z + (Z - z) * 0.72 + 0.11 * w * c,
    ])
  }
  for (let j = 0; j < 6; j++) {
    const k = (j + 1) % 6
    const light = 0.74 + 0.19 * Math.sin(j + angle)
    g.face([foot[j]!, foot[k]!, rim[k]!, rim[j]!], color, light)
    g.face([rim[j]!, rim[k]!, [x, y + h * 1.16, z]], cap, light + 0.24)
  }
}

// Keep each chip inside a single sampled triangle. Interpolation then bounds the
// clearance of the whole face, even at sharp ridges and cut banks.
function scree(g: Brush, sample: Sample, x: number, z: number, seed: number, ink: string) {
  const u = Math.floor(x),
    v = Math.floor(z)
  const offset = x - u + z - v > 1 ? 0.71 : 0.29
  x = u + offset + (x - u - 0.5) * 0.08
  z = v + offset + (z - v - 0.5) * 0.08
  const { height, dx, dz, depth } = sample(x, z)
  if (depth > 0.02) return
  const angle = Math.atan2(dz, dx) + Math.PI / 2 + 0.42 * (seed - 0.5)
  const radius = 0.085 + 0.145 * seed
  const point = (along: number, across: number, rise: number): Point => {
    const a = radius * (along * Math.cos(angle) - across * Math.sin(angle))
    const b = radius * (along * Math.sin(angle) + across * Math.cos(angle))
    return [x + a, height + a * dx + b * dz + rise, z + b]
  }
  const tip = point(-0.14, 0.04, 0.025 + 0.08 * seed * seed)
  const rim = [
    point(-1, 0, 0),
    point(-0.2, -0.56, 0),
    point(0.94, -0.12, 0),
    point(0.48, 0.45, 0),
    point(-0.5, 0.39, 0),
  ]
  for (let j = 0; j < rim.length; j++)
    g.face([rim[j]!, rim[(j + 1) % rim.length]!, tip], ink, 0.83 + 0.17 * Math.cos(j + angle))
}

function foliage(
  g: Brush,
  x: number,
  y: number,
  z: number,
  angle: number,
  height: number,
  ink: string,
  far: boolean,
  reed: boolean,
) {
  const n = far ? 2 : reed ? 7 : 5
  for (let j = 0; j < n; j++) {
    const a = angle + 2.4 * j,
      c = Math.cos(a),
      s = Math.sin(a),
      w = reed ? 0.036 : 0.049
    const h = height * (0.81 + 0.19 * Math.cos(4 * a))
    const tip: Point = [x + c * h * 0.43 + 0.06, y + h, z + s * h * 0.41]
    const left: Point = [x - w * s, y - 0.026, z + w * c],
      right: Point = [x + w * s, y - 0.026, z - w * c]
    if (far || j > 2) g.face([left, right, tip], ink, 0.9 + 0.08 * j)
    else {
      const knee: Point = [x + c * h * 0.12, y + h * 0.6, z + s * h * 0.12]
      g.face([left, right, knee], ink, 0.69)
      g.face([right, tip, knee], ink, 1.05)
      g.face([knee, tip, left], ink, 0.87)
    }
    if (reed && !far && j === 0)
      g.tier(tip[0], tip[1] - 0.04, tip[2], 0.044, 0.19, 0.036, '#875639', 4)
  }
}

function bloom(g: Brush, x: number, y: number, z: number, size: number, ink: string) {
  const center: Point = [x, y + size, z]
  g.face([[x - 0.018, y - 0.016, z], [x + 0.018, y - 0.016, z], center], '#517632')
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256637
    const petal = (d: number): Point => [
      x + size * 0.29 * Math.cos(a + d),
      y + size * 1.09,
      z + size * 0.29 * Math.sin(a + d),
    ]
    g.face([center, petal(-0.54), petal(0.54)], ink)
  }
  g.tier(x, y + size, z, 0.062, 0.035, 0.052, '#ffb63e', 4)
}

export function drawCover(
  g: Brush,
  p: SurveyPlot,
  sample: Sample,
  grass: Ground,
  rock: Rock,
  datum: number,
  far: boolean,
) {
  if (p.prepared) return
  const rand = randomSource(hash(p.x, p.z) * 4294967295)
  const { snow } = surfacePalette(p, grass, rock)
  const meadow = grass?.surface === 'grass' && !grass.snow
  const count = p.terrain <= 0 ? 238 : rock ? 28 : 154
  for (let i = 0; i < count; i++) {
    const x = rand() * 15.4 - 7.7,
      z = rand() * 15.4 - 7.7,
      seed = rand(),
      angle = rand() * Math.PI * 2
    if (far && i % 4) continue
    const v = sample(x, z),
      y = v.height
    if (v.depth > 0.16) continue
    const a = p.x * 16 + x,
      b = p.z * 16 + z,
      band = patch(a, b)
    const steep = Math.hypot(v.dx, v.dz)
    const margin = 7.96 - Math.max(Math.abs(x), Math.abs(z))
    const frost = snow(y + datum, steep, seed)
    if (rock) {
      if (steep < 0.28 && seed < 0.46) continue
      const color = rock.snow && frost > 0.45 ? rock.snow[1] : rock.colors[i % 3]!
      scree(g, sample, x, z, seed, color)
    } else if (v.bank > -1.44) {
      if (seed < 0.25 && v.depth < 0.03 && !grass?.snow) {
        foliage(g, x, y, z, angle, 0.65 + seed, '#92a443', far, true)
      } else {
        const width = Math.min(margin, 0.085 + seed ** 3 * 0.56)
        slab(
          g,
          sample,
          x,
          z,
          angle,
          width,
          width * 0.54,
          blend('#455255', '#847969', seed),
          v.depth > 0 ? '#52666a' : '#a89a82',
        )
      }
    } else if (meadow && frost < 0.32 && v.depth === 0) {
      const reed = v.bank > -2.18
      const height = (reed ? 0.53 : 0.13 + 0.2 * band) * (0.75 + seed * 0.72) * (grass?.height ?? 1)
      const tint = grass?.colors[i % 2 ? 3 : 4] ?? '#97b650'
      if (band > 0.59 && seed > 0.77 && margin > 0.62) {
        for (let j = 0; j < (far ? 1 : 3); j++) {
          const u = x + 0.25 * Math.cos(angle + j * 2.4),
            w = z + 0.25 * Math.sin(angle + j * 2.4)
          const h = sample(u, w).height,
            span = 0.47 + 0.19 * Math.cos(j + angle)
          g.tier(u, h - 0.08, w, span, 0.27, span * 0.85, '#416f46', 5)
          g.tier(u, h + 0.19, w, span * 0.85, 0.18, span * 0.39, blend('#709b42', tint, 0.35), 5)
        }
      } else if (band > 0.12 || seed > 0.55) {
        foliage(g, x, y, z, angle, height, tint, far, reed)
        if (!far && !reed && band > 0.35 && band < 0.66 && seed > 0.66) {
          const petal = seed > 0.9 ? '#ffd24e' : seed > 0.77 ? '#fffbdd' : '#c6abfa'
          bloom(g, x, y, z, height + 0.06, petal)
        }
      }
    } else if (!far && grass?.surface === 'sand' && !grass.snow) {
      const u = Math.min(margin, 0.2 + 0.51 * seed),
        v = 0.15 * Math.cos(0.4 * a + 0.37 * b)
      const point = (dx: number, dz: number): Point => [
        x + dx,
        sample(x + dx, z + dz).height + 0.012,
        z + dz,
      ]
      g.face([point(-u, v), point(0, -0.03), point(u, v), point(0, 0.03)], grass.colors[2]!)
      if (i % 9 === 0) g.tier(x, y - 0.02, z, 0.16, 0.08, 0.09, grass.colors[1]!, 5)
    }
  }
}
