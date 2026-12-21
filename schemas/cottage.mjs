import { decode } from './json.mjs'

export const catalogLimit = 512
export const planLimit = 4096
export const purpose = 'official/vara/home/cottage'
export const surfaces = ['core:plaster', 'core:tile', 'core:brick', 'core:oak', 'core:glass']

export function catalog(bytes) {
  const data = decode(bytes, catalogLimit, 1)
  if (
    data?.format !== 'catalog/1' ||
    data.purpose !== purpose ||
    data.capability !== 'tiers/1' ||
    Object.keys(data).length !== 6 ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < 1 ||
    !Number.isInteger(data.length) ||
    data.length < 1 ||
    data.length > planLimit ||
    typeof data.sha256 !== 'string' ||
    !/^[0-9a-f]{64}$/.test(data.sha256)
  )
    throw Error('Invalid cottage catalog')
  return data
}

export function preview(bytes) {
  const plan = decode(bytes, planLimit, 3)
  if (
    plan?.format !== 'tiers/1' ||
    Object.keys(plan).length !== 2 ||
    !Array.isArray(plan.parts) ||
    !plan.parts.length ||
    plan.parts.length > 16
  )
    throw Error('Invalid cottage preview')
  for (const [i, part] of plan.parts.entries()) {
    if (
      !Array.isArray(part) ||
      part.length !== 8 ||
      !surfaces.includes(part[0]) ||
      !part.slice(1).every(Number.isSafeInteger)
    )
      throw Error('Invalid part ' + i)
    const [, x, y, z, w, h, d, top] = part
    if (
      w < 1 ||
      h < 1 ||
      d < 1 ||
      top < 0 ||
      top > w ||
      2 * Math.abs(x) + w > 1000 ||
      2 * Math.abs(z) + d > 1000 ||
      y < 0 ||
      y + h > 1500
    )
      throw Error('Part outside preview ' + i)
  }
  return plan
}
