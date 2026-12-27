import type { Transform } from '../geometry.js'
import { crater } from '../terrain/peaks.js'
import { mill } from '../buildings/settlement.js'

type Route = (phase: number) => { x: number; z: number; yaw: number }

export function turnMill(blades: Transform) {
  blades.position.set(mill.x, 1.07, mill.z - 0.32)
  return (t: number) => {
    blades.rotation.z = t * 0.8
  }
}

export function walk(
  rig: {
    root: Transform
    body: Transform
    legs: readonly Transform[]
    shadow: { isVisible: boolean }
  },
  follow: Route,
  offset: number,
  sheep: boolean,
) {
  const { root, body, legs, shadow } = rig
  return (t: number) => {
    const u = (t * (sheep ? 0.06 : 0.026) + offset) % 1
    const p = follow(1 - Math.abs(2 * u - 1))
    const stride = t * (sheep ? 4 : 8) + offset * 6
    const bridge = !sheep && Math.abs(p.x - 0.1) < 0.62 && Math.abs(p.z + 1.5) < 0.25
    root.position.set(p.x, bridge ? 0.555 : sheep ? 0.395 : 0.452, p.z)
    root.rotation.y = p.yaw + (u > 0.5 ? Math.PI : 0)
    body.position.y = Math.sin(stride) ** 2 * (sheep ? 0.009 : 0.016)
    body.rotation.z = sheep ? 0.037 * Math.sin(stride * 2) : 0.026 * Math.sin(stride)
    shadow.isVisible = !bridge
    legs.forEach((leg, i) => {
      const side = i ? 1 : -1
      leg.rotation.z = side * (sheep ? 0.24 : 0.49) * Math.sin(stride)
      const reach = sheep
        ? 0.138 * Math.cos(leg.rotation.z) + 0.13 * Math.abs(Math.sin(leg.rotation.z))
        : 0.139
      leg.position.y = reach + 0.021 * Math.max(0, side * Math.cos(stride))
    })
  }
}

// Each wing pivots at its root as the gull banks into a shallow turn.
export function fly(bird: Transform, wings: readonly Transform[], i: number) {
  return (t: number) => {
    const a = t * 0.135 + i * 0.16
    bird.position.set(
      Math.sin(a) * 6 + (i % 2) * 0.64,
      1.62 + 0.22 * Math.sin(t + i) + 0.09 * i,
      -6.85 + Math.cos(a) * 1.21 + (i % 3) * 0.32,
    )
    bird.rotation.z = 0.14 * Math.cos(a)
    const stroke = Math.max(0, Math.min(1, 1.55 * Math.sin(t * 1.42 + i) + 0.38))
    const flap = stroke * stroke * (3 - 2 * stroke)
    const beat = t * 6 + i
    bird.rotation.y = Math.atan2(1.21 * Math.sin(a), 6 * Math.cos(a))
    wings.forEach(
      (w, k) =>
        (w.rotation.x =
          (k ? 1 : -1) *
          (0.12 +
            0.53 * flap * Math.sin(beat + 0.23 * Math.cos(beat)) +
            (k ? 1 : -1) * 0.071 * Math.sin(a))),
    )
  }
}

export const foamCount = 26
export function drift(flake: Transform, stream: Route, i: number, random: () => number) {
  const lane = (random() - 0.5) * 0.31
  return (t: number) => {
    const speed = 0.155 - (0.058 * Math.abs(lane)) / 0.155
    const phase = (i / foamCount + t * speed) % 1
    const p = stream(phase)
    const offset = lane + 0.018 * Math.sin(phase * 42 + i)
    flake.scaling.setAll(
      Math.min(1, phase * 11, (1 - phase) * 11) * (0.78 + 0.22 * Math.sin(phase * 31 + i)),
    )
    flake.position.set(p.x + offset * Math.sin(p.yaw), 0.466, p.z + offset * Math.cos(p.yaw))
    flake.rotation.y = p.yaw
  }
}

export function erupt(
  mesh: Transform,
  smoke: boolean,
  i: number,
  count: number,
  random: () => number,
) {
  const a = random() * 6.28,
    speed = 0.78 + random() * 0.55
  return (t: number) => {
    const u = (i / count + t * speed * (smoke ? 0.29 : 0.75)) % 1
    const r = smoke ? 0.26 + 0.55 * u : 0.16 + 0.61 * u
    mesh.position.set(
      crater.x + Math.cos(a) * r + (smoke ? u * u * 0.95 : 0),
      crater.y + (smoke ? u * 2.9 : 3.8 * u * (1 - u) * speed),
      crater.z + Math.sin(a) * r,
    )
    mesh.scaling.setAll(smoke ? (0.24 + u * 1.18) * Math.sin(Math.PI * u) : 0.086 * (1 - u))
    mesh.rotation.y = a + u
  }
}
