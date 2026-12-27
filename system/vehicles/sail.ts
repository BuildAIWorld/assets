import type { Geometry, Transform } from '../geometry.js'
export function sail<G extends Geometry>(g: G) {
  g.tier(0, 0.02, 0, 1.1, 0, 1.1, '#d6f8ef', 10, 0.42)
  g.tier(0, 0.03, 0, 0.58, 0.19, 0.96, '#9a4f2b', 6, 0.43)
  g.tier(0, 0.062, 0, 0.658, 0.035, 0.729, '#563634', 6, 0.435)
  g.tier(0, 0.17, 0, 0.879, 0.02, 0.916, '#f9bd69', 6, 0.438)
  g.box(0, 0.21, 0, 0.04, 0.97, 0.04, '#935437')
  g.tier(0, 0.205, 0, 0.975, 0.048, 0.986, '#703e31', 6, 0.44)
  g.tier(0, 0.253, 0, 0.83, 0.009, 0.82, '#eaba6b', 6, 0.43)
  g.box(0, 0.293, 0, 0.89, 0.028, 0.032, '#59382d')
  // A convex luff and a raised clew catch the same crosswind on both sails.
  for (const side of [-1, 1]) {
    const color = side < 0 ? '#fff9e0' : '#f35c42'
    const corner = (i: number): [number, number, number] => [
      side * (0.04 + 0.1 * i),
      0.327 + 0.009 * i,
      0.118 * Math.sin((i * Math.PI) / 4),
    ]
    const head: [number, number, number] = [side * 0.04, side < 0 ? 1.12 : 0.94, 0]
    const cloth = (i: number, t: number): [number, number, number] => {
      const [x, y, z] = corner(i)
      return [
        x + (head[0] - x) * t,
        y + (head[1] - y) * t,
        z * (1 - t) + Math.sin(t * Math.PI) * i * 0.014,
      ]
    }
    for (let i = 0; i < 4; i++) {
      for (const t of [0, 0.32]) {
        const high = t + 0.32
        g.face(
          [cloth(i, t), cloth(i + 1, t), cloth(i + 1, high), cloth(i, high)],
          color,
          0.78 + 0.066 * i + 0.09 * t,
        )
      }
      g.face([cloth(i, 0.64), cloth(i + 1, 0.64), head], color, 0.86 + 0.039 * i)
    }
  }
  g.face(
    [
      [0, 1.14, 0],
      [0, 1.26, 0],
      [-0.198, 1.184, 0.052],
    ],
    '#ffbc38',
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
    boat.rotation.x = 0.066 * Math.cos(t * 2 + i + 0.45)
    boat.rotation.z = 0.045 * Math.sin(t * 1.6 + i)
  }
}

export function bobInHarbor(boats: readonly Transform[], elapsed: number) {
  for (const [i, boat] of boats.entries()) {
    boat.rotation.x = 0.049 * Math.cos(elapsed * 2 + i + 0.45)
    boat.rotation.z = Math.sin(elapsed * 1.65 + i) * 0.07
    boat.position.y = 0.08 + Math.sin(elapsed * 2 + i) * 0.042
  }
}
