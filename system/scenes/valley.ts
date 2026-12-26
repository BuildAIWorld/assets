import type { Geometry } from '../geometry.js'
import { randomSource } from '../random.js'
import { cottage } from '../buildings/house.js'

// The bridge follows the x axis. Leave the near bank open for the tracking camera.
export function valley(g: Geometry, ripples: Geometry, compact: boolean) {
  const random = randomSource(318)
  const pick = (...colors: string[]) => colors[Math.floor(random() * colors.length)]!
  for (let j = -9; j <= (compact ? 16 : 22); j++) {
    const z = j * 2
    const river = Math.round(Math.sin(z * 0.21) * Math.max(0, Math.abs(z) - 4) * 0.19) * 2
    for (let i = compact ? -12 : -21; i <= (compact ? 12 : 21); i++) {
      const x = i * 2
      const bank = Math.abs(x - river)
      // A stepped shoreline leaves the central road intact at both scales.
      const coast = Math.hypot((x + 1) / 1.32, z - 3)
      const inland = 19 + 2 * Math.cos(x * 0.43) + 2.6 * Math.sin(z * 0.52 + x * 0.3) - coast
      if (inland < 0) continue
      if (bank < 4) {
        g.box(x, -1, z, 2, 0.58, 2, pick('#25bcd1', '#25b6cb', '#26bfd0'))
        for (let k = 0; k < 3; k++)
          ripples.box(
            x + random() * 1.6 - 0.8,
            -0.407,
            z + random() * 2 - 1,
            0.028 + random() * 0.051,
            0.006,
            0.49,
            pick('#9cffff', '#5fdbef'),
          )
        continue
      }
      const far = Math.max(0, Math.abs(x) - 18, Math.abs(z) - 8)
      const rise = bank === 4 ? 0 : Math.floor(far * random() * 0.48) * 0.68
      const y = Math.min(z < 0 ? 0.5 : 2.1, rise)
      g.box(x, -1, z, 2, 1 + y, 2, pick('#97ce57', '#8cc858', '#94cd5f', '#a4d958'))
      if (inland < 3 && bank > 4) {
        g.box(x, -0.79, z, 2.58, 0.51, 2.58, '#f8cd7b')
        g.box(x, -0.71, z, 3.15, 0.19, 3.15, '#43d7d7')
      }
      if (bank === 4) {
        const edge = x - Math.sign(x - river) * 1.14
        g.box(edge, -0.66, z, 0.32, 0.47, 2, '#ffd98b')
        for (let k = 0; k < 4; k++)
          g.tier(edge, -0.47, z + random() * 2 - 1, 0.48, 0.2 + random() * 0.4, 0.26, '#93ac9f', 6)
      }
      if (j === 0 && x >= -18 && x <= 12) {
        g.box(x, 0.005, z, 2, 0.01, 1.72, '#efc485')
        for (let k = 0; k < 6; k++)
          g.box(
            x + random() * 2 - 1,
            0.017,
            random() * 1.65 - 0.825,
            0.08 + random() * 0.35,
            0.005,
            0.09,
            pick('#deaa70', '#ffdc98'),
          )
        continue
      }
      if (x >= 6 && x <= 12 && z >= 2 && z <= 4) continue
      const u = x + random() - 0.5,
        v = z + random() - 0.5
      if (z >= 14 && bank > 6 && random() < 0.2) {
        const h = 3 + random() * 4
        g.tier(x, y, z, 9, h, 2, '#7795a4', 7)
        g.tier(x, y + h * 0.72, z, 4.1, h * 0.34, 1.6, '#f4ffff', 7)
      } else if (bank > 4 && (z >= 4 || z <= -8 || Math.abs(x) > 16) && random() < 0.55) {
        const h = (1.7 + random() * 3.4) * (z < 0 ? 0.32 : 1)
        g.tier(u, y + 0.01, v, 2.1, 0.01, 2.1, '#649d4c', 9, 0.73)
        g.box(u, y, v, 0.34, h * 0.53, 0.34, '#945735')
        const pine = random() < 0.62
        for (let k = 0; k < 3; k++)
          g.tier(
            u,
            y + h * (0.24 + k * 0.21),
            v,
            h * (0.64 - k * 0.11),
            h * 0.36,
            pine ? 0.05 : h * 0.3,
            (pine ? ['#10776a', '#189569', '#4abe65'] : ['#5b992f', '#92c631', '#c1e846'])[k]!,
            7,
          )
      } else if (far < (compact ? 2 : 5)) {
        for (let k = 0; k < 5; k++) {
          const a = u + random() - 0.5,
            b = v + random() - 0.5
          g.tier(a, y, b, 0.095, 0.1 + random() * 0.15, 0.02, '#599f41', 4)
          if (random() < 0.4)
            g.box(a, y + 0.15, b, 0.14, 0.13, 0.13, pick('#fff9db', '#ffcb36', '#ff7863'))
        }
      }
    }
  }
  // Plank deck and paired posts from the river mouth in continents.ts.
  for (let i = 0; i < 20; i++) {
    const x = -2.85 + i * 0.3
    g.box(x, -0.16, 0, 0.292, 0.18, 2.18, pick('#bc7140', '#d5904f', '#de9a58'))
    for (const s of [-1, 1]) g.box(x, 0.02, s * 0.9, 0.046, 0.02, 0.046, '#6a4634')
  }
  for (const s of [-1, 1]) {
    g.box(0, 0.42, s * 1.03, 6.2, 0.1, 0.12, '#935132')
    for (let x = -3; x <= 3; x += 1.5) {
      g.box(x, -0.65, s * 1.03, 0.18, 1.28, 0.18, '#89462c')
      g.box(x, 0.53, s * 1.03, 0.21, 0.07, 0.21, '#ffca70')
    }
  }
}

export function cabin(frame: Geometry, walls: Geometry, roof: Geometry, windows: Geometry) {
  const palette: Record<string, string> = {
    'core:plaster': '#ffdc99',
    'core:tile': '#df5330',
    'core:brick': '#a34834',
    'core:oak': '#91512c',
    'core:glass': '#fff695',
  }
  for (const [key, x, y, z, w, h, d, top] of cottage.parts) {
    const target = key === 'core:glass' ? windows : y >= 490 ? roof : walls
    target.tier(
      x * 0.006,
      y * 0.006,
      z * 0.006,
      w * 0.006,
      h * 0.006,
      top * 0.006,
      palette[key]!,
      4,
      d / w,
    )
  }
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) frame.box(s * 1.98, 0, t * 1.6, 0.24, 3, 0.24, '#92492b')
    walls.box(0, 2.62, s * 1.66, 4.2, 0.22, 0.18, '#8c422b')
    walls.box(s * 1.2, 1, -1.7, 0.75, 1, 0.14, '#80412e')
    windows.box(s * 1.2, 1.08, -1.79, 0.53, 0.78, 0.04, '#ffed87')
    walls.box(s * 1.2, 1.08, -1.82, 0.055, 0.78, 0.04, '#84432b')
  }
  for (let course = 0; course < 5; course++) {
    const f = course / 6
    const w = 5.34 - 3.48 * f
    roof.tier(0, 2.94 + f * 2.28, 0, w, 0.09, w - 0.1, '#fd8244', 4, 0.86)
  }
  roof.box(1.26, 5.43, 0.24, 0.79, 0.18, 0.79, '#77392e')
  for (let i = 0; i < 5; i++) walls.box(0, 0.1 + i * 0.36, -1.798, 0.84, 0.031, 0.025, '#633623')
  roof.box(0, 2.85, 0, 5.32, 0.16, 4.59, '#80312a')
  walls.box(0.32, 0.86, -1.81, 0.105, 0.105, 0.09, '#ffcd53')
}
export function lumber(g: Geometry) {
  for (let k = 0; k < 3; k++)
    g.box(0, k * 0.124, 0, 1.17, 0.119, 0.34, k === 1 ? '#b96329' : '#f29b45')
  for (const s of [-1, 1]) g.box(s * 0.23, -0.01, 0, 0.065, 0.39, 0.36, '#713e2a')
}
