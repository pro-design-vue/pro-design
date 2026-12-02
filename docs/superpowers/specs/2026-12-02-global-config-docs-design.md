# ProConfigProvider 全局配置文档完善设计

- 日期：2026-12-02
- 状态：待实现
- 范围：文档、文档示例、skill 文档与 skill demo

## 背景

`ProConfigProvider` 支持按组件分组的全局配置，但当前只有 `docs/component/config-provider.md` 中的概览和一个综合示例。各组件文档缺少“全局配置”章节，用户查看 `ProTable`、`ProForm`、`ProModal` 等组件时，不知道哪些组件 props 可以被全局配置覆盖，也不知道如何配置。

实际问题是 play 中全局设置了 `table.pagination.fieldNames`，导致 `docs/examples/table/search.vue` 的 `params.current` / `params.pageSize` 变为 `pageNum` / `size`，最终返回空数据。该问题暴露出全局配置需要在组件文档中显式说明，否则用户无法判断示例在不同全局配置下的行为差异。

## 目标

1. 在相关组件文档中新增“全局配置”章节。
2. 为有独立配置分组的组件新增可运行示例。
3. 在 `ProConfigProvider - 全局化配置` 文档中按组件分组集中说明所有配置。
4. 修正现有文档中与类型定义不一致的配置说明。
5. 同步更新 `.codebuddy/skills/pro-design-components` 与 `.agents/skills/pro-design-components` 中的对应文档和 demo。

## 非目标

1. 不修改 `ProConfigProvider` 的类型定义或运行时行为。
2. 不修改已有示例的业务逻辑，除必要的全局配置示例外。
3. 不新增 `ProApp` 组件，也不新建 `docs/component/app.md`。
4. 不覆盖 `ant-design-vue` 原生配置之外的第三方组件行为。

## 配置来源

全局配置类型以以下文件为准：

- `packages/components/config-provider/src/typing.ts`
- `packages/components/config-provider/src/config-provider.vue`
- 相关组件实现中的默认值和消费逻辑

需要覆盖的分组：

- 顶层：`intl`、`proPrefixCls`、`contentOffsetTop`、`dark`、`token`、`accessCodes`、`compact`。
- `table`：animateRows、bordered、cardBordered、childrenColumnName、expandRowByClick、selectRowByClick、rowKey、cardProps、size、columnDrag、columnResizable、editErrorDisplay、expandIconType、rowHover、summaryFixed、columnEmptyText、highlightSelectRow、options、pagination。
- `form`：validateMessages、requiredMark、colon、resetOnSubmit、labelWidth、searchText、resetText、labelAlign、labelCol、wrapperCol。
- `modal`：draggable、showFullscreen。
- `drawer`：showFullscreen。
- `page`：8 项样式与高度配置。
- `app`：message 8 项、notification 7 项。
- `button`：通过顶层 `accessCodes` 配置，无独立分组。

## 新增示例文件

所有示例使用 `ProConfigProvider` 包裹目标组件，并在配置对象中逐项覆盖对应分组字段。

新增：

- `docs/examples/table/global-config.vue`
- `docs/examples/form/global-config.vue`
- `docs/examples/modal/global-config.vue`
- `docs/examples/drawer/global-config.vue`
- `docs/examples/page/global-config.vue`
- `docs/examples/button/global-config.vue`
- `docs/examples/config-provider/app.vue`

示例要求：

1. 写出该分组的全部配置字段。
2. 提供可见的按钮或触发方式，让用户看到配置效果。
3. 示例中的全局配置必须与该组件文档中的配置表一一对应。
4. `table/global-config.vue` 必须特别说明 `pagination.fieldNames` 的作用，避免与示例请求参数字段名不一致。
5. `button/global-config.vue` 演示 `accessCodes` 对按钮权限码的影响。
6. `config-provider/app.vue` 演示 `message` 与 `notification` 全局配置。

## 修改文档

### 组件文档

新增或修改“全局配置”章节：

- `docs/component/table.md`
- `docs/component/form.md`
- `docs/component/modal.md`
- `docs/component/drawer.md`
- `docs/component/page.md`
- `docs/component/button.md`
- `docs/component/config-provider.md`

每个组件章节包含：

1. 该组件支持的全局配置表。
2. 字段类型、说明、默认值。
3. 组件 props 与全局配置的优先级关系。
4. 可运行示例说明。
5. 链接到 `config-provider.md`。

### 全局配置文档

`docs/component/config-provider.md` 按以下结构组织：

1. 原有基础使用示例。
2. 顶层配置说明。
3. table 配置。
4. form 配置。
5. modal 配置。
6. drawer 配置。
7. page 配置。
8. app(message/notification) 配置。
9. button/accessCodes 配置。
10. 与组件文档、示例文件的交叉链接。

同时修正：

- `editErrorDisplay` 由错误的 `'tooltip' | 'feedback'` 修正为 `'inline' | 'focused'`。
- `pagination` 类型修正为实际的 `TablePaginationConfig`。
- 补充默认值。
- 补充 play 全局配置覆盖示例请求参数字段名的注意事项。

## Skill 同步

按仓库规则，以下目录必须同步：

- `.codebuddy/skills/pro-design-components/docs/`
- `.agents/skills/pro-design-components/docs/`

需要同步的文档：

- `config-provider.md`
- `table.md`
- `form.md`
- `modal.md`
- `drawer.md`
- `page.md`
- `button.md`

需要同步的 demo 摘要：

- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/demo/table.md`
- `.codebuddy/skills/pro-design-components/demo/form.md`
- `.agents/skills/pro-design-components/demo/form.md`

skill 文档中对其他组件的全局配置章节至少包含配置表和指向官网文档的说明。

## 数据与设计约束

1. 不修改运行时代码。
2. 示例和文档以 `typing.ts` 为准，不凭经验补字段。
3. 默认值无法从代码静态确认时写“由组件决定”，不臆造。
4. `app` 配置只放在 `config-provider.md`，不新建组件页。
5. 所有新增示例必须可被 `docs/.vitepress/plugins/demo.ts` 正常读取。
6. 新增示例会自动进入 play 动态路由，需要确保能在 play 中独立运行。

## 验证计划

1. `pnpm docs:build`
2. `pnpm typecheck`
3. `pnpm lint`
4. 检查新增示例文件全部被 `docs/component/*.md` 通过 `:::demo` 引用。
5. 检查 `.codebuddy` 与 `.agents` 两份 skill 文档同步一致。
6. 启动 play，抽查：
   - `/components/table/global-config`
   - `/components/form/global-config`
   - `/components/button/global-config`
   - `/components/config-provider/app`
7. 搜索确认文档中不再出现错误的 `editErrorDisplay` 取值。

## 风险与取舍

1. 逐项覆盖全部字段会让 `table/global-config.vue` 较大，但能保证用户看到完整示例。
2. 部分配置需要重新创建 `ProConfigProvider` 才能观察到效果，示例中应通过静态配置或按钮重置实现。
3. play 动态路由会自动扫描所有新示例，因此示例必须避免依赖 VitePress 专有环境。
4. 文档和 skill 文件数量较多，必须按清单同步，避免只更新官网文档。

## 验收标准

- 所有配置分组在 `config-provider.md` 中有独立说明。
- 所有相关组件文档有“全局配置”章节和可运行示例引用。
- 新增示例逐项覆盖对应分组字段。
- `editErrorDisplay` 与 `pagination` 类型说明修正。
- `.codebuddy` 与 `.agents` skill 文档同步。
- 文档构建、类型检查、lint 全部通过。
- Playwright 抽查新增示例无运行时错误。
