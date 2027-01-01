# Terrain artwork

[parcel.ts](parcel.ts) draws close ground and seams. [expedition.ts](expedition.ts) draws exploration islands and landforms. [relief.ts](relief.ts) draws local previews. [appearance.ts](appearance.ts) shares palettes and miniature tree and rock layouts. [atlas.ts](atlas.ts) holds illustrative coasts, rivers and roads. [peaks.ts](peaks.ts) draws navigation ridges. See [resources](../resources/README.md) for close trees and ore. Never determine landforms, ownership or stock here.

Previews and exploration islands share [inventory trees](../resources/README.md). Previews use the base outline. Exploration selects the distant shape using original coordinates. Preserve ground, ore, shadows and regional detail when changing species.

[appearance.ts](appearance.ts) provides `Landscape`, `groundAt` and `rockAt`. Use [ground data](ground.json) only at known elevations 1 and 2. Read public surfaces at the original coordinates. Keep the legacy groundAt grass fallback. For rendering, groundPaint uses continuous original-coordinate bands to mix meadow and sand when no material is specified. Explicit surfaces take precedence. Prepared plots always use soil. Prefer available snow, wet, seasonal and base palettes in that order. Walking uses grass height, patches and flowers but omits tufts on snow, soil and sand. Previews and exploration share ground color, shadow and ore selection. Keep elevation, preparation and ownership detail. Use built-in art when catalogs are absent. Curved sand furrows and clustered grasses are decorative. They do not change the surveyed surface.

<a id="已揭晓地块的山体"></a>

## Mountains on revealed plots

[mountains.ts](mountains.ts) uses `mountainAt` to select [mountains](../../schemas/README.md#mountains-and-slope-snow) from `Landscape.mountains` on revealed, unprepared plots at original elevation 3 or 4. Select by original coordinates and ID. Prefer wet, seasonal and base palettes in that order. Cover rock above the snow line only with `slopeSnow`. Other groups work without mountains.

`drawPeak` splits a fixed outline at the snow line. Local previews show strata. Islands, detailed exploration and close rubble use up to six sides. Simplified exploration uses base color. `rockFloor` draws the walkable triangulated relief, strata and scree. Lower narrow peaks can have grassy shoulders. Broad summits use stepped bluffs, sharp crests use ribs. Slope snow follows exposure above the configured line. The [continuous atlas](../maps/README.md#continuous-atlas) uses atlasGround and atlasGradient on all revealed land. They extend the grass and sand treatment independently of relief without changing groundAt or the legacy map symbol. `peaks.ts` maintains decorative navigation ridges independently.

<a id="水域与冰雪覆盖"></a>

## Water, ice and snow

[water.ts](water.ts) uses `waterAt` to select [styles](../../schemas/README.md#water-ice-and-snow) from `Landscape.water` for revealed water at integer elevations 0 through −3. Read `waterStyle` at original coordinates, falling back to `default`. Elevation sets depth shading. Missing seasonal colors use the base palette. Without a water group keep built-in art.

`drawWater` and `waterSymbol` use original coordinates for stable ripples and irregular ice fragments, up to 25 close or 6 simplified. `waterIce` ranges from 0 to 10000. Draw `iceSnow` inside ice only from 1000 onward. Omit waves at full ice. Walking, plot preview and detailed exploration use layered primitives. Simplified exploration uses aggregate color. Preserve height, picking and passability.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

The optional frost flag tints the selected ground palette below the snow layer. It never modifies catalog colors in place. The host selects water styles from public terrain classes.

The optional fifth argument of `landscape` defaults to true. Pass false for walking views to omit survey dashes and stakes while preserving ground seams and terrain.

[Relief](relief.ts) takes optional per-cell tenure from the host. Only mine gets a flag. The origin keeps a gold border regardless of title. Build the moving locator separately from the cached district. The assets root tests cover mixed titles.

The mountainAt and waterAt model types use the public @myaiworld/assets/schemas/landscape.mjs declarations. Run npm run sdk:check from the repository root to verify NodeNext resolution in the packed SDK.

Use parcelSurface(plot, land).sample(x, z) with metre offsets from the plot center, from −8 to 8. It returns height, dx and dz. The upward normal is proportional to (−dx, 1, −dz). triangles visits the same local faces for picking. Unprepared elevations 3 and 4 use a 16 × 16 grid with a flat perimeter. groundY retains the datum for legacy callers. groundPaint, mountainPaint and waterPaint supply validated built-in examples when catalogs are absent. The corresponding At functions still query catalogs only. The close surface draws crests, talus, folded grass blades and sand streaks. The exploration chart keeps its zone palette until a ground catalog is available. `drawBank` adds wet gravel and rock only along visible land. Its edge profile matches the [motion shader](../effects/surface.ts).

[Parcel detail](parcel.ts) uses the outer ring when either absolute draw offset exceeds 16 metres. Meadow density uses original plot coordinates. Consume the same random stream before skipping blades, gravel and talus. Preserve the dune crests, all 512 ground faces of each sloped tile and the original sampling grid. Slope tints depend on the local gradient. [Water](water.ts) splits the visible bank at the wet line and adds a beveled ice edge below the snow layer. No bank is drawn without a known land neighbour.

## Surveyed terrain

Use `surveyedSurface(plots, datum, landscape, halo)` from models.js for a window of revealed cells. [Channel](channel.ts) accepts the public fields x, z, prepared, terrain, cornersDm (NW, NE, SW, SE), ports and flow. Supply upstream neighbours for every inlet. Place additional records outside the rendered window in the optional disjoint halo. The halo only resolves inlet levels and coast adjacency. Neighbouring cells must share their corner heights and facing ports. The function rejects missing upstream levels, conflicting edges and duplicate coordinates. An outlet towards an unknown neighbour ends on the border. Direction indices are west, east, north and south.

[Survey](survey.ts) returns one tile per input in order. Supply one datum in metres for the whole scene, default zero. Translate each mesh horizontally by 16 times the plot offset. Use ground positions, normals, colours and indices for rendering and ray tests. Build adjacent tiles together so their edge colours and normals agree. Pass a local geometry batch to details, optionally setting far to true. Pass the same tile to [deposit](../resources/README.md). Rebuild the window when membership changes.

The local sample range is −8 through 8 metres on both axes. Height is the rendered ground or bed relative to the datum. The gradient is dx, dz. Water is the surface height or null on dry ground. Depth is non-negative. Bank is a signed shoreline estimate, positive on the wet side of a channel. The visual current vx, vz is in metres per second. Width, speed, bank shape and decorative rock are deterministic visual choices. Only the recorded corners, connections and water levels are authoritative. An isolated inlet ends in its own pool. Render the clipped water triangles with [currentShader](../effects/README.md#directed-water). Legacy parcelSurface and landscape accept the same calls as before. Run npm run check from the repository root for seam, confluence, resource, ice and coast tests.

[Cover](cover.ts) uses original metre coordinates for meadow and sand patches, flowers, shrubs, wet gravel and reeds. On surveyed slopes, up to 28 small chips follow the gradient with each base contained in a single one-metre grid triangle. The tip rises at most 10.5 cm above the slope. The underlying color pass supplies the rock strata. Rock exposure follows the gradient, and snow requires the supplied slope cover. The colour pass combines shared border tints with local strata and concavity. Neither pass changes the height sampler. The far flag keeps a deterministic subset of clumps and chips. Details use plot-local coordinates. Translate their geometry together with the ground. Check near, far, sand, snow, soil, ice, borders and the resource height tests with npm run check.
