import { lstatSync } from 'node:fs'
import { read, contentFile, publish } from './publish.mjs'
import { catalog, catalogLimit, planLimit, preview, purpose } from './cottage.mjs'

const [source, version, root] = process.argv.slice(2)
if (!root || !lstatSync(root).isDirectory())
  throw Error('Expected source revision existing-directory')
const data = Buffer.from(JSON.stringify(preview(read(source, planLimit))))
const file = contentFile(data)
const record = Buffer.from(
  JSON.stringify({
    format: 'catalog/1',
    purpose,
    capability: 'tiers/1',
    revision: Number(version),
    length: data.length,
    sha256: file.sha256,
  }),
)
console.log(publish(root, 'cottage.json', record, [file], catalog, catalogLimit))
