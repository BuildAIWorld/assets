import type { Geometry, Transform } from '../geometry.js'
export function sail<G extends Geometry>(g: G) {
  g.tier(0, 0.02, 0, 1.1, 0, 1.1, '#d6f8ef', 10, 0.42)
  g.tier(0, 0.03, 0, 0.58, 0.19, 0.96, '#9a4f2b', 6, 0.43)
  g.box(0, 0.21, 0, 0.04, 0.97, 0.04, '#935437')
  g.face(
    [
      [-0.04, 0.32, 0],
      [-0.45, 0.32, 0],
      [-0.04, 1.12, 0],
    ],
    '#fffef0',
    1,
  )
  g.face(
    [
      [0.04, 0.32, 0],
      [0.43, 0.32, 0],
      [0.04, 0.94, 0],
    ],
    '#ff6547',
    1,
  )
  return g
}

export function crossSea(boats: readonly Transform[], t: number, portrait: boolean) {
  for (const [i, boat] of boats.entries()) {
    const side = i === 0 ? -1 : 1
    boat.position.set(
      portrait ? -side * 6.35 : side * 5.75 + 1.12 * Math.sin(t * 0.13 + i),
      0.07 + 0.025 * Math.sin(t * 2 + i),
      portrait ? side * 10 + Math.sin(t * 0.13 + i) : -8.45 + 0.36 * side,
    )
    boat.rotation.z = 0.045 * Math.sin(t * 1.6 + i)
  }
}

export function bobInHarbor(boats: readonly Transform[], elapsed: number) {
  for (const [i, boat] of boats.entries()) {
    boat.rotation.z = Math.sin(elapsed * 1.65 + i) * 0.07
    boat.position.y = 0.08 + Math.sin(elapsed * 2 + i) * 0.042
  }
}
