import type { Geometry } from '../geometry.js'

export type Tenure = 'mine' | 'owned' | 'available' | 'priority' | 'reserved' | 'public'

// Bake the cover into the opaque ground, keeping resource symbols in their original palette.
export function cover(base: string, state?: Tenure) {
  if (state !== 'mine' && state !== 'owned') return base
  const ink = state === 'mine' ? 0x27d8c5 : 0xb48af5
  const rgb = parseInt(base.slice(1), 16)
  return (
    '#' +
    [16, 8, 0]
      .map((shift) =>
        Math.round(((rgb >> shift) & 255) * 0.32 + ((ink >> shift) & 255) * 0.68)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

// The legend can explain a listing without assigning one to a plot.
export const atlasSymbols = {
  mine: [
    ['M5 30V3H8V30Z', '#fff2ba', '#423530'],
    ['M8 3L30 10L8 19Z', '#ff4632', '#912921'],
  ],
  owned: [
    ['M16 2L29 7Q29 24 16 30Q3 24 3 7Z', '#432872', '#fff1ff'],
    ['M12 12a4 4 0 1 1 8 0a4 4 0 1 1 -8 0M10 21Q16 11 22 21Z', '#fff', '#fff'],
  ],
  public: [
    ['M3 26L16 4L29 26Z', '#aed673', 'none'],
    ['M16 4L29 26H16Z', '#55955c', 'none'],
  ],
  listed: [
    ['M3 4H18L30 16L17 30L3 17Z', '#ffdf84', '#554523'],
    ['M8 11a3 3 0 1 1 6 0a3 3 0 1 1 -6 0', '#554523', 'none'],
  ],
} as const

export function badge(g: CanvasRenderingContext2D, state: Tenure, r: number) {
  // A primary sale is not a confirmed owner listing.
  if (state !== 'mine' && state !== 'owned') return
  const size = Math.min(0.38, 28 / r)
  g.save()
  g.translate(0.035, 0.035)
  g.scale(size / 32, size / 32)
  g.lineWidth = 2
  g.lineJoin = 'round'
  for (const [path, fill, stroke] of atlasSymbols[state]) {
    const p = new Path2D(path)
    g.fillStyle = fill
    g.strokeStyle = stroke
    g.fill(p)
    g.stroke(p)
  }
  g.restore()
}

export function locator<G extends Geometry>(g: G) {
  g.tier(0, 0, 0, 0, 0.54, 0.53, '#ffbe30', 6)
  g.tier(0, 0.54, 0, 0.53, 0.19, 0, '#ffec93', 6)
  return g
}

export function drawLocator(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  time: number,
) {
  g.save()
  g.translate(x, y)
  g.scale(size, size)
  g.beginPath()
  g.ellipse(0, 0, 17, 6, 0, 0, 2 * Math.PI)
  g.fillStyle = '#73441970'
  g.fill()
  g.strokeStyle = '#fff2a1'
  g.lineWidth = 2
  g.stroke()
  g.translate(0, 3 * Math.sin((time * Math.PI) / 1200))
  const colors = ['#ffb32f', '#ffdf65', '#fffac6', '#ffa82a', '#ffda55', '#ffbd40']
  for (let j = 0; j < 6; j++) {
    const u = (time * Math.PI) / 3000 + (j * Math.PI) / 3,
      v = u + Math.PI / 3
    if (Math.sin((u + v) / 2) < 0) continue
    for (const top of [false, true]) {
      g.beginPath()
      g.moveTo(0, top ? -48 : -6)
      for (const a of [u, v]) g.lineTo(16 * Math.cos(a), -33 + 5 * Math.sin(a))
      g.closePath()
      g.fillStyle = top ? '#fff1a1' : colors[j]!
      g.strokeStyle = '#87431395'
      g.lineWidth = 0.8
      g.fill()
      g.stroke()
    }
  }
  g.restore()
}
