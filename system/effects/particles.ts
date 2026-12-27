import type { Geometry } from '../geometry.js'

export function riverFoam(g: Geometry) {
  g.face(
    [
      [-0.12, 0, 0.009],
      [-0.032, 0, -0.019],
      [0.082, 0, -0.01],
      [0.007, 0, 0.013],
    ],
    '#dcfffc',
  )
  g.face(
    [
      [-0.165, 0.001, -0.022],
      [-0.074, 0.001, -0.032],
      [-0.045, 0.001, -0.028],
    ],
    '#a0e6db',
  )
  g.tier(-0.067, 0.002, 0.029, 0.071, 0, 0.071, '#8de7dd', 5, 0.27)
  g.tier(0.101, 0, -0.006, 0.026, 0, 0.026, '#efffff', 5, 0.65)
}

export function volcanicParticle(g: Geometry, smoke: boolean) {
  const c = smoke ? '#736c70' : '#ffaf20'
  g.tier(0, -0.45, 0, 0.32, 0.45, 1, c, 7)
  g.tier(0, 0, 0, 1, 0.44, 0.42, c, 7)
}
