// Optical layer only. No plot samples, map markers or ownership.
export function sunlight(
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  {
    hourAngle,
    clouds,
    daylight,
    local,
  }: { hourAngle: number; clouds: readonly number[]; daylight: number; local: number },
  span: number,
) {
  g.save()
  const shade = g.createLinearGradient(0, 0, width, 0)
  const noon = local - 43200000
  for (let i = 0; i <= 16; i++) {
    const hour = noon + (i / 16 - 0.5) * span
    const dusk = Math.abs(hour) - daylight / 2
    const dark = Math.min(0.47, Math.max(0, 0.22 + dusk / 15000000))
    shade.addColorStop(i / 16, 'rgba(5,18,60,' + dark + ')')
  }
  g.fillStyle = shade
  g.fillRect(0, 0, width, height)
  const extent = Math.max(width, height) * 0.75
  for (let j = 0; j < 4; j++) {
    const bank = g.createRadialGradient(
      (j % 2) * width,
      j < 2 ? height : 0,
      0,
      (j % 2) * width,
      j < 2 ? height : 0,
      extent,
    )
    bank.addColorStop(0, 'rgba(218,236,255,' + 0.19 * clouds[j]! + ')')
    bank.addColorStop(1, 'rgba(204,234,255,0)')
    g.fillStyle = bank
    g.fillRect(0, 0, width, height)
  }
  if (Math.abs(noon) < daylight / 2 + 3600000) {
    const x = width * (0.5 - 0.5 * Math.sin(hourAngle))
    const rays = g.createRadialGradient(x, 0, 0, x, 0, extent)
    rays.addColorStop(0, 'rgba(255,219,138,.28)')
    rays.addColorStop(1, 'rgba(255,204,110,0)')
    g.fillStyle = rays
    g.fillRect(0, 0, width, height)
  }
  g.restore()
}
