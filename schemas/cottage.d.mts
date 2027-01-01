export const catalogLimit: number
export const planLimit: number
export const purpose: 'official/vara/home/cottage'
export const surfaces: readonly string[]
export interface Catalog {
  format: 'catalog/1'
  purpose: typeof purpose
  capability: 'tiers/1'
  revision: number
  length: number
  sha256: string
}
export function catalog(bytes: Uint8Array): Catalog
export function preview(bytes: Uint8Array): {
  readonly format: 'tiers/1'
  readonly parts: ReadonlyArray<
    readonly [
      surface: string,
      x: number,
      y: number,
      z: number,
      width: number,
      height: number,
      depth: number,
      topWidth: number,
    ]
  >
}
