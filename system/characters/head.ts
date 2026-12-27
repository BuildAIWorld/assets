import type { Geometry } from '../geometry.js'
import { blend } from '../materials/surfaces.js'

type Point = [number, number, number]
type Band = [number, number, number, number, number]
const tau = 2 * Math.PI

// The face, hair and existing headwear share the same local dimensions.
export function headGeometry(g: Geometry): Geometry {
  const k = 1.16
  return {
    box: (x, y, z, w, h, d, c) => g.box(x * k, y * k, z * k, w * k, h * k, d * k, c),
    tier: (x, y, z, w, h, t, c, n, a) => g.tier(x * k, y * k, z * k, w * k, h * k, t * k, c, n, a),
    face: (p, c, l) =>
      g.face(
        p.map(([x, y, z]) => [x * k, y * k, z * k]),
        c,
        l,
      ),
  }
}

export function drawHead(
  g: Geometry,
  style: string,
  skin: string,
  hair: string,
  trim: string,
  long: boolean,
) {
  const ink = '#33202c',
    cream = '#fff5df',
    gold = '#ffcb66'
  const hood = style === 'hood' || style === 'veil'
  const lenses = ['scholar', 'pilot', 'smith', 'goggles'].includes(style)
  const bare = ['fox', 'braid', 'pony', 'buns', 'smith', 'comms', 'scholar', 'diadem'].includes(
    style,
  )
  const blush = blend(skin, '#ff7267', 0.49)
  const shine = blend(hair, cream, 0.18)
  const shade = blend(hair, ink, 0.29)
  // Join closed rings. The broad middle of the face stays flat behind both eyes.
  function loft(rings: Point[][], color: string, contrast = 0.11, streaks?: string[]) {
    g.face(rings[0]!, color, 0.84)
    for (let j = 1; j < rings.length; j++) {
      const lo = rings[j - 1]!,
        hi = rings[j]!
      for (let i = 0; i < lo.length; i++) {
        const next = (i + 1) % lo.length
        const light =
          0.99 +
          contrast *
            (Math.cos((tau * (i + 0.5)) / lo.length + 0.55) - 1 + (0.92 * j) / (rings.length - 1))
        // Break the sheen into locks. Shade the brow under a brim without
        // changing the flat cheek plane used by glasses or facial marks.
        let tone = streaks?.[i] ?? color
        if (streaks && j === 3 && i % 4 !== 0)
          tone = blend(tone, cream, i % 4 === 1 ? 0.092 : 0.045)
        if (color === skin && j === 5 && !bare) tone = blend(color, shade, 0.16)
        if (color === skin && j === 1) tone = blend(color, blush, 0.24)
        g.face([lo[i]!, hi[i]!, hi[next]!, lo[next]!], tone, light)
      }
    }
    g.face(rings[rings.length - 1]!, color, 1.04)
  }
  function tuft(rings: Band[], color: string, n = 8) {
    loft(
      rings.map(([x, y, z, w, d]) =>
        Array.from({ length: n }, (_, i): Point => {
          const a = (tau * i) / n
          return [x + w * Math.sin(a), y, z + d * Math.cos(a)]
        }),
      ),
      color,
      0.145,
    )
  }
  function contour(y: number, r: number, front: number): Point[] {
    const half: Point[] = [
      [0.19 * r, y, front],
      [0.253 * r, y, front - 0.042],
      [0.307 * r, y, 0.135 * r],
      [0.32 * r, y, 0],
      [0.29 * r, y, -0.154 * r],
      [0.17 * r, y, -0.24 * r],
    ]
    return [
      ...half,
      ...half
        .slice()
        .reverse()
        .map(([x, y, z]): Point => [-x, y, z]),
    ]
  }
  loft(
    [
      contour(0.001, 0.58, 0.182),
      contour(0.03, 0.82, 0.255),
      contour(0.078, 0.965, 0.309),
      contour(0.16, 1, 0.309),
      contour(0.29, 0.991, 0.309),
      contour(0.41, 0.94, 0.26),
      contour(0.46, 0.81, 0.195),
    ],
    skin,
    0.077,
  )
  // One continuous shell covers the nape, temples and crown, even under hats.
  // A higher front edge leaves room for the fringe and eyebrows.
  const n = 36
  const cap: Point[][] = Array.from({ length: 7 }, () => [])
  const colors: string[] = []
  for (let i = 0; i < n; i++) {
    const angle = (tau * i) / n
    const notch = Math.min(i, n - i)
    const lobe = Math.cos(9 * angle)
    const lip =
      [0.347, 0.35, 0.344, 0.324, 0.299, 0.253, 0.18, 0.132][notch] ??
      (long ? 0.017 : 0.076) + 0.019 * lobe + 0.011 * Math.sin(5 * angle)
    const rear = Math.min(1, Math.max(0, (notch - 4) / 5))
    const edge = 0.351 - rear * (0.016 + 0.019 * lobe)
    // Sweep each ridge around the back into the same crown. Keep the
    // underside inside the head so a turning silhouette has no loose cards.
    const row = (j: number, y: number, r: number, twist = 0) => {
      const a = angle + twist * rear
      cap[j]!.push([Math.sin(a) * r, y, Math.cos(a) * r * 0.986 - 0.012])
    }
    row(0, lip + 0.021, edge - 0.087)
    row(1, lip, edge)
    row(2, lip + (0.384 - lip) * 0.34, 0.356 + rear * (0.015 - 0.019 * lobe), 0.068)
    row(3, 0.384, (hood ? 0.354 : 0.37) - rear * 0.006 * lobe, 0.107)
    row(4, bare ? 0.512 : 0.453, bare ? 0.353 : 0.303, 0.127)
    row(5, bare ? 0.592 : 0.49, bare ? 0.275 : 0.22, 0.15)
    row(6, bare ? 0.631 : 0.506, 0.137, 0.18)
    colors.push(blend(hair, cream, rear * [0, 0.029, 0.079, 0.019][i % 4]!))
  }
  loft(cap, hair, 0.119, colors)
  if (style === 'pony') {
    tuft(
      [
        [0.03, -0.057, -0.453, 0.066, 0.057],
        [0.052, 0.062, -0.473, 0.136, 0.106],
        [0.025, 0.29, -0.415, 0.13, 0.099],
        [0, 0.427, -0.372, 0.076, 0.073],
      ],
      hair,
    )
    g.tier(0, 0.377, -0.385, 0.218, 0.078, 0.247, trim, 8, 0.85)
    tuft(
      [
        [0, 0.442, -0.373, 0.103, 0.079],
        [0, 0.534, -0.347, 0.139, 0.122],
        [0, 0.586, -0.306, 0.081, 0.077],
      ],
      hair,
    )
  }

  // Low, rounded ends overlap the shell. Alternate a swept part, a split
  // fringe and a short round cut without using detached triangles.
  const part = ['ranger', 'scholar', 'pony', 'straw', 'fox', 'plume', 'beret', 'comms'].includes(
    style,
  )
  const split = ['braid', 'buns', 'diadem', 'mage', 'veil', 'captain', 'pilot'].includes(style)
  const bangs: [number, number, number][] = part
    ? [
        [-0.205, 0.298, 0.093],
        [-0.099, 0.31, 0.115],
        [0.03, 0.351, 0.094],
        [0.181, 0.283, 0.107],
      ]
    : split
      ? [
          [-0.2, 0.288, 0.095],
          [-0.106, 0.334, 0.115],
          [0.106, 0.334, 0.115],
          [0.2, 0.288, 0.095],
        ]
      : [
          [-0.216, 0.277, 0.077],
          [-0.119, 0.321, 0.097],
          [0.006, 0.314, 0.092],
          [0.126, 0.327, 0.09],
          [0.219, 0.274, 0.074],
        ]
  if (style !== 'visor')
    for (const [i, [x, y, w]] of bangs.entries()) {
      const shift = part && x < 0.15 ? 0.082 : -x * 0.26
      const z = 0.315 - 0.98 * x * x
      tuft(
        [
          [x, y, z, w * 0.32, 0.027],
          [x + shift * 0.3, y + 0.034, z + 0.009, w * 0.79, 0.059],
          [x + shift, 0.424, z - 0.011, w, 0.073],
          [x + shift * 1.2, bare ? 0.557 : 0.472, z - 0.085, w * 0.83, 0.05],
        ],
        i % 3 === 0 ? blend(hair, cream, 0.054) : hair,
      )
    }

  // Facial marks lie just above the cheek plane. Use filled shapes so
  // pupils and highlights still read at atlas scale.
  function oval(x: number, y: number, z: number, w: number, h: number, c: string, tilt = 0) {
    g.face(
      Array.from({ length: 12 }, (_, i): Point => {
        const a = (tau * i) / 12,
          dx = w * Math.cos(a)
        return [x + dx, y + h * Math.sin(a), z + tilt * dx]
      }),
      c,
    )
  }
  for (const s of [-1, 1]) {
    const x = s * 0.123
    if (!hood) {
      tuft(
        [
          [s * 0.31, 0.102, 0.058, 0.027, 0.025],
          [s * 0.317, 0.139, 0.058, 0.053, 0.045],
          [s * 0.316, 0.2, 0.054, 0.047, 0.046],
          [s * 0.31, 0.224, 0.057, 0.022, 0.026],
        ],
        skin,
      )
      oval(s * 0.333, 0.157, 0.098, 0.018, 0.029, blush, -s * 0.31)
      if (long || style === 'scholar') g.tier(s * 0.342, 0.078, 0.097, 0.046, 0.05, 0.033, gold, 7)
    }
    const temple = long ? 0.058 : 0.131
    tuft(
      [
        [s * 0.277, temple, 0.174, 0.03, 0.027],
        [s * 0.291, temple + 0.044, 0.176, 0.047, 0.064],
        [s * 0.294, 0.321, 0.165, 0.066, 0.109],
        [s * 0.259, 0.437, 0.139, 0.079, 0.128],
      ],
      shade,
    )
    if (long && !hood && style !== 'braid') {
      tuft(
        [
          [s * 0.307, -0.14, -0.105, 0.046, 0.057],
          [s * 0.339, -0.081, -0.1, 0.067, 0.11],
          [s * 0.309, 0.141, -0.098, 0.076, 0.117],
          [s * 0.271, 0.367, -0.07, 0.09, 0.147],
        ],
        hair,
      )
    }
    if (style === 'braid')
      for (let j = 0; j < 5; j++) {
        const bx = s * (0.295 + 0.016 * Math.sin(j * 3.8)),
          by = 0.034 - j * 0.085
        tuft(
          [
            [bx, by, 0.104, 0.033, 0.037],
            [bx, by + 0.052, 0.111, 0.067, 0.07],
            [bx, by + 0.113, 0.105, 0.056, 0.061],
          ],
          j === 4 ? trim : j % 2 ? shine : hair,
          6,
        )
      }
    if (style === 'buns')
      tuft(
        [
          [s * 0.316, 0.409, -0.053, 0.063, 0.069],
          [s * 0.339, 0.482, -0.075, 0.135, 0.128],
          [s * 0.339, 0.589, -0.075, 0.121, 0.117],
          [s * 0.32, 0.656, -0.075, 0.062, 0.069],
        ],
        hair,
      )
    if (style === 'fox') {
      tuft(
        [
          [s * 0.212, 0.5, 0, 0.113, 0.086],
          [s * 0.242, 0.618, 0, 0.082, 0.055],
          [s * 0.281, 0.74, -0.015, 0.014, 0.014],
        ],
        hair,
        6,
      )
      g.face(
        [
          [s * 0.19, 0.574, 0.084],
          [s * 0.274, 0.683, 0.035],
          [s * 0.294, 0.561, 0.074],
        ],
        '#ffc099',
      )
    }
    if (style === 'ears' || style === 'comms') {
      g.tier(s * 0.35, 0.108, 0, 0.132, 0.191, 0.127, trim, 8, 1.54)
      if (style === 'comms') g.box(s * 0.371, 0.276, 0, 0.036, 0.216, 0.057, ink)
    }
    if (style === 'visor') continue
    if (lenses) {
      g.box(x, 0.128, 0.31, 0.211, 0.165, 0.021, gold)
      g.box(x, 0.138, 0.323, 0.188, 0.143, 0.01, blend(skin, '#bde9eb', 0.38))
      g.face(
        [
          [x + s * 0.044, 0.273, 0.33],
          [x + s * 0.072, 0.273, 0.33],
          [x + s * 0.091, 0.239, 0.33],
          [x + s * 0.076, 0.229, 0.33],
        ],
        '#fff9d6',
      )
      g.box(s * 0.022, 0.208, 0.318, 0.052, 0.022, 0.022, gold)
      g.face(
        [
          [s * 0.22, 0.248, 0.32],
          [s * 0.333, 0.241, 0.07],
          [s * 0.335, 0.223, 0.068],
          [s * 0.22, 0.229, 0.32],
        ],
        gold,
      )
    }
    const z = lenses ? 0.335 : 0.311
    oval(x, 0.198, z, 0.053, 0.069, ink)
    oval(x, 0.178, z + 0.001, 0.043, 0.044, blend(ink, hair, 0.34))
    oval(x, 0.164, z + 0.002, 0.033, 0.024, blend(ink, trim, 0.58))
    oval(x - 0.016, 0.226, z + 0.003, 0.018, 0.02, '#fffdf5')
    oval(x + 0.016, 0.174, z + 0.004, 0.008, 0.009, cream)
    const brow = blend(hair, ink, 0.52)
    g.face(
      [
        [x - 0.049 * s, 0.288, z],
        [x - 0.022 * s, 0.303, z],
        [x + 0.018 * s, 0.305, z],
        [x + 0.046 * s, 0.292, z],
        [x + 0.012 * s, 0.294, z],
        [x - 0.021 * s, 0.292, z],
      ],
      brow,
    )
    g.face(
      [
        [s * 0.066, 0.223, z + 0.001],
        [s * 0.149, 0.261, z + 0.001],
        [s * 0.193, 0.253, z + 0.001],
        [s * 0.159, 0.247, z + 0.001],
      ],
      ink,
    )
    oval(0.156 * s, 0.113, 0.311, 0.035, 0.016, blush)
    oval(0.151 * s, 0.117, 0.312, 0.014, 0.004, blend(blush, cream, 0.43))
  }
  for (const s of [-1, 1]) {
    g.face(
      [
        [0, 0.092, 0.312],
        [0.025 * s, 0.097, 0.312],
        [0.046 * s, 0.112, 0.312],
        [0.044 * s, 0.096, 0.312],
        [0.025 * s, 0.081, 0.312],
        [0, 0.077, 0.312],
      ],
      '#743841',
    )
    g.face(
      [
        [0, 0.092, 0.313],
        [0.025 * s, 0.093, 0.313],
        [0.018 * s, 0.087, 0.313],
        [0, 0.084, 0.313],
      ],
      '#f69883',
    )
  }
}
