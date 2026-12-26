import type { Geometry } from '../geometry.js'

export function plinth<G extends Geometry>(stand: G) {
  stand.tier(0, -0.104, 0, 1.86, 0.07, 1.98, '#1da392', 48)
  stand.tier(0, -0.034, 0, 1.98, 0.016, 1.98, '#8affed', 48)
  stand.tier(0, -0.018, 0, 1.974, 0.018, 1.9, '#244453', 48)
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    stand.box(
      0.83 * Math.sin(a),
      0.002,
      0.83 * Math.cos(a),
      0.027,
      0.006,
      0.027,
      i % 4 ? '#40868a' : '#ecdd93',
    )
  }
  return stand
}

export function stardust<G extends Geometry>(sparks: G) {
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      r = 0.62 + (i % 9) * 0.037
    sparks.tier(
      Math.cos(a) * r,
      ((i * 37) % 91) / 43,
      Math.sin(a) * r,
      0.025 + (i % 4) * 0.006,
      0.041,
      0,
      i % 4 ? '#83fff1' : '#ffe8a6',
    )
  }
  return sparks
}

export function formation<G extends Geometry>(ring: G) {
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32
    ring.box(Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72, 0.044, 0.017, 0.044, '#acfff3')
  }
  return ring
}

export function arrivalLight<G extends Geometry>(motes: G) {
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const x = 0.59 * Math.sin(a),
      z = 0.59 * Math.cos(a)
    motes.tier(x, 0.13 + i * 0.143, z, 0.004, 0.093, 0.033, '#fff9db', 4)
    motes.tier(x, 0.223 + i * 0.143, z, 0.033, 0.092, 0, '#ffdb81', 4)
  }
  for (let i = 0; i < 96; i++) {
    const a = i * 2.4,
      r = 0.42 + (i % 17) / 16
    motes.tier(
      Math.cos(a) * r,
      (i % 23) * 0.12,
      Math.sin(a) * r,
      0.049,
      0.101,
      0,
      i % 3 ? '#fff0a4' : '#afffff',
      5,
    )
  }
  return motes
}

export function contactShadow<G extends Geometry>(shadow: G) {
  shadow.tier(0, 0.013, 0, 0.91, 0, 0.91, '#385048', 16, 0.7)
  return shadow
}

export function selectedDeposit<G extends Geometry>(halo: G) {
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    halo.box(Math.cos(a) * 0.88, 0.08, Math.sin(a) * 0.88, 0.1, 0.04, 0.1, '#fff69d')
  }
  return halo
}
