import { canopy } from './canopy.js'
import type { AtlasStyle } from './atlas.js'
import { cover, badge, type Tenure } from './markers.js'
import { waterPaint, waterSymbol } from '../terrain/water.js'
import { mountainPaint, mountainSymbol } from '../terrain/mountains.js'
import { treeAt, drawTreeSymbol } from '../resources/treeModel.js'
import { builtInTree, treePalette, type TreeAppearance } from '../resources/trees.js'
import {
  groundPaint,
  rockAt,
  type Landscape,
  terrain,
  hash,
  type TerrainPlot,
} from '../terrain/appearance.js'
export function drawTile(
  g: CanvasRenderingContext2D,
  p: TerrainPlot,
  a: number,
  b: number,
  r: number,
  owned: boolean | Tenure,
  style: TreeAppearance = builtInTree,
  land?: Landscape,
) {
  const waterStyle = waterPaint(land, p)
  const slope = mountainPaint(land, p)
  const base =
    (r < 17 ? waterStyle?.summary : waterStyle?.base) ??
    slope?.colors[0] ??
    groundPaint(land, p)?.colors[0] ??
    terrain(p)
  g.fillStyle = cover(base, typeof owned === 'string' ? owned : undefined)
  g.fillRect(a, b, r - 0.7, r - 0.7)
  g.fillStyle = '#ffffff20'
  g.fillRect(a, b, r, 2)
  if (r < 17) return
  g.save()
  g.translate(a, b)
  g.scale(r, r)
  drawSymbols(g, p, r, owned, style, land, waterStyle, slope)
  g.restore()
}

export function drawSymbols(
  g: CanvasRenderingContext2D,
  p: TerrainPlot,
  r: number,
  owned: boolean | Tenure,
  style: TreeAppearance,
  land: Landscape | undefined,
  waterStyle: ReturnType<typeof waterPaint>,
  slope: ReturnType<typeof mountainPaint>,
  mode?: AtlasStyle,
  height = (_x: number, z: number) => z,
) {
  const triangle = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(x - w, y)
    g.lineTo(x, y - h)
    g.lineTo(x + w, y)
    g.fill()
  }
  if (p.prepared) {
    g.fillStyle = '#654539'
    for (let j = 0; j < 5; j++) g.fillRect(0.14, 0.211 + 0.14 * j, 0.72, 0.041)
    g.fillStyle = '#ffd789'
    for (let j = 0; j < 5; j++) g.fillRect(0.14, 0.16 + 0.14 * j, 0.72, 0.05)
  } else if (waterStyle) {
    waterSymbol(g, waterStyle)
  } else if (p.elevation <= 0) {
    g.fillStyle = '#bbf9ff9c'
    for (let j = 0; j < 5; j++) g.fillRect(0.08 + 0.6 * hash(p.id, j), 0.14 + 0.16 * j, 0.2, 0.028)
  } else if (slope) {
    mountainSymbol(g, slope)
  } else if (!mode && p.elevation >= 3) {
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
    const selected = p.wood > 0 ? treeAt(style, p) : undefined
    const [trunk, , low, mid, , tip] = treePalette(style, 'map')
    const count = mode ? Math.min(7, Math.ceil(p.wood * 0.6)) : Math.min(6, Math.ceil(p.wood / 4))
    for (let i = 0; i < count; i++) {
      const seed = hash(p.x, p.z + i) * 10000
      const slot = (i * 3 + Math.floor(hash(p.x, p.z) * 7)) % 7
      const x = mode
        ? 0.19 + (slot % 3) * 0.275 + hash(seed, 7) * 0.065
        : 0.2 + 0.6 * hash(p.x + i, p.z)
      const z = height(
        x,
        mode
          ? 0.395 + Math.floor(slot / 3) * 0.215 + hash(seed, 3) * 0.064
          : 0.4 + 0.44 * hash(p.z - i, p.x),
      )
      g.fillStyle = '#133f425c'
      g.beginPath()
      g.ellipse(x + 0.04, z, 0.14, 0.053, 0, 0, Math.PI * 2)
      g.fill()
      if (selected) {
        drawTreeSymbol(g, selected.model, x, z)
        continue
      }
      if (mode) {
        canopy(g, mode, x, z, seed, low, mid, tip, z - height(x, 0))
        continue
      }
      g.fillStyle = trunk
      g.fillRect(x - 0.018, z - 0.07, 0.036, 0.1)
      triangle(x, z, 0.13, 0.32, low)
      triangle(x, z - 0.1, 0.105, 0.24, mid)
      triangle(x, z - 0.175, 0.073, 0.18, tip)
      g.fillStyle = '#16334649'
      g.beginPath()
      g.moveTo(x, z - 0.355)
      g.lineTo(x + 0.073, z - 0.175)
      g.lineTo(x + 0.053, z - 0.175)
      g.lineTo(x + 0.13, z)
      g.lineTo(x + 0.015, z)
      g.fill()
    }
    g.save()
    g.translate(0, height(0.74, 0.82) - 0.82)
    if (mode) {
      g.translate(0.74, 0.82)
      g.scale(0.64, 0.64)
      g.translate(-0.74, -0.82)
    }
    const rock = p.ore > 0 && rockAt(land, p)
    if (mode && p.ore > 0 && !rock) {
      g.beginPath()
      g.moveTo(0.54, 0.81)
      g.lineTo(0.6, 0.65)
      g.lineTo(0.77, 0.59)
      g.lineTo(0.92, 0.73)
      g.lineTo(0.86, 0.86)
      g.lineTo(0.67, 0.88)
      g.closePath()
      g.fillStyle = '#375468'
      g.fill()
      g.lineWidth = 0.027
      g.strokeStyle = '#e6efd4'
      g.stroke()
      triangle(0.69, 0.79, 0.077, 0.145, '#26c4d4')
      triangle(0.77, 0.715, 0.047, 0.1, '#aefbeb')
    } else if (p.ore > 0 && !rock) {
      // Same silhouette and mineral colors as the built-in distant outcrop.
      triangle(0.73, 0.853, 0.198, 0.166, '#42506a')
      triangle(0.677, 0.827, 0.107, 0.132, '#98a4ad')
      triangle(0.752, 0.78, 0.096, 0.294, '#26c4d4')
      triangle(0.752, 0.615, 0.048, 0.129, '#bdffff')
    }
    if (rock) {
      const w = (0.24 * rock.width) / 1000
      g.fillStyle = rock.colors[0]
      g.beginPath()
      g.ellipse(0.74, 0.79, w / 2, 0.09, 0, 0, Math.PI * 2)
      g.fill()
      triangle(0.74, 0.79, w, 0.16, rock.colors[1])
      if (rock.crystal) {
        triangle(0.73, 0.77, 0.14, (0.24 * rock.crystal) / 1000, rock.colors[2])
        triangle(
          0.73,
          0.77 - (0.12 * rock.crystal) / 1000,
          0.07,
          (0.12 * rock.crystal) / 1000,
          rock.colors[3],
        )
      }
    }
    g.restore()
  }
  if (mode) return
  if (typeof owned === 'string') {
    if (owned === 'mine' || owned === 'owned') {
      g.lineWidth = 1.5 / r
      g.strokeStyle = owned === 'mine' ? '#75ffeb' : '#e8d6ff'
      g.strokeRect(1 / r, 1 / r, 1 - 2 / r, 1 - 2 / r)
    }
    if (r >= 30) badge(g, owned, r)
  } else if (owned) {
    g.fillStyle = '#ffe6b3'
    g.fillRect(0.06, 0.06, 0.11, 0.11)
  }
}
