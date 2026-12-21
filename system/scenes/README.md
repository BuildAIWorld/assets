# Scene composition

[continents.ts](continents.ts) composes land, rivers, forests, flowers, bridges, docks and lighthouses. [archipelago.ts](archipelago.ts) composes navigation islands and sea. [travelers.ts](travelers.ts) sets routes and colors for walkers and sheep. [motion.ts](motion.ts) animates walkers, gulls, windmills, water and volcanoes. Navigation art cannot establish terrain or ownership.

The optional fourth `terrain` argument collects cottage positions and scales. When supplied, the caller batches `drawCottage` separately. Otherwise use the built-in blueprint. Both paths share random sequences and coordinate transforms.

[olympus.ts](olympus.ts) defines the six Council guardians, mountain, fluted colonnade and motion through `Part` primitives and `Joint` transforms. Ribbons and shoulder armor follow torso and upper-arm joints. Capitals and banners follow their temples. Use `silk` for smooth character detail and `fluted` for columns. Copy updates to `council/src/olympus.ts` and compare with `cmp`. Council owns rendering and interaction. The scene conveys no chain facts.

[island.ts](island.ts) renders explored input. Its `landscape` accepts optional [ground styles](../terrain/README.md) and prepared coordinates. Recolor only known plains. Never infer heights, decorative forests, water or hidden areas from styles. Draw [simplified ridges](../terrain/README.md#mountains-on-revealed-plots) with local offsets and [water and ice](../terrain/README.md#water-ice-and-snow) at original coordinates. Preserve the height table, picking, flags and inventory positions.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)
