# assets 开发约定

先读本仓 README、各级目录说明与上级工作区约定。共享文档只读本机同级 docs，按 docs/README.md 定位，缺失时询问，不自行拉取。修改前检查状态、暂存区与工作树。文档先行，功能、方案与新目录须先获授权。不得导入兄弟源码、私人原件或钱包数据。运行 npm run check 和 git diff --check。仅按用户指示提交和推送。

## 业务 SDK 与素材发布顺序

遵循[同仓分发规则](../docs/requirements/technical/resource-packs.md#业务-sdk-分发)。packages 只管理 protocol、game-core 等公共基础库。blockchain/<链> 与 assets 各自维护实现及对外 SDK，分别锁定内容或合约版本、SDK 版本与兼容范围。禁止向基础库或应用搬运业务实现。

合约先更新 docs 并确认，再改合约、测试、部署上链并发布 GitHub 版本，核对两者一致后才改 SDK。

素材需求或格式变更先更新 docs 并确认。制作后校验授权、规范和摘要，预览最终字节、验收并发布版本化内容，保留可回退版本。兼容的动态纯数据只切换已审核清单，禁止执行投稿代码。内置模型、纹理代码或接口变化再更新 assets SDK，禁止将私人原件和组织投稿打入 npm。

两类 SDK 均须独立构建、测试、审包并在空项目验证安装及类型。经授权发布 npm，复验注册表包后受影响应用才能分别锁定版本、适配并回归。禁止新增兄弟源码、dist 或本地归档依赖。候选包只用于隔离验证，旧应用在迁移前保留原锁。发布、部署与推送单独授权。

Web、Council 和官网从 npm 精确锁定 @myaiworld/assets，提交对应锁文件。升级前核验正式归档摘要和独立安装，应用 CI 不检出素材仓制包。历史 game.json 与 world-node 继续保留原归档。

## npm 自动发布

遵循 [OPS-0020](../docs/development/devops/README.md#ops-0020)。只在 sdk-package.mjs 更新公开版本，禁止直接发布私有工作区。先审核素材权属和输入摘要，验证 sdk:check，并在 main 只读演练 publish.yml。逐版本获授权后由管理员推送 assets-sdk-vX.Y.Z，禁止移动或删除标签。仅发布作业使用 npm OIDC。回读失败先查注册表，禁止盲目重发。核实精确版本、摘要和隔离安装后才升级三端。
