# 场景组合

[continents.ts](continents.ts) 组合大陆、河流、林地、花草、桥梁、码头和灯塔。[archipelago.ts](archipelago.ts) 组合导航群岛与海面。[island.ts](island.ts) 依据已探索输入绘制岛屿。[travelers.ts](travelers.ts) 定义行人与羊群的路线及服色。[motion.ts](motion.ts) 控制地图人物、海鸥、风车、水流和火山的运动曲线。导航图不作为真实地形或权属依据。

[系统素材索引](../README.md)

terrain 的可选第四参数接收小屋坐标和比例，提供时由调用方单独调用 drawCottage 批量绘制，否则沿用内置蓝图。两条路径共享随机序列与坐标变换。

[olympus.ts](olympus.ts) 通过 Part 图元和 Joint 变换定义 Council 首页六位守望者、山体、带凹槽的柱廊与动作。人物的织带和肩甲跟随胸部与上臂关节，柱头和垂幡跟随各自的神殿。silk 用于平滑的人物细节，fluted 用于神殿柱身。修改后复制到独立仓 council/src/olympus.ts 并用 cmp 核对。引擎、渲染与交互由 Council 负责，场景不提供链上事实。

[island.ts](island.ts) 的 landscape 可选接收[地表外观](../terrain/README.md)及已整地坐标集合，仅对已知平原更换底色。原高度表、装饰林、水面与未揭晓区域不从外观数据推断。

[island.ts](island.ts) 可按原始地块绘制[简化山脊](../terrain/README.md#已揭晓地块的山体)。绘制使用独立局部偏移，不改拾取高度、旗帜及树矿位置。

[island.ts](island.ts) 按原坐标绘制[水面和局部冰雪](../terrain/README.md#水域与冰雪覆盖)。冰面仅作外观覆盖，保留地块高度表与拾取坐标。
