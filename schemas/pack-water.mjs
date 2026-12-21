import { packGroup } from './pack-collection.mjs'
import { waterPurpose, waterCapability, waterModel, landscapeLimit } from './landscape.mjs'
import { waterCollection } from './collection.mjs'
packGroup(
  process.argv.slice(2),
  'water.json',
  waterPurpose,
  waterCapability,
  waterCollection,
  waterModel,
  landscapeLimit,
)
