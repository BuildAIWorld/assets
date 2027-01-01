# My AI World · Public assets

[System art](system/README.md) · [Organization submissions](organizations/README.md) · [Resource formats](schemas/README.md) · [Publication policy](https://github.com/BuildAIWorld/docs/blob/main/development/assets/community-assets.md)

This repository contains official artwork, trusted drawing code and tools for validating resource packs. Check who owns each work and who may publish it before including it. Visibility in the game does not grant publication rights.

| Owner | Location and scope |
| --- | --- |
| Development team | [system](system/README.md) contains reviewed characters, trees, ore, terrain, scenes, effects, architecture, illustrations, templates and drawing code. |
| Public organizations | [organizations](organizations/README.md) reserves space for authorized symbols, public buildings and facilities. Submissions are closed. |
| Individual players | Keep homes, furnishings, custom characters, drafts, previews, exterior copies and all private dependencies outside the repository. |

<a id="独立构建"></a>

## Build and check

Use Node.js 24 from the repository root.

```sh
npm ci
npm run check
npm run sdk:check
npm run sdk:pack
```

The workspace stays private at 0.2.0. Plain npm pack produces the legacy workspace archive. For the exact historical inputs use the [hub’s build procedure](https://github.com/BuildAIWorld/my-ai-world/blob/main/scripts/README.md#rebuild-the-private-packages).

The models.js entry exports [surveyedSurface](system/terrain/README.md#surveyed-terrain) and [currentShader](system/effects/README.md#directed-water) for revealed terrain records. It also exports parcelSurface for shared walking heights and normals (height gradients), waterPaint for built-in or catalog water, and surfaceMotion for trusted Babylon material hooks. /gateway provides waterLight for the valley. drawExplorer offers an optional articulated rig and strideLength alongside the original limb method. See [characters](system/characters/README.md) for head geometry, clothing sections, joint stitching, gait inputs and motion checks. No time, GPU object or game state is stored in the package. See [terrain](system/terrain/README.md) for coordinate conventions.

[SDK packaging](sdk-package.mjs) builds the @myaiworld/assets 1.3.1 archive in temporary storage, prints the archive path, and never publishes. Review rights and diffs before changing individual SHA-256 entries in [the input list](sdk-inputs.json). Generate a digest with `shasum -a 256 path`. Only listed artwork, schemas, styles and model sources enter the build. [Consumer checks](sdk-check.mjs) install that archive in isolation, verify declarations and a browser build, and exercise content updates and rollback. React 19 and its matching types are required only for UI consumers.

The SDK uses earcut for triangulation. Its [island scene](system/scenes/island.ts), [resource drawings](system/resources/island.ts) and [building callbacks](system/geometry.ts) consume plain data. Game Core and Protocol are unnecessary even for type checking. Run `npm run sdk:check` to check the workspace lock, archive manifest, installed dependency tree, JavaScript and declarations for accidental game dependencies.

Run the [independent sandbox](https://github.com/BuildAIWorld/experiments/blob/main/simulation/world-evolution/README.md) tests separately with `npm --prefix ../experiments test`.

<a id="工作区入口"></a>

## Package exports

| Source | What it supplies |
| --- | --- |
| [Gateway art](system/scenes/planet.ts) | Import randomSource, ocean, archipelago and cirrus from `@myaiworld/assets/gateway`. |
| [Council scene](system/scenes/olympus.ts) | Import the guardian and mountain primitives from `@myaiworld/assets/council`. The separate `@myaiworld/assets/branding` export provides emblem, gameEmblem, gameWordmark, wordmark, quill and temple as SVG data URLs for browser and build tools. |
| [node.mjs](node.mjs) | Build tools import icons, sample, packer, inspectOfficial and installOfficial from `@myaiworld/assets/node`. Pass a group and ID to sample, for example `sample('terrain', 'ground')`. Run the path returned by `packer('landscape')` with Node. |
| [models.ts](models.ts) | 3D models, primitive interfaces and effects |
| [islands.ts](islands.ts) | Island layouts |
| [mapArt.ts](mapArt.ts) | Terrain palettes, sunlight and the optional [continuous atlas painter](system/maps/README.md) |
| [interface.ts](interface.ts) | Illustrations and document artwork |

`account.css`, `cards.css` and `folio.css` forward trusted styles. Use the icons path as the static directory. Browser consumers import the compiled .js subpaths and validators under /schemas. Keep /node outside browser bundles. Changes to these exports require a build. The running game can load restricted JSON for [cottages](schemas/README.md#multiple-cottages), [tree colors](schemas/README.md#tree-colors), [species](schemas/README.md#tree-models-and-species), [seasonal trees](schemas/README.md#seasons-and-canopy-snow), [ground and ore](schemas/README.md#ground-and-ore), [mountains](schemas/README.md#mountains-and-slope-snow) and [water](schemas/README.md#water-ice-and-snow). Follow [preview and batch updates](schemas/README.md#preview-and-batch-updates) to verify finished packs. Keep previews outside the repository and serving root.

<a id="如何判断代码放在哪里"></a>

## Where changes belong

- Change a tree, forest drawing, birthplace thumbnail, example home or passport in [system](system/README.md). This also applies to procedural artwork.
- Keep reusable primitives, controls, mesh construction, GPU resources, camera, animation scheduling, hit testing and interaction in [web](https://github.com/BuildAIWorld/web/blob/main/README.md).
- Keep placement, quantities, exploration and ownership in [game logic](https://github.com/BuildAIWorld/packages/blob/main/game-core/README.md) and [chain rules](https://github.com/BuildAIWorld/blockchain/blob/main/README.md). Artwork must never infer hidden plots or determine transaction outcomes.
- An authorized city hall belongs to its organization. A player's customization of a template stays private. Exclude anything with unclear ownership or authorization.

[Project hub](https://github.com/BuildAIWorld/my-ai-world) · [Contributor instructions](AGENTS.md) · [License](LICENSE) · GPL-3.0-or-later WITH Classpath-exception-2.0

## Publishing

Set the public SDK version in sdk-package.mjs. Keep the private workspace version unchanged. Run the [release workflow](.github/workflows/publish.yml) on main with the candidate tag (for example `assets-sdk-v1.0.1`) for a read-only rehearsal. After approval, an administrator creates the matching tag on the tested main commit. The separate OIDC job verifies and publishes the tested archive. The last job checks the registry digest and installs the exact release in isolation. Investigate delays or conflicts before retrying. Upgrade consumers only after verification succeeds.
