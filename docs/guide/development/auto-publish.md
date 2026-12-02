# 自动发布

本文说明 `pro-design-vue` 从开发分支到 npm、GitHub Release 和文档站点的完整自动发布链路，以及日常操作、故障排查和恢复方法。

## 1. 总览

### 1.1 发布链路

```text
开发分支 dev
  │  提交代码，添加 changeset
  ▼
push dev
  │  合并 / 快进到 main
  ▼
push main
  │
  ├─ verify：安装、类型检查、lint、单测、构建、文档构建
  │
  └─ release：
       ├─ 有 changeset → changeset version → 生成 chore: release 版本 PR
       │                    └─ 合并 PR 到 main，再次触发 workflow
       └─ 无 changeset → release:publish
                          ├─ 幂等检查 npm 是否已有该版本
                          ├─ pnpm build
                          ├─ 从 CHANGELOG.md 提取 Release Notes
                          ├─ npm publish --provenance（OIDC，无 token）
                          ├─ 再次查询 npm registry 确认发布成功
                          └─ 创建 Git tag 与 GitHub Release
                                └─ release: published 触发文档部署
```

关键点：

- `main` 是唯一发布分支，推送到 `main` 是发布入口。
- `dev` 是日常开发分支，`dev` 的推送只触发 staging 文档部署，不发布 npm。
- 有 changeset 时第一次推送只生成版本 PR；版本 PR 合并后第二次推送才真正发布。

### 1.2 涉及的文件

| 文件 | 作用 |
| --- | --- |
| `.github/workflows/publish-npm.yml` | 发布主流程：verify + release |
| `.github/workflows/publish-docs-deploy.yml` | GitHub Release 发布后部署正式文档 |
| `.github/workflows/publish-docs-deploy-manual.yml` | 手动部署正式文档，用于恢复 |
| `.github/workflows/staging-docs.yml` | 推送 `dev` 后部署 staging 文档 |
| `.changeset/config.json` | Changesets 版本策略 |
| `scripts/release.ts` | 构建、npm publish、发布后校验、Release Notes 生成 |
| `scripts/__tests__/releaseAutomation.test.ts` | 发布配置的回归测试 |
| `packages/pro-design-vue/package.json` | 组件库版本号与发布配置 |
| `packages/pro-design-vue/CHANGELOG.md` | 发布说明来源 |
| `docs/security/dependency-alert-baseline.md` | 依赖告警基线与例外清单 |

### 1.3 运行版本

| 组件 | 版本 |
| --- | --- |
| Node | `22.23.5`，由 `.node-version`、`.nvmrc` 和所有 workflow 固定 |
| npm | 发布 job 安装 `npm@12` |
| pnpm | `10.34.9`，由根 `package.json` 的 `packageManager` 声明 |
| Changesets CLI | `3.1.0` |
| 组件库 engines | `>= 22`，不因 CI 升级而提高消费者最低版本 |

## 2. 一次性配置

### 2.1 npm Trusted Publishing

发布使用 GitHub Actions OIDC，不再使用长期 `NPM_TOKEN`。

在 npmjs.com 打开 `pro-design-vue` 包，进入 Settings → Trusted Publishing，添加发布者：

- Repository：`pro-design-vue/pro-design`
- Workflow file：`publish-npm.yml`
- Environment：留空

发布 workflow 必须保留：

```yaml
permissions:
  contents: write
  pull-requests: write
  id-token: write
```

禁止出现以下配置：

- `NPM_TOKEN` / `NODE_AUTH_TOKEN`
- `actions/setup-node` 的 `registry-url`

`registry-url` 会写入带占位符的 npm auth 配置，使 npm 不走 OIDC 流程。回归测试已锁定这些约束。

### 2.2 GitHub Secrets

| Secret | 用途 |
| --- | --- |
| `GITHUB_TOKEN` | Changesets 创建版本 PR、部署 GitHub Pages |
| `PRO_BOT_TOKEN` | 创建 GitHub Release（需要触发文档部署）、部署文档到 `pro-design-vue/staging` 仓库 |

不需要配置 npm token。

> GitHub 规定：用 `GITHUB_TOKEN` 触发的事件不会再启动其他 workflow（`workflow_dispatch` 和 `repository_dispatch` 除外）。因此 Release 必须通过 `PRO_BOT_TOKEN` 创建，否则 `release: published` 不会触发文档部署。标签创建仍可用 `GITHUB_TOKEN`。

### 2.3 分支保护

建议对 `main` 设置分支保护，要求 CI 通过后才允许合并。发布 PR 由 `changesets/action` 自动创建，标题与提交信息均为 `chore: release`。

## 3. 日常发布操作

### 3.1 开发并提交

在 `dev` 分支开发，提交信息需符合 conventional commits（commitlint 会校验）。

当有需要发布的改动时执行：

```bash
pnpm changeset
```

选择变更级别：

- `major`：不兼容变更
- `minor`：新增功能
- `patch`：修复问题

填写变更说明后，会生成 `.changeset/xxx.md`。该文件必须随代码一起提交。

### 3.2 推送并发起发布

```bash
git push origin dev
```

准备发布时，把 `dev` 合并或快进到 `main`：

```bash
git checkout main
git merge --ff-only dev
git push origin main
```

也可以从 `dev` 向 `main` 提 PR 并合并，效果相同。

### 3.3 第一次推送 main：生成版本 PR

如果仓库中存在 changeset：

- `changesets/action@v1` 执行 `pnpm changeset version && pnpm install --lockfile-only`
- 更新 `packages/pro-design-vue/package.json` 版本
- 更新 `packages/pro-design-vue/CHANGELOG.md`
- 同步 `pnpm-lock.yaml`
- 消费并删除对应 changeset 文件
- 创建标题为 `chore: release` 的 PR
- 此时不会发布 npm，也不会创建 GitHub Release

### 3.4 第二次推送 main：真正发布

合并版本 PR 到 `main` 后，再次触发 workflow。此时没有待消费 changeset：

- `changesets/action@v1` 执行 `publish: pnpm release:publish`
- `scripts/release.ts` 完成 npm 发布
- workflow 创建 Git tag 与 GitHub Release
- Release 发布后触发文档部署

## 4. 发布脚本细节

`pnpm release:publish` 对应 `scripts/release.ts`，流程如下。

### 4.1 读取版本

版本来自 `packages/pro-design-vue/package.json`，支持带或不带 `v` 前缀。

### 4.2 幂等检查

先执行 `npm view pro-design-vue@<version> version`：

- 若该版本已发布，打印 `pro-design-vue@<version> is already published, skipping npm publish` 并返回。
- 跳过分支不会输出 `New tag:`，避免被 `changesets/action@v1` 误判为新发布。

> `changesets/action@v1` 通过 stdout 中的 `New tag: pkg@version` 判定发布成功。因此该字符串只能在 registry 确认发布成功后输出。

### 4.3 构建与 Release Notes

- 执行 `pnpm build`，产物在 `dist/pro-design-vue`。
- 从 `packages/pro-design-vue/CHANGELOG.md` 提取当前版本对应的 section，写入根目录 `RELEASE_NOTES.md`。
- `RELEASE_NOTES.md` 已在 `.gitignore` 中，不应提交。
- 若 CHANGELOG 中没有对应版本，写入兜底文本 `Release <version>`。

Release Notes 提取保留 `### Minor Changes` 等子标题，只在同级或更高级标题处停止。

### 4.4 npm 发布与校验

在 `dist/pro-design-vue` 目录执行：

```bash
npm publish --provenance
```

发布后调用：

```bash
npm view pro-design-vue@<version> version --registry=https://registry.npmjs.org
```

最多校验 3 次，每次间隔 5 秒，以覆盖 registry 传播延迟。只有校验通过才会输出：

```text
New tag: pro-design-vue@<version>
```

若校验失败，脚本抛错并使 workflow 失败，避免产生“tag/Release 已创建但 npm 没有包”的假成功。

## 5. GitHub Release 与文档部署

### 5.1 创建 tag 与 Release

工作流从 `changesets/action` 的 `publishedPackages` 中读取已发布版本，创建：

- Git tag：纯版本号，例如 `1.6.0`
- GitHub Release：标题同为 `1.6.0`

Release Notes 优先级：

1. `RELEASE_NOTES.md`
2. `gh release create --generate-notes`

若 tag 或 Release 已存在则跳过，不会重复创建。

### 5.2 正式文档部署

`publish-docs-deploy.yml` 由 `release: published` 事件触发：

1. checkout release tag
2. `pnpm i --frozen-lockfile`
3. `cd docs && pnpm i pro-design-vue@latest`
4. `DOC_ENV=production pnpm docs:build`
5. 部署到 `gh-pages`
6. 部署到 `pro-design-vue/staging` 的 `main` 分支

docs 依赖 `pro-design-vue` 使用已发布的 semver 版本，而不是 `workspace:*`。生产模式文档构建依赖已发布包中的 `theme-chalk/src/index.less`，因此不能改成 workspace 协议。

该自动触发依赖 Release 由 `PRO_BOT_TOKEN` 创建；若改回 `GITHUB_TOKEN`，`release: published` 不会启动此 workflow。

### 5.3 staging 文档部署

`staging-docs.yml` 在每次推送 `dev` 时触发，使用 `0.0.0-staging.<sha>` 版本构建并部署到 staging 仓库。它不发布 npm。

### 5.4 手动部署文档

如果 Release 事件没有触发文档部署，可手动运行 `Publish Docs Deploy (Manual)` workflow（`workflow_dispatch`）。它会安装 npm 上的最新版组件库并重新部署正式文档。

## 6. Changesets 配置说明

`.changeset/config.json`：

```json
{
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "bumpVersionsWithWorkspaceProtocolOnly": true,
  "ignore": ["@pro-design-vue/docs"]
}
```

- `baseBranch: main`：版本比较和版本 PR 都基于 `main`。
- `ignore: ["@pro-design-vue/docs"]`：忽略私有文档包，避免其版本被 Changesets 管理。
- `bumpVersionsWithWorkspaceProtocolOnly: true`：只更新 workspace 协议依赖，不把 docs 的已发布 semver 依赖提升到尚未发布的版本。
- `updateInternalDependencies: patch`：内部依赖按 patch 级别更新。

版本命令必须包含 `pnpm install --lockfile-only`，保证版本 PR 中的 lockfile 与 `package.json` 一致，使 `pnpm i --frozen-lockfile` 能通过。

## 7. 验证命令

发布前或排查问题时可本地执行：

```bash
pnpm i --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm -C play build-only
pnpm build:theme
pnpm build
DOC_ENV=production NODE_OPTIONS=--max-old-space-size=4096 pnpm docs:build
pnpm changeset status
pnpm audit --registry=https://registry.npmjs.org
```

发布配置专项测试：

```bash
npx tsx --test scripts/__tests__/releaseAutomation.test.ts
```

该测试锁定：

- workflow 由 `push` 到 `main` 触发
- `permissions.id-token: write`
- 使用 `changesets/action@v1`
- `createGithubReleases: false`
- 不出现 `NPM_TOKEN`、`NODE_AUTH_TOKEN`、`registry-url`
- npm 版本策略为 `npm@12`
- Node 版本为 `22.23.5`
- docs workflow 由 `release: published` 触发
- docs 依赖保持已发布 semver
- Changesets 配置符合要求

## 8. 故障排查

### 8.1 verify job 失败

先按本地验证命令复现。常见原因：

- lockfile 与 `package.json` 不一致
- typecheck / lint / 单测失败
- 文档构建失败

修复后推送到 `main`，workflow 会重新运行。

### 8.2 npm 发布认证失败

检查：

- npm Trusted Publishing 是否配置正确
- workflow 是否仍有 `id-token: write`
- 是否被改回了 `registry-url` 或 token 配置
- 发布 job 是否成功安装 `npm@12`

### 8.3 `EBADENGINE`

若出现 npm 12 要求 Node `^22.22.2 || ^24.15.0 || >=26`，说明运行环境 Node 版本过低。确认 workflow 中 `node-version: 22.23.5`，本地版本文件同步为 `22.23.5`。

### 8.4 frozen lockfile 失败

版本 PR 必须包含 `pnpm install --lockfile-only` 命令。不要手动把 docs 依赖改成 `workspace:*`。

### 8.5 tag / Release 存在但 npm 没有版本

先确认 npm registry 的真实状态：

```bash
npm view pro-design-vue version --registry=https://registry.npmjs.org
npm view pro-design-vue@<version> version --registry=https://registry.npmjs.org
curl -s https://registry.npmjs.org/pro-design-vue | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const p=JSON.parse(s);console.log(p['dist-tags']);console.log(!!p.versions['<version>'])})"
```

处理原则：

- 若 npm 已存在该版本，说明只是查询过早或 registry 传播延迟，无需处理。
- 若 npm 不存在该版本，修复发布配置后重新推送 `main`，让 workflow 重新执行 `pnpm release:publish`。
- 不要仅凭 tag 或 Release 判断 npm 发布成功。
- 若版本已发布但 Release Notes 不完整，可从 `CHANGELOG.md` 手动创建或编辑 Release。

### 8.6 文档部署未触发

按以下顺序检查：

1. `publish-docs-deploy.yml` 是否由 `release: published` 触发，且 Release 为 published 状态。
2. `publish-npm.yml` 创建 Release 时是否使用 `PRO_BOT_TOKEN`。若使用 `GITHUB_TOKEN`，GitHub 不会启动文档 workflow。
3. 若需要立即恢复本次文档，运行 `Publish Docs Deploy (Manual)`。

### 8.7 本地 `pnpm build` 被 safe-delete 拦截

若出现 `SAFE_DELETE_BULK_CONFIRM_REQUIRED`，可先把旧 `dist` 移走再构建：

```bash
mv dist node_modules/.cache/pro-design-dist-backup-$(date +%s)
pnpm build
```

该问题只影响本地环境，不影响 CI。

## 9. 恢复流程示例

以“tag / Release 已创建但 npm 版本缺失”为例：

1. 用官方 registry 确认版本是否真的缺失，不要只看本地缓存或镜像源。
2. 检查发布 workflow 的最近一次运行，确认 `Create release pull request or publish` 步骤是否成功。
3. 若发布步骤失败，修复原因后重新推送 `main`。
4. 若发布步骤成功但 registry 暂时查不到，等待并重试查询；当前脚本已内置 3 次、间隔 5 秒的校验。
5. 若 npm 已发布但文档未部署，手动运行 `Publish Docs Deploy (Manual)`。
6. 若需要补 Release Notes，从 `packages/pro-design-vue/CHANGELOG.md` 对应版本 section 复制内容到 GitHub Release。

## 10. 维护事项

- 依赖告警基线与例外见 `docs/security/dependency-alert-baseline.md`。新增依赖升级不得让存量告警增长；新增告警必须同批修复或登记例外。
- 不要重新引入 `NPM_TOKEN`、`registry-url` 或 `npm@latest`。
- 升级 Node / npm / pnpm / Changesets 时，同步更新版本文件、workflow 和 `scripts/__tests__/releaseAutomation.test.ts` 中的断言。
- 修改发布脚本时，必须保证 `New tag:` 只在 npm registry 确认成功后输出。
- 每月检查一次 npm Trusted Publishing 配置是否仍有效，尤其是在 npm 或 GitHub Action 版本升级后。
