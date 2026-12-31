# 2.0 发布前：1.x 文档归档、版本切换与 AI 升级 Skill 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 2.0 发布前补齐 1.x 文档在线归档与版本切换入口、可执行迁移指南与 2.0.0 发布说明、以及辅助 AI 完成 1.x → 2.0 升级的独立 skill。

**Architecture:** 1.6.1 tag 以 `--base /v1/` 构建为静态站点归档到 `gh-pages/v1/`，2.0 部署通过 `clean-exclude: v1` 保留；主站导航增加 `1.x` 与迁移入口；迁移文档与两处独立 skill 共用同一份破坏性变更事实，由测试守护一致性。

**Tech Stack:** VitePress 2.0.0-alpha.12、GitHub Actions（JamesIves/github-pages-deploy-action@v4.7.1）、Node `node:test` + `tsx`、`zip`。

---

## 文件结构

- Modify `docs/.vitepress/config/nav.ts` — 版本下拉增加 `1.x（1.6.1）` 与迁移指南入口。
- Modify `.github/workflows/publish-docs-deploy.yml`、`.github/workflows/publish-docs-deploy-manual.yml` — Deploy 两步均加 `clean-exclude: v1`。
- Modify `docs/guide/advanced/migration-v2.md` — 补升级步骤、破坏性变更总表与漏项、链接归档与 skill 指南。
- Modify `packages/pro-design-vue/CHANGELOG.md` — 补 `## 2.0.0` 发布说明（与 `docs/changelog/pro-design-vue.md` 对齐）。
- Create `.codebuddy/skills/pro-design-vue-migration/` 与 `.agents/skills/pro-design-vue-migration/` — `SKILL.md` + `references/migration-table.md`、`scan-rules.md`、`verify-checklist.md`（两处内容一致）。
- Create `docs/guide/development/pro-design-vue-migration-skill.md` — skill 下载与使用指南。
- Modify `docs/.vitepress/config/sidebar.ts` — 增加迁移 skill 指南入口。
- Modify `scripts/pack-skill.ts` — 增打包两版迁移 skill zip。
- Create `scripts/archive-v1.ts` — 1.6.1 文档归档脚本（支持 `ARCHIVE_DRY_RUN=1`）。
- Modify `package.json` — 增 `archive:v1` 脚本。
- Create `scripts/__tests__/release-readiness.test.ts` — 校验版本入口、workflow 保留项、迁移文档与 CHANGELOG。
- Modify `scripts/__tests__/docsSkill.test.ts` — 校验迁移 skill 两版 zip 与两处文件一致性。

---

### Task 1: 版本切换入口与 gh-pages 保留 v1

**Files:**
- Modify `docs/.vitepress/config/nav.ts:114-126`
- Modify `.github/workflows/publish-docs-deploy.yml:52-71`
- Modify `.github/workflows/publish-docs-deploy-manual.yml:46-65`
- Create `scripts/__tests__/release-readiness.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
// scripts/__tests__/release-readiness.test.ts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string) => readFileSync(path.resolve(root, rel), 'utf8')

test('nav exposes 1.x archive and migration guide in version menu', () => {
  const nav = read('docs/.vitepress/config/nav.ts')
  assert.match(nav, /https:\/\/pro-design\.shene\.org\.cn\/v1\//)
  assert.match(nav, /\/guide\/advanced\/migration-v2/)
})

test('docs deploy workflows keep the v1 archive on clean', () => {
  for (const rel of [
    '.github/workflows/publish-docs-deploy.yml',
    '.github/workflows/publish-docs-deploy-manual.yml',
  ]) {
    const content = read(rel)
    assert.equal((content.match(/clean-exclude:\s*v1/g) ?? []).length, 2, rel)
  }
})

test('migration guide covers core 2.0 breaking APIs and upgrade steps', () => {
  const doc = read('docs/guide/advanced/migration-v2.md')
  for (const token of [
    '升级步骤',
    'sorters',
    'remote-query',
    'onFiltersChange',
    'summaryPosition',
    'setSelectedRowKeys',
    'onSelectAll',
    'ColumnType.slots',
    'pro-design-vue-migration',
    'pro-design.shene.org.cn/v1/',
  ]) {
    assert.ok(doc.includes(token), `missing ${token}`)
  }
})

test('published package changelog documents 2.0.0', () => {
  assert.match(read('packages/pro-design-vue/CHANGELOG.md'), /^## 2\.0\.0$/m)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test scripts/__tests__/release-readiness.test.ts`
Expected: FAIL（nav、workflow、migration、CHANGELOG 四项均未满足）

- [ ] **Step 3: 修改 `docs/.vitepress/config/nav.ts`**

将 `text: pkg.version` 下拉块替换为：

```ts
    {
      text: pkg.version,
      items: [
        {
          text: `${pkg.version}（当前）`,
          link: '/',
        },
        {
          text: '1.x（1.6.1 文档归档）',
          link: 'https://pro-design.shene.org.cn/v1/',
        },
        {
          text: '从 1.x 迁移到 2.0',
          link: '/guide/advanced/migration-v2',
        },
        {
          text: 'Pro Design Vue',
          link: 'https://github.com/pro-design-vue/pro-design/releases',
        },
        {
          text: 'Pro Design Admin',
          link: 'https://github.com/pro-design-vue/pro-design-admin/releases',
        },
      ],
    },
```

- [ ] **Step 4: 修改两个 docs deploy workflow**

在 `.github/workflows/publish-docs-deploy.yml` 与 `publish-docs-deploy-manual.yml` 的 `Deploy` 和 `Deploy to vercel` 两个 `with:` 块内，各自紧邻 `folder: docs/.vitepress/dist` 之后加入：

```yaml
          clean-exclude: v1
```

- [ ] **Step 5: 运行测试验证 nav 与 workflow 两项通过**

Run: `pnpm exec tsx --test scripts/__tests__/release-readiness.test.ts`
Expected: 前 2 项 PASS，后 2 项仍 FAIL（属预期，后续任务修复）

---

### Task 2: 补全迁移指南与 2.0.0 发布说明

**Files:**
- Modify `docs/guide/advanced/migration-v2.md`
- Modify `packages/pro-design-vue/CHANGELOG.md`

- [ ] **Step 1: 在迁移指南顶部补「升级步骤」与链接**

在 `docs/guide/advanced/migration-v2.md` 的第 7 行说明段之后、`## 排序 API 收敛` 之前插入：

```md
## 升级步骤

1. **升级依赖**：将 `pro-design-vue` 升到 `^2.0.0`，确认 peer 依赖 `ant-design-vue@^4.2.0`、`vue@^3.5.0`，并删除 `package-lock.json` / `pnpm-lock.yaml` 中旧版本残留后重新安装。
2. **扫描旧 API**：按 [迁移 Skill 扫描规则](/guide/development/pro-design-vue-migration-skill) 中的 grep 命令定位项目里所有 1.x 已移除/改名的 prop、事件与实例方法。若需要对照旧版 API，可访问 [1.x（1.6.1）文档归档](https://pro-design.shene.org.cn/v1/)。
3. **逐项改造**：按下方「破坏性变更总表」与分类章节替换；优先处理编译期报错（`sorters`、`summaryPosition`、`remote-query`），再核对运行期语义（`onChange` 初始化、选中覆盖语义、过滤日期值格式）。
4. **验证**：运行 `vue-tsc --noEmit`、项目单测与关键页面回归，重点检查 ProTable 排序/过滤/分页、ProForm 字段注册与浮层事件。

可使用 [pro-design-vue-migration Skill](/guide/development/pro-design-vue-migration-skill) 让 AI 按清单自动扫描并辅助完成上述改造。

## 破坏性变更总表

| 领域 | 1.x | 2.0 |
|---|---|---|
| 排序受控键 | `sortOrder` / `defaultSortOrder` / `v-model:sortOrder` | `sorters` / `defaultSorters` / `v-model:sorters`（`Record<string, 'asc' \| 'desc' \| null>`） |
| 排序回调 | `onSorterChange`；`onChange` / `request` 第 2 参 `SorterResult[]` | `onSortersChange(sorters, sortStates, changed)`；第 2 参为 `Sorters` 映射 |
| 列级排序配置 | `sortDirections` / `showSorterTooltip` | `sorter.directions` / `sorter.showTooltip`；多列排序需 `sorter.multiple` |
| 过滤回调与类型 | `onFiltersChange` 无 `changed`；日期过滤值为 dayjs 对象 | `onFiltersChange(filters, filterStates, changed)`；导出 `ProTableFilters`；日期值默认格式化为字符串（`dateFormatter: false` 保留原值） |
| 列级过滤配置 | `filters` / `filterMultiple` / `onFilter` / `filterDropdown` / `filterDropdownVisible` / `column.slots.filterIcon` | `column.filter`（`true` \| 函数简写 \| `FilterConfig`）、`filterIcon`、`customFilterDropdown` + `#customFilterDropdown`；`filterDropdownOpen` / `onFilterDropdownOpenChange` |
| 查询模式 | `remote-filter-sort`，按响应是否含 `total` 推断 | `remote-query`（有 `request` 默认 `true`，否则 `false`），不依赖 `total`；初始化发出 `onChange`（`extra.action === 'init'`） |
| 吸顶与汇总 | `paginationSticky` / `horizontalScrollSticky` / `summaryFixed` / `sticky.offsetHeader` / `HeaderSticky` / `BottomSticky` / `SummaryFixed` / `ProTableSummary` / `topSummary` / `bottomSummary` / `pagination.offset` | `sticky`（`offsetTop` / `offsetBottom` / `header` / `summary` / `pagination` / `scrollbar`）、`summaryPosition`、列级 `column.summary`、`ProTableSummaryRow` / `ProTableSummaryCell` |
| 行选择与 rowKey | `rowSelection.onSelectAll` / `onSelectInvert`；`rowKey(record, index)`；顶层 `select-row-by-click`；`setSelected` 追加 | 移除 `onSelectAll` / `onSelectInvert` 与 `rowKey` 第 2 参；`rowSelection.selectRowByClick`；`setSelectedRowKeys(keys, rows?)` 覆盖式设置 |
| 列标题与插槽 | `ColumnTitleProps.sortOrder` / `sortColumn`、`ColumnType.slots` | `sortColumns`、`v-slot:bodyCell` / `v-slot:headerCell` |
| 排序方向枚举 | `'asc' \| 'desc' \| null` 及 `'ascend' \| 'descend'` 别名 | 仅 `'asc' \| 'desc' \| null` |
| 可编辑列与全局配置 | `EditableColumnConfig.inlineError`；全局配置与实例合并规则不统一 | `editErrorDisplay`；统一「实例显式值 > 全局 `config.table` > 默认值」 |
| 全局注册与指令 | `<Icon>`；无自动指令注册 | `<ProIcon>`；`app.use(ProDesign)` 自动注册 `v-resize` / `v-cellResize` |
| 浮层事件与 expose | `ProModal` / `ProDrawer` 事件二次触发、无命令式方法 | 统一 `@close`、`@full-screen` / `@fullScreen`；新增 `open()` / `close()` / `toggleFullscreen()` |
| 表单与其他清理 | `after-remvoe`、`FieldType.EDITOR`、`FormList` / `FormListItem` 死事件、form 运行时导入 table | `after-remove`、移除 `FieldType.EDITOR` 与死声明；`editableTable` 由主包自动注册 |
```

- [ ] **Step 2: 补全 `packages/pro-design-vue/CHANGELOG.md`**

用 `docs/changelog/pro-design-vue.md` 的 `### 2.0.0` 段落作为内容，写成符合 `scripts/release.ts::buildReleaseNotesFromChangelog` 的标题格式 `## 2.0.0`（注意脚本按标题文本精确匹配 `version`，故用 `## 2.0.0` 而非 `### 2.0.0`）：

```md
# pro-design-vue

## 2.0.0

- 💥 破坏性变更：移除 1.x 排序、过滤、吸顶、汇总与表单的废弃兼容 API，完整迁移步骤见 [从 1.x 迁移到 2.0](https://pro-design.shene.org.cn/guide/advanced/migration-v2)。
- ✨ ProTable 统一 `sorters` / `defaultSorters` / `v-model:sorters` / `onSortersChange`，排序方向归一为 `'asc' | 'desc' | null`；统一过滤 API 为 `column.filter` / `onFiltersChange(filters, filterStates, changed)` / `ProTableFilters`。
- ✨ 统一 `sticky` 为 `boolean | TableStickyConfig`、`remote-query` 显式控制查询模式、ConfigProvider 与实例配置合并统一为「实例显式值 > 全局 > 默认值」。
- ✨ 重构 ProTable 内核：拆分域 composable 与域 Context，解除 form ↔ table 运行时循环依赖。
- 💥 API 契约全量修复：`ProIcon` 全局注册名、`ProButton` emit 通道、`ProModal`/`ProDrawer` 统一 `close` / `fullScreen` 与命令式 expose、删除死 emits/死 prop、注册 `v-resize`/`v-cellResize` 指令；`setSelected` 改为覆盖式 `setSelectedRowKeys`。
- ✨ 新增 AI 升级辅助 skill `pro-design-vue-migration` 与 1.x（1.6.1）在线文档归档 `/v1/`。
- 🔒 通过 overrides 清零 2 个 critical 安全告警；恢复组件级样式构建，CI 增加 perf / changeset / audit / publint 门禁。

## 1.6.0

### Minor Changes

- 51d1d9e: feat: add editable table APIs and improve global config documentation
```

- [ ] **Step 3: 运行测试确认 Task 2 两项通过**

Run: `pnpm exec tsx --test scripts/__tests__/release-readiness.test.ts`
Expected: 4/4 PASS（此时 migration guide 中 `/guide/development/pro-design-vue-migration-skill` 与 `pro-design-vue-migration` 已提及，实际指南页在 Task 3 创建）

---

### Task 3: 独立升级 Skill 与文档入口

**Files:**
- Create `.codebuddy/skills/pro-design-vue-migration/SKILL.md`
- Create `.agents/skills/pro-design-vue-migration/SKILL.md`
- Create `.codebuddy/skills/pro-design-vue-migration/references/migration-table.md`
- Create `.codebuddy/skills/pro-design-vue-migration/references/scan-rules.md`
- Create `.codebuddy/skills/pro-design-vue-migration/references/verify-checklist.md`
- Create `.agents/skills/pro-design-vue-migration/references/` 下同名三文件（内容一致）
- Create `docs/guide/development/pro-design-vue-migration-skill.md`
- Modify `docs/.vitepress/config/sidebar.ts`
- Modify `scripts/pack-skill.ts`
- Modify `scripts/__tests__/docsSkill.test.ts`

- [ ] **Step 1: 写两处 SKILL.md（内容完全一致）**

```md
---
name: pro-design-vue-migration
description: Use when upgrading a Vue 3 project from pro-design-vue 1.x to 2.0.0, scanning for removed or renamed 1.x APIs, or verifying a completed 2.0 migration.
---

# Pro Design Vue 1.x → 2.0 Migration

## When to Use

Use this skill when the user asks to:

- Upgrade `pro-design-vue` from 1.x (`<=1.6.1`) to `2.0.0`.
- Find 1.x-only props, events, or instance methods in a codebase (`sortOrder`, `remote-filter-sort`, `summaryFixed`, `setSelected`, `onSelectAll`, `column.slots`, etc.).
- Verify that a project's 2.0 migration is complete and semantically correct.

Do NOT use this skill for normal component usage or API lookup; use `pro-design-components` instead.

## Workflow

1. **Scan**: run the ripgrep commands in `references/scan-rules.md` against the project source (`src/`, `*.vue`, `*.ts`, `*.tsx`) and record every hit with file path and line number.
2. **Map**: for each hit, look up the replacement in `references/migration-table.md`; never guess a rename. Flag hits that require semantic changes (e.g. `request` second argument, `onChange` init action, `setSelectedRowKeys` overwrite semantics) for explicit review.
3. **Migrate**: apply replacements in the dependency order given in `references/scan-rules.md`, then update `package.json` to `pro-design-vue@^2.0.0` with peer deps `ant-design-vue@^4.2.0` and `vue@^3.5.0`.
4. **Verify**: run every check in `references/verify-checklist.md`, including a re-scan expecting zero 1.x-only API hits.
5. **Report**: summarize changed files, remaining manual review items, and verification results.

## References

- `references/migration-table.md` — authoritative breaking-change table (aligned with the 2.0 migration guide).
- `references/scan-rules.md` — grep/ripgrep detection commands and ordered replacement instructions.
- `references/verify-checklist.md` — type-check, test, and runtime regression checklist.

Official guide: https://pro-design.shene.org.cn/guide/advanced/migration-v2
1.x (1.6.1) archived docs: https://pro-design.shene.org.cn/v1/
```

- [ ] **Step 2: 写 `references/migration-table.md`（两处一致）**

文件以 `# 1.x → 2.0 破坏性变更对照表` 开头，先放与 `docs/guide/advanced/migration-v2.md`「破坏性变更总表」相同的表格，随后附以下逐项改造示例：

```md
## 改造示例

### 排序：`sortOrder` → `sorters`
// 1.x
const sortOrder = ref({ key: 'age', order: 'ascend' })
// 2.0
const sorters = ref<Record<string, 'asc' | 'desc' | null>>({ age: 'asc' })

### 查询模式：`remote-filter-sort` → `remote-query`
// 1.x（依赖响应是否含 total 推断）
<ProTable :remote-filter-sort="false" :request="loadData" />
// 2.0（显式声明，has request ⇒ 默认 true）
<ProTable :remote-query="true" :request="loadData" />

### 吸顶与汇总：`summaryFixed` / `topSummary` → `sticky` + `summaryPosition`
// 1.x
<ProTable :summary-fixed="true" :top-summary="true" />
// 2.0
<ProTable :summary-position="'top'" :sticky="{ summary: true }" />

### 选中：`setSelected` → `setSelectedRowKeys`（覆盖式）
// 1.x（名为设置、实为追加）
tableRef.value.setSelected([1, 2])
// 2.0（覆盖式，追加需自行合并）
tableRef.value.setSelectedRowKeys([...existing, 1, 2])

### 过滤：列级 `filters` → `column.filter`，`onFiltersChange` 三参
// 1.x
{ title: '状态', filters: [{ text: '启用', value: '1' }], onFilter: (v, r) => r.status === v }
// 2.0
{ title: '状态', filter: { options: [{ label: '启用', value: '1' }], onFilter: (v, r) => r.status === v } }
// 2.0 回调与初始化
const onFiltersChange = (filters, filterStates, changed) => {}
// onChange 首次带 extra.action === 'init'；后端模式首次 request 携带归一化 filters/sorters

### 日期过滤值：默认字符串
// 1.x 回调收到 dayjs 对象；2.0 默认字符串，dateFormatter: 'number' 为数字，
// 需要原始 dayjs 值时对列设置 dateFormatter: false
```


- [ ] **Step 3: 写 `references/scan-rules.md`（两处一致）**

```md
# 1.x API 扫描规则与改造顺序

在项目根目录运行（将 `src` 替换为实际源码目录）：

```sh
rg -n "sortOrder|defaultSortOrder|v-model:sortOrder|onSorterChange|sortDirections|showSorterTooltip" src
rg -n "remote-filter-sort|topSummary|bottomSummary|paginationSticky|horizontalScrollSticky|summaryFixed|offsetHeader|offsetSummary|offsetScroll|HeaderSticky|BottomSticky|SummaryFixed|ProTableSummary\b" src
rg -n "onSelectAll|onSelectInvert|setSelected\(|select-row-by-click|rowKey\s*=" src
rg -n "filterMultiple|filterDropdownVisible|onFilterDropdownVisibleChange|onFiltersChange|:filters\s*=|sortColumn|ColumnType\.slots|inlineError|ascend|descend" src
rg -n "after-remvoe|FieldType\.EDITOR|usePerf|license|watermark" src
```

改造顺序（先机械替换，再语义核对）：

1. 依赖与模板编译错误：`sorters`、`summaryPosition`、`column.summary`、`remote-query`、`setSelectedRowKeys`。
2. 列配置：`column.filter`、`filter` 函数简写、`sorter.directions` / `sorter.multiple`、`v-slot:bodyCell` / `v-slot:headerCell`。
3. 回调签名：`onSortersChange`、`onFiltersChange`、`onChange` / `request` 参数、`extra.action === 'init'` 的首次请求行为。
4. 全局配置与事件：`ConfigProvider` 的 `sticky` / `pagination` 默认值、`@close` / `@full-screen`、`<ProIcon>`、`v-resize` / `v-cellResize`。
5. 重跑上述全部 `rg` 命令，确认零命中（保留业务自定义同名标识符的需人工确认）。
```

- [ ] **Step 4: 写 `references/verify-checklist.md`（两处一致）**

```md
# 2.0 升级验证清单

- [ ] `rg` 扫描全部规则零命中（或命中均已人工确认非 Pro Design Vue API）。
- [ ] `vue-tsc --noEmit` / `tsc --noEmit` 通过。
- [ ] 项目单测与构建通过（`pnpm test` / `pnpm build`）。
- [ ] ProTable：受控 `sorters` / `filters` 点击与外部更新、初始化 `onChange`（`extra.action === 'init'`）、`remote-query` 服务端/本地模式切换、分页与选中（覆盖式 `setSelectedRowKeys`）。
- [ ] ProTable：吸顶四层（header / summary / pagination / scrollbar）与 `summaryPosition` 顶部/底部汇总。
- [ ] 过滤日期值：确认需要字符串（默认）还是数字（`dateFormatter: 'number'`）或原值（`dateFormatter: false`）。
- [ ] ProForm：`registerField` / `unregisterField`、`editableTable` 按需引入时是否引入 `ProTable`、`FieldSwitch` 只读文案。
- [ ] 浮层：`ProModal` / `ProDrawer` 的 `@close`、`@full-screen` 与 `open()` / `close()` / `toggleFullscreen()`。
- [ ] 全局注册：`<ProIcon>`、`v-resize`、`v-cellResize`。
```

- [ ] **Step 5: 修改 `scripts/pack-skill.ts`**

在 `packSkill()` 中追加：

```ts
  packSkillVariant(
    path.resolve(root, '.codebuddy/skills/pro-design-vue-migration'),
    'pro-design-vue-migration-codebuddy.zip',
  )
  packSkillVariant(
    path.resolve(root, '.agents/skills/pro-design-vue-migration'),
    'pro-design-vue-migration-opencode.zip',
  )
```

- [ ] **Step 6: 写 `docs/guide/development/pro-design-vue-migration-skill.md`**

包含：skill 简介与触发时机、CodeBuddy/opencode 下载链接（`/skills/pro-design-vue-migration-codebuddy.zip`、`/skills/pro-design-vue-migration-opencode.zip`）、解压路径（`.codebuddy/skills/pro-design-vue-migration/SKILL.md`、`.agents/skills/pro-design-vue-migration/SKILL.md`）、调用方式与扫描/改造/验证流程、链接 `/guide/advanced/migration-v2` 与 `https://pro-design.shene.org.cn/v1/`。

- [ ] **Step 7: 修改 `docs/.vitepress/config/sidebar.ts`**

在已有 `{ text: '组件 Skill 使用指南', link: '/development/pro-design-components-skill' }` 之后加：

```ts
        { text: '1.x → 2.0 升级 Skill 使用指南', link: '/development/pro-design-vue-migration-skill' },
```

- [ ] **Step 8: 扩展 `scripts/__tests__/docsSkill.test.ts`**

追加测试：

```ts
test('docs build packages migration skill variants for download', () => {
  execFileSync('pnpm', ['pack:skill'], { cwd: root, stdio: 'pipe' })

  for (const name of [
    'pro-design-vue-migration-codebuddy.zip',
    'pro-design-vue-migration-opencode.zip',
  ]) {
    const archive = path.resolve(root, 'docs/public/skills', name)
    assert.equal(existsSync(archive), true)
    assert.match(readFileSync(archive).toString('latin1'), /SKILL\.md/)
    assert.match(readFileSync(archive).toString('latin1'), /references\/migration-table\.md/)
  }
})

test('migration skill stays identical across codebuddy and opencode', () => {
  const dirs = [
    path.resolve(root, '.codebuddy/skills/pro-design-vue-migration'),
    path.resolve(root, '.agents/skills/pro-design-vue-migration'),
  ]
  const files = [
    'SKILL.md',
    'references/migration-table.md',
    'references/scan-rules.md',
    'references/verify-checklist.md',
  ]
  for (const file of files) {
    assert.equal(
      readFileSync(path.join(dirs[0], file), 'utf8'),
      readFileSync(path.join(dirs[1], file), 'utf8'),
      file,
    )
  }
})
```

- [ ] **Step 9: 运行技能与 readiness 测试**

Run: `pnpm exec tsx --test scripts/__tests__/docsSkill.test.ts scripts/__tests__/release-readiness.test.ts`
Expected: 全部 PASS

---

### Task 4: `archive:v1` 归档脚本

**Files:**
- Create `scripts/archive-v1.ts`
- Modify `package.json`

- [ ] **Step 1: 写 `scripts/archive-v1.ts`**

```ts
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const TAG = '1.6.1'
const BASE = '/v1/'

function run(command: string, args: string[], cwd: string): string {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export function verifyArchive(distDir: string): void {
  const indexHtml = path.join(distDir, 'index.html')
  if (!existsSync(indexHtml)) {
    throw new Error(`archive build missing index.html: ${indexHtml}`)
  }
  const html = readFileSync(indexHtml, 'utf8')
  if (!html.includes(`${BASE}assets/`)) {
    throw new Error(`archive build does not use base ${BASE}`)
  }
}

export function archiveV1(options: { dryRun?: boolean } = {}): void {
  const tmpRoot = mkdtempSync(path.join(tmpdir(), 'pd-archive-v1-'))
  const docsTree = path.join(tmpRoot, 'docs-tree')
  const pagesTree = path.join(tmpRoot, 'gh-pages')
  try {
    run('git', ['worktree', 'add', '--detach', docsTree, TAG], root)
    run('pnpm', ['i', '--frozen-lockfile'], docsTree)
    run('pnpm', ['pack:skill'], docsTree)
    run('pnpm', ['exec', 'vitepress', 'build', '.', '--base', BASE], path.join(docsTree, 'docs'))
    const distDir = path.join(docsTree, 'docs/.vitepress/dist')
    verifyArchive(distDir)
    if (options.dryRun) {
      console.log(`Dry run OK: ${BASE} build verified at ${distDir}`)
      return
    }
    run('git', ['fetch', 'origin', 'gh-pages'], root)
    run('git', ['worktree', 'add', '--detach', pagesTree, 'origin/gh-pages'], root)
    const target = path.join(pagesTree, 'v1')
    mkdirSync(target, { recursive: true })
    cpSync(distDir, target, { recursive: true, force: true })
    run('git', ['add', 'v1'], pagesTree)
    run('git', ['commit', '-m', `docs: archive ${TAG} under ${BASE}`], pagesTree)
    run('git', ['push', 'origin', 'HEAD:gh-pages'], pagesTree)
    console.log(`Archived ${TAG} to gh-pages/v1`)
  } finally {
    for (const tree of [docsTree, pagesTree]) {
      if (existsSync(tree)) {
        try {
          run('git', ['worktree', 'remove', '--force', tree], root)
        } catch {
          console.warn(`Cleanup failed for ${tree}; remove it manually`)
        }
      }
    }
    try {
      rmSync(tmpRoot, { recursive: true, force: true })
    } catch {
      console.warn(`Cleanup failed for ${tmpRoot}; remove it manually`)
    }
  }
}

const entry = process.argv[1]
if (entry && import.meta.url === pathToFileURL(entry).href) {
  archiveV1({ dryRun: process.env.ARCHIVE_DRY_RUN === '1' })
}
```

- [ ] **Step 2: 在 `package.json` scripts 中加 `archive:v1`**

```json
    "archive:v1": "tsx scripts/archive-v1.ts",
```

- [ ] **Step 3: 本地验证 dry-run 与类型检查**

Run: `pnpm typecheck:node && ARCHIVE_DRY_RUN=1 pnpm archive:v1`
Expected: typecheck PASS；dry-run 构建 1.6.1 文档并校验 `index.html` 引用 `/v1/assets/`。若 1.6.1 的 VitePress 不识别 `--base`，在临时 worktree 内对 `docs/.vitepress/config/index.mts` 注入 `base: '/v1/'` 后重试（仅临时副本），并同步更新脚本以支持该回退。

- [ ] **Step 4: 为 `verifyArchive` 写单元测试**

在 `scripts/__tests__/release-readiness.test.ts` 追加：

```ts
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'

test('archive v1 build verification checks base /v1/', async () => {
  const { verifyArchive } = await import('../archive-v1')
  const dir = mkdtempSync(path.join(tmpdir(), 'pd-verify-'))
  writeFileSync(path.join(dir, 'index.html'), '<script src="/v1/assets/index.js"></script>')
  assert.doesNotThrow(() => verifyArchive(dir))
  writeFileSync(path.join(dir, 'index.html'), '<script src="/assets/index.js"></script>')
  assert.throws(() => verifyArchive(dir), /base \/v1\//)
})
```

Run: `pnpm exec tsx --test scripts/__tests__/release-readiness.test.ts`
Expected: 5/5 PASS

---

### Task 5: 全量回归与发布前归档执行

**Files:** 无新增（验证任务）

- [ ] **Step 1: 全量测试**

Run: `pnpm test:unit && pnpm typecheck && pnpm lint`
Expected: 单元全 PASS（含新增 readiness 与 docsSkill 测试）、typecheck 与 lint PASS

- [ ] **Step 2: 文档构建验证**

Run: `pnpm docs:build`
Expected: 构建通过，`docs/.vitepress/dist/skills/` 包含 4 个 zip（components 两版 + migration 两版）

- [ ] **Step 3: 发布前实跑归档（需在纯终端执行，避开 IDE 安全删除守卫）**

Run: `pnpm archive:v1`
Expected: `gh-pages/v1/index.html` 与 `/v1/assets/` 上线；根站与 `CNAME` 未改动

- [ ] **Step 4: 校验发布就绪项**

Run: `pnpm changeset status` 并确认已按前一轮结论处理 3 个 changeset、CI publint 命令与 `dev → main` 合并，再执行 `pnpm release:publish`。
