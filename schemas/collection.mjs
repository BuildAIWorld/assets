import {
  waterPurpose,
  waterCapability,
  mountainPurpose,
  mountainCapability,
  landscapeCapability,
  landscapePurpose,
  landscapeLimit,
} from './landscape.mjs'
import { decode } from './json.mjs'
import {
  seasonalCapability,
  modelCapability,
  treePurpose,
  treeCapability,
  treeId,
  treeLimit,
} from './trees.mjs'
import { planLimit, purpose } from './cottage.mjs'

export const indexLimit = 4096
export const maxEntries = 16

export function collection(bytes) {
  return parse(bytes, purpose, 'tiers/1', planLimit)
}

export function treeCollection(bytes) {
  const index = parse(bytes, treePurpose, treeCapability, treeLimit)
  if (index.entries.length !== 1 || index.entries[0].id !== treeId)
    throw Error('Expected one tree style')
  return index
}

export function modelCollection(bytes) {
  return parse(bytes, treePurpose, modelCapability, treeLimit)
}

export function seasonalCollection(bytes) {
  return parse(bytes, treePurpose, seasonalCapability, treeLimit)
}

export function resourceId(id) {
  return typeof id === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(id)
}

export function waterCollection(bytes) {
  const index = parse(bytes, waterPurpose, waterCapability, landscapeLimit)
  if (!index.entries.some((entry) => entry.id === 'default'))
    throw Error('Missing default water style')
  return index
}

export function mountainCollection(bytes) {
  return parse(bytes, mountainPurpose, mountainCapability, landscapeLimit)
}

export function landscapeCollection(bytes) {
  const index = parse(bytes, landscapePurpose, landscapeCapability, landscapeLimit)
  const ground = index.entries.find((item) => item.id === 'ground')
  if (
    !ground ||
    index.entries.length < 2 ||
    index.entries.some((item) => item !== ground && item.sha256 === ground.sha256)
  )
    throw Error('Expected ground and distinct ore entries')
  return index
}

function parse(bytes, purpose, capability, limit) {
  const data = decode(bytes, indexLimit, 3)
  if (
    data?.format !== 'catalog/2' ||
    data.purpose !== purpose ||
    data.capability !== capability ||
    Object.keys(data).length !== 5 ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < 1 ||
    !Array.isArray(data.entries) ||
    !data.entries.length ||
    data.entries.length > maxEntries
  )
    throw Error('Invalid resource index')
  const ids = new Set()
  const lengths = new Map()
  const entries = data.entries.map((entry, i) => {
    if (
      !resourceId(entry?.id) ||
      ids.has(entry.id) ||
      Object.keys(entry).length !== 3 ||
      !Number.isInteger(entry.length) ||
      entry.length < 1 ||
      entry.length > limit ||
      typeof entry.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(entry.sha256) ||
      (lengths.has(entry.sha256) && lengths.get(entry.sha256) !== entry.length)
    )
      throw Error('Invalid resource entry ' + i)
    const { id, length, sha256 } = entry
    ids.add(id)
    lengths.set(sha256, length)
    return { id, length, sha256 }
  })
  // Key order is immaterial. Entry order determines the placement sequence.
  const { format, revision } = data
  return { format, purpose, capability, revision, entries }
}
