# 地形外观

[parcel.ts](parcel.ts) 绘制近景地表与地块接缝，[expedition.ts](expedition.ts) 绘制探索浮岛与地貌，[relief.ts](relief.ts) 绘制局部立体预览。[appearance.ts](appearance.ts) 共享配色和微缩树石布局。[atlas.ts](atlas.ts) 保存导航示意图的岸线、河流和道路，[peaks.ts](peaks.ts) 绘制山脊。树矿近景见 [resources](../resources/README.md)。不得决定地貌、产权或储量。

[系统素材索引](../README.md)

局部预览与探索浮岛的库存树木共用[树木定义](../resources/README.md)。预览读基础轮廓，探索使用原始地块坐标选择远景轮廓。更换品种只影响树木，地表、矿石、阴影与区域细节保留原色。

[appearance.ts](appearance.ts) 提供 Landscape、groundAt 与 rockAt。只对已知高程 1、2 使用[地表数据](ground.json)，按原坐标查宿主公开地表，未指定用草地，已整地用泥土。依次选已有雪色、湿色、季节色、基础色。漫游用草高、斑块与花色，雪面、泥土和沙地省略草丛。预览与探索复用底色、阴影和矿石选择，保留原地形高低、整地和权属细节。缺少清单沿用各自内置画法。

## 已揭晓地块的山体

[mountains.ts](mountains.ts) 的 mountainAt 从 Landscape.mountains 按已揭晓、未整地的原始高程 3 或 4 选取[山体数据](../../schemas/README.md#山体与坡面积雪)。按原始坐标和 ID 稳定选种，依次取湿润、季节、基础色组。只有 slopeSnow 为真时覆盖雪线以上的岩面。未提供山体组时其他组仍可生效。

drawPeak 将同一峰形沿雪线分段，雪前后复用相同轮廓。局部预览显示岩层，岛屿、探索详细层与近景碎岩最多六个侧面，探索简化层只取底色。rockFloor 绘制低碎岩、斑纹与分层侧壁，保留漫游地面和边界。mountainSymbol 复用峰顶比例和雪线。导航装饰山脊由 peaks.ts 单独维护。

## 水域与冰雪覆盖

[water.ts](water.ts) 的 waterAt 只为已揭晓、整数高程 0 至 −3 的水域选取 Landscape.water 中的[水面样式](../../schemas/README.md#水域与冰雪覆盖)。以原坐标读取 waterStyle，缺省或未命中时取 default。高程控制深浅，季节色缺失时取基础色。无水域组时保留原绘图。

drawWater 和 waterSymbol 按原坐标稳定生成静态波纹和不规则冰片。近景最多 25 片，简化绘图最多 6 片。waterIce 从 0 增至 10000 时逐步铺满水面，达到 1000 才在冰片内部绘制 iceSnow。满冰时省去波纹。漫游、地块预览与探索详细层使用分层图元，探索简化层只取汇总色。冰雪不改地块高度、拾取和通行。
