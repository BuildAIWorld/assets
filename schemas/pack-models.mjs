import { packGroup } from './pack-collection.mjs'
import {
  seasonalTree,
  seasonalCapability,
  modelCapability,
  treePurpose,
  treeLimit,
  treeModel,
} from './trees.mjs'
import { seasonalCollection, modelCollection } from './collection.mjs'

const args = process.argv.slice(2)
const seasonal = args[0] === '--seasonal'
if (seasonal) args.shift()
packGroup(
  args,
  seasonal ? 'tree-models-v2.json' : 'tree-models.json',
  treePurpose,
  seasonal ? seasonalCapability : modelCapability,
  seasonal ? seasonalCollection : modelCollection,
  seasonal ? seasonalTree : treeModel,
  treeLimit,
)
