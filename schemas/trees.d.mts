export const treePurpose: 'official/vara/trees'
export const treeCapability: 'tree-palette/1'
export const treeId: 'wood-tree'
export const treeLimit: number
export type TreeView =
  | 'cone'
  | 'pine'
  | 'round'
  | 'gold'
  | 'relief'
  | 'island'
  | 'sunny'
  | 'zone0'
  | 'zone1'
  | 'zone2'
  | 'map'

type Palette = readonly [
  trunk: string,
  root: string,
  low: string,
  mid: string,
  high: string,
  tip: string,
]
export type TreeStyle = {
  readonly id: typeof treeId
  readonly base: Palette
  readonly views: Readonly<Partial<Record<TreeView, Palette>>>
}

export function treeStyle(bytes: Uint8Array): TreeStyle & { format: typeof treeCapability }

export const modelCapability: 'tree-model/1'
type Profile = readonly (readonly [
  bottom: number,
  height: number,
  lower: number,
  upper: number,
  color: number,
])[]
export interface TreeModel {
  readonly format: typeof modelCapability
  readonly colors: Palette
  readonly height: number
  readonly trunk: number
  readonly base: Profile
  readonly near?: Profile
  readonly far?: Profile
}
export const seasonalCapability: 'tree-model/2'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export interface TreeEnvironment {
  readonly season?: Season
  readonly canopySnow?: boolean
}
export interface SeasonalTree extends Omit<TreeModel, 'format'> {
  readonly format: typeof seasonalCapability
  readonly seasons?: Readonly<
    Partial<Record<Season, { readonly colors?: Palette; readonly bare?: boolean }>>
  >
  readonly snow?: string
}
export function seasonalTree(bytes: Uint8Array): SeasonalTree
export type TreeAppearance =
  | TreeStyle
  | {
      readonly models: readonly { id: string; model: TreeModel | SeasonalTree }[]
      readonly environment?: ReadonlyMap<string, TreeEnvironment>
    }
export function treeModel(bytes: Uint8Array): TreeModel
