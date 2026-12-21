# 官方小屋、树木、地表、矿石、山体与水域数据

[公共素材库](../README.md) · [运行时校验](cottage.mjs) · [类型](cottage.d.mts) · [本地打包](pack.mjs)

[成品预览与批量更新](#成品预览与批量更新)可一次核对多个用途。小屋仅供官方 Vara 首页预览。库存树木支持[季节与积雪](#树木季节与积雪)、[树形和品种](#树木造型与品种)以及[旧版配色](#树木配色)。UTF-8 JSON 允许排版空白，键名和数值采用 JSON.stringify 的拼写。重复键、未知字段、额外依赖、非法编码或超限均拒绝。

- 清单 cottage.json 限 512 字节、深度 1。format 为 catalog/1，purpose 为 official/vara/home/cottage，capability 为 tiers/1，revision 为递增正安全整数，length 为内容字节数，sha256 为小写十六进制摘要，同时是文件名。
- 作品限 4096 字节、深度 3。format 为 tiers/1，parts 为 1 至 16 个方台。每项依次为材质、底面中心 x/y/z、底宽、高、底深、顶宽。整数单位是预览格的千分之一。底宽、高、底深为正，顶宽从 0 到底宽，顶深同比例缩放。整体 x/z 在 ±500 内，y 在 0 到 1500 内。无拼接指令。材质仅 core:plaster、core:tile、core:brick、core:oak、core:glass。
- 生成工具向已有的受控目录写入压紧的内容，最后原子替换清单。单写者锁 .cottage.lock 在异常退出后需确认无写入进程再清理。保留旧摘要文件，回退外观用更高修订重新打包旧数据。不可把目录放进 Web 静态根或与玩家数据混用。

在工作区根执行，保留同一终端的环境变量。测试目录位于系统临时区。

```sh
export OFFICIAL_RESOURCES="$(mktemp -d)"
node assets/schemas/pack.mjs assets/system/buildings/cottage-1.json 1 "$OFFICIAL_RESOURCES"
npm --prefix web run build && npm --prefix world-node run build
WEB_DIST="$PWD/web/dist" node world-node/dist/index.js
```

打开 http://127.0.0.1:3001/ 。在另一终端将 OFFICIAL_RESOURCES 指向同一绝对路径，再执行以下命令。保持首页在前台，约 30 秒内开始复查。复测同一站点时修订号应高于浏览器已保存的记录。

```sh
node assets/schemas/pack.mjs assets/system/buildings/cottage-2.json 2 "$OFFICIAL_RESOURCES"
```

从工作区根执行 `npm --prefix web test && npm --prefix world-node test`。不接受组织投稿或私人原件。

[严格 JSON 解析](json.mjs)在解析前限制字节和嵌套深度，适用于没有自由文本的受限格式。[内容写入](publish.mjs)负责按摘要落盘、检查已有内容、单写者锁与最后切换清单。命令入口只接受开发者指定的本地输入文件和受控目录。

## 多变体更新

[pack-group.mjs](pack-group.mjs) 在同一 OFFICIAL_RESOURCES 目录生成 index.json。与旧版 cottage.json 的修订号独立。以下命令在工作区根执行，沿用上文的节点和临时目录。每次提供完整的目标列表，修订号必须递增。

```sh
red=assets/system/buildings/cottage-1.json
blue=assets/system/buildings/cottage-2.json
node assets/schemas/pack-group.mjs 1 "$OFFICIAL_RESOURCES" red="$red" blue="$blue"
node assets/schemas/pack-group.mjs 2 "$OFFICIAL_RESOURCES" blue="$blue" red="$red"
node assets/schemas/pack-group.mjs 3 "$OFFICIAL_RESOURCES" blue="$blue"
```

逐条执行并等待首页聚焦或定时更新，依次观察红蓝交替、调换顺序、仅蓝顶。相同 ID 可以在更高修订中换文件。不同 ID 可共用同一内容。旧客户端仍使用 pack.mjs 生成的最近单件清单。

[collection.mjs](collection.mjs) 校验 catalog/2，目录限 4096 字节、深度 3。purpose、capability 与首轮一致，revision 为正安全整数。entries 是 1 至 16 项有序列表，每项仅有 id、length、sha256。id 为小写字母开头的 1 至 48 位小写字母、数字或连字符，组内唯一。每个文件继续遵循上面的单件限制。写入前校验所有输入，失效的摘要文件保留在本地。不要用删除 index.json 的方式回退，应用更高修订重新引用正确内容。

## 树木配色

[格式校验](trees.mjs) · [类型](trees.d.mts) · [打包](pack-trees.mjs) · [绘图定义](../system/resources/README.md)

独立目录 trees.json 使用 catalog/2，purpose 为 official/vara/trees，capability 为 tree-palette/1，只有一个 ID 为 wood-tree 的条目。目录和内容分别限 4096 字节、深度 3。修订号独立于小屋。共用受控目录、写锁和按摘要取件的接口。沿用上文的 OFFICIAL_RESOURCES 和节点启动方式。在根目录逐条运行两版样例，使用已经存在的目录。

```sh
node assets/schemas/pack-trees.mjs assets/system/resources/tree-green.json 1 "$OFFICIAL_RESOURCES"
node assets/schemas/pack-trees.mjs assets/system/resources/tree-gold.json 2 "$OFFICIAL_RESOURCES"
```

在已有木材的已揭晓平原切换实地、立体预览与放大后的二维地图。窗口重新聚焦或在前台等待约 30 秒可复查。第二版省略地图覆盖，所有视图使用它的基础配色。重新演练需使用更高修订。首页装饰林不会变化。

内容只含 format（tree-palette/1）、id（wood-tree）、base 和 views。base 是六个 #RRGGBB 颜色，依次为树干、根部、下层、中层、上层、树冠顶。views 是可为空的对象，允许覆盖下表中的整组六色。禁止新增字段和脚本。图元数、形状、分布与碰撞不受配色控制。

| 画法 | views 键 | 使用的树冠层 |
| --- | --- | --- |
| 漫游锥形 | cone、pine | 下、中、上、顶 |
| 漫游圆冠 | round、gold | 下、中、顶 |
| 局部预览 | relief | 下、顶 |
| 岛屿与探索 | island、sunny、zone0、zone1、zone2 | 下、中、顶 |
| 二维地图 | map | 下、中、顶 |

在根目录运行 `npm --prefix web test && npm --prefix world-node test`。

## 树木造型与品种

[生成命令](pack-models.mjs) · [共享打包逻辑](pack-collection.mjs) · [格式校验](trees.mjs) · [松树](../system/resources/pine.json) · [枫树](../system/resources/maple.json)

在根目录复用已配置的 OFFICIAL_RESOURCES 和运行中的节点。命令每次声明完整品种列表，等待前台窗口聚焦或定时复查后再执行下一步。示例从空树形目录开始，已有目录需递增修订。

```sh
pine=assets/system/resources/pine.json
maple=assets/system/resources/maple.json
node assets/schemas/pack-models.mjs 1 "$OFFICIAL_RESOURCES" pine="$pine"
node assets/schemas/pack-models.mjs 2 "$OFFICIAL_RESOURCES" pine="$pine" maple="$maple"
node assets/schemas/pack-models.mjs 3 "$OFFICIAL_RESOURCES" maple="$maple" pine="$pine"
node assets/schemas/pack-models.mjs 4 "$OFFICIAL_RESOURCES" maple="$maple"
```

tree-models.json 沿用 catalog/2、official/vara/trees、ID 和摘要规则，能力为 tree-model/1。1 至 16 个品种，每件与清单各限 4096 字节、深度 3。ID 只写在目录条目里，换文件保留 ID，添加品种给新 ID。可共用内容。替换旧外观需用更高修订引用旧文件。

| JSON 字段 | 范围与含义 |
| --- | --- |
| format、colors | 固定 tree-model/1，六个 #RRGGBB 颜色依次为树干、根部和 4 个树冠色 |
| height、trunk | 视图给定树高的 850 至 1100 千分比，树干宽为给定冠宽的 60 至 180 千分比 |
| base、near、far | 基础轮廓必需。近景、远景可选，缺项直接使用同件 base。地块预览读 base，二维地图使用远景轮廓 |

数值均为整数。每个轮廓从下到上 1 至 8 层，每层为 `[底高, 层高, 底宽, 顶宽, 冠色槽]`。高以缩放后的总高度为 1000，宽以该视图给定冠宽为 1000。首层底高 180 至 500，层高至少 40，后续底高与顶高分别严格递增，层间不得留空，最后一层顶高恰为 1000。底宽 60 至 1000，顶宽 0 至 1000，至少一处宽度达到 450。冠色槽 0 至 3。仅支持轴对称分层轮廓，不接受坐标、代码、自由网格或交互声明。

旧客户端仍使用 trees.json。新客户端首次未见模型清单且明确收到 404 时才尝试配色版。采用模型后，删除目录不能回退至旧版。树种按公开地块选择，不影响木材库存和采集。

## 树木季节与积雪

[枫树样本](../system/resources/maple-seasonal.json) · [松树样本](../system/resources/pine-seasonal.json) · [校验](trees.mjs) · [打包](pack-models.mjs)

使用已有的受控 OFFICIAL_RESOURCES 目录。命令给出完整 ID 列表，每次更新要递增修订。未指定 --seasonal 时仍只接受第一版造型。

```sh
pine=assets/system/resources/pine-seasonal.json
maple=assets/system/resources/maple-seasonal.json
node assets/schemas/pack-models.mjs --seasonal 1 "$OFFICIAL_RESOURCES" pine="$pine" maple="$maple"
```

tree-models-v2.json 沿用 catalog/2 和 official/vara/trees。能力与单件 format 均为 tree-model/2，单件嵌套深度最多 4。数量、字节、基础六色和轮廓沿用[第一版限制](#树木造型与品种)。只增加下列可选字段。

- seasons 按 spring、summer、autumn、winter 选择。每项至少含一个字段，可用 colors 替换整组六色，用布尔 bare 控制落叶露枝。缺省取本件基础色和有叶形态。
- snow 是单个 #RRGGBB 雪色。宿主提供林冠积雪状态才使用。缺失时不画雪，季节未指定时仍可在基础外观上覆雪。

第二版清单独立升级。旧客户端继续用原清单，采用新版的客户端拒绝退回旧格式。更新同一树种请保留 ID。数据中不得携带地块、当前气候、数量或逻辑。

## 地表与矿石

[打包器](pack-landscape.mjs) 与树木、小屋共用受控目录、摘要寻址与原子写入。使用已有 OFFICIAL_RESOURCES 目录，在工作区根执行以下命令。修改素材后递增修订号并重新列出全组。删除品种时省去对应参数，地表和至少一个矿石品种必须保留。

```sh
node assets/schemas/pack-landscape.mjs 1 "$OFFICIAL_RESOURCES" \
  ground=assets/system/terrain/ground.json \
  slate=assets/system/resources/slate.json \
  ochre=assets/system/resources/ochre.json
```

[清单](collection.mjs) landscape.json 使用 catalog/2、official/vara/landscape、landscape/1。固定 ID ground 对应 kind 为 ground 的一件地表，另外 1 至 15 个稳定 ID 均对应 kind 为 ore 的岩石。同一摘要不得跨类。清单与每件数据各限 4096 字节、深度 3。各件 format 均为 landscape/1。只接受[声明](landscape.d.mts)和[校验器](landscape.mjs)列出的字段。色值为 #RRGGBB，比例按千分数整数填写。

- [地表](../system/terrain/ground.json) 的 grass、soil、sand 都要有 base，可各自提供 spring、summer、autumn、winter、wet、snow。每组前三色依次是底色、阴影与暗斑、亮斑。草地另有两种草叶色和两种花色。grassHeight 范围 400 至 1500。已整地固定用 soil，湿雪覆盖按[地表规则](../system/terrain/README.md)选择。
- [青灰岩体](../system/resources/slate.json) 和[赭色岩体](../system/resources/ochre.json) 的 colors 依次为岩体、顶面、晶体、晶尖。width 为 750 至 1150，height 为 650 至 1250，facets 为 4 至 8，crystal 为 0 至 1250，0 关闭晶体。修改外观应保留原 ID。
- 在相关视图检查 canvas 的 data-landscape。verified- 加修订号表示已采用，stale 保留上次有效画面，builtin-fallback 表示未能取得可用组。运行 `npm --prefix web test && npm --prefix world-node test` 验证。

## 山体与坡面积雪

[打包器](pack-mountains.mjs) 复用受控目录和原子写入流程。示例在工作区根运行，OFFICIAL_RESOURCES 须指向已有的独立资源目录。修改样本后递增修订号，列出本组保留的全部品种。原地表和矿石不需要重打包。

```sh
node assets/schemas/pack-mountains.mjs 1 "$OFFICIAL_RESOURCES" \
  spire=assets/system/terrain/spire.json mesa=assets/system/terrain/mesa.json
```

[清单](collection.mjs) mountains.json 使用 catalog/2、official/vara/mountains、mountain/1，接受 1 至 16 个不同稳定 ID。清单及每件各限 4096 字节、深度 3。每件 format 为 mountain/1，字段由 [mountainModel](landscape.mjs) 和[类型定义](landscape.d.mts)限定。

- [尖峰](../system/terrain/spire.json)与[平顶岩台](../system/terrain/mesa.json)的 palette.base 为四个 #RRGGBB 色值，依次用于底面、暗岩、中间色和亮岩。可选 spring、summer、autumn、winter、wet 同形。snow 为雪面暗、亮两色。
- 整数千分比 height 为 600 至 1200，summit 为底宽的 0 至 700，snowLine 为相对峰高的 200 至 850。岩层 layers 为 2 至 5，棱面 facets 为 5 至 9。远景按[地形绘图规则](../system/terrain/README.md#已揭晓地块的山体)简化。
- 观察相关画布 data-mountains，状态含义与 data-landscape 相同。运行 `npm --prefix web test && npm --prefix world-node test` 检查格式、分发、缓存与绘图。

## 水域与冰雪覆盖

[打包器](pack-water.mjs) 生成独立的 water.json。示例在工作区根运行，OFFICIAL_RESOURCES 指向已有的独立资源目录。更新时递增修订号，并列出要保留的全部水面样式。无需重打包其他用途。

```sh
node assets/schemas/pack-water.mjs 1 "$OFFICIAL_RESOURCES" \
  default=assets/system/terrain/default.json river=assets/system/terrain/river.json \
  lake=assets/system/terrain/lake.json sea=assets/system/terrain/sea.json \
  ocean=assets/system/terrain/ocean.json
```

[清单](collection.mjs) 使用 catalog/2、official/vara/water、water/1，接受 1 至 16 个不同 ID，必须含 default。ID 以小写字母开头，其余为小写字母、数字或连字符，总长至多 48。每件和清单分别限 4096 字节、深度 3。[waterModel](landscape.mjs) 与[类型定义](landscape.d.mts)规定以下字段。

- format 为 water/1。pattern 选 stream、ripple 或 swell。density 为整数 4 至 12，length 为整数千分比 600 至 1300。
- palette.base 依次为浅水、深水及三种波纹色，spring、summer、autumn、winter 可选且同形。ice 为冰缘、冰面和亮色，snow 为暗、亮两色。每色均为 #RRGGBB。
- [通用样本](../system/terrain/default.json)承接未指定或已移除的样式。按[水面绘图规则](../system/terrain/README.md#水域与冰雪覆盖)检查五视图和画布 data-water。运行 `npm --prefix web test && npm --prefix world-node test` 检查格式、分发、缓存与绘图。

## 成品预览与批量更新

从工作区根运行。使用已安装依赖、已构建共享包的本机 Node 24.18。只处理开发团队维护的官方数据。准备工作不需要节点、钱包或登录。首次使用先按工作区说明构建依赖。暂存、预览输出和节点的 OFFICIAL_RESOURCES 使用三个分开的受控位置，均在项目和站点根以外。

下面的函数一次准备五份当前清单。修改样本后用更高的修订号和新的空暂存目录重复。仅改一种用途时，可改用上文相应打包命令，只把目标组打入暂存区。每份清单需列出本组所有保留项，加入兼容品种用新的稳定 ID。旧客户端专用的 cottage.json、trees.json、tree-models.json 也能单独预览和更新。

```sh
pack_official_samples() (
  set -eu
  v=$1
  stage=$2
  system=assets/system
  node assets/schemas/pack-group.mjs "$v" "$stage" \
    red="$system/buildings/cottage-1.json" blue="$system/buildings/cottage-2.json" || exit 1
  node assets/schemas/pack-models.mjs --seasonal "$v" "$stage" \
    pine="$system/resources/pine-seasonal.json" maple="$system/resources/maple-seasonal.json" || exit 1
  node assets/schemas/pack-landscape.mjs "$v" "$stage" \
    ground="$system/terrain/ground.json" slate="$system/resources/slate.json" ochre="$system/resources/ochre.json" || exit 1
  node assets/schemas/pack-mountains.mjs "$v" "$stage" \
    spire="$system/terrain/spire.json" mesa="$system/terrain/mesa.json" || exit 1
  node assets/schemas/pack-water.mjs "$v" "$stage" \
    default="$system/terrain/default.json" river="$system/terrain/river.json" lake="$system/terrain/lake.json" \
    sea="$system/terrain/sea.json" ocean="$system/terrain/ocean.json"
)

digest=
stage="$(mktemp -d)"
output="$(mktemp -d)/preview.html"
pack_official_samples 1 "$stage" &&
  digest="$(web/node_modules/.bin/tsx web/test/preview.ts "$stage" "$output")" &&
  printf '%s\n' "$output" "$digest"
```

先在本机浏览器打开输出的 HTML，核对用途、修订、条目、画面和批次摘要。若上一步失败，弃用该暂存区。演练可先将 OFFICIAL_RESOURCES 设为新的空临时目录。更新运行中节点时使用节点已配置的本地绝对路径，核对无误后在同一终端执行。

```sh
node assets/schemas/official.mjs "$stage" "$OFFICIAL_RESOURCES" "$digest"
```

[official.mjs](official.mjs) 只读固定名称的清单和声明的摘要文件，拒绝空批次、链接、坏件、非法用途及超限。逐件复算长度、SHA-256 和正式格式。按固定注册顺序对各清单名和清单摘要拼接计算批次 SHA-256，用于核对样稿和本地投放的一致性。摘要不代表发布授权。额外文件不预览、不复制。样稿生成见 [Web 离线工具](https://github.com/BuildAIWorld/web/blob/main/test/README.md#独立预览)。

投放重读暂存成品，批次摘要一致后使用同一批已检查字节。[写入器](publish.mjs) 持有原单写者锁，先预检所有目标修订，再写入或核对所有正文，最后逐份原子替换清单。未列用途保持不变。各清单独立生效和复查，跨用途可能短暂看到不同进度。中途发生磁盘故障时检查各修订，使用更高修订重新打包、预览和投放。回退也使用更高修订。旧客户端只读取其支持的清单。

以上联调命令从三个仓的共同上级执行。单独使用本仓时在仓根运行，去掉命令与输入文件的 assets/ 前缀。预览使用 Web 的本地工具。
