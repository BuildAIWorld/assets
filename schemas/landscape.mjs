import { decode } from './json.mjs'

export const landscapePurpose = 'official/vara/landscape'
export const landscapeCapability = 'landscape/1'
export const landscapeLimit = 4096

function fields(value, allowed) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.includes(key))
  )
}
function colors(value, length) {
  return (
    Array.isArray(value) &&
    value.length === length &&
    value.every((item) => typeof item === 'string' && /^#[0-9a-fA-F]{6}$/.test(item))
  )
}
function range(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max
}
function surface(value, length) {
  return (
    fields(value, ['base', 'spring', 'summer', 'autumn', 'winter', 'wet', 'snow']) &&
    colors(value.base, length) &&
    Object.values(value).every((group) => colors(group, length))
  )
}

export function landscapePart(bytes, id) {
  const data = decode(bytes, landscapeLimit, 3)
  if (data?.format !== landscapeCapability || data.kind !== (id === 'ground' ? 'ground' : 'ore'))
    throw Error('Unexpected landscape role')
  if (data.kind === 'ground') {
    if (
      !fields(data, ['format', 'kind', 'grass', 'soil', 'sand', 'grassHeight']) ||
      !surface(data.grass, 7) ||
      !surface(data.soil, 3) ||
      !surface(data.sand, 3) ||
      !range(data.grassHeight, 400, 1500)
    )
      throw Error('Invalid ground palette or grass height')
  } else if (
    !fields(data, ['format', 'kind', 'colors', 'width', 'height', 'facets', 'crystal']) ||
    !colors(data.colors, 4) ||
    !range(data.width, 750, 1150) ||
    !range(data.height, 650, 1250) ||
    !range(data.facets, 4, 8) ||
    !range(data.crystal, 0, 1250)
  ) {
    throw Error('Invalid rock or crystal')
  }
  return data
}

export const mountainPurpose = 'official/vara/mountains'
export const mountainCapability = 'mountain/1'
export function mountainModel(bytes) {
  const data = decode(bytes, landscapeLimit, 3)
  if (
    data?.format !== mountainCapability ||
    !fields(data, [
      'format',
      'palette',
      'height',
      'summit',
      'layers',
      'facets',
      'snowLine',
      'snow',
    ]) ||
    !fields(data.palette, ['base', 'spring', 'summer', 'autumn', 'winter', 'wet']) ||
    !colors(data.palette.base, 4) ||
    !Object.values(data.palette).every((group) => colors(group, 4)) ||
    !colors(data.snow, 2) ||
    !range(data.height, 600, 1200) ||
    !range(data.summit, 0, 700) ||
    !range(data.layers, 2, 5) ||
    !range(data.facets, 5, 9) ||
    !range(data.snowLine, 200, 850)
  )
    throw Error('Invalid mountain')
  return data
}

export const waterPurpose = 'official/vara/water'
export const waterCapability = 'water/1'

export function waterModel(bytes) {
  const data = decode(bytes, landscapeLimit, 3)
  if (
    data?.format !== waterCapability ||
    !fields(data, ['format', 'pattern', 'density', 'length', 'palette', 'ice', 'snow']) ||
    !['stream', 'swell', 'ripple'].includes(data.pattern) ||
    !range(data.density, 4, 12) ||
    !range(data.length, 600, 1300) ||
    !fields(data.palette, ['base', 'spring', 'summer', 'autumn', 'winter']) ||
    !colors(data.palette.base, 5) ||
    !Object.values(data.palette).every((group) => colors(group, 5)) ||
    !colors(data.ice, 3) ||
    !colors(data.snow, 2)
  )
    throw Error('Invalid water style')
  return data
}
