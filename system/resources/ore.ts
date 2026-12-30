import { blend, facet } from '../materials/surfaces.js'
import type { Rock } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Geometry } from '../geometry.js'
export function drawOre(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  size: number,
  r: () => number,
  rock?: Rock,
  detail: 'near' | 'far' | 'hit' = 'near',
  floor?: (x: number, z: number) => number,
  surveyed = false,
) {
  if (detail === 'near') return outcrop(g, x, y, z, size, r, rock, floor, surveyed)
  if (detail === 'far') {
    if (rock) return smallRock(g, rock, x, y, z, size)
    g.tier(x, y, z, size * 1.15, size * 0.31, size * 0.88, '#42506a', 6, 0.89)
    g.tier(x, y + size * 0.31, z, size * 0.88, size * 0.23, size * 0.47, '#8795a6', 6, 0.89)
    for (const side of [0, 1]) {
      const u = x + side * size * 0.24,
        rise = side ? 0.71 : 0.99
      g.tier(u, y + size * 0.35, z, 0.16, rise - size * 0.35, 0.23, '#26c4d4', 5)
      g.tier(u, y + rise, z, 0.23, 0.18, 0, '#bdffff', 5)
    }
    return
  }
  for (let i = 0; i < 5; i++) {
    const a = x + (r() - 0.5) * 0.85,
      b = z + (r() - 0.5) * 0.85,
      w = size * (0.33 + r() * 0.47)
    const width = w * ((rock?.width ?? 1000) / 1000),
      height = w * ((rock?.height ?? 1000) / 1000)
    g.tier(
      a,
      y,
      b,
      width,
      height * 0.49,
      width * 0.83,
      rock?.colors[0] ?? '#42506a',
      rock?.facets ?? 6,
    )
    g.tier(
      a,
      y + height * 0.49,
      b,
      width * 0.83,
      height * 0.22,
      width * 0.5,
      rock?.colors[1] ?? '#98a4ad',
      rock?.facets ?? 6,
    )
  }
  if (rock?.crystal === 0) return
  for (let i = 0; i < 3; i++) {
    const a = x + (i - 1) * 0.23,
      b = z + 0.12 - r() * 0.23,
      h = 0.36 + r() * 0.5
    const rise = h * ((rock?.crystal ?? 1000) / 1000)
    const foot = rock ? y + 0.12 : y + 0.3
    g.tier(a, foot, b, 0.18, rise, 0.22, rock?.colors[2] ?? '#26c4d4', 5)
    g.tier(a, foot + rise, b, 0.22, 0.2, 0, rock?.colors[3] ?? '#bdffff', 5)
  }
}

export function smallRock(
  g: Pick<Geometry, 'tier'>,
  rock: Rock,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  const w = (size * rock.width) / 1000,
    h = (size * rock.height) / 1000
  g.tier(x, y, z, w, h * 0.48, w * 0.82, rock.colors[0], rock.facets)
  g.tier(x, y + h * 0.48, z, w * 0.82, h * 0.22, w * 0.45, rock.colors[1], rock.facets)
  if (rock.crystal) {
    const rise = ((size * rock.crystal) / 1000) * 0.62
    g.tier(x, y + h * 0.58, z, w * 0.3, rise, w * 0.37, rock.colors[2], 5)
    g.tier(x, y + h * 0.58 + rise, z, w * 0.37, size * 0.24, 0, rock.colors[3], 5)
  }
}

type Point = [number, number, number]
function outcrop(
  g: Geometry,
  x: number,
  y: number,
  z: number,
  size: number,
  random: () => number,
  rock?: Rock,
  floor?: (x: number, z: number) => number,
  surveyed = false,
) {
  const [dark, light, crystal, tip] = rock?.colors ?? ['#42506a', '#98a4ad', '#26c4d4', '#bdffff']
  const facets = rock?.facets ?? 7
  const mid = blend(dark, light, 0.42)
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4 + random() * 0.63,
      r = i ? size * 0.37 : 0
    const u = x + Math.cos(angle) * r,
      v = z + Math.sin(angle) * r
    const d = size * (i ? 0.17 + 0.094 * random() : 0.39)
    const w = (d * (rock?.width ?? 1000)) / 1000,
      h = (d * (rock?.height ?? 1000)) / 1000
    const foot = floor?.(u, v) ?? y
    const rays = Array.from({ length: facets }, (_, j) => {
      const a = angle + (j * Math.PI * 2) / facets,
        radius = w * (0.86 + 0.27 * random())
      return [Math.cos(a) * radius, Math.sin(a) * radius * 0.86, random() * 0.19] as const
    })
    const ring = (k: number, t: number): Point[] =>
      rays.map(([a, b, c]) => [
        u + a * k + w * 0.145 * t,
        foot + h * (t + c) - 0.13,
        v + b * k - h * 0.18 * t,
      ])
    const base = ring(1, -0.32),
      vein = ring(0.977, 0.38),
      lip = ring(0.973, 0.459),
      shoulder = ring(0.92, 1.09),
      cap = ring(0.54, 1.58)
    for (let j = 0; j < facets; j++) {
      const k = (j + 1) % facets
      const exposure = Math.sin(angle + ((j + 0.5) * Math.PI * 2) / facets - 1.1)
      const shade = 0.87 + random() * 0.14 + exposure * 0.1
      if (i === 0 || i === 3) {
        g.face([base[j]!, base[k]!, vein[k]!, vein[j]!], dark, shade * 0.87)
        g.face(
          [vein[j]!, vein[k]!, lip[k]!, lip[j]!],
          j % 4 === 0 ? dark : rock?.crystal === 0 ? light : blend(mid, crystal, 0.66),
          shade,
        )
        g.face([lip[j]!, lip[k]!, shoulder[k]!, shoulder[j]!], dark, shade)
      } else g.face([base[j]!, base[k]!, shoulder[k]!, shoulder[j]!], dark, shade)
      g.face(
        [shoulder[j]!, shoulder[k]!, cap[k]!, cap[j]!],
        facet(j % 3 ? mid : light, exposure),
        0.73 + random() * 0.25,
      )
    }
    g.face(cap, light)
    if (surveyed) {
      // Trace a broken seam down the bevel and continue it across the fresh face.
      const line = rock?.crystal === 0 ? mid : blend(light, crystal, 0.75)
      const split = (a: Point, b: Point, t: number): Point => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t + 0.005,
        a[2] + (b[2] - a[2]) * t,
      ]
      const m = split(cap[0]!, cap[3]!, 0.56)
      g.face([cap[0]!, m, split(m, cap[1]!, 0.13)], dark)
      g.face([m, split(m, cap[1]!, 0.13), cap[2]!], line)
      g.face([shoulder[0]!, cap[0]!, split(cap[0]!, cap[1]!, 0.13)], line)
      if (i > 0) {
        const dx = u + 0.19 * size * Math.cos(angle),
          dz = v + 0.19 * size * Math.sin(angle)
        g.tier(
          dx,
          (floor?.(dx, dz) ?? y) - 0.028,
          dz,
          0.18 * size,
          0.129 * size,
          0.094 * size,
          mid,
          5,
          0.69,
        )
      }
    }
    if (i < 2) {
      const a = cap[0]!,
        b = cap[2]!
      g.face(
        [
          [a[0], a[1] + 0.004, a[2]],
          [u, foot + 1.84 * h - 0.13, v],
          [b[0], b[1] + 0.004, b[2]],
        ],
        mid,
      )
    }
  }
  if (rock?.crystal === 0) return
  const axis = surveyed ? random() * Math.PI : 0
  const cos = Math.cos(axis),
    sin = Math.sin(axis)
  for (let i = -1; i <= 1; i++) {
    const h =
      ((size * 0.119 + (i === 0 ? 0.98 : 0.651 + random() * 0.24)) * (rock?.crystal ?? 1000)) / 1000
    const r = size * (i === 0 ? 0.118 : 0.085)
    const point = (j: number, t: number, scale: number): Point => {
      const center = i * (size * 0.14 + t * 0.17)
      const dx = Math.cos(j * 1.257) * r * scale
      const dz = Math.sin(j * 1.257) * r * scale
      // Preserve the original order of additions for unsurveyed geometry.
      if (!surveyed) return [x + center + dx, y + t * h, z + dz + 0.067 * t]
      const u = center + dx
      const v = dz + 0.067 * t
      return [x + u * cos - v * sin, y + t * h, z + u * sin + v * cos]
    }
    for (let j = 0; j < 5; j++) {
      const a = point(j, 0.82, 1),
        b = point((j + 1) % 5, 0.82, 1)
      g.face(
        [point(j, 0, 0.68), a, b, point((j + 1) % 5, 0, 0.68)],
        j === 1 ? tip : crystal,
        0.69 + 0.29 * Math.sin(j * 0.8),
      )
      const apex = point(0, 1.04, 0)
      g.face([a, b, apex], j === 1 ? '#fffee5' : tip, 0.76 + 0.06 * j)
      if (j % 2 === 0)
        g.face([point(j, 0.44, 0.876), point(j, 0.82, 1.012), point(j + 0.09, 0.82, 1.06)], tip)
    }
  }
}
