# Characters and animals

[explorer.ts](explorer.ts) draws 24 residents by stable ID. Preserve existing IDs when adding designs. [gestures.ts](gestures.ts) defines joints, walking, waving, celebrating and gathering. Its atlasRest function is exported via models.js and takes elapsed seconds to calculate lean, lift and look offsets for the atlas renderer. [travelers.ts](travelers.ts) draws walkers, sheep and gulls along [scene routes](../scenes/README.md).

[portraits.ts](portraits.ts) crops [animals.jpg](animals.jpg) for legacy passports. The [client catalog](https://github.com/BuildAIWorld/web/blob/main/src/features/passport/catalog.ts) checks the mapping from issuance IDs to portraits.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

The explorer uses layered garments, tapered limbs and articulated shoulder and hip transforms. The optional pose arguments after gesture are running, gesture weight and two sole height offsets in local units. Hosts retain the four-part rig and supply elapsed seconds. Check all 24 styles with the root tests.
