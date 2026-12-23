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
  return function pose(time: number, phase = 0, gesture?: Gesture) {
    const swing = Math.sin(phase)
    const work = gesture === 'wood' || gesture === 'ore' || gesture === 'prepare'
    const strike = (1 + Math.sin(time * 9)) * 0.5
    torso.position.y = 0.011 * Math.sin(time * 3) + Math.abs(swing) * 0.034
    torso.rotation.x = work ? 0.12 + strike * (gesture === 'prepare' ? 0.52 : 0.22) : 0
    torso.rotation.y = gesture === 'wood' ? 0.58 * Math.sin(time * 9) : swing * 0.09
    face.rotation.y = phase || gesture ? 0 : Math.sin(time * 1.18) * 0.23
    face.rotation.x = 0.037 * Math.sin(time * 2.1)
    limbs.forEach((m, i) => {
      const arm = limbOrder[i] === 'arm'
      m.rotation.x = swing * 0.601 * (i === 0 || i === 3 ? 1 : -1)
      m.rotation.z = arm ? (i === 0 ? -1 : 1) * 0.087 : 0
      if (arm && work) m.rotation.x = -1.08 - (1 - strike) * (gesture === 'ore' ? 1.41 : 0.81)
      if (gesture === 'wave' && i === 2) m.rotation.z = 2.37 + 0.32 * Math.sin(time * 11)
      if (gesture === 'celebrate' && arm)
        m.rotation.z = (i === 0 ? -1 : 1) * (2.55 + 0.27 * Math.sin(time * 10))
    })
  }
}

// A small side-to-side shift above planted feet, blended out while walking.
export function atlasRest(time: number) {
  const weight = Math.sin(time * 1.35)
  return {
    lean: weight * 0.037,
    look: Math.sin(time * 0.87) * 0.14,
    lift: Math.sin(time * 2.6) * 0.017,
  }
}
