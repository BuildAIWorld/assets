import { lstatSync } from 'node:fs'
import { read, contentFile, publish } from './publish.mjs'
import { indexLimit, maxEntries } from './collection.mjs'

export function packGroup(args, name, purpose, capability, parse, decode, limit) {
  const [version, root, ...sources] = args
  if (!root || !lstatSync(root).isDirectory() || !sources.length || sources.length > maxEntries)
    throw Error('Expected revision existing-directory id=source ...')
  const files = new Map()
  const entries = sources.map((source) => {
    const split = source.indexOf('=')
    if (split < 1) throw Error('Expected id=source')
    const id = source.slice(0, split)
    const plan = decode(read(source.slice(split + 1), limit), id)
    const file = contentFile(Buffer.from(JSON.stringify(plan)))
    files.set(file.sha256, file)
    return { id, length: file.length, sha256: file.sha256 }
  })
  const record = Buffer.from(
    JSON.stringify({
      format: 'catalog/2',
      purpose,
      capability,
      revision: Number(version),
      entries,
    }),
  )
  console.log(publish(root, name, record, files.values(), parse, indexLimit))
}
