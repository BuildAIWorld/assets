# Buildings and facilities

The built-in cottage and the host drawing callback use the same [preview type](../../schemas/cottage.d.mts). Run `npm run check` from the repository root to compare the example with the validated cottage-1.json.

[house.ts](house.ts) is the developer example blueprint. [settlement.ts](settlement.ts) describes settlements and [windmill.ts](windmill.ts) draws blades. See [scenes](../scenes/README.md) for bridges, lighthouses and docks. Never upload player modifications to private homes.

[cottage-1.json](cottage-1.json) matches the built-in blueprint. [cottage-2.json](cottage-2.json) has a taller teal roof. Both are [home preview pack inputs](../../schemas/README.md) only.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

Settlement details include masonry ribs and a roof band. Windmill sails use separated fabric panels. Matching official cottage footprints receive frames and a sill in scenes/continents.ts. The source blueprint stays unchanged.

The mill shaft meets the axle at the transform owned by [turnMill](../scenes/motion.ts). Each sail has short crossbars offset from its cloth. [drawCottage](../scenes/continents.ts) fits the lintels and window jambs to the official walls. Tile courses require a matching tile roof, so the glass roof retains its own profile.
