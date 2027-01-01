# Map artwork

[tiles.ts](tiles.ts) draws revealed plots and [fog.ts](fog.ts) generates fog pixels. The [simulation](https://github.com/BuildAIWorld/experiments/blob/main/simulation/world-evolution/README.md) uses [sandbox.js](sandbox.js) and [sandboxRelief.js](sandboxRelief.js) for layers and relief. The experiment owns its projection, caching and interaction. Web owns game map interaction.

`drawTile` optionally accepts [Landscape](../terrain/appearance.ts). Keep existing drawing when a group is unavailable. Preserve ownership markers, selection, fog and draw order.

- On revealed, unprepared plains at least 17 pixels wide, apply [tree shapes or colors](../resources/README.md) to wood icons. Use public ground colors. Show a rock with optional crystal only when ore remains.
- The legacy drawTile keeps the published mountain and snow symbols. Only [atlas.ts](atlas.ts) paints continuous relief. It does not call the mountain symbol or infer summits.
- Draw [water and ice](../terrain/README.md#water-ice-and-snow) only for revealed water. At 17 pixels or more show waves and ice fragments. Smaller tiles use the aggregate color.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

[sunlight.ts](sunlight.ts) exports a Canvas 2D day, night and cloud layer through mapArt.js. In the overview draw it after the map and before route and selection marks. It uses four public cloud samples and local solar time.

[Map marks](markers.ts) provide the opaque terrain tint, near-view ownership flag and shield, canvas locator and independent relief mesh through models.js. Pass a tenure string to drawTile for the atlas. Only mine and owned have corner marks. Primary sale and priority states carry no evidence of a resale listing. Boolean arguments retain the older corner marker for existing consumers. At 17 CSS pixels per cell the Web atlas draws sunlight before revealed tiles, so night and cloud shading stay on the background. Run npm run check at the assets root.

[Survey effects](survey.ts) export drawSurvey and drawSurveyBurst for centered CSS-pixel cells, and drawHourglass for a 96 × 96 canvas through models.js. The host supplies milliseconds for the 3.6 second loop or normalized burst time from 0 to 1. Cells under 24 pixels use a static star. The renderer receives no chain data. Run npm run check for the sand and turn boundaries.

The atlasSymbols export in models.js provides 32-unit paths, fills and strokes for the map legend. The canvas badge uses the same mine and owned shapes. Public and listed are explanatory icons only. Never use a primary sale to infer an owner listing. Run npm run check from the assets root.

The tile renderer uses the same validated built-in mountain, ground and water defaults as local previews when no catalog is supplied. The detail threshold and ownership order are unchanged.

At 17 pixels and above the built-in ore icon uses the same cyan tip as distant outcrops. Catalog rocks retain their palette and crystal setting. Draw the shaded side of the crown before the ownership overlay. Run the threshold, depletion and prepared-soil checks in [the asset tests](../../assets.test.mjs).

## Continuous atlas

[mapArt.js](../../mapArt.ts) exports drawAtlasTile, AtlasStyle and AtlasLayer. Supply a public terrain plot, tenure, catalog styles and a layer. The layer takes optional NW, NE, SW, SE projected rows in tile units, measured cornersDm in the same order, a known vertex sampler, water port and bank masks and an optional outlet side. No fetching or picking happens here.

Natural shading, oblique relief, ink and contour views use the same material, inventory, ownership, preparation and shoreline evidence. [Canopies](canopy.ts) use stable locations and leave a clear mineral anchor. Explicit tree models retain their symbols. Below 17 CSS pixels omit details. Missing corners omit slope lighting and contours. Test thresholds, saddles, negative heights, legacy calls and channel direction with npm run check and npm run sdk:check.
