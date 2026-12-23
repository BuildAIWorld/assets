// Times are visual phases only. No plot or chain data enters these effects.
export function sandPhase(ms: number) {
  const phase = (ms % 3600) / 3600
  const turn = Math.max(0, (phase - 0.78) / 0.22)
  return {
    remaining: Math.sqrt(Math.max(0, 1 - phase / 0.78)),
    angle: Math.PI * turn * turn * (3 - 2 * turn),
  }
}

export function drawHourglass(g: CanvasRenderingContext2D, ms: number) {
  const { remaining, angle } = sandPhase(ms)
  g.save()
  g.clearRect(0, 0, 96, 96)
  g.translate(48, 48)
  g.rotate(angle)
  g.lineCap = 'round'
  const glass = new Path2D('M-22 -34 Q-22 -12 -3 0 Q-22 12 -22 34 H22 Q22 12 3 0 Q22 -12 22 -34 Z')
  g.fillStyle = '#245269'
  g.fill(glass)
  g.save()
  g.clip(glass)
  g.fillStyle = '#ffd26a'
  g.fillRect(-24, -31 * remaining, 48, 31 * remaining)
  g.fillRect(-24, 31 * remaining, 48, 34)
  if (remaining > 0) {
    g.fillRect(-1, -2, 2, 36)
    for (let j = 0; j < 6; j++) g.fillRect(-3 + (j % 3) * 2, (ms * 0.06 + j * 7) % 32, 2, 3)
  }
  g.restore()
  g.strokeStyle = '#b7f8ff'
  g.lineWidth = 4
  g.stroke(glass)
  g.strokeStyle = '#ffda83'
  g.lineWidth = 7
  for (const y of [-36, 36]) {
    g.beginPath()
    g.moveTo(-26, y)
    g.lineTo(26, y)
    g.stroke()
  }
  g.restore()
}

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      s = i % 2 ? r * 0.18 : r
    g.lineTo(x + Math.cos(a) * s * 0.78, y + Math.sin(a) * s)
  }
  g.closePath()
  g.fill()
}
function glow(g: CanvasRenderingContext2D, r: number, color: string) {
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color + '00')
  g.fillStyle = gradient
  g.fillRect(-r, -r, 2 * r, 2 * r)
}
const tau = Math.PI * 2
export function drawSurvey(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  ms: number,
) {
  g.save()
  g.translate(x, y)
  if (size < 24) {
    const r = Math.max(6, size - 2)
    g.fillStyle = '#103974'
    g.fillRect(-r / 2, -r / 2, r, r)
    g.strokeStyle = '#7eeaff'
    g.lineWidth = 1
    g.strokeRect(-r / 2, -r / 2, r, r)
    star(g, 0, 0, r * 0.46, '#fff')
    g.restore()
    return
  }
  const t = (ms % 3600) / 3600,
    pulse = Math.pow((1 + Math.cos(t * tau)) / 2, 7)
  g.scale(size / 100, size / 100)
  g.fillStyle = '#081434'
  g.fillRect(-50, -50, 100, 100)
  g.beginPath()
  g.rect(-49, -49, 98, 98)
  g.clip()
  g.globalCompositeOperation = 'lighter'
  glow(g, 68, '#184899')
  glow(g, 20 + pulse * 34, '#25acfb')
  g.strokeStyle = '#4ecbff68'
  g.lineWidth = 1.2
  for (let j = 0; j < 3; j++) {
    g.beginPath()
    for (let k = 0; k <= 32; k++) {
      const d = k / 32,
        a = t * tau + (j * tau) / 3 + d * 2.8,
        r = 5 + d * 42
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.stroke()
  }
  for (let j = 0; j < (size < 48 ? 32 : 76); j++) {
    const u = (j * 0.618 + t * (1 + (j % 2))) % 1,
      a = t * tau + ((j % 3) * tau) / 3 + (1 - u) * 3.9 + Math.sin(j * 7) * 0.32,
      r = (1 - u) * 64
    const px = Math.cos(a) * r,
      py = Math.sin(a) * r
    const s = (0.5 + 0.5 * Math.sin(j + tau * 2 * t)) * (j % 6 === 0 ? 5 : 2) + 0.45
    if (s > 3) {
      g.save()
      g.translate(px, py)
      glow(g, s * 1.9, '#2986cc')
      g.restore()
    }
    star(g, px, py, s, j % 5 ? '#a5ffff' : '#ffe7ae')
  }
  star(g, 0, 0, 14 + 22 * pulse, '#cfffff')
  g.globalCompositeOperation = 'source-over'
  g.strokeStyle = '#79e6ff'
  g.lineWidth = 3
  g.strokeRect(-48, -48, 96, 96)
  g.restore()
}

export function drawSurveyBurst(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  t: number,
) {
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  g.globalAlpha = 1 - t
  glow(g, 28 + 35 * t, '#fff8c7')
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + t * 0.3,
      r = (1 - (1 - t) ** 3) * (33 + (i % 7) * 6)
    star(g, Math.cos(a) * r, Math.sin(a) * r, 2 + (i % 5), i % 2 ? '#fff8bd' : '#b2ffff')
  }
  g.restore()
}
