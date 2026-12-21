import { hash } from '../terrain/appearance.js'
const smooth = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t)
function noise(x: number, y: number, scale: number) {
  const u = x / scale,
    v = y / scale,
    a = Math.floor(u),
    b = Math.floor(v)
  return smooth(
    smooth(hash(a, b), hash(a + 1, b), u - a),
    smooth(hash(a, b + 1), hash(a + 1, b + 1), u - a),
    v - b,
  )
}
export const fogSize = 512
export function paintFog(cloud: ImageData, ink: ImageData) {
  const size = fogSize
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const j = (y * size + x) * 4
      const ridge = noise(x, y, 58) + noise(x, y, 19) * 0.24
      const n =
        ridge * 0.45 +
        noise(x, y, 28) * 0.18 +
        noise(x, y, 9) * 0.12 +
        noise(x, y, 4) * 0.09 +
        hash(x, y) * 0.06
      const a = n * n
      cloud.data.set([5 + 76 * a, 16 + 132 * a, 33 + 150 * a, 255], j)
      const d = Math.max(Math.abs(x - 256), Math.abs(y - 256))
      const fade = Math.max(0, Math.min(1, (196 - d + 124 * (n - 0.5)) / 60))
      const grid = x % 20 === 0 || y % 20 === 0
      const line = (ridge * 15) % 1 < 0.085
      ink.data.set(
        [
          grid ? 103 : 15,
          grid ? 209 : 84,
          grid ? 226 : 103,
          Math.round(fade * (grid ? 50 : line ? 190 : 125)),
        ],
        j,
      )
    }
}
