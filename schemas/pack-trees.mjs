import { lstatSync } from 'node:fs'
import { read, contentFile, publish } from './publish.mjs'
import { treePurpose, treeCapability, treeLimit, treeStyle } from './trees.mjs'
import { treeCollection, indexLimit } from './collection.mjs'

const [source, revision, root] = process.argv.slice(2)
if (process.argv.length !== 5 || !lstatSync(root).isDirectory())
  throw Error('Expected source revision existing-directory')
const style = treeStyle(read(source, treeLimit))
const file = contentFile(Buffer.from(JSON.stringify(style)))
const record = Buffer.from(
  JSON.stringify({
    format: 'catalog/2',
    purpose: treePurpose,
    capability: treeCapability,
    revision: Number(revision),
    entries: [{ id: style.id, length: file.length, sha256: file.sha256 }],
  }),
)
console.log(publish(root, 'trees.json', record, [file], treeCollection, indexLimit))
