import { decode } from './json.mjs'

export const treePurpose = 'official/vara/trees'
export const treeCapability = 'tree-palette/1'
export const treeId = 'wood-tree'
export const treeLimit = 4096
const views = new Set([
  'cone',
  'pine',
  'round',
  'gold',
  'relief',
  'island',
  'sunny',
  'zone0',
  'zone1',
  'zone2',
  'map',
])

function rgb(color) {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color)
}

function palette(value) {
  return Array.isArray(value) && value.length === 6 && value.every(rgb)
}

export function treeStyle(bytes) {
  const data = decode(bytes, treeLimit, 3)
  if (
    data?.format !== treeCapability ||
    data.id !== treeId ||
    Object.keys(data).length !== 4 ||
    !palette(data.base) ||
    !data.views ||
    typeof data.views !== 'object' ||
    Array.isArray(data.views) ||
    Object.entries(data.views).some(([view, colors]) => !views.has(view) || !palette(colors))
  )
    throw Error('Invalid tree palette')
  return data
}

export const modelCapability = 'tree-model/1'

function between(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max
}

// Heights are permille of the tree. Bound both the silhouette and the work per tree.
function profile(layers) {
  if (!Array.isArray(layers) || !between(layers.length, 1, 8)) return false
  let top = 0,
    bottom = 0,
    widest = 0
  for (const layer of layers) {
    if (!Array.isArray(layer) || layer.length !== 5) return false
    const [y, height, lower, upper, color] = layer
    if (
      !between(y, bottom + 1, top || 500) ||
      y < 180 ||
      !between(height, 40, 1000 - y) ||
      y + height <= top ||
      !between(lower, 60, 1000) ||
      !between(upper, 0, 1000) ||
      !between(color, 0, 3)
    )
      return false
    bottom = y
    top = y + height
    widest = Math.max(widest, lower, upper)
  }
  return top === 1000 && widest >= 450
}

const shapeKeys = ['format', 'colors', 'height', 'trunk', 'base', 'near', 'far']
function shape(data, format, fields) {
  if (
    data?.format !== format ||
    Object.keys(data).some((key) => !fields.includes(key)) ||
    !palette(data.colors) ||
    !between(data.height, 850, 1100) ||
    !between(data.trunk, 60, 180) ||
    !profile(data.base) ||
    ('near' in data && !profile(data.near)) ||
    ('far' in data && !profile(data.far))
  )
    throw Error('Invalid tree model')
  return data
}

export function treeModel(bytes) {
  return shape(decode(bytes, treeLimit, 3), modelCapability, shapeKeys)
}

export const seasonalCapability = 'tree-model/2'
const seasons = ['spring', 'summer', 'autumn', 'winter']

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function seasonalTree(bytes) {
  const data = shape(decode(bytes, treeLimit, 4), seasonalCapability, [
    ...shapeKeys,
    'seasons',
    'snow',
  ])
  if ('snow' in data && !rgb(data.snow)) throw Error('Invalid snow color')
  if ('seasons' in data) {
    if (!object(data.seasons)) throw Error('Invalid tree seasons')
    for (const [season, variant] of Object.entries(data.seasons)) {
      if (
        !seasons.includes(season) ||
        !object(variant) ||
        !Object.keys(variant).length ||
        Object.keys(variant).some((key) => key !== 'colors' && key !== 'bare') ||
        ('bare' in variant && typeof variant.bare !== 'boolean') ||
        ('colors' in variant && !palette(variant.colors))
      )
        throw Error('Invalid seasonal tree appearance')
    }
  }
  return data
}
