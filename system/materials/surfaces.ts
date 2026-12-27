// Appearance changes never rewrite a blueprint.
const palette = new Map([
  ['core:plaster', '#fff0ca'],
  ['core:tile', '#f66939'],
  ['core:brick', '#854135'],
  ['core:oak', '#6c4436'],
  ['core:glass', '#397080'],
])

export function surfaceColor(surface: string) {
  const color = palette.get(surface)
  if (!color) throw Error('Unsupported surface: ' + surface)
  return color
}

// A small temperature shift leaves the authored palette dominant in unlit views.
export function facet(color: string, exposure: number) {
  return blend(color, exposure > 0 ? '#ffea9b' : '#273452', Math.abs(exposure) * 0.23)
}

export function blend(a: string, b: string, t: number) {
  if (t <= 0) return a
  if (t >= 1) return b
  const from = parseInt(a.slice(1), 16),
    to = parseInt(b.slice(1), 16)
  let rgb = 0
  for (const shift of [16, 8, 0]) {
    const x = (from >> shift) & 255
    rgb |= Math.round(x + (((to >> shift) & 255) - x) * t) << shift
  }
  return '#' + rgb.toString(16).padStart(6, '0')
}
