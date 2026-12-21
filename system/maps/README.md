# Map artwork

[tiles.ts](tiles.ts) draws revealed plots and [fog.ts](fog.ts) generates fog pixels. The [simulation](https://github.com/BuildAIWorld/experiments/blob/main/simulation/world-evolution/README.md) uses [sandbox.js](sandbox.js) and [sandboxRelief.js](sandboxRelief.js) for layers and relief. The experiment owns its projection, caching and interaction. Web owns game map interaction.

`drawTile` optionally accepts [Landscape](../terrain/appearance.ts). Keep existing drawing when a group is unavailable. Preserve ownership markers, selection, fog and draw order.

- On revealed, unprepared plains at least 17 pixels wide, apply [tree shapes or colors](../resources/README.md) to wood icons. Use public ground colors. Show a rock with optional crystal only when ore remains.
- [Mountain definitions](../terrain/README.md#mountains-on-revealed-plots) can color unprepared mountain tiles. Draw peaks and slope snow at widths of 17 pixels or more.
- Draw [water and ice](../terrain/README.md#water-ice-and-snow) only for revealed water. At 17 pixels or more show waves and ice fragments. Smaller tiles use the aggregate color.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)
