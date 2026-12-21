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
npm pack
```

The private package contains compiled entry points, styles, icons, official JSON examples and validation tools. React is needed only for the interface. The package excludes submissions and experiments. For the exact archives pinned by consumers, use the [hub’s build procedure](https://github.com/BuildAIWorld/my-ai-world/blob/main/scripts/README.md#rebuild-the-private-packages). Run the [independent sandbox](https://github.com/BuildAIWorld/experiments/blob/main/simulation/world-evolution/README.md) tests separately with `npm --prefix ../experiments test`.

<a id="工作区入口"></a>

## Package exports

| Source | What it supplies |
| --- | --- |
| [models.ts](models.ts) | 3D models, primitive interfaces and effects |
| [islands.ts](islands.ts) | Island layouts |
| [mapArt.ts](mapArt.ts) | Terrain palettes |
| [interface.ts](interface.ts) | Illustrations and document artwork |

`account.css`, `cards.css` and `folio.css` forward trusted styles. Vite mounts icons separately. Changes to these exports require a build. The running game can load restricted JSON for [cottages](schemas/README.md#multiple-cottages), [tree colors](schemas/README.md#tree-colors), [species](schemas/README.md#tree-models-and-species), [seasonal trees](schemas/README.md#seasons-and-canopy-snow), [ground and ore](schemas/README.md#ground-and-ore), [mountains](schemas/README.md#mountains-and-slope-snow) and [water](schemas/README.md#water-ice-and-snow). Follow [preview and batch updates](schemas/README.md#preview-and-batch-updates) to verify finished packs. Keep previews outside the repository and serving root.

<a id="如何判断代码放在哪里"></a>

## Where changes belong

- Change a tree, forest drawing, birthplace thumbnail, example home or passport in [system](system/README.md). This also applies to procedural artwork.
- Keep reusable primitives, controls, mesh construction, GPU resources, camera, animation scheduling, hit testing and interaction in [web](https://github.com/BuildAIWorld/web/blob/main/README.md).
- Keep placement, quantities, exploration and ownership in [game logic](https://github.com/BuildAIWorld/packages/blob/main/game-core/README.md) and [chain rules](https://github.com/BuildAIWorld/blockchain/blob/main/README.md). Artwork must never infer hidden plots or determine transaction outcomes.
- An authorized city hall belongs to its organization. A player's customization of a template stays private. Exclude anything with unclear ownership or authorization.

[Project hub](https://github.com/BuildAIWorld/my-ai-world) · [Contributor instructions](AGENTS.md) · [License](LICENSE) · GPL-3.0-or-later WITH Classpath-exception-2.0
