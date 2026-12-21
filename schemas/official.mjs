import { lstatSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { read, contentFile, publishBatch } from './publish.mjs'
import { catalog, catalogLimit, preview } from './cottage.mjs'
import { treeStyle, treeModel, seasonalTree } from './trees.mjs'
import { landscapePart, mountainModel, waterModel } from './landscape.mjs'
import {
  collection,
  treeCollection,
  modelCollection,
  seasonalCollection,
  indexLimit,
  landscapeCollection,
  mountainCollection,
  waterCollection,
} from './collection.mjs'

// Only the trusted local packers' outputs. No directory walk or input-provided paths.
const catalogs = [
  ['index.json', collection, preview],
  ['tree-models-v2.json', seasonalCollection, seasonalTree],
  ['landscape.json', landscapeCollection, landscapePart],
  ['mountains.json', mountainCollection, mountainModel],
  ['water.json', waterCollection, waterModel],
  ['cottage.json', catalog, preview, catalogLimit],
  ['tree-models.json', modelCollection, treeModel],
  ['trees.json', treeCollection, treeStyle],
]

function inspect(root) {
  if (!root || !lstatSync(root).isDirectory()) throw Error('Expected official resource directory')
  const groups = []
  const hash = createHash('sha256')
  for (const [name, parse, decode, limit = indexLimit] of catalogs) {
    let record
    try {
      record = read(join(root, name), limit)
    } catch (error) {
      if (error.code === 'ENOENT') continue
      throw error
    }
    try {
      const index = parse(record)
      const entries = index.entries ?? [{ ...index, id: 'cottage' }]
      const files = new Map()
      const items = entries.map(({ id, length, sha256 }) => {
        try {
          const file = files.get(sha256) ?? contentFile(read(join(root, sha256), length))
          if (file.length !== length || file.sha256 !== sha256) throw Error('Content mismatch')
          files.set(sha256, file)
          return { id, length, sha256, model: decode(file.data, id) }
        } catch (error) {
          throw Error(id + ': ' + error.message, { cause: error })
        }
      })
      const digest = contentFile(record).sha256
      hash.update(name).update(digest)
      groups.push({
        name,
        record,
        parse,
        limit,
        files: files.values(),
        report: { name, digest, revision: index.revision, capability: index.capability, items },
      })
    } catch (error) {
      throw Error(name + ': ' + error.message, { cause: error })
    }
  }
  if (!groups.length) throw Error('No official catalogs')
  return { digest: hash.digest('hex'), groups }
}

export function inspectOfficial(root) {
  const { digest, groups } = inspect(root)
  return { digest, groups: groups.map((group) => group.report) }
}

export function installOfficial(source, target, expected) {
  const { digest, groups } = inspect(source)
  if (digest !== expected) throw Error('Preview digest mismatch')
  if (!target || !lstatSync(target).isDirectory()) throw Error('Expected official destination')
  // Use the exact buffers just checked, even if an input changes during installation.
  return publishBatch(target, groups)
}

if (import.meta.main) {
  const [source, target, digest] = process.argv.slice(2)
  if (process.argv.length !== 5)
    throw Error('Expected staging-directory destination preview-digest')
  for (const group of installOfficial(source, target, digest))
    console.log(group.purpose, group.capability, group.revision)
}
