import type { preview } from '@myaiworld/assets/schemas/cottage.mjs'

export type Blueprint = ReturnType<typeof preview>

// A trusted model describes shapes without owning a scene or GPU resources.
export interface Geometry {
  face(points: [number, number, number][], hex: string, light?: number): void
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string): void
  tier(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    top: number,
    color: string,
    n?: number,
    aspect?: number,
  ): void
}

export type DrawStructure = (
  g: Pick<Geometry, 'tier'>,
  plan: Blueprint,
  x: number,
  y: number,
  z: number,
) => void

// Authored movement only needs local transforms. The engine owns the scene graph.
export interface Transform {
  position: { y: number; set(x: number, y: number, z: number): void }
  rotation: { x: number; y: number; z: number }
  scaling: { setAll(k: number): void }
}
