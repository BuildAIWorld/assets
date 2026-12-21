# 公共素材库

[系统素材索引](system/README.md) · [组织投稿边界](organizations/README.md) · [发布方案](https://github.com/BuildAIWorld/docs/blob/main/development/assets/community-assets.md)

先判断作品归谁维护，再选择目录。能在世界里看到某件作品，不代表有权将它提交到 GitHub。

| 归属与维护人 | 仓库位置 | 收录范围 |
| --- | --- | --- |
| 系统，由游戏开发团队评审和升级 | [system](system/README.md) | 开发方的角色、树木、矿石、地貌、场景、插画、特效、建筑和证件模板。可包含受信任的绘图代码 |
| 公共组织，由成员代表组织授权投稿 | [organizations](organizations/README.md) | 国家、政府、城市、社区的公共标志与建筑等。预留目录，尚未开放 PR 发布 |
| 个人玩家 | 仓库外 | 住宅、家具、定制形象、草稿、预览、外景副本及其依赖均不入库。 |

[schemas](schemas/README.md) 由开发团队维护，用于校验官方首页小屋、库存树木、地表、矿石、山体和水域的外观数据。它是格式规范，不增加作品归属类别。

## 如何判断代码放在哪里

- 换一棵树的造型、地图的森林画法、出生地缩略图或示例护照，查 [system](system/README.md)。即便画面由代码生成，也按同一规则归档。
- 调整网格构建、GPU 资源、相机、动画调度、命中检测和 UI 交互，查 [web](https://github.com/BuildAIWorld/web/blob/main/README.md)。基础图元、通用控件、SDK 和第三方引擎按原职责维护。
- 改变哪里长树、储量、探索资格或权属，查[游戏算法](https://github.com/BuildAIWorld/packages/blob/main/game-core/README.md)与[链协议](https://github.com/BuildAIWorld/blockchain/blob/main/README.md)。素材只呈现输入，不能推导隐藏地块或决定交易结果。
- 开发团队提供的示例房屋归系统。组织授权发布的市政厅归组织。玩家用同一模板设计的住宅仍归玩家。归属或授权不明时不收录。

改动前阅读[开发约定](AGENTS.md)，完成后运行 `npm run check`。[独立沙盘](https://github.com/BuildAIWorld/experiments/blob/main/simulation/world-evolution/README.md)另跑 `npm --prefix ../experiments test`。

## 工作区入口

Web 从 [models.ts](models.ts) 使用三维模型、图元接口及特效，从 [islands.ts](islands.ts) 使用岛屿布局，从 [mapArt.ts](mapArt.ts) 使用地表配色，从 [interface.ts](interface.ts) 使用插画和证件。account.css、cards.css、folio.css 仅转接可信样式。图标由 Vite 单独挂载。以上随构建发布，[首页小屋](schemas/README.md#多变体更新)、[库存树木配色](schemas/README.md#树木配色)、[树木品种](schemas/README.md#树木造型与品种)、[季节变体](schemas/README.md#树木季节与积雪)、[地表和矿石](schemas/README.md#地表与矿石)、[山体](schemas/README.md#山体与坡面积雪)与[水面](schemas/README.md#水域与冰雪覆盖)支持运行时更换。

维护者可对已打包的官方清单做[独立校验、离线预览和批量更新](schemas/README.md#成品预览与批量更新)。只交付受限 JSON。样稿保存在项目和资源服务根之外。

## 独立构建

Node 24 下执行 `npm ci && npm run check`，再用 `npm pack` 生成私有包。dist 提供四个受信程序入口，另含样式、图标、官方示例 JSON 与 schemas 校验工具。React 仅供界面使用。运行时更新仅接受校验后的纯数据，组织投稿和实验均不打包。

[My AI World](https://github.com/BuildAIWorld/my-ai-world) · [License](LICENSE) · GPL-3.0-or-later WITH Classpath-exception-2.0
