import { backpack, jacket } from './garments.js'
import { drawHead, headGeometry } from './head.js'
import { residentRig, strideLength } from './stride.js'
import { blend } from '../materials/surfaces.js'
import type { Geometry } from '../geometry.js'
// Append only. Each row fixes a public model ID to a silhouette and palette.
const looks = [
  ['ranger', 'ef8845', '37dfbc', '653735', 0],
  ['pilot', '235079', 'f69f49', '3c252f', 2],
  ['hood', '20785d', 'cad756', 'f2b453', 1],
  ['straw', '5b94bd', 'ffe394', '8d4934', 0],
  ['lamp', 'ac523a', 'ffd34b', '4c3638', 3],
  ['smith', '794337', '87ddda', '251f30', 1],
  ['captain', '203962', 'f9e0a4', '76442d', 2],
  ['scholar', '8056a3', 'f8c074', 'dedce3', 0],
  ['turban', '1a94a4', 'ffb638', '291e35', 3],
  ['winter', '4881c0', 'e1f6ff', '7a3524', 1],
  ['plume', '4c5a44', 'e04944', 'e8d9b0', 2],
  ['visor', '303b5e', '7cfaff', 'dfeaff', 0],
  ['braid', 'c25038', 'ffd56a', '603228', 2],
  ['pony', '4f77a1', 'ff9293', '211d34', 1],
  ['fox', '477553', 'ffc585', 'cd6237', 0],
  ['bonnet', 'dd7561', 'ffe8c1', '9b532a', 3],
  ['goggles', '4d6175', 'feba42', '7d3b22', 1],
  ['buns', 'ab4442', 'ffd173', '291b29', 0],
  ['beret', '134872', 'fafffc', 'f9c05d', 2],
  ['mage', '58448c', '8ee8fc', 'dec9ff', 1],
  ['diadem', '127481', 'ffd882', '302240', 3],
  ['ears', '4674a8', 'e5f4ff', '81353c', 0],
  ['veil', '802f57', 'ff904c', '15192a', 2],
  ['comms', 'e3eef3', 'fc5981', '3ac1c9', 1],
] as const

export function drawExplorer(model: number, body: Geometry, mesh: Geometry) {
  const head = headGeometry(mesh)
  const [style, c, a, h, tone] = looks[model - 1] ?? looks[0]
  const coat = '#' + c,
    trim = '#' + a,
    hair = '#' + h,
    skin = ['#ffca99', '#edaa76', '#c78055', '#915039'][tone]!
  const ink = '#242035',
    leather = '#533332',
    gold = '#ffcc65',
    white = '#fff4df'
  const wide = ['smith', 'winter', 'lamp', 'turban'].includes(style)
  const long = ['braid', 'pony', 'bonnet', 'mage', 'diadem', 'veil', 'fox', 'ears'].includes(style)
  const w = wide ? 0.58 : long ? 0.46 : 0.51
  const scaleY = 0.94 + ((model * 7) % 11) * 0.01
  const seam = blend(coat, ink, 0.29),
    sunlit = blend(coat, white, 0.23)
  const cape = long || style === 'hood' || style === 'plume'
  jacket(body, w, coat, trim, leather, gold, cape)
  if (cape) {
    body.tier(0, 0.49, -0.23, 0.69, 0.54, 0.48, trim, 6, 0.28)
  } else {
    backpack(body, leather, trim, coat, gold)
  }
  const box = head.box.bind(head)
  const hat = (y: number, d: number, height: number, top: number, color: string) =>
    head.tier(0, y, 0, d, height, top, color, 12, 0.96)
  drawHead(head, style, skin, hair, trim, long)
  if (wide) head.tier(0, -0.058, 0.078, 0.302, 0.14, 0.49, hair, 8, 0.92)
  switch (style) {
    case 'ranger':
    case 'straw':
    case 'bonnet':
    case 'plume':
    case 'mage': {
      const felt = style === 'mage' || style === 'plume' ? coat : '#f4bb62'
      hat(0.453, style === 'straw' ? 1.15 : 0.97, 0.053, 0.88, felt)
      hat(
        0.443,
        style === 'straw' ? 1.16 : 0.977,
        0.016,
        style === 'straw' ? 1.15 : 0.97,
        blend(felt, leather, 0.38),
      )
      for (let j = 0; j < 24; j++) {
        const a = (Math.PI * j) / 12
        const r = style === 'straw' ? 0.5 : 0.45
        head.face(
          [
            [Math.sin(a) * 0.337, 0.509, Math.cos(a) * 0.324],
            [Math.sin(a) * r, 0.48, Math.cos(a) * r * 0.96],
            [Math.sin(a + 0.07) * 0.346, 0.508, Math.cos(a + 0.07) * 0.332],
          ],
          blend(felt, white, 0.26),
        )
      }
      hat(0.501, 0.69, style === 'mage' ? 0.41 : 0.172, style === 'mage' ? 0.026 : 0.48, felt)
      hat(0.509, 0.7, 0.063, 0.64, style === 'straw' ? coat : trim)
      if (style === 'ranger') {
        const pin: [number, number, number] = [-0.243, 0.534, 0.237]
        const tip: [number, number, number] = [-0.447, 0.769, 0.08]
        head.face([pin, [-0.295, 0.715, 0.157], tip], blend(trim, white, 0.54))
        head.face([pin, tip, [-0.398, 0.599, 0.178]], trim, 0.74)
        head.tier(pin[0], 0.506, pin[2], 0.091, 0.077, 0.067, gold, 6)
      }
      if (style === 'plume') head.tier(-0.28, 0.51, 0.08, 0.119, 0.358, 0.022, trim, 6)
      if (style === 'bonnet') box(0.29, 0.465, 0.225, 0.145, 0.155, 0.084, coat)
      break
    }
    case 'pilot':
    case 'lamp':
    case 'goggles':
      hat(0.427, 0.747, 0.1, 0.746, trim)
      hat(0.526, 0.749, 0.159, 0.396, trim)
      box(0, 0.42, 0.3, 0.55, 0.046, 0.248, trim)
      if (style === 'lamp') {
        box(0, 0.465, 0.357, 0.21, 0.18, 0.07, ink)
        box(0, 0.485, 0.4, 0.152, 0.144, 0.026, white)
      }
      break
    case 'hood':
    case 'veil':
      hat(0.346, 0.858, 0.135, 0.83, coat)
      hat(0.48, 0.83, 0.169, 0.481, coat)
      head.tier(0, -0.039, -0.152, 0.802, 0.488, 0.815, coat, 12, 0.674)
      if (style === 'veil') box(0, 0.012, 0.289, 0.487, 0.117, 0.067, trim)
      break
    case 'captain':
    case 'beret':
      hat(0.413, 0.778, 0.126, 0.818, coat)
      hat(0.539, 0.818, 0.116, 0.484, style === 'captain' ? white : trim)
      box(0, 0.416, 0.302, 0.554, 0.04, 0.226, ink)
      box(0, 0.48, 0.359, 0.091, 0.111, 0.041, gold)
      break
    case 'turban':
    case 'winter':
    case 'ears':
      hat(0.445, 0.782, 0.186, 0.47, coat)
      hat(0.413, 0.784, 0.105, 0.78, trim)
      hat(0.624, 0.148, 0.098, 0.114, trim)
      break
    case 'visor':
      hat(0.319, 0.721, 0.29, 0.517, coat)
      box(0, 0.156, 0.281, 0.686, 0.189, 0.11, ink)
      box(0, 0.228, 0.344, 0.592, 0.052, 0.041, trim)
      break
    case 'diadem':
    case 'scholar':
      hat(0.416, 0.845, 0.081, 0.832, trim)
      for (const x of [-1, 0, 1]) {
        const z = x === 0 ? 0.377 : 0.32
        head.tier(0.187 * x, 0.46, z, 0.116, x === 0 ? 0.192 : 0.127, 0.018, trim, 4)
      }
      box(0, 0.439, 0.402, 0.058, 0.072, 0.024, coat)
      break
  }
  if (style === 'pilot') {
    for (const sign of [-1, 1]) {
      box(sign * 0.318, 0.13, 0, 0.104, 0.329, 0.17, leather)
      box(sign * 0.379, 0.228, 0, 0.043, 0.119, 0.122, gold)
    }
  }
  if (style === 'turban') {
    head.tier(0, 0.403, 0.376, 0.124, 0.107, 0.073, '#1eac98', 6)
    head.tier(0, 0.51, 0.359, 0.091, 0.179, 0.011, white, 5)
  }
  if (style === 'captain') {
    for (const sign of [-1, 1]) box(0.128 * sign, 0.491, 0.328, 0.156, 0.041, 0.043, gold)
  }
  // Keep the silhouette readable from the follow camera. Collar piping,
  // seams and hardware are built in relief, separate from the cloth panels.
  const shadow = blend(skin, leather, 0.23)
  const piping = blend(trim, white, 0.41)
  body.tier(0, 1.08, 0, 0.362, 0.083, 0.329, shadow, 9, 0.96)
  if (cape)
    for (const s of [-1, 1]) {
      body.face(
        [
          [s * 0.062, 1.067, -0.216],
          [s * 0.238, 0.99, -0.242],
          [s * 0.323, 0.516, -0.295],
          [s * 0.159, 0.58, -0.341],
        ],
        seam,
      )
      body.face(
        [
          [s * 0.062, 1.067, -0.216],
          [s * 0.11, 0.546, -0.334],
          [s * 0.159, 0.58, -0.341],
        ],
        sunlit,
      )
      body.box(s * 0.225, 0.457, -0.205, 0.088, 0.05, 0.032, piping)
    }
  return {
    strideLength,
    rig: residentRig(w, { coat, trim, skin, leather, ink }),
    style,
    w,
    scaleY,
    limb(g: Geometry, arm: boolean) {
      if (arm) {
        g.tier(0, -0.249, 0, 0.173, 0.276, 0.213, coat, 7)
        g.tier(0, 0.026, 0, 0.216, 0.059, 0.141, sunlit, 7)
        g.tier(0, -0.356, 0.016, 0.164, 0.128, 0.184, seam, 7)
        g.tier(0, -0.415, 0.021, 0.189, 0.078, 0.196, trim, 7)
        g.tier(0, -0.494, 0.031, 0.172, 0.094, 0.147, leather, 7)
        g.tier(0, -0.544, 0.034, 0.121, 0.069, 0.176, skin, 7)
        g.box(0, -0.483, 0.102, 0.104, 0.079, 0.057, skin)
      } else {
        g.tier(0, -0.267, 0, 0.177, 0.294, 0.211, '#304560', 7, 1.06)
        g.tier(0, -0.47, 0, 0.171, 0.225, 0.192, leather, 7, 1.11)
        g.tier(0, -0.331, 0, 0.21, 0.066, 0.212, blend(leather, trim, 0.21), 7)
        g.box(0, -0.309, 0.105, 0.071, 0.034, 0.022, gold)
        g.tier(0, -0.52, 0.04, 0.226, 0.101, 0.187, leather, 8, 1.41)
        g.tier(0, -0.558, 0.04, 0.215, 0.043, 0.231, ink, 8, 1.44)
      }
    },
  }
}
