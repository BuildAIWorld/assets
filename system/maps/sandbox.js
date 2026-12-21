// Standalone Canvas experiment. Simulation and visibility stay with the caller.
export function paintSky(fog, charts, { N, X, Y, noise, hash }) {
  const clouds = fog.createImageData(N, N)
  const ink = charts.createImageData(N, N)
  for (let i = 0; i < N * N; i++) {
    const x = X(i),
      y = Y(i),
      d = Math.max(Math.abs(x), Math.abs(y))
    const n =
      noise(x, y, 81) * 0.36 +
      noise(x, y, 32) * 0.26 +
      noise(x, y, 13) * 0.18 +
      noise(x, y, 5) * 0.12 +
      hash(x, y) * 0.08
    const r = Math.min(1, Math.max(0, (160 - d + 110 * (n - 0.5)) / 47))
    const a = n * n * (1.1 - r * 0.75),
      j = i * 4
    // Feather cartography into the same noise field as the cloud bank.
    if (d < 159) {
      const fade = Math.min(1, Math.max(0, (143 + 100 * (n - 0.5) - d) / 42))
      const line = x % 16 === 0 || y % 16 === 0
      const contour = ((noise(x, y, 45) + 0.23 * noise(x, y, 11)) * 17) % 1
      ink.data[j] = 103
      ink.data[j + 1] = 211
      ink.data[j + 2] = 213
      ink.data[j + 3] = fade * (line ? 26 : contour < 0.076 ? 19 : 6)
    }
    clouds.data[j] = 6 + 100 * a
    clouds.data[j + 1] = 20 + 10 * r + 145 * a
    clouds.data[j + 2] = 37 + 9 * r + 165 * a
    clouds.data[j + 3] = 255
  }
  fog.putImageData(clouds, 0, 0)
  charts.putImageData(ink, 0, 0)
}

const tones = [
  [18, 87, 135],
  [35, 180, 187],
  [247, 220, 147],
  [153, 198, 99],
  [53, 145, 102],
  [144, 152, 118],
  [212, 231, 237],
]
export function paintLand(land, k, { X, Y, elevation, type, N, hash, origin }) {
  const x = X(k),
    y = Y(k),
    h = elevation[k],
    t = type(h),
    base = tones[t]
  const neighbor = elevation[k - 1] || h,
    north = elevation[k - N] || h
  const shade = Math.max(
    0.56,
    Math.min(1.35, 0.97 + (2 * h - neighbor - north) * 3.3 + hash(x, y) * 0.13),
  )
  land.fillStyle = 'rgb(' + base.map((v) => Math.floor(v * shade)).join(',') + ')'
  land.fillRect((x + origin) * 2, (y + origin) * 2, 2, 2)
  if (t === 4 || t === 6 || t === 1) {
    land.fillStyle = t === 4 ? '#00383150' : '#f3ffff48'
    land.fillRect((x + origin) * 2 + (k % 2), (y + origin) * 2, 1, 1)
  }
}
