import { blend } from '../materials/surfaces.js'
import { waterPaint, drawWater, drawBank } from './water.js'
import { mountainPaint, rockFloor } from './mountains.js'
import { groundPaint, type Landscape } from './appearance.js'
import type { Geometry } from '../geometry.js'
import { randomSource as seeded } from '../random.js'
export type Parcel = {
  x: number
  z: number
  dx: number
  dz: number
  elevation: number
  prepared: boolean
  joined: boolean
}
const axes = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
] as const

export const groundY = (p: Parcel) => (p.elevation <= 0 ? -0.36 : 0)
export function landscape(
  g: Geometry,
  p: Parcel,
  neighbors: Parcel[],
  land?: Landscape,
  survey = true,
) {
  const x = p.dx,
    z = p.dz,
    y = groundY(p)
  const rand = seeded(Math.imul(p.x + 5, 3899) ^ Math.imul(p.z + 7, 7927))
  const water = p.elevation <= 0
  const waterStyle = waterPaint(land, p)
  const waterColor = waterStyle?.base ?? '#2cacb4'
  const rock = p.elevation >= 3
  const green = rock ? ['#95b690', '#87aa83', '#abc296'] : ['#94c85e', '#86bd58', '#a2ce65']
  const ground = groundPaint(land, p)
  const slope = mountainPaint(land, p)
  const soil = slope?.colors[0] ?? ground?.colors[0] ?? (p.prepared ? '#c89c63' : green[0]!)
  if (slope) rockFloor(g, p, land, slope, rand)
  else {
    g.box(x, y - 3, z, 16, 2.6, 16, '#77534a')
    g.box(x, y - 0.4, z, 16, 0.4, 16, water ? waterColor : soil)
    if (waterStyle) {
      drawWater(g, waterStyle, x, y, z, true)
      for (const [sx, sz] of axes)
        if (neighbors.some((q) => q.dx === x + 16 * sx && q.dz === z + 16 * sz && q.elevation > 0))
          drawBank(g, x, y, z, sx, sz)
    } else if (!water) {
      const turf = ground?.colors ?? (p.prepared ? ['#c89c63', '#b48553', '#d8b27a'] : green)
      const grassy = !p.prepared && (!ground || (ground.surface === 'grass' && !ground.snow))
      if (ground?.surface === 'sand' && !ground.snow) dunes(g, p, turf, rand)
      else meadow(g, x, y, z, turf, grassy, ground?.height ?? 1, rand)
      if (p.prepared) {
        for (let i = -2; i <= 2; i++) g.box(x + i * 0.62, 0.01, z, 0.52, 0.07, 3.1, '#936446')
        for (const a of [-1.7, 1.7])
          for (const b of [-1.7, 1.7]) g.box(x + a, 0, z + b, 0.14, 0.6, 0.14, '#815032')
      }
    }
  }
  // Blend into the sky on unopened edges without inventing adjacent terrain.
  for (const [sx, sz] of axes) {
    if (neighbors.some((q) => q.dx === x + 16 * sx && q.dz === z + 16 * sz)) continue
    for (let j = 0; j < 28; j++) {
      const d = (slope ? 7.45 : 6.15) + j * (slope ? 0.02 : 0.07)
      const a = 1 - (j / 27) ** 1.6
      const sky = [166, 219, 232]
      const base = water ? waterColor : soil
      const hex =
        '#' +
        sky
          .map((c, i) =>
            Math.round(c + (parseInt(base.slice(i * 2 + 1, i * 2 + 3), 16) - c) * a)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')
      g.box(
        x + sx * d,
        y + 0.009 + j * 0.00004,
        z + sz * d,
        sx ? (slope ? 0.021 : 0.075) : 16,
        0,
        sz ? (slope ? 0.021 : 0.075) : 16,
        hex,
      )
    }
  }
  if (x || z || !survey) return
  // Survey stakes stop at the boundary of a contiguous holding.
  for (const [sx, sz] of axes) {
    const joined = neighbors.some((q) => q.joined && q.dx === 16 * sx && q.dz === 16 * sz)
    if (joined) continue
    for (let i = -7.5; i < 8; i++) {
      g.box(
        x + sx * 7.94 + i * sz,
        slope ? 0.104 : 0.055,
        z + sz * 7.94 + i * sx,
        sx ? 0.07 : 0.74,
        0.035,
        sx ? 0.74 : 0.07,
        '#cffff1',
      )
    }
    for (const i of [-7.86, 0, 7.86]) {
      const a = x + sx * 7.86 + i * sz,
        b = z + sz * 7.86 + i * sx
      g.box(a, y, b, 0.19, 0.65 - y, 0.19, '#354d54')
      g.box(a, 0.45, b, 0.205, 0.12, 0.205, '#62ffe1')
      g.box(a, 0.65, b, 0.21, 0.06, 0.21, '#f9ffff')
    }
  }
}

function meadow(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  turf: readonly string[],
  grassy: boolean,
  height: number,
  rand: () => number,
) {
  for (let i = 0; i < 125; i++) {
    const a = x + rand() * 14 - 7,
      b = z + rand() * 14 - 7
    const w = 0.25 + rand() * 1.59
    g.tier(a, y + 0.001 + i * 0.00004, b, w, 0, w, turf[i % 3]!, 6, 0.48 + rand() * 0.31)
    if (!grassy) {
      for (let j = 1; j <= 2; j++)
        g.tier(
          a + 0.13 * j,
          y + 0.007 + j * 0.0004,
          b + 0.12 * j,
          w / (1 + j),
          0,
          w / (1 + j),
          turf[j]!,
          5,
          0.21,
        )
      continue
    }
    const spread = 0.14 + rand() * 0.36
    const meadow = Math.cos(a * 1.26 + b * 0.35) + Math.sin(b * 1.7 - a * 0.59)
    const count = meadow < -0.93 ? 1 : meadow > 0.95 ? 7 : 5
    for (let j = 0; j < count; j++) {
      const u = a + (rand() - 0.5) * spread,
        v = b + (rand() - 0.5) * spread
      const h = (0.067 + rand() * 0.19) * height
      const ink = turf[3 + (j % 2)] ?? (j % 2 ? '#c8e77d' : '#609746')
      const tip: [number, number, number] = [u + (j - 1) * h * 0.23, y + h, v + 0.04]
      if (count === 7 && j === 5) {
        g.tier(tip[0], tip[1] - 0.017, tip[2], 0.041, 0.103, 0.012, turf[4]!, 5)
      }
      const fold: [number, number, number] = [u + 0.013, y, v - 0.038]
      g.face([[u - 0.053, y, v], fold, tip], ink, 0.82)
      g.face([fold, [u + 0.053, y, v + 0.018], tip], ink)
      if (i % 6 === 1 && j === 1) {
        const [tx, ty, tz] = tip
        const petal = turf[i % 4 === 1 ? 5 : 6] ?? (i % 4 === 1 ? '#fffadc' : '#ffba49')
        g.tier(tx, ty - 0.021, tz, 0.055, 0.059, 0.155, petal, 5)
        g.tier(tx, ty + 0.04, tz, 0.064, 0.024, 0.047, '#ffc955', 5)
      }
    }
  }

  if (!grassy) {
    for (let i = 0; i < 54; i++) {
      const a = x + rand() * 15 - 7.5,
        b = z + rand() * 15 - 7.5
      g.face(
        [
          [a - 0.19, y + 0.012, b],
          [a + 0.32, y + 0.012, b + 0.057],
          [a - 0.08, y + 0.012, b + 0.064],
        ],
        turf[1]!,
      )
      g.tier(a - 0.1, y + 0.006, b + 0.09, 0.04 + rand() * 0.12, 0.026, 0.055, turf[2]!, 5)
    }
  }
}

// The windward and lee faces meet on the same curved crest. Samples at
// shared edges use identical world coordinates. Furrows stay decorative.
function dunes(g: Geometry, p: Parcel, turf: readonly string[], rand: () => number) {
  const [base, shade, light] = turf
  const lee = blend(base!, shade!, 0.63),
    sun = blend(base!, light!, 0.7)
  const point = (x: number, z: number): [number, number, number] => {
    const u = x + p.x * 16,
      v = z + p.z * 16
    const bend = 0.28 * Math.sin(0.58 * u + 0.18 * v) + 0.16 * Math.cos(1.27 * u - 0.51 * v)
    return [x + p.dx, 0.009, z + p.dz + bend * Math.min(1, 8 - Math.abs(z))]
  }
  for (let j = 0; j < 32; j++) {
    const z = -8 + j * 0.5
    let a = point(-8, z),
      b = point(-8, z + 0.12),
      c = point(-8, z + 0.21)
    for (let i = 1; i <= 16; i++) {
      const x = i - 8,
        d = point(x, z),
        e = point(x, z + 0.12),
        f = point(x, z + 0.21)
      const u = x + p.x * 16,
        v = z + p.z * 16
      const l = Math.max(
        0.035,
        0.33 +
          0.31 * Math.cos(u * 0.72 + v * 1.31) +
          0.26 * Math.sin(u * 0.51 - v * 0.45) +
          0.12 * Math.cos(3.13 * v),
      )
      g.face([a, b, e, d], blend(base!, sun, l))
      g.face([b, c, f, e], blend(base!, lee, l))
      a = d
      b = e
      c = f
    }
  }
  for (let i = 0; i < 58; i++) {
    const x = p.dx + rand() * 15 - 7.5,
      z = p.dz + rand() * 15 - 7.5,
      w = 0.06 + rand() ** 3 * 0.42
    g.tier(x, 0.013, z, w, 0.014, w * 0.76, shade!, 5, 0.47)
    g.tier(x - w * 0.12, 0.025, z, w * 0.53, 0.048, w * 0.31, i % 3 ? lee : light!, 5, 0.77)
  }
}
