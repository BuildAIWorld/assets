import { waterAt, drawWater } from './water.js'
import { mountainAt, rockFloor } from './mountains.js'
import { groundAt, type Landscape } from './appearance.js'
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
export function landscape(g: Geometry, p: Parcel, neighbors: Parcel[], land?: Landscape, survey = true) {
  const x = p.dx,
    z = p.dz,
    y = groundY(p)
  const rand = seeded(Math.imul(p.x + 5, 3899) ^ Math.imul(p.z + 7, 7927))
  const water = p.elevation <= 0
  const waterStyle = waterAt(land, p)
  const waterColor = waterStyle?.base ?? '#2cacb4'
  const rock = p.elevation >= 3
  const green = rock ? ['#95b690', '#87aa83', '#abc296'] : ['#94c85e', '#86bd58', '#a2ce65']
  const ground = groundAt(land, p)
  const slope = mountainAt(land, p)
  const soil = slope?.colors[0] ?? ground?.colors[0] ?? (p.prepared ? '#c89c63' : green[0]!)
  if (slope) rockFloor(g, slope, x, y, z, rand)
  else {
    g.box(x, y - 3, z, 16, 2.6, 16, '#77534a')
    g.box(x, y - 0.4, z, 16, 0.4, 16, water ? waterColor : soil)
    if (waterStyle) drawWater(g, waterStyle, x, y, z, true)
    else if (water) {
      for (let i = 0; i < 94; i++)
        g.box(
          x + rand() * 15 - 7.5,
          y + 0.01,
          z + rand() * 15 - 7.5,
          0.12 + rand() * 0.8,
          0,
          0.05,
          '#82e0da',
        )
    } else {
      // Tinted patches, broken turf, and low wildflower clusters.
      for (let i = 0; i < 180; i++) {
        const a = x + rand() * 14 - 7,
          b = z + rand() * 14 - 7
        g.tier(
          a,
          y + 0.001 + i * 0.00003,
          b,
          0.3 + rand() * 1.55,
          0,
          0.3 + rand() * 1.55,
          ground ? ground.colors[i % 3]! : p.prepared ? '#d2ab73' : green[i % 3]!,
          7,
          ground?.surface === 'sand' ? 0.24 : 0.55,
        )
        if (p.prepared || (ground && (ground.surface !== 'grass' || ground.snow))) continue
        for (let j = 0; j < 3; j++) {
          const u = a + rand() * 0.25,
            v = b + rand() * 0.25
          const h = (0.07 + rand() * 0.18) * (ground?.height ?? 1)
          g.tier(
            u,
            y,
            v,
            0.11,
            h,
            0,
            ground ? ground.colors[j ? 3 : 4]! : j ? '#609746' : '#c8e77d',
            5,
          )
          if (i % 7 === 1)
            g.tier(
              u,
              y + h,
              v,
              0.09,
              0.07,
              0.13,
              ground ? ground.colors[i % 2 ? 5 : 6]! : i % 2 ? '#fffadc' : '#ffba49',
              5,
            )
        }
      }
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
      const d = 6.15 + j * 0.07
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
        sx ? 0.075 : 16,
        0,
        sz ? 0.075 : 16,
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
        0.055,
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
