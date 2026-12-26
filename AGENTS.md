# assets 开发约定

先读本仓 README、各级目录说明与上级工作区约定。共享文档只读本机同级 docs，按 docs/README.md 定位，缺失时询问，不自行拉取。修改前检查状态、暂存区与工作树。文档先行，功能、方案与新目录须先获授权。不得导入兄弟源码、私人原件或钱包数据。运行 npm run check 和 git diff --check。仅按用户指示提交和推送。

## 业务 SDK 与素材发布顺序

遵循[同仓分发规则](../docs/requirements/technical/resource-packs.md#业务-sdk-分发)。packages 只管理 protocol、game-core 等公共基础库。blockchain/<链> 与 assets 各自维护实现及对外 SDK，分别锁定内容或合约版本、SDK 版本与兼容范围。禁止向基础库或应用搬运业务实现。

合约先更新 docs 并确认，再改合约、测试、部署上链并发布 GitHub 版本，核对两者一致后才改 SDK。

素材需求或格式变更先更新 docs 并确认。制作后校验授权、规范和摘要，预览最终字节、验收并发布版本化内容，保留可回退版本。兼容的动态纯数据只切换已审核清单，禁止执行投稿代码。内置模型、纹理代码或接口变化再更新 assets SDK，禁止将私人原件和组织投稿打入 npm。

两类 SDK 均须独立构建、测试、审包并在空项目验证安装及类型。经授权由 GitHub Actions 发布到 npm，回读通过后受影响应用才能分别锁定版本、适配并回归。禁止新增兄弟源码、dist 或本地归档依赖。候选包只用于隔离验证，旧应用在迁移前保留原锁。发布、部署与推送单独授权。

Web、Council 和官网从 npm 精确锁定 @myaiworld/assets，提交对应锁文件。升级前核验正式归档摘要和独立安装，应用 CI 不检出素材仓制包。当前 world-node 与 Web 对齐 npm 版本，仅历史 game.json 检出保留旧包重建路径。

## npm 自动发布

按 [OPS-0020](../docs/development/devops/README.md#ops-0020) 执行。由本仓 GitHub Actions 的 [publish.yml](.github/workflows/publish.yml) 发布。`@myaiworld/assets` 用 `assets-sdk-vX.Y.Z`。只在 `sdk-package.mjs` 更新公开版本，禁止发布私有工作区。先审核素材权属与输入摘要，运行 `npm run check` 和 `npm run sdk:check`。

1. 手动更新公开包版本，验证测试、导出及隔离安装。将改动经授权推送到 main，普通推送与 PR 不会发布 npm。
2. 在 main 手动运行 `publish.yml`，将完整标签名填入 `candidate` 做只读演练。确认 CI、演练和待发布提交一致。演练不会发布。
3. 逐包、逐版本取得明确发布授权后，由管理员在已验证的 main 提交上创建并推送对应受保护标签。禁止移动或删除标签。仅 GitHub 托管的发布作业通过 npm Trusted Publishing（OIDC）发布已校验的归档并生成来源证明，禁止本地直接发版或使用长期 npm 令牌。
4. 等待 `verify` 从公共注册表回读，核对精确版本、SHA-512 和独立安装结果。相同版本且摘要一致仅复验，摘要冲突立即停止。超时先核实 npm 状态，禁止盲目重发。通过后才可升级消费端，发包不自动部署应用。
