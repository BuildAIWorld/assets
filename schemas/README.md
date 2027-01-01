# Official resource packs

[Asset guide](../README.md) · [Cottage validator](cottage.mjs) · [Types](cottage.d.mts) · [Packer](pack.mjs)

Use [preview and batch updates](#preview-and-batch-updates) to check multiple groups together. Cottages are for the official Vara home preview. Inventory trees support [seasons and snow](#seasons-and-canopy-snow), [species](#tree-models-and-species) and [legacy colors](#tree-colors). UTF-8 JSON may contain formatting whitespace. Spell keys and numbers as `JSON.stringify` would. Reject duplicate keys, unknown fields, extra dependencies, invalid encoding and exceeded limits.

## Single cottage

The [preview declaration](cottage.d.mts) describes the read-only `tiers/1` rows used by the [example house](../system/buildings/house.ts) and [drawing callback](../system/geometry.ts). Validate incoming bytes with `preview` before drawing.

- `cottage.json` is limited to 512 bytes and depth 1. Use `format: catalog/1`, `purpose: official/vara/home/cottage` and `capability: tiers/1`. `revision` is a strictly increasing positive safe integer. `length` counts content bytes. `sha256` is the lowercase hexadecimal digest and the filename.
- Each `tiers/1` item is limited to 4096 bytes and depth 3. Its `parts` array has 1–16 tapered boxes. Each row gives material, bottom center x/y/z, bottom width, height, bottom depth and top width. Integers are thousandths of a preview cell. Bottom dimensions and height must be positive. Top width ranges from zero to bottom width. Scale top depth proportionally. Keep x and z within ±500 and y within 0–1500. No assembly instructions. Allowed materials are `core:plaster`, `core:tile`, `core:brick`, `core:oak` and `core:glass`.
- Write compact content into an existing controlled directory, then atomically replace the catalog. After a crash, confirm no writer is active before clearing `.cottage.lock`. Retain old digest files. To restore an earlier look, repack it at a higher revision. Keep this directory separate from the static site and player data.

Run the integration examples from the common parent of assets, web and world-node after installing their dependencies. Keep environment variables in the same terminal. This example uses temporary storage.

```sh
export OFFICIAL_RESOURCES="$(mktemp -d)"
node assets/schemas/pack.mjs assets/system/buildings/cottage-1.json 1 "$OFFICIAL_RESOURCES"
npm --prefix web run build && npm --prefix world-node run build
WEB_DIST="$PWD/web/dist" node world-node/dist/index.js
```

Open http://127.0.0.1:3001/ and set `OFFICIAL_RESOURCES` to the same absolute path in a second terminal. Run the next command and keep the page in the foreground. Revalidation begins within about 30 seconds. Use a revision higher than any saved for this site.

```sh
node assets/schemas/pack.mjs assets/system/buildings/cottage-2.json 2 "$OFFICIAL_RESOURCES"
```

Run `npm --prefix web test && npm --prefix world-node test` from the common parent. Exclude organization submissions and private originals.

[Strict JSON parsing](json.mjs) bounds size and depth before parsing formats without free text. [The writer](publish.mjs) checks existing bytes, stores files by digest, locks out concurrent writers and switches the catalog last. Commands accept only developer-selected local files and controlled directories.

<a id="多变体更新"></a>

## Multiple cottages

[pack-group.mjs](pack-group.mjs) creates `index.json` alongside `cottage.json` with an independent revision sequence. Reuse the running node and temporary directory above. Supply the full desired list each time and increase the revision.

```sh
red=assets/system/buildings/cottage-1.json
blue=assets/system/buildings/cottage-2.json
node assets/schemas/pack-group.mjs 1 "$OFFICIAL_RESOURCES" red="$red" blue="$blue"
node assets/schemas/pack-group.mjs 2 "$OFFICIAL_RESOURCES" blue="$blue" red="$red"
node assets/schemas/pack-group.mjs 3 "$OFFICIAL_RESOURCES" blue="$blue"
```

Run one command at a time. Refocus the page or wait for each check. Look for alternating red and blue roofs, reversed order, then blue alone. At a higher revision an ID can point to a different file. Distinct IDs may share content. Legacy clients continue to use the last single-item catalog from `pack.mjs`.

[collection.mjs](collection.mjs) validates `catalog/2` up to 4096 bytes and depth 3. Keep the original purpose and capability. Use a positive safe integer revision. `entries` is an ordered list of 1–16 objects containing only `id`, `length` and `sha256`. IDs must be unique in their group and match `^[a-z][a-z0-9-]{0,47}$`. Single-item limits still apply. Validate all inputs before writing. Keep retired blobs locally. To revert, reference the desired content at a higher revision instead of deleting `index.json`.

<a id="树木配色"></a>

## Tree colors

[Validator](trees.mjs) · [Types](trees.d.mts) · [Packer](pack-trees.mjs) · [Drawing rules](../system/resources/README.md)

`trees.json` uses `catalog/2`, `official/vara/trees` and `tree-palette/1` with a single `wood-tree` entry. Limit both catalog and content to 4096 bytes and depth 3. Revisions are independent of cottages. Reuse the existing directory, writer lock, digest endpoint and running node. Try these updates one at a time.

```sh
node assets/schemas/pack-trees.mjs assets/system/resources/tree-green.json 1 "$OFFICIAL_RESOURCES"
node assets/schemas/pack-trees.mjs assets/system/resources/tree-gold.json 2 "$OFFICIAL_RESOURCES"
```

On a revealed plain with wood, compare walking, relief and a zoomed 2D map. Refocus or wait about 30 seconds in the foreground. The second version omits the map override and uses its base colors across views. Repeat with higher revisions. Decorative home forests stay unchanged.

Only `format` (`tree-palette/1`), `id` (`wood-tree`), `base` and `views` are allowed. Supply six `#RRGGBB` values in order for trunk, root, lower, middle, upper and top canopy. `views` can be empty or override complete six-color sets. No scripts or extra fields. Palettes cannot change primitive counts, shapes, placement or collisions.

| Drawing | Keys in `views` | Canopy layers |
| --- | --- | --- |
| Walking, conical | cone, pine | Lower, middle, upper, top |
| Walking, rounded | round, gold | Lower, middle, top |
| Plot preview | relief | Lower, top |
| Island and exploration | island, sunny, zone0, zone1, zone2 | Lower, middle, top |
| 2D map | map | Lower, middle, top |

Run `npm --prefix web test && npm --prefix world-node test`.

<a id="树木造型与品种"></a>

## Tree models and species

[Packer](pack-models.mjs) · [Shared packing](pack-collection.mjs) · [Validator](trees.mjs) · [Pine](../system/resources/pine.json) · [Maple](../system/resources/maple.json)

Reuse the configured `OFFICIAL_RESOURCES` and node. Each command declares the full species list. Wait for focus or a scheduled check between commands. These revisions assume an empty tree model catalog. Increase them for an existing catalog.

```sh
pine=assets/system/resources/pine.json
maple=assets/system/resources/maple.json
node assets/schemas/pack-models.mjs 1 "$OFFICIAL_RESOURCES" pine="$pine"
node assets/schemas/pack-models.mjs 2 "$OFFICIAL_RESOURCES" pine="$pine" maple="$maple"
node assets/schemas/pack-models.mjs 3 "$OFFICIAL_RESOURCES" maple="$maple" pine="$pine"
node assets/schemas/pack-models.mjs 4 "$OFFICIAL_RESOURCES" maple="$maple"
```

`tree-models.json` keeps `catalog/2`, `official/vara/trees` and the ID and digest rules. The capability is `tree-model/1`. Allow 1–16 species. Each item and the catalog are limited to 4096 bytes and depth 3. IDs appear only in catalog entries. Keep an ID when replacing its file. Assign a new ID for a new species. Content may be shared. Restore earlier styles by referencing older files at higher revisions.

| JSON field | Meaning and range |
| --- | --- |
| `format`, `colors` | `tree-model/1` and six `#RRGGBB` colors for trunk, root and four canopy layers |
| `height`, `trunk` | 850–1100 thousandths of the view height and 60–180 thousandths of the supplied crown width respectively |
| `base`, `near`, `far` | Require `base`. Missing near or far outlines use the same item’s base. Previews use base and the map uses far. |

Use integers. Each outline has 1–8 layers from bottom to top, represented by `[bottom, height, bottomWidth, topWidth, colorSlot]`. Scaled height and supplied crown width each equal 1000. The first bottom is 180–500. Layer height is at least 40. Successive bottoms and tops each increase strictly, without gaps. The last top equals 1000. Bottom widths are 60–1000 and top widths 0–1000. At least one width must reach 450. Color slots are 0–3. Only axisymmetric layered outlines are supported. Exclude coordinates, code, arbitrary meshes and interactions.

Old clients keep using `trees.json`. A new client tries colors only after an initial model catalog 404. Removing the catalog after adoption cannot downgrade the client. Species selection uses public plots and never changes wood counts or gathering.

<a id="树木季节与积雪"></a>

## Seasons and canopy snow

[Maple](../system/resources/maple-seasonal.json) · [Pine](../system/resources/pine-seasonal.json) · [Validator](trees.mjs) · [Packer](pack-models.mjs)

Use the existing controlled directory. Include the full ID list and increase the revision each time. Without `--seasonal` the packer accepts only version 1 models.

```sh
pine=assets/system/resources/pine-seasonal.json
maple=assets/system/resources/maple-seasonal.json
node assets/schemas/pack-models.mjs --seasonal 1 "$OFFICIAL_RESOURCES" pine="$pine" maple="$maple"
```

`tree-models-v2.json` keeps `catalog/2` and `official/vara/trees`. Capability and item format are `tree-model/2`. Items can nest to depth 4. Counts, size, base colors and outlines follow [version 1](#tree-models-and-species). Only these optional fields are added.

- `seasons` can define `spring`, `summer`, `autumn` and `winter`. Each entry needs at least one field. `colors` replaces all six colors and boolean `bare` controls leaf loss. Defaults are the item’s base colors and leaves.
- `snow` is a single `#RRGGBB` color used only when the host supplies canopy snow. Without a color, omit snow. A base style can show snow even without a season.

Version 2 advances independently. Older clients keep their own catalogs. Clients that adopt version 2 reject older formats. Retain IDs when updating species. Exclude plots, current weather, quantities and logic.

<a id="地表与矿石"></a>

## Ground and ore

[pack-landscape.mjs](pack-landscape.mjs) shares the directory, digest addressing and atomic writes with trees and cottages. Use an existing `OFFICIAL_RESOURCES`. Increment the revision and list the full group after changes. Omit removed species but retain ground and at least one ore type.

```sh
node assets/schemas/pack-landscape.mjs 1 "$OFFICIAL_RESOURCES" \
  ground=assets/system/terrain/ground.json \
  slate=assets/system/resources/slate.json \
  ochre=assets/system/resources/ochre.json
```

The [catalog](collection.mjs) `landscape.json` uses `catalog/2`, `official/vara/landscape` and `landscape/1`. The fixed ID `ground` identifies one `kind: ground` item. Another 1–15 stable IDs identify `kind: ore` items. Digests cannot cross categories. Each item and catalog allow 4096 bytes and depth 3. Items use `landscape/1`. Follow the [types](landscape.d.mts) and [validator](landscape.mjs). Colors use `#RRGGBB` and ratios use integer thousandths.

- [Ground](../system/terrain/ground.json) requires `base` for each of `grass`, `soil` and `sand`. Optional palettes are `spring`, `summer`, `autumn`, `winter`, `wet` and `snow`. The first three colors are ground, shadow/dark patches and highlights. Grass adds two blade colors and two flower colors. `grassHeight` ranges from 400 to 1500. Prepared plots use soil. See [terrain rules](../system/terrain/README.md) for wet and snow priority.
- [Slate](../system/resources/slate.json) and [ochre](../system/resources/ochre.json) supply `colors` for body, top, crystal and tip. `width` is 750–1150, `height` 650–1250, `facets` 4–8 and `crystal` 0–1250. Zero disables crystals. Keep the original ID when changing appearance.
- Check canvas `data-landscape`. `verified-<revision>` means active, `stale` preserves the last valid view and `builtin-fallback` means no usable group. Run `npm --prefix web test && npm --prefix world-node test`.

<a id="山体与坡面积雪"></a>

## Mountains and slope snow

[pack-mountains.mjs](pack-mountains.mjs) uses the same controlled directory and atomic writes. Use a dedicated existing `OFFICIAL_RESOURCES`. Increment the revision and list every species to retain. Ground and ore need no repacking.

```sh
node assets/schemas/pack-mountains.mjs 1 "$OFFICIAL_RESOURCES" \
  spire=assets/system/terrain/spire.json mesa=assets/system/terrain/mesa.json
```

The [catalog](collection.mjs) `mountains.json` uses `catalog/2`, `official/vara/mountains` and `mountain/1` with 1–16 distinct stable IDs. Both catalog and individual items allow 4096 bytes and depth 3. Each item uses `mountain/1`. See [mountainModel](landscape.mjs) and the [types](landscape.d.mts).

- [Spire](../system/terrain/spire.json) and [mesa](../system/terrain/mesa.json) use four `#RRGGBB` values in `palette.base` for floor, dark rock, midtone and light rock. Optional `spring`, `summer`, `autumn`, `winter` and `wet` palettes have the same shape. `snow` contains dark and light snow colors.
- In integer thousandths, `height` is 600–1200, `summit` is 0–700 of base width and `snowLine` is 200–850 of peak height. Use 2–5 `layers` and 5–9 `facets`. See [distant drawing rules](../system/terrain/README.md#mountains-on-revealed-plots).
- Inspect `data-mountains` with the same states as `data-landscape`. Run `npm --prefix web test && npm --prefix world-node test` to check formats, delivery, caching and drawing.

<a id="水域与冰雪覆盖"></a>

## Water, ice and snow

[pack-water.mjs](pack-water.mjs) creates an independent `water.json`. Use an existing dedicated directory. Increase the revision and list all styles to retain. Other groups need no repacking.

```sh
node assets/schemas/pack-water.mjs 1 "$OFFICIAL_RESOURCES" \
  default=assets/system/terrain/default.json river=assets/system/terrain/river.json \
  lake=assets/system/terrain/lake.json sea=assets/system/terrain/sea.json \
  ocean=assets/system/terrain/ocean.json
```

The [catalog](collection.mjs) uses `catalog/2`, `official/vara/water` and `water/1`. Supply 1–16 distinct IDs including `default`. Start with a lowercase letter, then use lowercase letters, digits or hyphens up to 48 characters total. Each item and catalog allow 4096 bytes and depth 3. Follow [waterModel](landscape.mjs) and its [types](landscape.d.mts).

- `format` is `water/1`. Choose `stream`, `ripple` or `swell` for `pattern`. `density` is an integer from 4 to 12 and `length` is 600–1300 in integer thousandths.
- `palette.base` contains shallow water, deep water and three wave colors. Optional `spring`, `summer`, `autumn` and `winter` sets match it. `ice` contains rim, surface and highlight. `snow` contains dark and light colors. All colors use `#RRGGBB`.
- The [default sample](../system/terrain/default.json) covers missing and removed styles. Check the five views and `data-water` against the [water rules](../system/terrain/README.md#water-ice-and-snow). Run `npm --prefix web test && npm --prefix world-node test`.

<a id="成品预览与批量更新"></a>

## Preview and batch updates

Run from the common parent with Node 24.18 and the installed, built dependencies. Use only official developer data. Preparation requires no server, wallet or login. Use three separate controlled locations for staging, preview output and the node’s `OFFICIAL_RESOURCES`, all outside the project and site root.

The function prepares five current catalogs. After edits use a higher revision and a new empty staging directory. For a single purpose, stage just that group with its packer. Each catalog must include all retained items. Give compatible additions new stable IDs. Legacy `cottage.json`, `trees.json` and `tree-models.json` can also be previewed and updated separately.

```sh
pack_official_samples() (
  set -eu
  v=$1
  stage=$2
  system=assets/system
  node assets/schemas/pack-group.mjs "$v" "$stage" \
    red="$system/buildings/cottage-1.json" blue="$system/buildings/cottage-2.json" || exit 1
  node assets/schemas/pack-models.mjs --seasonal "$v" "$stage" \
    pine="$system/resources/pine-seasonal.json" maple="$system/resources/maple-seasonal.json" || exit 1
  node assets/schemas/pack-landscape.mjs "$v" "$stage" \
    ground="$system/terrain/ground.json" slate="$system/resources/slate.json" ochre="$system/resources/ochre.json" || exit 1
  node assets/schemas/pack-mountains.mjs "$v" "$stage" \
    spire="$system/terrain/spire.json" mesa="$system/terrain/mesa.json" || exit 1
  node assets/schemas/pack-water.mjs "$v" "$stage" \
    default="$system/terrain/default.json" river="$system/terrain/river.json" lake="$system/terrain/lake.json" \
    sea="$system/terrain/sea.json" ocean="$system/terrain/ocean.json"
)

digest=
stage="$(mktemp -d)"
output="$(mktemp -d)/preview.html"
pack_official_samples 1 "$stage" &&
  digest="$(web/node_modules/.bin/tsx web/test/preview.ts "$stage" "$output")" &&
  printf '%s\n' "$output" "$digest"
```

Open the generated HTML locally and check purposes, revisions, entries, images and the batch digest. Discard the staging directory if preparation failed. For rehearsal, set `OFFICIAL_RESOURCES` to a new empty temporary directory. For a running node use its configured absolute path. After review run this command in the same terminal.

```sh
node assets/schemas/official.mjs "$stage" "$OFFICIAL_RESOURCES" "$digest"
```

[official.mjs](official.mjs) reads only registered catalog names and declared digest files. It rejects empty batches, links, damaged content, invalid purposes and exceeded limits. Each file is checked for byte length, SHA-256 and official format. The batch SHA-256 covers concatenated catalog names and catalog digests in registration order. It ties the [Web preview](https://github.com/BuildAIWorld/web/blob/main/test/README.md#offline-preview) to the installation but cannot authorize publication. Extra files are neither previewed nor copied.

Installation rereads the staging directory, verifies the batch digest and uses the same checked bytes. [publish.mjs](publish.mjs) holds the single-writer lock, preflights all target revisions, writes or verifies every body, then atomically switches each catalog. Unlisted purposes remain unchanged. Catalogs refresh independently, so views can briefly reflect different revisions across groups. After a disk failure inspect each revision, repack at a higher revision, preview and install again. Reverts also require a higher revision. Older clients read only supported catalogs.

For standalone packing from this repository, omit the `assets/` prefix on tools and input paths. Preview generation still uses the Web tools.


[Parent guide](../README.md) · [Contributor instructions](../AGENTS.md)

The optional runtime field `Environment.frost` is a visual ground override. It does not change any downloadable catalog or its digest.
