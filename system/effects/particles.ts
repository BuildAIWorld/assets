import type { Geometry } from '../geometry.js'

export function riverFoam(g: Geometry) {
  g.tier(0, 0, 0, 0.155, 0, 0.155, '#dcfffc', 6, 0.23)
}

export function volcanicParticle(g: Geometry, smoke: boolean) {
  const c = smoke ? '#736c70' : '#ffaf20'
  g.tier(0, -0.45, 0, 0.32, 0.45, 1, c, 7)
  g.tier(0, 0, 0, 1, 0.44, 0.42, c, 7)
}
