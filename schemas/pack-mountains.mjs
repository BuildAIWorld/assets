import { packGroup } from './pack-collection.mjs'
import { mountainPurpose, mountainCapability, mountainModel, landscapeLimit } from './landscape.mjs'
import { mountainCollection } from './collection.mjs'
packGroup(
  process.argv.slice(2),
  'mountains.json',
  mountainPurpose,
  mountainCapability,
  mountainCollection,
  mountainModel,
  landscapeLimit,
)
