import type { Geometry } from '../geometry.js'
import { blend } from '../materials/surfaces.js'

type Point = [number, number, number]
// Height, half-width, half-depth and optional forward offset. Every joint
// ends on the same ten-sided section on both sides of the bend.
type Section = [number, number, number, number?]
function cloth(g: Geometry, color: string, sections: Section[], open?: 'top' | 'bottom') {
  const n = 10
  let last: Point[] = []
  sections.forEach(([y, w, d, z = 0], j) => {
    const ring = Array.from({ length: n }, (_, i): Point => {
      const a = ((i + 0.5) * 2 * Math.PI) / n
      return [Math.sin(a) * w, y, z + Math.cos(a) * d]
    })
    if (j === 0) {
      if (open !== 'bottom') g.face(ring, color, 0.8)
    } else {
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n
        const light = 0.895 + 0.116 * Math.cos((2 * Math.PI * k) / n + 0.51)
        const shade = j === 1 && !open ? 0.94 : 1
        g.face([last[i]!, ring[i]!, ring[k]!, last[k]!], color, light * shade)
      }
    }
    last = ring
  })
  if (open !== 'top') g.face(last, color)
}

export function jacket(
  g: Geometry,
  w: number,
  coat: string,
  trim: string,
  leather: string,
  gold: string,
  cape: boolean,
) {
  const edge = blend(coat, '#291c32', 0.25)
  const lit = blend(coat, '#fff5d8', 0.18)
  const hem = cape ? 0.432 : 0.487
  const width = cape ? 0.36 : w * 0.5 + 0.034
  cloth(g, coat, [
    [hem, width + 0.005, 0.254, -0.038],
    [hem + 0.047, width, 0.249, -0.02],
    [0.643, w * 0.49, 0.208, -0.016],
    [0.831, w * 0.52, 0.213],
    [0.969, w * 0.55, 0.215],
    [1.045, w * 0.49, 0.186],
    [1.106, 0.153, 0.14],
  ])
  // Long side panels, a soft lapel and shoulder straps framing a neckerchief.
  for (const s of [-1, 1]) {
    const x = s * w
    // Split piping at the two front folds. Keep the hem above the thigh seam.
    g.face(
      [
        [s * 0.012, hem + 0.018, 0.212],
        [s * width * 0.32, hem + 0.018, 0.212],
        [s * width * 0.64, hem + 0.036, 0.181],
        [s * 0.014, hem + 0.041, 0.217],
      ],
      blend(coat, trim, 0.57),
    )
    g.face(
      [
        [x * 0.24, 0.722, 0.202],
        [x * 0.41, 0.799, 0.151],
        [x * 0.37, 0.743, 0.165],
      ],
      edge,
    )
    g.face(
      [
        [s * 0.089, hem + 0.016, 0.208],
        [s * 0.166, 0.63, 0.147],
        [s * width * 0.75, hem + 0.048, 0.144],
      ],
      edge,
    )
    g.face(
      [
        [s * 0.044, 0.955, 0.21],
        [x * 0.327, 1.05, 0.151],
        [x * 0.323, 0.962, 0.19],
        [x * 0.21, 0.87, 0.213],
      ],
      lit,
    )
    g.face(
      [
        [x * 0.27, 0.656, 0.178],
        [x * 0.385, 1.03, 0.145],
        [x * 0.283, 1.055, 0.179],
        [x * 0.192, 0.656, 0.196],
      ],
      leather,
    )
    g.face(
      [
        [x * 0.29, 0.828, 0.178],
        [x * 0.34, 0.91, 0.175],
        [x * 0.245, 0.922, 0.194],
        [x * 0.216, 0.84, 0.199],
      ],
      blend(leather, coat, 0.32),
    )
    g.box(x * 0.277, 0.849, 0.19, 0.049, 0.037, 0.021, gold)
  }
  g.box(0, 0.652, 0.201, 0.026, 0.349, 0.021, edge)
  for (const y of [0.731, 0.82]) g.tier(0, y, 0.221, 0.039, 0.028, 0.037, gold, 6)
  cloth(g, leather, [
    [0.6, w * 0.529, 0.21],
    [0.674, w * 0.528, 0.207],
  ])
  g.box(0, 0.606, 0.203, 0.11, 0.06, 0.025, gold)
  g.box(0, 0.618, 0.219, 0.068, 0.036, 0.014, leather)
  // A single diagonal flap reads at walking distance without stacking belts.
  g.box(w * 0.344, 0.534, 0.137, 0.14, 0.142, 0.109, leather)
  g.face(
    [
      [w * 0.344 - 0.072, 0.677, 0.195],
      [w * 0.344 + 0.072, 0.677, 0.195],
      [w * 0.344 + 0.068, 0.636, 0.198],
      [w * 0.344, 0.607, 0.199],
      [w * 0.344 - 0.071, 0.632, 0.198],
    ],
    blend(leather, coat, 0.43),
  )
  g.box(w * 0.344, 0.617, 0.199, 0.025, 0.024, 0.009, gold)
  cloth(g, trim, [
    [1.018, 0.238, 0.214],
    [1.07, 0.255, 0.224],
    [1.125, 0.21, 0.186],
  ])
  g.face(
    [
      [-0.192, 1.067, 0.163],
      [0.174, 1.076, 0.175],
      [0.036, 0.982, 0.232],
      [-0.024, 0.876, 0.236],
      [-0.105, 0.969, 0.22],
    ],
    trim,
  )
  g.face(
    [
      [0.036, 0.982, 0.234],
      [-0.024, 0.877, 0.238],
      [0.107, 0.926, 0.22],
      [0.126, 1.043, 0.201],
    ],
    blend(trim, '#492636', 0.19),
  )
  g.face(
    [
      [-0.176, 1.064, 0.176],
      [-0.037, 1.04, 0.227],
      [0.172, 1.075, 0.18],
      [0.014, 1.016, 0.227],
    ],
    blend(trim, '#fff2dd', 0.32),
  )
}

export function sleeve(g: Geometry, coat: string, s: number, length: number) {
  cloth(
    g,
    coat,
    [
      [-length, 0.092, 0.1],
      [-0.118, 0.101, 0.117],
      [-0.035, 0.113, 0.122],
      [0.034, 0.105, 0.107],
      [0.069, 0.075, 0.081],
      [0.081, 0.034, 0.042],
    ],
    'bottom',
  )
  g.face(
    [
      [s * 0.112, -0.053, -0.047],
      [s * 0.114, -0.04, 0.035],
      [s * 0.101, -0.149, 0.021],
    ],
    blend(coat, '#ffe6b6', 0.13),
  )
}
export function forearm(g: Geometry, coat: string, trim: string, s: number, flex: boolean) {
  cloth(
    g,
    coat,
    [
      [-0.193, 0.082, 0.085],
      [-0.145, 0.09, 0.098],
      [0, 0.092, 0.1],
    ],
    'top',
  )
  if (!flex)
    cloth(g, coat, [
      [-0.069, 0.084, 0.09],
      [0, 0.092, 0.1],
      [0.064, 0.068, 0.071],
    ])
  cloth(g, trim, [
    [-0.215, 0.078, 0.081],
    [-0.17, 0.094, 0.098],
  ])
  g.face(
    [
      [s * 0.088, -0.172, -0.036],
      [s * 0.094, -0.154, 0.014],
      [s * 0.093, -0.127, 0.03],
    ],
    blend(coat, trim, 0.29),
  )
}
export function glove(g: Geometry, s: number, leather: string, skin: string) {
  cloth(g, leather, [
    [-0.087, 0.064, 0.068, 0.017],
    [-0.052, 0.075, 0.084, 0.017],
    [0.029, 0.063, 0.064],
  ])
  cloth(g, skin, [
    [-0.126, 0.041, 0.047, 0.03],
    [-0.111, 0.063, 0.068, 0.02],
    [-0.076, 0.066, 0.073, 0.014],
  ])
  g.face(
    [
      [s * 0.06, -0.053, 0.07],
      [s * 0.071, -0.046, 0.026],
      [s * 0.065, -0.018, 0.011],
      [s * 0.047, -0.027, 0.069],
    ],
    blend(leather, '#e0a363', 0.41),
  )
  g.tier(-s * 0.042, -0.087, 0.072, 0.049, 0.064, 0.071, skin, 7)
}
const denim = '#344965'
export function thigh(g: Geometry, length: number) {
  cloth(
    g,
    denim,
    [
      [-length, 0.101, 0.107],
      [-0.105, 0.111, 0.117],
      [-0.037, 0.104, 0.106],
      [0.055, 0.074, 0.078],
    ],
    'bottom',
  )
}
export function shin(g: Geometry, leather: string, flex: boolean) {
  cloth(
    g,
    denim,
    [
      [-0.184, 0.084, 0.089],
      [-0.114, 0.094, 0.105],
      [0, 0.101, 0.107],
    ],
    'top',
  )
  if (!flex)
    cloth(g, denim, [
      [-0.067, 0.089, 0.096],
      [0, 0.101, 0.107],
      [0.073, 0.07, 0.068],
    ])
  cloth(g, leather, [
    [-0.288, 0.089, 0.097],
    [-0.201, 0.091, 0.099],
    [-0.139, 0.105, 0.108],
  ])
}
export function shoe(g: Geometry, ankle: number, leather: string, ink: string) {
  for (const s of [-1, 1]) {
    g.face(
      [
        [s * 0.082, -0.037, 0.154],
        [s * 0.031, -0.037, 0.212],
        [s * 0.031, -0.025, 0.212],
        [s * 0.082, -0.025, 0.154],
      ],
      blend(leather, '#efa767', 0.36),
    )
    g.face(
      [
        [s * 0.054, 0.046, 0.139],
        [-s * 0.038, 0.066, 0.114],
        [-s * 0.038, 0.074, 0.106],
        [s * 0.054, 0.053, 0.13],
      ],
      blend(leather, '#ffd89a', 0.68),
    )
  }
  cloth(g, ink, [
    [-ankle, 0.102, 0.1575 / Math.cos(Math.PI / 10), 0.0525],
    [-0.045, 0.11, 0.167, 0.053],
  ])
  cloth(g, leather, [
    [-0.045, 0.109, 0.163, 0.053],
    [0.009, 0.106, 0.157, 0.05],
    [0.043, 0.098, 0.126, 0.026],
    [0.082, 0.088, 0.092],
  ])
  g.face(
    [
      [-0.057, 0.021, 0.181],
      [0.057, 0.021, 0.181],
      [0.048, 0.036, 0.154],
      [-0.048, 0.036, 0.154],
    ],
    blend(leather, '#ffc781', 0.23),
  )
}

export function backpack(g: Geometry, leather: string, trim: string, coat: string, gold: string) {
  const edge = blend(leather, '#201629', 0.25)
  cloth(g, leather, [
    [0.595, 0.179, 0.097, -0.273],
    [0.655, 0.226, 0.134, -0.277],
    [0.919, 0.233, 0.139, -0.271],
    [1.017, 0.181, 0.101, -0.247],
  ])
  cloth(g, trim, [
    [0.835, 0.229, 0.147, -0.285],
    [0.958, 0.237, 0.151, -0.269],
    [1.022, 0.186, 0.116, -0.255],
  ])
  g.face(
    [
      [-0.172, 0.857, -0.408],
      [0.172, 0.857, -0.408],
      [0.117, 0.798, -0.413],
      [0, 0.778, -0.437],
      [-0.117, 0.798, -0.413],
    ],
    trim,
  )
  g.box(0, 0.65, -0.401, 0.242, 0.111, 0.052, blend(coat, leather, 0.28))
  g.box(0, 0.741, -0.433, 0.222, 0.018, 0.013, edge)
  for (const s of [-1, 1]) {
    g.box(s * 0.172, 0.68, -0.361, 0.083, 0.128, 0.067, leather)
    g.box(s * 0.172, 0.775, -0.375, 0.087, 0.024, 0.058, blend(leather, gold, 0.52))
    g.face(
      [
        [s * 0.019, 0.785, -0.44],
        [s * 0.169, 0.858, -0.412],
        [s * 0.13, 0.831, -0.424],
      ],
      edge,
    )
    g.box(s * 0.104, 0.722, -0.409, 0.042, 0.238, 0.026, edge)
    g.box(s * 0.104, 0.795, -0.431, 0.056, 0.049, 0.02, gold)
    g.box(s * 0.104, 0.808, -0.443, 0.03, 0.022, 0.009, leather)
  }
  g.face(
    [
      [-0.042, 0.911, -0.426],
      [0, 0.95, -0.425],
      [0.042, 0.911, -0.426],
      [0, 0.865, -0.43],
    ],
    blend(trim, '#fff2b1', 0.53),
  )
}
