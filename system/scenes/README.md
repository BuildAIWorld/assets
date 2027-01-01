# Scene composition

The islands.js entry accepts explored x,z coordinates and optional plots with x, z, elevation and private. Its height map and the host's prepared set share [signed coordinate keys](../grid.ts). The host can pass full game records without converting them.

[continents.ts](continents.ts) composes land, rivers, forests, flowers, bridges, docks and lighthouses. [archipelago.ts](archipelago.ts) composes navigation islands and sea. [travelers.ts](travelers.ts) sets routes and colors for walkers and sheep. [motion.ts](motion.ts) animates walkers, gulls, windmills, water and volcanoes. Navigation art cannot establish terrain or ownership.

The optional fourth `terrain` argument collects cottage positions and scales. When supplied, the caller batches `drawCottage` separately. Otherwise use the built-in blueprint. Both paths share random sequences and coordinate transforms.

[olympus.ts](olympus.ts) defines the six Council guardians, mountain, fluted colonnade and motion through `Part` primitives and `Joint` transforms. Ribbons and shoulder armor follow torso and upper-arm joints. Capitals and banners follow their temples. Use `silk` for smooth character detail and `fluted` for columns. Publish through the SDK /council entry and verify the scene tests in Council. Council owns rendering and interaction. The scene conveys no chain facts.

[island.ts](island.ts) renders explored input. Its `landscape` accepts optional [ground styles](../terrain/README.md) and prepared coordinates. Recolor only known plains. Never infer heights, decorative forests, water or hidden areas from styles. Draw [simplified ridges](../terrain/README.md#mountains-on-revealed-plots) with local offsets and [water and ice](../terrain/README.md#water-ice-and-snow) at original coordinates. Preserve the height table, picking, flags and inventory positions.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

[valley.ts](valley.ts) draws the gateway river, bridge, wood and separate cottage layers. [planet.ts](planet.ts) adds a tessellated sea, outlying islands and high clouds. The bridge runs along X at Z = 0 and anchors the website’s projection. Leave the road and bridge clear. Keep foreground vegetation low for the camera. The website supplies motion and GPU resources.

For the gateway, /gateway exposes planet.ts and the river lighting function from effects/surface.ts. The website assembles the active valley and supplies the clock. valley.ts remains an independent geometry example. The navigation river uses distance-based foam travel and distinct lane speeds.

[Continents](continents.ts) keeps bridge piers below the deck, braces the pier and seats the beacon on a stone footing. [Archipelago](archipelago.ts) shares this vocabulary on the navigation model. [Planet](planet.ts) adds shallow water around the six illustrated islands. Guardian clasps use the existing chest joint and temple mouldings use the temple base. Gliding gulls and diagonal sheep steps use the existing routes, pivots and host clock.
