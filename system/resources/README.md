# 树木与矿石

| 视图 | 修改位置 |
| --- | --- |
| 漫游与采集近景 | [tree.ts](tree.ts)、[ore.ts](ore.ts) 绘制造型，[parcel.ts](parcel.ts) 按已知资源槽位选择尺寸与投影 |
| 岛屿远景 | [island.ts](island.ts) 绘制缩略树木与矿石，[岛屿场景](../scenes/island.ts) 绘制装饰松树 |
| 大陆与群岛导航 | [continents.ts](../scenes/continents.ts)、[archipelago.ts](../scenes/archipelago.ts) 的装饰植被 |
| 探索与局部预览 | [浮岛](../terrain/expedition.ts)、[立体预览](../terrain/relief.ts)、[出生地](../illustrations/BirthplaceThumbnail.tsx) |
| 平面地图与实验沙盘 | [maps](../maps/README.md) |

仅改变外观。资源剩余量由玩法数据给出，[采集交互](https://github.com/BuildAIWorld/web/blob/main/src/engine/parcelLayout.ts)负责槽位与已采节点的对应。

[系统素材索引](../README.md)

[trees.ts](trees.ts) 定义 wood-tree 的内置配色和视图选择。旧配色画法接收同一个 TreeStyle，未传入时使用内置。缺少单个覆盖时使用该定义的 base。近景按原槽位选外形，其他画法按地块库存汇总。两份[绿色](tree-green.json)和[金色](tree-gold.json)数据供[独立打包](../../schemas/README.md#树木配色)。装饰林和插画不读取该配色。

[treeModel.ts](treeModel.ts) 从 TreeAppearance 中按地块原始坐标和稳定 ID 选取品种。高分优先，同分按 ID 升序。不会用剩余量、槽位或屏幕坐标换种。三维按视图以 9、7、5 边图元绘制近、中、远轮廓，二维投影同件远景。形状和颜色来自[品种数据](../../schemas/README.md#树木造型与品种)。只处理已显示木材的地块，不产生世界状态。

[季节模型](../../schemas/README.md#树木季节与积雪)在 treeAt 选定品种后才读取宿主提供的原始坐标环境。三维和二维共用同一配色、落叶与雪层选择。按相邻树冠底高切分可见坡面的积雪，落叶时三维改画有限分枝，仅枝条上侧使用雪色。近、中、远景分别用 8、6、4 根主枝，近景每根增加一个分叉。岛屿资源绘图需提供 face、tier、box 三种图元。原始轮廓仍供拾取。

[variety.ts](variety.ts) 为库存树木和矿石共用原坐标与稳定 ID 的选择算法。[ore.ts](ore.ts) 依照[矿石参数](../../schemas/README.md#地表与矿石)分别绘制近景矿堆和简化岩体。库存只决定已有绘制点与数量。新造型不影响[原拾取轮廓](https://github.com/BuildAIWorld/web/blob/main/src/engine/parcelScene.ts)，边缘与点击范围可能略有不同。

[parcel.ts](parcel.ts) 也按原地块读取[山体暗岩色](../terrain/README.md#已揭晓地块的山体)绘制投影。山体清单不定义任何采集点或矿石造型。
