# Trees and ore

Island `drawResources` reads x, z, wood and ore. Pass the [island scene](../scenes/island.ts) height map or a map with the same [coordinate keys](../grid.ts). Missing and submerged sites are skipped.

| View | Drawing code |
| --- | --- |
| Walking and gathering | [tree.ts](tree.ts) and [ore.ts](ore.ts) draw the models. [parcel.ts](parcel.ts) sizes them and positions shadows using known slots. |
| Distant island | [island.ts](island.ts) draws inventory miniatures. The [island scene](../scenes/island.ts) draws decorative pines. |
| Continent and archipelago navigation | Decorative plants in [continents.ts](../scenes/continents.ts) and [archipelago.ts](../scenes/archipelago.ts) |
| Exploration and previews | [Floating island](../terrain/expedition.ts), [relief](../terrain/relief.ts) and [birthplace](../illustrations/BirthplaceThumbnail.tsx) |
| Flat map and simulation | [Maps](../maps/README.md) |

Game state supplies remaining quantities. [Gathering interaction](https://github.com/BuildAIWorld/web/blob/main/src/engine/parcelLayout.ts) maps slots to collected nodes. Drawing never creates inventory.

[trees.ts](trees.ts) defines built-in `wood-tree` colors and view selection. Legacy renderers share `TreeStyle`, defaulting to built-in colors and using `base` for missing overrides. Close views use original slots. Other views aggregate plot inventory. Pack [green](tree-green.json) and [gold](tree-gold.json) [separately](../../schemas/README.md#tree-colors). Decorative forests and illustrations ignore this palette.

[treeModel.ts](treeModel.ts) selects species from `TreeAppearance` by original plot coordinates and stable ID. Highest score wins, then lowest ID. Stock, slot and screen coordinates cannot change species. Draw close, medium and distant [species](../../schemas/README.md#tree-models-and-species) with 9, 7 and 5 sides. The 2D projection uses the distant model. Only draw where wood is already visible.

After `treeAt` selects a species, [seasonal models](../../schemas/README.md#seasons-and-canopy-snow) read the host environment at the original coordinates. Both dimensions share colors, leaf loss and snow selection. Split visible snowy slopes at adjacent crown base heights. Bare trees use 8, 6 or 4 primary branches by distance, with one fork per near branch and snow on upper surfaces only. Island rendering requires `face`, `tier` and `box`. Keep original picking outlines.

[variety.ts](variety.ts) shares coordinate and ID selection between trees and ore. [ore.ts](ore.ts) draws close piles and simplified rocks from [ore parameters](../../schemas/README.md#ground-and-ore). Stock determines only existing points and counts. New edges may differ from [original hit areas](https://github.com/BuildAIWorld/web/blob/main/src/engine/parcelScene.ts). [parcel.ts](parcel.ts) uses [dark mountain rock](../terrain/README.md#mountains-on-revealed-plots) for shadows at the original plot. Mountains never define gathering points or ore shapes.

[Parent guide](../README.md) · [Contributor instructions](../../AGENTS.md)

deposit accepts a final detail of near (default), far or hit. The hit mesh retains the original silhouette at the sampled height. Keep it separate from the visible bark, roots, crowns, exposed rock and crystal faces. On sloping ground each near root end and satellite rock samples its own footprint. Use the far option outside the immediate walking neighborhood.

Near trees use offset buds or folded sprays, with cut branches on leafless variants. [Ore](ore.ts) separates the built-in far model from the full picking shell. The distant form retains the core and two crystals. Catalog rocks use their own facet count and optional crystal. Contact shading is confined to the visible model. The map uses the seasonal crown split and a shaded face.

For [surveyed terrain](../terrain/README.md#surveyed-terrain), pass the matching SurveyedTile as the optional seventh argument to deposit for near, far and hit geometry. The node remains plot-local. The shared sample sets height for roots, ore, shadows and hit hulls. Shadow and root offsets clamp to the plot boundary. Omitting the tile retains parcelSurface behaviour.

On surveyed plots, near trees use a bent trunk, forked limbs and offset crown sprays. The built-in narrow conifer and birch profiles use the same slot seed at both distances. Catalogues keep their supplied profiles. Surveyed ore adds split seams, chips and oriented crystal groups, respecting zero crystal content. Near shadows sample the ground tint. The hit path retains the original resource geometry.
