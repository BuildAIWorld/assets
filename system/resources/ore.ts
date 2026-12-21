import type { Rock } from '@myaiworld/assets/schemas/landscape.mjs'
import type { Geometry } from '../geometry.js'
export function drawOre(
  g: Pick<Geometry, 'tier'>,
  x: number,
  y: number,
  z: number,
  size: number,
  r: () => number,
  rock?: Rock,
) {
  for (let i = 0; i < 5; i++) {
    const a = x + (r() - 0.5) * 0.85,
      b = z + (r() - 0.5) * 0.85,
      w = size * (0.33 + r() * 0.47)
    const width = w * ((rock?.width ?? 1000) / 1000),
      height = w * ((rock?.height ?? 1000) / 1000)
    g.tier(
      a,
      y,
      b,
      width,
      height * 0.49,
      width * 0.83,
      rock?.colors[0] ?? '#42506a',
      rock?.facets ?? 6,
    )
    g.tier(
      a,
      y + height * 0.49,
      b,
      width * 0.83,
      height * 0.22,
      width * 0.5,
      rock?.colors[1] ?? '#98a4ad',
      rock?.facets ?? 6,
    )
  }
  if (rock?.crystal === 0) return
  for (let i = 0; i < 3; i++) {
    const a = x + (i - 1) * 0.23,
      b = z + 0.12 - r() * 0.23,
      h = 0.36 + r() * 0.5
    const rise = h * ((rock?.crystal ?? 1000) / 1000)
    const foot = rock ? y + 0.12 : y + 0.3
    g.tier(a, foot, b, 0.18, rise, 0.22, rock?.colors[2] ?? '#26c4d4', 5)
    g.tier(a, foot + rise, b, 0.22, 0.2, 0, rock?.colors[3] ?? '#bdffff', 5)
  }
}

export function smallRock(
  g: Pick<Geometry, 'tier'>,
  rock: Rock,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  const w = (size * rock.width) / 1000,
    h = (size * rock.height) / 1000
  g.tier(x, y, z, w, h * 0.48, w * 0.82, rock.colors[0], rock.facets)
  g.tier(x, y + h * 0.48, z, w * 0.82, h * 0.22, w * 0.45, rock.colors[1], rock.facets)
  if (rock.crystal) {
    const rise = ((size * rock.crystal) / 1000) * 0.62
    g.tier(x, y + h * 0.58, z, w * 0.3, rise, w * 0.37, rock.colors[2], 5)
    g.tier(x, y + h * 0.58 + rise, z, w * 0.37, size * 0.24, 0, rock.colors[3], 5)
  }
}
