export { installOfficial, inspectOfficial } from './schemas/official.mjs'
export const icons: string
export function sample(group: 'terrain' | 'resources' | 'buildings', id: string): string
export function packer(
  name: 'cottage' | 'group' | 'trees' | 'models' | 'landscape' | 'mountains' | 'water',
): string
