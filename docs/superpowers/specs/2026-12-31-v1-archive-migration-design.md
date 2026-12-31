# 2.0 发布前：1.x 文档归档、版本切换与 AI 升级 Skill 设计

## 背景

当前文档站为单版本 VitePress 站点，`gh-pages` 每次随 release 整站覆盖；`docs/.vitepress/config/nav.ts` 仅显示当前 `pkg.version` 并指向 GitHub Releases。2.0 发布后，1.x 文档将无在线入口。同时 `docs/guide/advanced/migration-v2.md` 已存在但缺少可执行的升级步骤与部分破坏性变更对照，`packages/pro-design-vue/CHANGELOG.md` 缺 2.0.0 发布说明。

目标：2.0 发布前一次性补齐三件事——1.x 文档在线归档与版本切换、完整可执行的 1.x → 2.0 迁移指南、辅助 AI 升级的独立 skill，避免发布后仓促补发。

## 非目标

- 不在 `dev` 源码仓常驻 1.6.1 文档源码或静态产物。
- 不新增独立 1x 子域名或 DNS 配置。
- 不改动已发布 `1.6.1` tag 的源码内容。
- 不改动组件运行时 API 或行为（本次仅文档、归档与工具链）。

## 方案：一次性静态归档 + `clean-exclude: v1`

采用主站 `/v1/` 子路径托管 1.6.1 文档：在 2.0 发布前用 `1.6.1` tag 以 `--base /v1/` 构建，产物推送到 `gh-pages/v1/`；2.0 及后续 release 部署时通过 JamesIves `clean-exclude: v1` 保留该目录。`CNAME`（`pro-design.shene.org.cn`）继续由 action 默认保护。

相比「把 176 个旧静态文件塞进 `docs/public/v1/`」与「常驻 1.6.1 源码子树每次双份构建」，本方案不改历史 tag、不膨胀源码仓、后续 2.x/3.x 部署不会覆盖归档，且归档脚本可重复执行。

## 设计

### 1. 1.x 归档与版本切换

- 新增 `scripts/archive-v1.ts` 与根脚本 `archive:v1`：
  1. 用 `git worktree add --detach <tmp> 1.6.1` 检出 `1.6.1` tag 到临时目录（不污染当前工作区）。
  2. 在临时目录执行 `pnpm i --frozen-lockfile`、`pnpm pack:skill`、`pnpm exec vitepress build . --base /v1/`（在 `docs` 目录，输出至 `docs/.vitepress/dist`）。
  3. 将产物同步到 `gh-pages` 分支的 `v1/` 目录并推送（仅新增/更新 `v1/`，不改动根站点与 `CNAME`），可用 `git worktree` + 文件复制 + `git add v1 && commit && push` 实现。
  4. 清理临时 worktree（成功或失败均执行）。
  - 注意：IDE 安全删除守卫可能拦截 worktree 清理，脚本须在纯终端执行；支持 `ARCHIVE_DRY_RUN=1` 只构建不推送以便本地验证。
- `.github/workflows/publish-docs-deploy.yml` 与 `publish-docs-deploy-manual.yml` 的 Deploy 步骤增加：
  ```yaml
  clean-exclude: v1
  ```
  每个 workflow 的 Deploy（gh-pages）与 Deploy to vercel（staging 仓库）两步均加 `clean-exclude: v1`，保证主站与 staging 都不会清掉 `/v1/`（staging 若有 `/v1/` 归档同样可访问）。
- `docs/.vitepress/config/nav.ts` 版本下拉：
  - 当前版本项文案保持 `pkg.version`（2.0.0 站显示 2.0.0），下拉新增：
    - `2.0（当前）` → `/`（或当前站点根）
    - `1.x（1.6.1）` → `https://pro-design.shene.org.cn/v1/`（绝对地址，保证本地 `docs:dev` 与 staging 站点也能跳转）
    - `从 1.x 迁移到 2.0` → `/guide/advanced/migration-v2`
    - 保留原有 Pro Design Vue / Pro Design Admin Releases 链接。

### 2. 迁移表与升级步骤

- 补全 `docs/guide/advanced/migration-v2.md`：
  - 顶部新增「升级步骤」：① 升级依赖 `pro-design-vue@^2.0.0` 并确认 `ant-design-vue@^4.2.0` / `vue@^3.5.0`；② 用扫描规则定位旧 API；③ 按破坏性变更表逐项改造；④ 运行 `vue-tsc` 与项目测试/regression 验证；附 1.x 文档归档 `/v1/` 与迁移 skill 链接。
  - 新增「破坏性变更总表」汇总全部移除/改名/语义变化，并补齐现缺项：
    - 过滤 API 统一：`onFiltersChange(filters, filterStates, changed)`、`ProTableFilters`、移除列级 `filters` / `filterMultiple` / `onFilter` / `filterDropdown` / 废弃别名、日期过滤值默认格式化为字符串（`dateFormatter: false` 保留原值）、列级 `filter` 支持函数简写、初始化 `onChange` `extra.action === 'init'`。
    - `rowSelection.onSelectAll` / `onSelectInvert` 移除，`rowKey` 不再接收 `index`。
    - `ColumnTitleProps.sortOrder` / `sortColumn` 移除，`ColumnType.slots` 移除（改用 `v-slot:bodyCell` / `v-slot:headerCell`）。
    - `SortOrder` 仅 `'asc' | 'desc' | null`，移除 `'ascend' | 'descend'` 别名。
    - `EditableColumnConfig.inlineError` → `editErrorDisplay`；`ProTableSummary` 移除，改用 `ProTableSummaryRow` / `ProTableSummaryCell`。
    - 保留并链接既有排序、查询模式、吸顶汇总、ConfigProvider、API 契约与按需引入章节。
- 给 `packages/pro-design-vue/CHANGELOG.md` 补 `## 2.0.0` 条目（与 `docs/changelog/pro-design-vue.md` 的 2.0.0 内容对齐），作为 `scripts/release.ts::writeReleaseNotes` 的 Release Notes 来源，避免 GitHub Release 只生成 `Release 2.0.0` 占位文本。

### 3. 独立升级 Skill `pro-design-vue-migration`

- 两处同步新建（遵循项目「修改文档/示例必须同步两处 skill」约定）：
  - `.codebuddy/skills/pro-design-vue-migration/SKILL.md`
  - `.agents/skills/pro-design-vue-migration/SKILL.md`
  - 内容一致，含 frontmatter `name: pro-design-vue-migration`、`description`（触发于 1.x → 2.0 升级场景）、调用时机、工作流程、指向 `references/` 的索引；两目录均含：
    - `references/migration-table.md`：完整破坏性变更对照表（与 `docs/guide/advanced/migration-v2.md` 对齐）。
    - `references/scan-rules.md`：grep/ripgrep 扫描规则、命中后逐项改造指令与改造顺序。
    - `references/verify-checklist.md`：升级后类型检查、回归与手工验证清单。
- `scripts/pack-skill.ts` 增打包两版 zip 到 `docs/public/skills/`：
  - `pro-design-vue-migration-codebuddy.zip`
  - `pro-design-vue-migration-opencode.zip`
  - 复用 `packSkillVariant`。
- 新增 `docs/guide/development/pro-design-vue-migration-skill.md`（下载链接、解压路径、在 CodeBuddy/opencode 中使用的方式、扫描与改造流程），并在 `docs/.vitepress/config/sidebar.ts` 的开发指南分组增加入口；在 `migration-v2.md` 中链接该指南。

### 4. 测试与验证

- 扩展 `scripts/__tests__/docsSkill.test.ts`：校验两版迁移 zip 存在且包含 `SKILL.md` 与 `references/migration-table.md`；校验两处 skill 对应文件一致；校验 `pack:skill` 脚本覆盖新 zip。
- 新增（或扩展现有）文档/配置测试，校验：
  - `nav.ts` 含 `/v1/` 归档链接与 `/guide/advanced/migration-v2` 入口；
  - 两个 docs deploy workflow 含 `clean-exclude: v1`；
  - `migration-v2.md` 含关键破坏性 API 名称；
  - `packages/pro-design-vue/CHANGELOG.md` 含 `## 2.0.0`。
- 全量验证：`pnpm test:unit`、`pnpm typecheck`、`pnpm lint`、`pnpm docs:build`；用 `ARCHIVE_DRY_RUN=1 pnpm archive:v1` 验证 `--base /v1/` 构建产物资源路径以 `/v1/` 开头；发布前实跑 `pnpm archive:v1` 推送 `gh-pages/v1/`。

## 风险控制

- `1.6.1` tag 的 docs 构建依赖其自身 lockfile 与本地 workspace 包，`pnpm i --frozen-lockfile` 需在临时 worktree 内执行；若 VitePress `--base` 与 1.6.1 配置冲突，退化为在临时 worktree 内临时注入 `base: '/v1/'`（仅改临时副本，不改 tag）。
- `archive:v1` 推送 `gh-pages` 前必须确认 `v1/` 产物包含 `index.html` 且资源路径正确，避免覆盖线上根站。
- 新增测试须纳入 `pnpm test:unit` 的 glob（`scripts/__tests__/*.test.ts` 已覆盖）。
