import type { Entry, Collection } from './collection.mjs'
import type { Catalog, preview } from './cottage.mjs'
import type { treeStyle, SeasonalTree, TreeModel } from './trees.mjs'
import type { Ground, Rock, Water, Mountain } from './landscape.mjs'

export type OfficialModel =
  | ReturnType<typeof preview>
  | ReturnType<typeof treeStyle>
  | SeasonalTree
  | TreeModel
  | Ground
  | Rock
  | Water
  | Mountain
export function inspectOfficial(root: string): {
  digest: string
  groups: {
    name: string
    digest: string
    revision: number
    capability: string
    items: (Entry & { model: OfficialModel })[]
  }[]
}
export function installOfficial(
  source: string,
  target: string,
  expected: string,
): (Catalog | Collection)[]
