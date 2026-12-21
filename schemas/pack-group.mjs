import { packGroup } from './pack-collection.mjs'
import { planLimit, preview, purpose } from './cottage.mjs'
import { collection } from './collection.mjs'

packGroup(process.argv.slice(2), 'index.json', purpose, 'tiers/1', collection, preview, planLimit)
