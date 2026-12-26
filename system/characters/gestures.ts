import type { Transform } from '../geometry.js'
export type Gesture = 'wave' | 'celebrate' | 'wood' | 'ore' | 'prepare'

export const limbOrder = ['arm', 'boot', 'arm', 'boot'] as const
export function explorerPose(
  torso: Transform,
  face: Transform,
  limbs: readonly Transform[],
  width: number,
) {
  face.position.y = 1.115
  limbs.forEach((m, i) => {
    const side = i < 2 ? -1 : 1
    const arm = limbOrder[i] === 'arm'
    m.position.set(side * (arm ? width * 0.5 + 0.087 : 0.125), arm ? 1.029 : 0.558, 0)
  })
  return function pose(
    time: number,
    phase = 0,
    gesture?: Gesture,
    running = false,
    weight = 1,
    feet: readonly number[] = [],
  ) {
    const swing = Math.sin(phase),
      stride = running ? 0.68 : 0.49
    const work = gesture === 'wood' || gesture === 'ore' || gesture === 'prepare'
    const lift = phase ? Math.cos(phase) : 0
    const hit = ((1 + Math.sin(time * 7.85)) * 0.5) ** 2.4
    const bend = gesture === 'prepare' ? 0.46 : gesture === 'ore' ? 0.3 : 0.17
    torso.position.set(
      0.026 * swing,
      0.003 * Math.sin(time * 2.24) * Number(!phase) +
        lift * lift * (running ? 0.023 : 0.009) -
        (work ? 0.04 * hit * weight : 0),
      0,
    )
    torso.rotation.x = (work ? (0.1 + hit * bend) * weight : 0) + (running && phase ? 0.125 : 0)
    torso.rotation.z = -0.02 * swing
    torso.rotation.y = gesture === 'wood' ? (hit - 0.48) * 1.21 * weight : swing * 0.123
    face.rotation.y = phase || gesture ? -torso.rotation.y * 0.46 : Math.sin(time * 1.18) * 0.23
    face.rotation.x = 0.031 * Math.sin(time * 2.1) + (work ? 0.13 * weight : 0)
    limbs.forEach((m, i) => {
      const side = i < 2 ? -1 : 1
      if (limbOrder[i] === 'boot') {
        const angle = -side * swing * stride
        const airborne = Math.max(0, side * lift)
        const rise = airborne * airborne * (running ? 0.15 : 0.078)
        m.rotation.x = angle * 0.7
        m.position.set(
          side * 0.125,
          0.558 * Math.cos(angle * 0.7) + rise + (feet[i < 2 ? 0 : 1] ?? 0),
          -0.16 * Math.sin(angle),
        )
        return
      }
      m.rotation.x = side * swing * stride * (running ? 1.18 : 0.9) - (running && phase ? 0.27 : 0)
      m.rotation.z = side * 0.092
      if (work)
        m.rotation.x +=
          (-1.04 - (1 - hit) * (gesture === 'ore' ? 1.43 : 0.82) + side * 0.08) * weight
      if (gesture === 'wave' && i === 2)
        m.rotation.z += (2.31 + 0.26 * Math.sin(time * 7.6)) * weight
      if (gesture === 'celebrate')
        m.rotation.z += side * (2.42 + 0.29 * Math.sin(time * 7.2)) * weight
    })
  }
}

// A small side-to-side shift above planted feet, blended out while walking.
export function atlasRest(time: number) {
  const weight = Math.sin(time * 1.35)
  return {
    lean: weight * 0.037,
    look: Math.sin(time * 0.87) * 0.14,
    lift: Math.sin(time * 2.6) * 0.005,
  }
}
