import { blend } from '../materials/surfaces.js'
import { hash } from '../terrain/appearance.js'
import type { AtlasStyle } from './atlas.js'

// Coordinates relative to the tree foot, in crown radii.
export function canopy(
  g: CanvasRenderingContext2D,
  mode: AtlasStyle,
  x: number,
  z: number,
  seed: number,
  low: string,
  mid: string,
  tip: string,
  clearance: number,
) {
  const pen = mode === 'ink'
  const yellow = hash(seed, 16) > 0.65
  const leaf = yellow ? blend(mid, '#cf9f39', 0.84) : blend(mid, '#2d702e', 0.49)
  const shade = yellow ? '#805a2e' : low
  const sun = yellow ? '#f6d967' : blend(tip, '#b5d761', 0.37)
  const radius = Math.min(
    clearance / (mode === 'natural' || mode === 'contour' ? 2.15 : 2.82),
    (mode === 'contour' ? 0.085 : 0.102) + hash(seed, 12) * 0.046,
  )
  g.save()
  g.translate(x, z)
  g.scale(radius, radius)
  function oval(x: number, y: number, w: number, h: number, fill: string, outline = false) {
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    g.fillStyle = fill
    g.fill()
    if (outline) {
      g.lineWidth = 0.14
      g.strokeStyle = pen ? '#534933' : '#f9ffdd99'
      g.stroke()
    }
  }
  if (mode === 'natural') {
    oval(0.12, -0.47, 1, 0.88, shade)
    for (let n = 0; n < 7; n++) {
      const a = n * 2.4
      const length = 0.73 - 0.065 * n
      const side = Math.sin(a) + Math.cos(a)
      oval(
        Math.cos(a) * length - 0.06,
        Math.sin(a) * length - 0.68,
        0.54,
        0.5,
        side < 0 ? blend(leaf, sun, -side * 0.56) : blend(leaf, shade, side * 0.48),
      )
    }
    oval(-0.33, -1.02, 0.4, 0.28, sun)
  } else if (mode === 'contour') {
    oval(0, -0.62, 0.77, 0.77, shade, true)
    oval(-0.1, -0.76, 0.58, 0.52, leaf)
    oval(-0.26, -0.93, 0.26, 0.24, sun)
  } else {
    g.fillStyle = '#58462d'
    g.fillRect(-0.11, -1.15, 0.22, 1.21)
    if (hash(seed, 21) < 0.44) {
      for (let i = 0; i < 3; i++) {
        const y = -0.43 - 0.54 * i,
          w = 1 - i * 0.16
        g.beginPath()
        g.moveTo(-w, y)
        g.lineTo(0, y - 1.25)
        g.lineTo(w, y)
        g.lineTo(0, y + 0.17)
        g.closePath()
        g.fillStyle = i === 0 ? shade : leaf
        g.fill()
        if (pen) {
          g.lineWidth = 0.115
          g.strokeStyle = '#504e30'
          g.stroke()
        }
        g.beginPath()
        g.moveTo(-w * 0.88, y)
        g.lineTo(0, y - 1.16)
        g.lineTo(-0.18, y)
        g.fillStyle = sun
        g.fill()
      }
    } else if (pen) {
      oval(0, -1.71, 0.82, 0.81, leaf, true)
      oval(-0.53, -1.18, 0.63, 0.64, leaf, true)
      oval(0.53, -1.16, 0.67, 0.69, leaf, true)
      oval(0, -1.36, 0.78, 0.71, leaf)
      oval(-0.3, -1.93, 0.41, 0.32, sun)
      for (let i = 0; i < 3; i++) {
        const x = 0.08 + i * 0.22
        g.beginPath()
        g.moveTo(x, -0.84)
        g.lineTo(x + 0.19, -1.15)
        g.lineWidth = 0.093
        g.strokeStyle = '#463c248c'
        g.stroke()
      }
    } else {
      g.beginPath()
      g.moveTo(-1, -1.15)
      g.lineTo(-0.8, -2.04)
      g.lineTo(0.04, -2.63)
      g.lineTo(0.92, -1.94)
      g.lineTo(1, -1.06)
      g.lineTo(0.13, -0.4)
      g.lineTo(-0.72, -0.64)
      g.closePath()
      g.fillStyle = leaf
      g.fill()
      g.beginPath()
      g.moveTo(-1, -1.15)
      g.lineTo(-0.8, -2.04)
      g.lineTo(0.04, -2.63)
      g.lineTo(0.92, -1.94)
      g.lineTo(-0.14, -1.48)
      g.fillStyle = sun
      g.fill()
      g.beginPath()
      g.moveTo(-0.14, -1.48)
      g.lineTo(0.92, -1.94)
      g.lineTo(1, -1.06)
      g.lineTo(0.13, -0.4)
      g.fillStyle = shade
      g.fill()
    }
  }
  g.restore()
}
