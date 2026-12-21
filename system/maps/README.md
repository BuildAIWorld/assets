# 地图绘图

[tiles.ts](tiles.ts) 绘制已揭晓的地块，[fog.ts](fog.ts) 生成通用雾层像素。独立[推演实验](https://github.com/BuildAIWorld/experiments/blob/main/simulation/world-evolution/README.md)使用 [sandbox.js](sandbox.js) 和 [sandboxRelief.js](sandboxRelief.js) 绘制图层与立体沙盘。正式地图的交互由前端维护，沙盘的投影、缓存与交互由实验模块维护。

[系统素材索引](../README.md)

[tiles.ts](tiles.ts) 仅对已揭晓平原、未整地且图块边长至少 17 像素的木材图标应用[共享树形或配色](../resources/README.md)。保留所有权标记、地表和雾层。

drawTile 可选接收 [Landscape](../terrain/appearance.ts)，使用公开地面配色。格宽至少 17 像素、未整地且有剩余矿石的平原显示岩体及可选晶体标记。未提供组时保留原画法。

未整地的山地图块可用[山体定义](../terrain/README.md#已揭晓地块的山体)选择底色，格宽至少 17 像素时绘制峰形与坡雪。权属标记沿用原顺序。

[tiles.ts](tiles.ts) 按[水面样式和冰雪](../terrain/README.md#水域与冰雪覆盖)绘制已揭晓水格。格宽至少 17 像素时显示波纹与冰片，小格仅使用汇总色。保留原权属和选中标记。
