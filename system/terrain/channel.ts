import { hash } from './appearance.js'

// Only public, revealed records. Side numbers are protocol order, not camera order.
export type SurveyPlot = {
  readonly x: number
  readonly z: number
  readonly prepared: boolean
  readonly terrain: number
  readonly cornersDm: readonly number[]
  readonly ports: number
  readonly flow: {
    readonly kind: number
    readonly levelDm: number | null
    readonly outlet: { readonly side: number; readonly levelDm: number } | null
  }
}
const directions = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const
export const mix = (a: number, b: number, f: number) => a + (b - a) * f
export function ease(n: number) {
  const t = Math.max(0, Math.min(1, n))
  return t * t * (3 - 2 * t)
}

type Lookup = (x: number, z: number) => SurveyPlot | undefined
type Reach = { x: number; z: number; sign: number; level: number; width: number; bend: number }
export function channel(p: SurveyPlot, lookup: Lookup) {
  const { flow, ports, cornersDm: h } = p
  const sea = flow.kind === 1
  const lip = flow.kind === 2
  const river = flow.kind === 6
  if (
    !Number.isInteger(ports) ||
    ports < 0 ||
    ports > 15 ||
    !Number.isInteger(flow.kind) ||
    flow.kind < 0 ||
    flow.kind > 6 ||
    (flow.kind === 0 && ports !== 0) ||
    (sea && flow.levelDm !== 0) ||
    (lip && !ports) ||
    (flow.levelDm !== null && !Number.isSafeInteger(flow.levelDm)) ||
    (flow.outlet &&
      (!Number.isInteger(flow.outlet.side) ||
        !Number.isSafeInteger(flow.outlet.levelDm) ||
        flow.outlet.levelDm < 0)) ||
    h.length !== 4 ||
    !h.every(Number.isFinite) ||
    (flow.levelDm === null) !== (lip || flow.kind === 0) ||
    river !== !!flow.outlet ||
    (flow.outlet &&
      (flow.outlet.side < 0 ||
        flow.outlet.side > 3 ||
        !(ports & (1 << flow.outlet.side)) ||
        flow.outlet.levelDm >= flow.levelDm!))
  )
    throw Error('Invalid surveyed surface')
  const centre = (flow.levelDm ?? 0) / 10
  const reaches: Reach[] = []
  // A missing neighbour is a cutoff, never a reason to raise a bank on the sea floor.
  const openSea = (q?: SurveyPlot) => !q || q.flow.kind === 1
  const ocean: boolean[] = []
  let turnX = 0,
    turnZ = 0
  directions.forEach(([x, z], side) => {
    const q = lookup(p.x + x, p.z + z)
    ocean.push(openSea(q))
    const other = q?.flow.outlet
    const outgoing = flow.outlet?.side === side
    const incoming = other?.side === (side ^ 1)
    const port = !!(ports & (1 << side))
    const a = side < 2 ? side : (side - 2) * 2,
      b = a + (side < 2 ? 2 : 1)
    if (
      q &&
      (h[a] !== q.cornersDm[a ^ (side < 2 ? 1 : 2)] ||
        h[b] !== q.cornersDm[b ^ (side < 2 ? 1 : 2)] ||
        port !== !!(q.ports & (1 << (side ^ 1))) ||
        (port && outgoing === incoming))
    )
      throw Error('Inconsistent surveyed edge')
    if (!port) return
    const edge = outgoing ? flow.outlet : other
    if (!edge || (!outgoing && !incoming) || (!outgoing && !lip && edge.levelDm < flow.levelDm!))
      throw Error('Missing or invalid upstream level')
    const sign = outgoing ? 1 : -1
    const seed = hash(2 * p.x + x, 2 * p.z + z)
    reaches.push({
      x,
      z,
      sign,
      level: edge.levelDm / 10,
      width: 1.8 + seed * 0.65,
      bend: (seed - 0.5) * 2.4,
    })
    turnX += x * sign
    turnZ += z * sign
  })
  // Do not submerge a corner touching known land.
  const seaCorners = [-1, 1].flatMap((z) =>
    [-1, 1].map(
      (x) => ocean[x < 0 ? 0 : 1] && ocean[z < 0 ? 2 : 3] && openSea(lookup(p.x + x, p.z + z)),
    ),
  )
  const junction = Math.hypot(turnX, turnZ) || 1
  const poolRadius = river ? 2.05 : 3.8 + hash(p.x, p.z) * 1.35
  return (x: number, z: number, base: number) => {
    const r = Math.hypot(x, z)
    // Signed distance controls both the wet footprint and the strip of wet rock.
    let bank = lip || !flow.kind ? -8 : poolRadius - r
    let level = centre,
      vx = 0,
      vz = 0,
      foam = 0,
      jet = false
    if (sea) {
      const corner = seaCorners[Number(x > 0) + 2 * Number(z > 0)]
      const mx = Math.abs(x),
        mz = Math.abs(z)
      const blockedX = !ocean[x < 0 ? 0 : 1],
        blockedZ = !ocean[z < 0 ? 2 : 3]
      bank = Math.min(
        blockedX ? 6 - mx : 10,
        blockedZ ? 6 - mz : 10,
        corner ? 10 : 6 - Math.min(mx, mz),
      )
    }
    for (const branch of reaches) {
      const { x: dx, z: dz, sign } = branch
      const along = x * dx + z * dz
      if (along < 0) continue
      const t = along / 8
      const wave = Math.sin(Math.PI * t)
      const curve = river ? (sign * (turnZ * dx - turnX * dz) * 0.62) / junction : 0
      const lateral = z * dx - x * dz - branch.bend * wave * wave - curve * along * (1 - t) ** 2
      const width =
        mix(2.05, branch.width, ease(t)) +
        wave * wave * (hash(16 * p.x + x, 16 * p.z + z) - 0.42) * 0.59
      const margin = lip
        ? width - Math.hypot(lateral, Math.max(0, 6.5 - along))
        : width - Math.abs(lateral)
      // Keep independent lips apart. At sea or in a pool the jet fades into still water.
      if (lip && margin <= bank) continue
      if (!lip && (margin < -2 || (margin < bank && river) || (!river && along < 3))) continue
      const drop = lip ? 0 : Math.abs(branch.level - centre)
      const u = river ? t : Math.max(0, (along - 3) / 5)
      const steep = ease((drop - 1) / 3)
      const fall = mix(u, ease((u - 0.28) / 0.44), steep)
      const strength = lip ? ease((along - 5) / 3) : river ? 1 : ease(u)
      const influence = strength * (river || lip || along === 8 ? 1 : ease((margin + 2) / 2))
      jet = true
      level = lip
        ? branch.level
        : mix(centre, branch.level, fall * (sea && along < 8 ? ease((margin + 2) / 2) : 1))
      const slope =
        ((branch.bend * Math.PI) / 8) * Math.sin(2 * Math.PI * t) + curve * (1 - t) * (1 - 3 * t)
      const speed = (1.2 + Math.min(2.6, drop) * wave * wave) * influence
      const blend = river ? ease(along / 3) : 1
      vx = speed * mix(turnX / junction, sign * (dx - slope * dz), blend)
      vz = speed * mix(turnZ / junction, sign * (dz + slope * dx), blend)
      const downstream = sign > 0 ? u : 1 - u
      foam =
        wave *
        influence *
        (1.7 * steep * Math.exp(-49 * (downstream - 0.7) ** 2) + 0.05 * wave * wave)
      bank = Math.max(bank, margin)
    }
    // A port fixes the entire shared cross-section, including the dry shoulders.
    const wet = ease((bank + 1.85) / 1.85)
    const depth = Math.min(1.15, bank * 0.39)
    const seaFloor = sea && !jet
    let bed = mix(base, level - depth, wet)
    if (seaFloor) {
      // A zero-height shelf still needs a thin water column. Keep deep basins intact.
      bed = base
      if (bank === 0) bed = Math.max(0, base)
      if (bank > 0) bed -= 0.12 * ease(bank) * ease(1 - Math.abs(base) / 0.12)
    }
    if (Math.abs(x) === 8 && Math.abs(z) === 8) bed = base
    const signed = bank > 0 || (seaFloor && bank === 0) ? level - bed : Math.min(depth, 0)
    const drag = 0.21 + 0.79 * ease(bank / 1.55)
    return { bed, bank, depth: signed, vx: vx * drag, vz: vz * drag, foam }
  }
}
