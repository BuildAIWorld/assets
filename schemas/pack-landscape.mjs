import { packGroup } from './pack-collection.mjs'
import {
  landscapePurpose,
  landscapeCapability,
  landscapePart,
  landscapeLimit,
} from './landscape.mjs'
import { landscapeCollection } from './collection.mjs'

packGroup(
  process.argv.slice(2),
  'landscape.json',
  landscapePurpose,
  landscapeCapability,
  landscapeCollection,
  landscapePart,
  landscapeLimit,
)
