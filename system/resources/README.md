# 树木与矿石

| 视图 | 修改位置 |
| --- | --- |
| 漫游与采集近景 | [tree.ts](tree.ts)、[ore.ts](ore.ts) 绘制造型，[parcel.ts](parcel.ts) 按已知资源槽位选择尺寸与投影 |
| 岛屿远景 | [island.ts](island.ts) 绘制缩略树木与矿石，[岛屿场景](../scenes/island.ts) 绘制装饰松树 |
| 大陆与群岛导航 | [continents.ts](../scenes/continents.ts)、[archipelago.ts](../scenes/archipelago.ts) 的装饰植被 |
| 探索与局部预览 | [浮岛](../terrain/expedition.ts)、[立体预览](../terrain/relief.ts)、[出生地](../illustrations/BirthplaceThumbnail.tsx) |
| 平面地图与实验沙盘 | [maps](../maps/README.md) |

仅改变外观。资源剩余量由玩法数据给出，[采集交互](../../../frontend/src/engine/parcelLayout.ts)负责槽位与已采节点的对应。

[系统素材索引](../README.md)
