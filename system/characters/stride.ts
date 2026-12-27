import type { Geometry, Transform } from '../geometry.js'
import type { Gesture } from './gestures.js'
import { sleeve, forearm, glove, thigh, shin, shoe } from './garments.js'

type Attach = (name: string, draw: (g: Geometry) => void, parent?: Transform) => Transform
type Seam = (parent: Transform, child: Transform) => () => void
type Cloth = {
  coat: string
  trim: string
  skin: string
  leather: string
  ink: string
}
type Travel = {
  runWeight?: number
  moving: number
  water: number
  swim: number
  air: number
  crouch: number
  ground?: (lateral: number, forward: number) => number
}
const tau = Math.PI * 2
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const length = 0.276
const ankle = 0.079

// Phase advances in cycles of two steps. In stance the sole moves back by
// exactly the distance travelled. Swing starts and ends at that same velocity.
export const strideLength = (run: boolean) => (run ? 2.28 : 1.52)
function stridePoint(phase: number, run: number) {
  const cycle = mix(strideLength(false), strideLength(true), run)
  const contact = mix(0.508, 0.314, run)
  const t = phase / tau,
    step = t - Math.floor(t)
  // Roll from heel strike through flat support to toe-off. A smooth
  // change of pivot keeps the contact point fixed in world coordinates.
  const wave = (start: number, end: number) => {
    const u = Math.max(0, Math.min(1, (step - start) / (end - start)))
    return Math.sin(Math.PI * u) ** 2
  }
  const toe = wave(0.15, 0.526)
  const heel = wave(0.55, 0.85)
  const roll = mix(0.46, 0.72, run) * toe - mix(0.215, 0.29, run) * heel
  const pivot = roll > 0 ? 0.21 : -0.105
  const v = Math.max(0, Math.min(1, (step - contact / 2) / (1 - contact)))
  const swing = v * v * (3 - 2 * v)
  return {
    forward: cycle * (swing - step) + pivot * (1 - Math.cos(roll)) + ankle * Math.sin(roll),
    roll,
    lift: mix(0.064, 0.176, run) * Math.sin(Math.PI * v) ** 2 * (1.21 - 0.42 * v),
  }
}

export function residentRig(w: number, cloth: Cloth) {
  const { coat, trim, skin, leather, ink } = cloth
  return (torso: Transform, face: Transform, attach: Attach, seam?: Seam) => {
    face.position.y = 1.115
    const parts = [-1, 1].map((s) => {
      const arm = attach('upper arm', (g) => sleeve(g, coat, s, 0.237), torso)
      arm.position.set(s * (w * 0.5 + 0.059), 1.008, 0)
      const elbow = attach('forearm', (g) => forearm(g, coat, trim, s, !!seam), arm)
      elbow.position.set(0, -0.237, 0)
      const hand = attach('hand', (g) => glove(g, s, leather, skin), elbow)
      hand.position.set(0, -0.211, 0)
      const hip = attach('thigh', (g) => thigh(g, length))
      const knee = attach('shin', (g) => shin(g, leather, !!seam), hip)
      knee.position.set(0, -length, 0)
      const boot = attach('boot', (g) => shoe(g, ankle, leather, ink), knee)
      boot.position.set(0, -length, 0)
      const sleeveSeam = seam?.(arm, elbow),
        trouserSeam = seam?.(hip, knee)
      return { s, arm, elbow, hand, hip, knee, boot, sleeveSeam, trouserSeam }
    })
    return function pose(
      time: number,
      phase = 0,
      gesture?: Gesture,
      run = false,
      weight = 1,
      feet: readonly number[] = [],
      travel?: Travel,
    ) {
      const moving = travel?.moving ?? Number(phase !== 0)
      const sprint = travel?.runWeight ?? Number(run)
      const water = travel?.water ?? 0,
        swim = travel?.swim ?? 0
      const air = travel?.air ?? 0,
        crouch = travel?.crouch ?? 0
      const tuck = Math.sin(Math.PI * air)
      const pace = moving * (1 - tuck) * (1 - swim)
      const work = gesture === 'wood' || gesture === 'ore' || gesture === 'prepare'
      const action = weight * (1 - swim) * (1 - tuck)
      // Keep the original cadence. A short strike and a softer recovery let
      // the hands finish the arc without holding the forward lean.
      const beat = time * 7.85
      const hit = work ? ((1 + Math.sin(beat - 0.14 * Math.cos(beat))) * 0.5) ** 2.22 * action : 0
      const stroke = phase * 0.5
      const crawl = moving * swim
      const turn = Math.sin(phase) * pace
      const bob = Math.cos(phase * 2) * pace
      const stride = parts.map(({ s }, i) => {
        const foot = stridePoint(phase + i * Math.PI, sprint)
        const z = foot.forward * pace
        const x = s * 0.124
        const y = travel?.ground?.(x, z) ?? feet[i] ?? 0
        const slope = travel?.ground
        const heel = slope?.(x, z - 0.105) ?? y
        const toe = slope?.(x, z + 0.21) ?? y
        const pitch = -Math.atan((toe - heel) / 0.315)
        const roll = foot.roll * pace + pitch * (1 - foot.lift * 4)
        // Keep heel and toe above a triangle seam while the boot pitches.
        const support = Math.max(y, heel - 0.105 * Math.sin(roll), toe + 0.21 * Math.sin(roll))
        const sole = support + ankle * Math.cos(roll) + foot.lift * pace
        // The hip advances with the foot while the shoulders counter-rotate.
        const dz = (0.076 + 0.016 * sprint) * s * turn
        return { z, x, dz, sole, roll }
      })
      // The pelvis can rotate under the jacket without dragging the head
      // down at heel strike. Only the terrain shifts the upper body's resting level.
      const breath = 0.0035 * Math.sin(time * 2.24) * (1 - moving)
      const weightShift = mix(0.006, -0.017, sprint) * bob
      let waist =
        0.617 +
        breath +
        weightShift -
        (0.009 + 0.009 * sprint) * pace -
        0.078 * crouch -
        0.036 * hit
      // Solve reach independently. The swinging knee should not buckle
      // just because the opposite foot reaches the end of its support.
      const relax = (h: number) =>
        mix(mix(h, 0.524, tuck), -0.107 + 0.016 * Math.sin(time * 3.12), water)
      const pelvis = stride.map(({ sole, z, dz }) => {
        const reach = sole + Math.sqrt(Math.max(0, 4 * length ** 2 - (z - dz) ** 2)) - 0.004
        const gap = waist - reach
        const radius = 0.055 + 0.038 * sprint
        const sink = Math.max(0, gap) + Math.max(0, radius - Math.abs(gap)) ** 2 / (4 * radius)
        return waist - sink
      })
      waist = relax(Math.min(waist, Math.min(...pelvis) + 0.109))
      const pitch =
        (0.038 + 0.133 * sprint) * pace +
        0.171 * tuck +
        0.175 * crouch +
        hit * (gesture === 'prepare' ? 0.52 : gesture === 'ore' ? 0.37 : 0.24) +
        0.19 * swim +
        0.88 * crawl
      // Pivot around the hips. Keep the swimmer's chin above the surface.
      const yaw = gesture === 'wood' ? (hit - 0.46 * action) * 0.91 : turn * (0.098 + 0.04 * sprint)
      const roll = 0.018 * turn + 0.134 * Math.cos(stroke) * crawl
      const lean = -0.013 * Math.cos(phase) * pace
      torso.rotation.x = pitch
      torso.rotation.y = yaw
      torso.rotation.z = roll
      torso.position.set(
        lean + 0.56 * Math.sin(roll),
        waist - 0.56 * Math.cos(pitch),
        -0.56 * Math.sin(pitch),
      )
      face.rotation.x = 0.014 * Math.sin(time * 2.1) * (1 - moving) - 0.61 * pitch - 0.23 * crawl
      face.rotation.y =
        -yaw * 0.86 +
        0.115 * Math.sin(time * 0.98) * (1 - moving) +
        0.36 * Math.max(0, Math.sin(stroke)) * crawl
      face.rotation.z = -roll * 0.87
      parts.forEach(({ s, arm, elbow, hand, hip, knee, boot }, i) => {
        const step = stride[i]!
        const dz = step.dz
        const hipY = relax(pelvis[i]!)
        const down = hipY - step.sole
        const bend = Math.acos(Math.min(1, Math.hypot(down, step.z - dz) / (2 * length)))
        const angle = Math.atan2(dz - step.z, down) - bend
        const kick = s * Math.sin(stroke * 4)
        hip.position.set(step.x, hipY, dz)
        hip.rotation.x = mix(
          mix(angle, -0.78 + s * 0.31, tuck),
          mix(-0.47 + 0.21 * s * Math.sin(time * 2.6), 1.21 + 0.24 * kick, moving),
          swim,
        )
        knee.rotation.x = mix(
          mix(2 * bend, 1.19 + s * 0.24, tuck),
          mix(1 + 0.32 * kick, 0.39 - 0.26 * kick, moving),
          swim,
        )
        boot.rotation.x = mix(step.roll - hip.rotation.x - knee.rotation.x, 0.36, swim)
        const swimAngle = stroke + i * Math.PI
        const swing = s * Math.sin(phase - 0.065) * pace
        const follow = s * Math.sin(phase - 0.39) * pace
        let raise =
          swing * (0.367 + 0.283 * sprint) +
          0.123 +
          0.222 * sprint * pace -
          0.23 * crouch +
          s * 0.51 * tuck
        let spread = 0.105 + 0.024 * pace + 0.48 * tuck
        let flex = -0.244 - (0.093 + 0.57 * sprint) * pace + follow * (0.119 + 0.04 * sprint)
        if (work)
          raise += (-1.08 - (action - hit) * (gesture === 'ore' ? 1.38 : 0.77) + s * 0.11) * action
        if (gesture === 'wave' && s > 0) {
          spread += 1.85 * action
          flex -= 0.48 * action
        }
        if (gesture === 'celebrate') spread += (2.3 + 0.18 * Math.sin(time * 7.2)) * action
        // Blend directions, not Euler angles. Recovery crosses the angle
        // wrap above the water while the opposite hand pulls below it.
        const scull = time * 2.44 + s
        const resting = mix(raise, -0.52 + 0.27 * Math.sin(scull), swim)
        const strokeAngle = swimAngle - 2.56 + 0.18 * Math.sin(swimAngle)
        const pull = Math.sin(swimAngle)
        const recovery = Math.max(0, -pull)
        const lateral = mix(
          mix(spread, 0.96 + 0.26 * Math.cos(scull), swim),
          0.23 + 0.58 * recovery,
          crawl,
        )
        const u = mix(Math.cos(resting), Math.cos(strokeAngle), crawl)
        const v = mix(Math.sin(resting), Math.sin(strokeAngle), crawl)
        arm.rotation.x = Math.atan2(v, u)
        arm.rotation.z = s * Math.acos(Math.cos(lateral) * Math.min(1, Math.hypot(u, v)))
        elbow.rotation.x = mix(
          mix(flex, -0.66 + 0.24 * Math.cos(scull), swim),
          0.09 + 0.66 * pull * pull + 0.83 * recovery,
          crawl,
        )
        elbow.rotation.z =
          gesture === 'wave' && s > 0 ? (0.55 + 0.34 * Math.sin(time * 7.6)) * action : 0
        hand.rotation.x =
          0.104 * s * Math.sin(phase - 0.68) * pace + 0.24 * crawl * Math.sin(swimAngle)
        hand.rotation.z = gesture === 'wave' && s > 0 ? 0.32 * Math.sin(time * 7.6) * action : 0
        parts[i]!.sleeveSeam?.()
        parts[i]!.trouserSeam?.()
      })
    }
  }
}
