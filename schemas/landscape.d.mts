import type { Season, TreeEnvironment } from './trees.mjs'
export const landscapePurpose: 'official/vara/landscape'
export const landscapeCapability: 'landscape/1'
export const landscapeLimit: number

export type Surface = 'grass' | 'soil' | 'sand'
export interface Environment extends TreeEnvironment {
  readonly surface?: Surface
  readonly wet?: boolean
  readonly frost?: boolean
  readonly groundSnow?: boolean
  readonly slopeSnow?: boolean
  readonly waterStyle?: string
  readonly waterIce?: number
  readonly iceSnow?: number
}
type Palette<T> = { readonly base: T } & Readonly<Partial<Record<Season | 'wet' | 'snow', T>>>
type Soil = readonly [string, string, string]
export interface Ground {
  readonly format: typeof landscapeCapability
  readonly kind: 'ground'
  readonly grass: Palette<readonly [...Soil, string, string, string, string]>
  readonly soil: Palette<Soil>
  readonly sand: Palette<Soil>
  readonly grassHeight: number
}
export interface Rock {
  readonly format: typeof landscapeCapability
  readonly kind: 'ore'
  readonly colors: readonly [string, string, string, string]
  readonly width: number
  readonly height: number
  readonly facets: number
  readonly crystal: number
}
export function landscapePart(bytes: Uint8Array, id: string): Ground | Rock

export const mountainPurpose: 'official/vara/mountains'
export const mountainCapability: 'mountain/1'
export interface Mountain {
  readonly format: typeof mountainCapability
  readonly palette: Omit<Palette<readonly [string, string, string, string]>, 'snow'>
  readonly height: number
  readonly summit: number
  readonly layers: number
  readonly facets: number
  readonly snowLine: number
  readonly snow: readonly [string, string]
}
export function mountainModel(bytes: Uint8Array): Mountain

export const waterPurpose: 'official/vara/water'
export const waterCapability: 'water/1'
export interface Water {
  readonly format: typeof waterCapability
  readonly pattern: 'stream' | 'swell' | 'ripple'
  readonly density: number
  readonly length: number
  readonly palette: Omit<Palette<readonly [string, string, string, string, string]>, 'snow' | 'wet'>
  readonly ice: readonly [string, string, string]
  readonly snow: readonly [string, string]
}
export function waterModel(bytes: Uint8Array): Water
