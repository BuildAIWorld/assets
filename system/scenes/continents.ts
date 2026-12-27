import { villages } from '../buildings/settlement.js'
import { ridge } from '../terrain/peaks.js'
import earcut from 'earcut'
import type { Geometry, DrawStructure } from '../geometry.js'
import { randomSource } from '../random.js'
import { cottage } from '../buildings/house.js'

import { coast, desert, river, roads, type Point } from '../terrain/atlas.js'
function distance([x, z]: Point, line: Point[], closed = false) {
  let d = Infinity
  for (let i = closed ? 0 : 1; i < line.length; i++) {
    const [a, b] = line[(i + line.length - 1) % line.length]!,
      [u, v] = line[i]!
    const dx = u - a,
      dz = v - b
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(x - a - t * dx, z - b - t * dz))
  }
  return d
}
function inside([x, z]: Point, ring: Point[]) {
  let hit = false
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length]!
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit
  })
  return hit
}

export function terrain<G extends Geometry>(
  g: G,
  id: keyof typeof coast,
  drawStructure: DrawStructure,
  place?: (x: number, y: number, z: number, scale: number) => void,
) {
  const ring = coast[id],
    locked = id !== 'Vara'
  const random = randomSource(342)
  const ground = 0.38
  function plateau(points: Point[], outset: number, y: number, base: number, color: string) {
    const normals = points.map(([x, z], i) => {
      const [u, v] = points[(i + 1) % points.length]!,
        len = Math.hypot(u - x, v - z)
      return [(z - v) / len, (u - x) / len] as const
    })
    const top = points.map(([x, z], i): [number, number, number] => {
      const [a, b] = normals[i]!,
        [c, d] = normals[(i + points.length - 1) % points.length]!
      const scale = outset / (1 + a * c + b * d)
      return [x + (a + c) * scale, y, z + (b + d) * scale]
    })
    const indices = earcut(top.flatMap(([x, , z]) => [x, z]))
    for (let i = 0; i < indices.length; i += 3)
      g.face(
        indices.slice(i, i + 3).map((j) => top[j]!),
        color,
      )
    if (y > base)
      top.forEach((p, i) => {
        const q = top[(i + 1) % top.length]!
        g.face([p, q, [q[0], base, q[2]], [p[0], base, p[2]]], color, 0.69 + 0.14 * normals[i]![0])
      })
  }
  plateau(ring, 0.36, 0.2, -0.04, locked ? '#d1d9dc' : '#ffe1a0')
  plateau(ring, 0, ground, 0.2, locked ? '#aebbc2' : '#99ce58')
  function path(line: Point[], width: number, y: number, color: string) {
    line.forEach(([x, z], i) => {
      g.tier(x, y, z, width, 0, width, color, 9)
      if (!i) return
      const [u, v] = line[i - 1]!,
        s = width / 2 / Math.hypot(x - u, z - v),
        a = (z - v) * s,
        b = (u - x) * s
      g.face(
        [
          [x + a, y, z + b],
          [x - a, y, z - b],
          [u - a, y, v - b],
          [u + a, y, v + b],
        ],
        color,
      )
    })
  }
  const occupied: [number, number, number][] = []
  const sandy = (p: Point) => !locked && inside(p, desert)
  function mountain(x: number, z: number, h: number) {
    const mesa = sandy([x, z]) || id === 'BSC'
    occupied.push([x, z, h * (mesa ? 0.53 : 0.46)])
    ridge(g, x, z, h, mesa, locked)
  }
  if (!locked) {
    villages(g)
    occupied.push(
      [-4.2, -4.8, 0.55],
      [-10.18, -3.89, 0.54],
      [-2.28, 5.45, 0.48],
      [3.22, -2.11, 0.56],
    )
    occupied.push([-5, -5.75, 1.05], [-2, 4.6, 0.91])
    plateau(desert, 0, 0.43, ground, '#f2b362')
    // Water drops over the stepped shore into a band of foam.
    g.face(
      [
        [0.64, 0.454, -4.28],
        [0.96, 0.454, -3.92],
        [1.71, 0.05, -4.31],
        [1.42, 0.05, -4.71],
      ],
      '#75e0ea',
    )
    g.tier(1.56, 0.06, -4.51, 0.67, 0, 0.67, '#d3fff6', 9, 0.7)
    path(river, 0.66, 0.445, '#e0eba2')
    path(river, 0.51, 0.449, '#a1f0d6')
    path(river, 0.43, 0.453, '#43c6c8')
    path(river, 0.25, 0.457, '#1da6b7')
    for (let i = 1; i <= 7; i++) {
      const t = i / 8
      const at = (v: number): [number, number, number] => [
        0.64 + 0.32 * t + 0.76 * v,
        0.455 - 0.4 * v * v,
        -4.28 + 0.36 * t - 0.4 * v,
      ]
      for (let j = 0; j < 4; j++) {
        const a = at(j / 4),
          b = at((j + 1) / 4)
        g.face(
          [a, b, [b[0] + 0.036, b[1], b[2] + 0.042], [a[0] + 0.036, a[1], a[2] + 0.042]],
          i % 2 ? '#52ccdf' : '#cafbf5',
        )
      }
    }
    for (const line of roads) path(line, 0.18, 0.44, '#f8d397')
    for (const [x, z, h] of [
      [-7, -1.8, 1.5],
      [-5.6, -1.3, 2.6],
      [-4.3, -0.4, 3.5],
      [-2.9, 0.6, 2.6],
      [-1.3, 1.7, 3.3],
      [0.1, 2.6, 2.5],
      [2, 3.3, 3.9],
      [3.6, 3.6, 2.8],
      [7.3, 2, 2.2],
      [8.7, 2.6, 3.45],
      [10, 2.9, 1.4],
      [6.5, 0.5, 1.4],
      [9.2, -0.8, 1.8],
    ] as const)
      mountain(x, z, h)
    for (const [x, z] of [
      [-10, -2.3],
      [-8.9, -3.55],
      [-5.5, -4.8],
      [-3.5, -3.2],
      [-1.9, -4.6],
      [1.8, -2.1],
      [3, 0.04],
      [5.6, -1.6],
      [7.1, -4],
      [10.5, 0.6],
      [-1.3, 5.6],
      [-5.9, 1.8],
    ] as const) {
      occupied.push([x, z, 1.05])
      if (x === 3) continue
      const scale = 0.43 + random() * 0.17
      for (const [dx, dz] of [
        [-0.49, 0],
        [0.05, 0.38],
        [0.53, -0.08],
      ] as const) {
        if ((x === -5.5 && dx < 0.1) || (x === -8.9 && dx < 0) || (x === 7.1 && dx > 0)) continue
        const a = x + dx,
          b = z + dz + random() * 0.12,
          y = sandy([a, b]) ? 0.435 : 0.39
        g.tier(a + 0.04, y, b, 0.71, 0, 0.71, sandy([a, b]) ? '#d79d54' : '#80b957', 7, 0.69)
        if (place) {
          place(a, y, b, scale)
          continue
        }
        drawCottage(g, drawStructure, cottage, a, y, b, scale)
      }
    }
    // Plank bridge, pier and striped beacon at the river mouth.
    for (let i = 0; i < 10; i++) {
      g.box(-0.46 + i * 0.12, 0.47, -1.5, 0.115, 0.08, 0.48, '#b57442')
      g.box(-1, 0.26, -5.45 - i * 0.15, 0.64, 0.08, 0.14, '#a96138')
    }
    for (const z of [-1.72, -1.28]) {
      g.box(0.08, 0.414, z, 1.29, 0.062, 0.068, '#693b27')
      g.box(0.08, 0.68, z, 1.17, 0.041, 0.046, '#d19852')
      for (const x of [-0.45, 0.61]) {
        g.tier(x, 0.032, z, 0.225, 0.166, 0.193, '#687878', 7)
        g.tier(x, 0.197, z, 0.197, 0.033, 0.185, '#bfa585', 7)
        g.tier(x, 0.06, z, 0.154, 0.39, 0.117, '#805039', 6)
        g.tier(x, 0.704, z, 0.112, 0.044, 0.09, '#ffd389', 6)
      }
    }
    for (const x of [-1.28, -0.72]) {
      g.box(x, 0.2, -6.121, 0.082, 0.061, 1.47, '#583726')
      for (const z of [-6.1, -6.78]) {
        g.box(x, 0, z, 0.075, 0.46, 0.075, '#693b27')
        g.tier(x, 0.379, z, 0.125, 0.036, 0.125, '#ddb368', 7)
      }
    }
    g.tier(0.14, 0.367, -4.8, 0.79, 0.108, 0.72, '#52616a', 10)
    g.tier(0.14, 0.475, -4.8, 0.677, 0.075, 0.581, '#bcada3', 10)
    for (const x of [-0.45, 0.61])
      for (const z of [-1.72, -1.28]) g.box(x, 0.38, z, 0.08, 0.34, 0.08, '#72402b')
    for (let i = 0; i < 5; i++)
      g.tier(
        0.14,
        0.38 + i * 0.22,
        -4.8,
        0.53 - i * 0.04,
        0.22,
        0.49 - i * 0.04,
        i % 2 ? '#ff5433' : '#fffcee',
        10,
      )
    g.tier(0.14, 1.48, -4.8, 0.62, 0.12, 0.62, '#314452', 10)
    g.tier(0.14, 1.6, -4.8, 0.38, 0.29, 0.38, '#ffe790', 8)
    g.tier(0.14, 1.89, -4.8, 0.69, 0.34, 0, '#f34b2d', 10)
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      g.box(
        0.14 + 0.19 * Math.cos(a),
        1.6,
        -4.8 + 0.19 * Math.sin(a),
        0.022,
        0.29,
        0.022,
        '#473738',
      )
    }
    occupied.push([0.14, -4.8, 0.6])
  } else {
    for (const [x, z, h] of id === 'BSC'
      ? ([
          [11, -9, 3],
          [13, -7, 3.8],
          [15, -5, 2.5],
          [16, -7, 3],
          [18, -9, 3.7],
          [20, -10, 2.5],
          [22, -9, 3.8],
          [24, -8, 3],
          [26, -6, 4],
          [28, -7, 2.5],
          [10, -16, 3],
          [11, -18, 4],
          [12, -20, 2.8],
          [16, -22, 4],
        ] as const)
      : ([
          [-15, 3, 3],
          [-13, 4, 4],
          [-11, 5, 2.5],
          [-9, 7, 3.4],
          [-7, 8, 2.3],
          [-17, 5, 3],
          [-21, 7, 4],
          [-23, 8, 2.8],
          [-25, 10, 3],
          [-27, 9, 2.6],
          [-15, 12, 4],
          [-13, 14, 3],
          [-12, 17, 3.6],
          [-10, 19, 4],
          [-11, 22, 3],
        ] as const))
      mountain(x, z, h)
  }
  // Seeded groves keep the same clearings across visits.
  for (let i = 0; i < (locked ? 4900 : 5200); i++) {
    const x = (random() - 0.5) * (locked ? 68 : 27),
      z = (random() - 0.5) * (locked ? 58 : 14),
      p: Point = [x, z]
    if (!inside(p, ring) || distance(p, ring, true) < 0.28) continue
    if (!locked && (distance(p, river) < 0.5 || roads.some((line) => distance(p, line) < 0.33)))
      continue
    if (occupied.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r)) continue
    const sun = sandy(p),
      y = sun ? 0.44 : 0.39
    if (random() < (sun ? 0.84 : 0.34) + 0.55 * Math.sin(x * 2 + z) * Math.cos(z * 1.6)) continue
    const h = 0.32 + random() * 0.66
    occupied.push([x, z, 0.36])
    g.tier(
      x + 0.14,
      y,
      z,
      h * 0.84,
      0,
      h * 0.84,
      locked ? '#939fa9' : sun ? '#dba251' : '#82b954',
      7,
      0.75,
    )
    if (!locked && !sun && random() < 0.32) {
      g.box(x, y, z, 0.074, h * 0.46, 0.074, '#774228')
      for (let j = 0; j < 3; j++) {
        const u = x + Math.cos(2.09 * j) * h * 0.153,
          v = z + Math.sin(2.09 * j) * h * 0.153
        const color = ['#5caa37', '#7bc53d', '#a1d847'][j]!
        g.tier(u, y + h * 0.19, v, 0.07, h * 0.32, h * 0.5, color, 7)
        g.tier(u, y + h * 0.51, v, h * 0.5, h * (0.24 + j * 0.067), h * 0.19, color, 7)
      }
      continue
    }
    const c = locked
      ? ['#646f78', '#78858e', '#95a1aa']
      : sun
        ? ['#a5592b', '#cd7837', '#ed9a38']
        : ['#155b41', '#20844a', '#4fba55']
    g.tier(x, y, z, 0.092, h * 0.32, 0.062, '#694033', 5)
    for (let j = 0; j < 3; j++)
      g.tier(
        x + Math.sin(x) * j * 0.014,
        y + h * (0.134 + j * 0.217),
        z,
        h * (0.627 - j * 0.108),
        h * 0.503,
        0,
        c[j]!,
        7,
        0.89,
      )
  }
  if (!locked) {
    // Beach boulders, meadow flowers and small patches of grass.
    for (let i = 0; i < 1600; i++) {
      const x = random() * 27 - 13.5,
        z = random() * 14 - 7,
        p: Point = [x, z]
      if (!inside(p, ring)) {
        const d = distance(p, ring, true)
        if (
          d > 0.86 ||
          d < 0.42 ||
          random() < 0.65 ||
          Math.abs(x + 1) < 0.5 ||
          Math.abs(x - 1) < 0.65
        )
          continue
        const r = 0.1 + random() * 0.37
        g.tier(x, 0, z, r * 1.4, 0.022, r * 1.4, '#b0f2df', 7, 0.8)
        g.tier(x, 0.02, z, r, r * 0.55, r * 0.62, '#72828a', 6, 0.74)
        continue
      }
      if (sandy(p) || distance(p, river) < 0.43 || roads.some((road) => distance(p, road) < 0.18))
        continue
      const color = random() < 0.14 ? '#fff0ba' : random() < 0.5 ? '#75ac38' : '#c3e86c'
      for (let j = 0; j < 3; j++)
        g.tier(
          x + random() * 0.12,
          0.382,
          z + random() * 0.09,
          0.046,
          0.04 + random() * 0.064,
          0.015,
          color,
          4,
        )
    }
  }
  return g
}

export function drawCottage(
  g: Geometry,
  drawStructure: DrawStructure,
  plan: typeof cottage,
  a: number,
  y: number,
  b: number,
  scale: number,
) {
  // Trim follows the approved cottage footprint, never arbitrary player parts.
  if (
    plan.parts.length === 7 &&
    plan.parts.every(
      (part, i) => i === 1 || i === 2 || part.every((v, k) => v === cottage.parts[i]![k]),
    )
  ) {
    const box = (
      x: number,
      h: number,
      z: number,
      w: number,
      rise: number,
      d: number,
      ink: string,
    ) => g.box(a + x * scale, y + h * scale, b + z * scale, w * scale, rise * scale, d * scale, ink)
    // Follow the roof slope only on the matching first-party tile roof.
    const roof = plan.parts[1]!
    if (roof.every((v, i) => v === cottage.parts[1]![i])) {
      for (let j = 0; j < 4; j++) {
        const width = 0.878 - 0.145 * j
        g.tier(
          a,
          y + (0.501 + j * 0.095) * scale,
          b,
          width * scale,
          0.032 * scale,
          (width - 0.049) * scale,
          j % 2 ? '#e45d35' : '#c94a2d',
          4,
          0.86,
        )
      }
      box(0, 0.867, 0, 0.293, 0.033, 0.234, '#f79a51')
    }
    box(0, 0.424, 0, 0.757, 0.039, 0.602, '#51332a')
    box(0, 0.326, -0.294, 0.206, 0.045, 0.079, '#754832')
    box(0, 0.461, 0, 0.782, 0.034, 0.643, '#824831')
    box(0, 0.002, -0.324, 0.237, 0.038, 0.122, '#bf9767')
    box(0.048, 0.16, -0.306, 0.021, 0.027, 0.023, '#ffc557')
    for (const side of [-1, 1]) {
      box(side * 0.2, 0.311, -0.302, 0.146, 0.029, 0.064, '#644032')
      for (const jamb of [-1, 1])
        box(side * 0.2 + jamb * 0.055, 0.183, -0.296, 0.021, 0.129, 0.052, '#ad6b3c')
      box(side * 0.312, 0.01, -0.27, 0.071, 0.075, 0.081, '#65483a')
      box(side * 0.316, 0.01, -0.27, 0.047, 0.463, 0.046, '#94532e')
      box(side * 0.2, 0.159, -0.296, 0.143, 0.028, 0.063, '#965632')
      box(side * 0.2, 0.242, -0.302, 0.104, 0.016, 0.012, '#ffe9aa')
      box(side * 0.2, 0.185, -0.302, 0.013, 0.13, 0.012, '#f6cc86')
    }
  }
  drawStructure(
    {
      tier: (u, v, w, d, h, t, c, n, r) =>
        g.tier(
          a + u * scale,
          y + v * scale,
          b + w * scale,
          d * scale,
          h * scale,
          t * scale,
          c,
          n,
          r,
        ),
    },
    plan,
    0,
    0,
    0,
  )
}
