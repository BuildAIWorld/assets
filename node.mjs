import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'

export { installOfficial, inspectOfficial } from './schemas/official.mjs'

export const icons = fileURLToPath(new URL('./system/static/', import.meta.url))

export function sample(group, id) {
  if (!['terrain', 'resources', 'buildings'].includes(group) || typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id))
    throw Error('Invalid official sample')
  const path = fileURLToPath(new URL('./system/' + group + '/' + id + '.json', import.meta.url))
  if (!existsSync(path)) throw Error('Unknown official sample')
  return path
}

export function packer(name) {
  if (!['cottage', 'group', 'trees', 'models', 'landscape', 'mountains', 'water'].includes(name))
    throw Error('Unknown official packer')
  const file = name === 'cottage' ? 'pack' : 'pack-' + name
  return fileURLToPath(new URL('./schemas/' + file + '.mjs', import.meta.url))
}
