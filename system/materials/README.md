# Shared materials

[surfaces.ts](surfaces.ts) maps stable material IDs to colors. Preserve building structure when changing the palette. See the [asset guide](../../README.md).

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

blend interpolates RGB channels for painted rock strata, clothing, bark and water. Preserve the full six-digit hexadecimal format.

facet(color, exposure) applies a small warm or cool RGB tint. Call it with a signed facing value between −1 and 1 on turning rock or leaf faces. Preserve authored slot colors where the catalog or a map symbol identifies a resource.
