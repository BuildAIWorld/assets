# 公共素材库

[系统素材索引](system/README.md) · [组织投稿边界](organizations/README.md) · [发布方案](https://github.com/BuildAIWorld/docs/blob/main/development/assets/community-assets.md)

先判断作品归谁维护，再选择目录。能在世界里看到某件作品，不代表有权将它提交到 GitHub。

| 归属与维护人 | 仓库位置 | 收录范围 |
| --- | --- | --- |
| 系统，由游戏开发团队评审和升级 | [system](system/README.md) | 开发方的角色、树木、矿石、地貌、场景、插画、特效、建筑和证件模板。可包含受信任的绘图代码 |
| 公共组织，由成员代表组织授权投稿 | [organizations](organizations/README.md) | 国家、政府、城市、社区的公共标志与建筑等。预留目录，尚未开放 PR 发布 |
| 个人玩家 | 仓库外 | 住宅、家具、定制形象、草稿、预览、外景副本及其依赖均不入库。 |

[schemas](schemas/README.md) 由开发团队维护，供未来校验公共包使用。它是格式规范，不增加作品归属类别。

## 如何判断代码放在哪里

- 换一棵树的造型、地图的森林画法、出生地缩略图或示例护照，查 [system](system/README.md)。即便画面由代码生成，也按同一规则归档。
- 调整网格构建、GPU 资源、相机、动画调度、命中检测和 UI 交互，查 [web](../web/README.md)。基础图元、通用控件、SDK 和第三方引擎按原职责维护。
- 改变哪里长树、储量、探索资格或权属，查[游戏算法](https://github.com/BuildAIWorld/packages/blob/main/game-core/README.md)与[链协议](https://github.com/BuildAIWorld/blockchain/blob/main/README.md)。素材只呈现输入，不能推导隐藏地块或决定交易结果。
- 开发团队提供的示例房屋归系统。组织授权发布的市政厅归组织。玩家用同一模板设计的住宅仍归玩家。归属或授权不明时不收录。

改动前阅读[开发约定](../AGENTS.md)，完成后运行 `npm run check` 和 `node scripts/check-directories.mjs`。[独立沙盘](../experiments/simulation/world-evolution/README.md)另跑 `npm run experiments:test`。
