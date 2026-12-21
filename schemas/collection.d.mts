import type { Catalog } from './cottage.mjs'
export const indexLimit: number
export const maxEntries: number
export type Entry = Pick<Catalog, 'length' | 'sha256'> & { id: string }
export type Collection = Pick<Catalog, 'purpose' | 'capability' | 'revision'> & {
  format: 'catalog/2'
  entries: Entry[]
}
export function collection(bytes: Uint8Array): Collection

export type TreeCollection = Omit<Collection, 'purpose' | 'capability'> & {
  purpose: typeof import('./trees.mjs').treePurpose
  capability: typeof import('./trees.mjs').treeCapability
}
export function treeCollection(bytes: Uint8Array): TreeCollection

export type ModelCollection = Omit<TreeCollection, 'capability'> & {
  capability: typeof import('./trees.mjs').modelCapability
}
export function modelCollection(bytes: Uint8Array): ModelCollection

export type SeasonalCollection = Omit<TreeCollection, 'capability'> & {
  capability: typeof import('./trees.mjs').seasonalCapability
}
export function seasonalCollection(bytes: Uint8Array): SeasonalCollection

export type LandscapeCollection = Omit<Collection, 'purpose' | 'capability'> & {
  purpose: typeof import('./landscape.mjs').landscapePurpose
  capability: typeof import('./landscape.mjs').landscapeCapability
}
export function landscapeCollection(bytes: Uint8Array): LandscapeCollection

export type MountainCollection = Omit<Collection, 'purpose' | 'capability'> & {
  purpose: typeof import('./landscape.mjs').mountainPurpose
  capability: typeof import('./landscape.mjs').mountainCapability
}
export function mountainCollection(bytes: Uint8Array): MountainCollection

export function resourceId(id: unknown): id is string
export type WaterCollection = Omit<Collection, 'purpose' | 'capability'> & {
  purpose: typeof import('./landscape.mjs').waterPurpose
  capability: typeof import('./landscape.mjs').waterCapability
}
export function waterCollection(bytes: Uint8Array): WaterCollection
