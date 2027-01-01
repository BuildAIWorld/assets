# System artwork

[grid.ts](grid.ts) indexes the host's island heights and prepared plots by signed `x,z` strings. It only formats coordinates. [geometry.ts](geometry.ts) derives the building callback's plan from the [cottage preview](../schemas/cottage.d.mts). The host supplies game data and interprets construction rules.

The development team reviews drawing code as core code and ships it with the client. Keep wallets, chain SDKs, application state, submissions and private data out of this layer. Official organizations follow the [separate process](../organizations/README.md).

| Artwork | Guide |
| --- | --- |
| 24 resident designs, gestures, walkers, sheep, gulls and legacy portraits | [Characters](characters/README.md) |
| Inventory trees, ore and miniature island resources | [Resources](resources/README.md) |
| Ground, floating islands, ridges, riverbanks, palettes and previews | [Terrain](terrain/README.md) |
| Forests, flowers, bridges, docks, lighthouses, archipelagos, routes and Council scenes | [Scenes](scenes/README.md) |
| Villages, windmills, sample homes and colors | [Buildings](buildings/README.md) · [Materials](materials/README.md) |
| Sailboats | [Vehicles](vehicles/README.md) |
| Water and canopy motion, fog, volcanoes, foam, birth effects and selection rings | [Effects](effects/README.md) |
| 2D maps, exploration fog and simulation art | [Maps](maps/README.md) |
| Birthplaces, resident cards, account panoramas and Council entrances | [Illustrations](illustrations/README.md) |
| Legacy passports, seals, decorative writing and themes | [Templates](templates/README.md) |
| Brand and network icons, the only directory mounted at Vite’s public root | [Static files](static/README.md) |
| Reserved continent-specific art | [Worlds](worlds/README.md) |

One object may use different drawings at different scales. Check the view table before editing trees. [geometry.ts](geometry.ts) specifies primitives, local transforms and building callbacks. [random.ts](random.ts) provides repeatable randomness for visual detail only. The [client](https://github.com/BuildAIWorld/web/blob/main/src/engine/README.md) creates and releases scenes and GPU objects.

[Parent guide](../README.md) · [Contributor instructions](../AGENTS.md)

Run `npm run check` from the asset repository root to validate the system models, including the ground detail boundary, harvest shells, ice transitions and map icon threshold. The SDK packages these changes through the existing entry points. No new scene, engine or external texture provider is required.
