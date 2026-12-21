# 系统素材索引

[公共素材库](../README.md) · [前端渲染适配](https://github.com/BuildAIWorld/web/blob/main/src/engine/README.md)

由开发团队维护。这里的绘图代码随客户端发布，按核心代码评审。不得引用钱包、链 SDK、前端应用状态、组织投稿包或私人数据。正式组织素材另走[组织流程](../organizations/README.md)。

| 要修改的外观 | 文件入口 |
| --- | --- |
| 24 款居民及其动作、世界地图上的行人、羊与海鸥、旧版动物头像 | [characters](characters/README.md) |
| 树木、矿石、岛屿资源缩略模型 | [resources](resources/README.md) |
| 实地地表、浮岛、山脊、河岸、地形配色和预览模型 | [terrain](terrain/README.md) |
| 大陆森林与花草、桥梁、码头、灯塔、群岛、人物路线与议事厅三维场景 | [scenes](scenes/README.md) |
| 村落、风车、示例住宅和材质颜色 | [buildings](buildings/README.md) · [materials](materials/README.md) |
| 帆船 | [vehicles](vehicles/README.md) |
| 水面、雾、火山、泡沫、出生光效与选中光圈 | [effects](effects/README.md) |
| 二维地图、探索雾层与独立推演沙盘 | [maps](maps/README.md) |
| 出生地缩略图、居民证等高线、账户山景与议事厅入口插画 | [illustrations](illustrations/README.md) |
| 旧版护照、印章、装饰笔迹与版式主题 | [templates](templates/README.md) |
| 品牌、网络图标 | [static](static/README.md)，唯一挂到 Vite 公开根路径的子目录 |
| 未来某大陆专属的外观 | [worlds](worlds/README.md)，预留 |

同一物体在不同尺度可以有独立画法。修改树木前先看[各视图对应文件](resources/README.md)。[geometry.ts](geometry.ts) 约定输出图元、局部变换和建筑绘制回调，[random.ts](random.ts) 只为视觉细节提供稳定随机序列。场景和 GPU 对象由客户端创建和释放。
