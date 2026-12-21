import { terrain, hash, type TerrainPlot } from '../terrain/appearance.js'
export function drawTile(
  g: CanvasRenderingContext2D,
  p: TerrainPlot,
  a: number,
  b: number,
  r: number,
  owned: boolean,
) {
  g.fillStyle = terrain(p)
  g.fillRect(a, b, r - 0.7, r - 0.7)
  g.fillStyle = '#ffffff20'
  g.fillRect(a, b, r, 2)
  if (r < 17) return
  g.save()
  g.translate(a, b)
  g.scale(r, r)
  const triangle = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(x - w, y)
    g.lineTo(x, y - h)
    g.lineTo(x + w, y)
    g.fill()
  }
  if (p.prepared) {
    g.fillStyle = '#ffd789'
    for (let j = 0; j < 5; j++) g.fillRect(0.14, 0.16 + 0.14 * j, 0.72, 0.05)
  } else if (p.elevation <= 0) {
    g.fillStyle = '#bbf9ff9c'
    for (let j = 0; j < 5; j++) g.fillRect(0.08 + 0.6 * hash(p.id, j), 0.14 + 0.16 * j, 0.2, 0.028)
  } else if (p.elevation >= 3) {
    triangle(0.38, 0.75, 0.28, 0.45, '#617a86')
    triangle(0.62, 0.78, 0.32, 0.6, '#446780')
    g.fillStyle = '#80a1af'
    g.beginPath()
    g.moveTo(0.3, 0.78)
    g.lineTo(0.62, 0.18)
    g.lineTo(0.58, 0.78)
    g.fill()
    triangle(0.62, 0.39, 0.11, 0.21, '#f4ffff')
  } else {
    for (let i = 0; i < Math.min(6, Math.ceil(p.wood / 4)); i++) {
      const x = 0.2 + 0.6 * hash(p.x + i, p.z),
        z = 0.4 + 0.44 * hash(p.z - i, p.x)
      g.fillStyle = '#133f425c'
      g.beginPath()
      g.ellipse(x + 0.04, z, 0.14, 0.053, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#765333'
      g.fillRect(x - 0.018, z - 0.07, 0.036, 0.1)
      triangle(x, z, 0.13, 0.32, '#175e50')
      triangle(x, z - 0.1, 0.105, 0.24, '#2f8860')
      triangle(x, z - 0.175, 0.073, 0.18, '#63b569')
    }
  }
  if (owned) {
    g.fillStyle = '#ffe6b3'
    g.fillRect(0.06, 0.06, 0.11, 0.11)
  }
  g.restore()
}
