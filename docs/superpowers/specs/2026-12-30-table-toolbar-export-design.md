# ProTable 工具栏导出功能设计

## 背景与目标

`ProTable` 工具栏目前提供刷新（`reload`）、密度（`density`）、列设置（`setting`）、全屏（`fullScreen`）四项内置能力，以及关键字搜索（`search`）。组件内没有导出相关的 prop、方法、工具函数或依赖；仅在 `docs/examples/table/selection-alert-actions.vue` 等示例中由业务自行拼装导出按钮。

目标是新增**零新依赖**的导出能力：

1. 提供表格实例导出方法，对齐 Naive UI / Surely Vue 的「`ref` 调方法」范式；
2. 工具栏提供可选导出按钮，并支持覆盖（插槽 / 配置接管）；
3. 内置 CSV 生成与下载，预留 `handler` 让业务按需接入 `xlsx` / `exceljs` 生成 Excel。

## 竞品调研结论

| | Naive UI `n-data-table` | Surely Vue `s-table` |
| --- | --- | --- |
| 入口 | 实例方法 `downloadCsv({ fileName, keepOriginalData })` | 实例方法 `exportDataAsCsv(params?)` / `exportDataAsExcel(params?)`（5.1.0+） |
| 行范围 | 默认原始数据；`keepOriginalData: false` 导出排序/筛选后显示数据 | `exportedRows: 'all' \| 'filteredAndSorted'`、`rowKeys` 指定行 |
| 定制 | 列级 `allowExport`（2.40.0）、`get-csv-header` / `get-csv-cell` | `CsvExportParams` / `ExcelExportParams`（`fileName` 等） |
| 依赖 | 自实现 CSV 拼接 + `Blob` 下载，零第三方依赖 | CSV + Excel 双格式，商业包未公开依赖细节 |
| 工具栏 | 无内置导出按钮，业务自行组合 | 文档示例通过 `ref` 调方法，按钮由业务放置 |

共同点：**导出按钮不写死在工具栏**，核心是表格实例方法 + 业务侧自由放置按钮。这与本项目「支持工具栏覆盖和导出方法」的目标一致。

## 代码事实（现有扩展点）

- 工具栏：`packages/components/table/src/components/ToolBar/ToolBar.vue`，`defaultOptions`（72-79 行）与 `mergeOptions`（81-92 行）集中管理开关；内置按钮按 `reload → DensityIcon → ColumnSetting → FullscreenIcon` 顺序渲染（253-273 行），复用 `${prefixCls}-toolbar-actions-item` 类名与 `useIntl().getMessage('tableToolBar.xxx', '中文兜底')`。
- 配置类型：`packages/components/table/src/components/interface.ts` 的 `OptionConfig`（1148-1155 行）、`ColumnType`（885-1004 行，含 `dataIndex`、`title`、`valueType`、`valueEnum`、`renderText`、`customRender`、`hideInTable`、`hideInSetting`）。
- 列状态：`useProTableColumns.ts` 产出 `tableColumn`（列设置前的全部表格列）与 `columns`（应用 `columnsMap.show` 后的可见列）；`genProColumnToColumn.ts` 过滤 `hideInTable`。
- 实例方法：`Table.tsx` 的 `expose`（292-375 行）已暴露 `reload`、`reset`、`getSearchParams`、`cleanSelected` 等；`toolbarActions`（284-290 行）作为工具栏 `actionsRef` 传入。
- 插槽：`ToolBar.vue` 模板（177-289 行）提供 `toolbar`（整栏替换）、`actions`（内置按钮之前，`Table.tsx` 映射为 `toolbarActions`）等，统一参数 `ToolBarArg = { selectedRowKeys, selectedRows, actionsRef, searchParams, onCleanSelected }`，`actions` 额外含 `setParams`。
- 打包策略：`packages/pro-design-vue/package.json` 的 `dependencies` 在 `es`/`lib` 产物中 external，但会打入 `dist/index.full.min.js`（`internal/build/src/utils/rollup.ts:12-20`）。因此零新依赖是避免全量包膨胀的关键约束。

## 公开 API

### 实例方法

```ts
// Table.tsx expose 新增
exportData(params?: ExportDataParams): void | Promise<void>

interface ExportDataParams {
  /** 导出文件名（不含扩展名），默认 'export'，自动补 .csv */
  fileName?: string
  /** 行范围：'all' 为表格当前 dataSource，'selected' 为选中行；默认 'all' */
  scope?: 'all' | 'selected'
  /** 自定义数据源，优先级高于 scope；用于服务端分页导出全量 */
  data?: Record<string, any>[]
  /** 自定义导出列，优先级高于表格可见列 */
  columns?: ColumnType[]
  /** 自定义表头文本，用于 title 为渲染函数的场景 */
  getHeader?: (column: ColumnType) => string
  /** 自定义单元格文本，用于 customRender / 格式化场景 */
  getCell?: (value: any, row: Record<string, any>, column: ColumnType) => any
  /** 自定义导出实现；返回 false 时阻止默认 CSV 下载 */
  handler?: (payload: ExportPayload, context: ExportContext) => any | false
}

interface ExportPayload {
  headers: string[]
  rows: any[][]
  columns: ColumnType[]
  data: Record<string, any>[]
  /** 不含扩展名的文件名（与入参一致，默认 'export'）；默认 CSV 下载时追加 .csv */
  fileName: string
}

/** 导出上下文：透传当前查询、排序、筛选、分页等状态，供 onClick / handler 调用服务端下载 */
interface ExportContext {
  /** 当前查询参数快照，与 request 第 1 参同源（innerParams + formSearch + keyword + 外部 props.params + remoteQuery 时的分页参数） */
  searchParams: Record<string, any>
  /** 外部静态参数 props.params */
  params: Record<string, any>
  /** 当前排序参数，与 request 第 2 参同结构 */
  sorters: Sorters | undefined
  /** 当前筛选参数，与 request 第 3 参同结构 */
  filters: TableFilters | undefined
  /** 当前分页信息（current / pageSize / total） */
  pagination: PageInfo
  /** 当前表格数据（remoteQuery 模式下为当前页） */
  dataSource: Record<string, any>[]
  /** 当前选中行 */
  selectedRowKeys: Key[]
  selectedRows: Record<string, any>[]
  /** 触发点击的原生事件（实例方法调用时为 undefined） */
  event?: MouseEvent
  /** 内置导出方法，便于在自定义按钮中复用 */
  exportData: (params?: ExportDataParams) => void | Promise<void>
}
```

### 工具栏配置

`OptionConfig` 新增：

```ts
export?: boolean | ExportOptions

type ExportOptions = Omit<ExportDataParams, 'data' | 'columns'> & {
  /** 完全接管导出按钮点击（典型场景：透传查询/排序参数调用服务端导出接口） */
  onClick?: (context: ExportContext) => void | Promise<void>
  /** 显式控制加载动画；未提供时由组件根据 onClick / handler 返回的 Promise 自动管理 */
  loading?: boolean
  /** 自定义导出图标，对齐 ProComponents 的 reloadIcon / densityIcon 风格 */
  exportIcon?: VNode | (() => VNode)
}
```

- 默认 `false`（opt-in），避免给现有所有表格工具栏新增按钮、改变布局。
- `export: true`：显示导出按钮，点击按默认参数调用 `exportData()`。
- `export: { fileName, scope, getHeader, getCell, handler, onClick, loading, exportIcon }`：按配置执行或接管。
- `onClick` 与 `handler` 职责分离：`onClick` 接管**按钮点击**（不执行内置数据准备与 CSV 下载，直接透传 `ExportContext` 给业务，常用于发起服务端下载请求）；`handler` 接管**文件生成**（保留内置数据/列准备，透传 `payload` 与 `ExportContext`，如接入 `xlsx` 或回传参数给后端）。

### 列级配置

`ColumnType` 新增 `allowExport?: boolean`（默认 `true`）。`type: 'index' | 'selection' | 'expand'` 等非数据列自动排除。不新增 `exportText`，单元格定制统一通过 `getCell` 与既有 `renderText` / `valueEnum` 完成。

### 工具栏覆盖

`ToolBarArg` 增加 `exportData`、`getExportContext` 与 `exportLoading`，使 `toolbar` / `toolbarActions` / `toolbarTop` / `toolbarBottom` / `title` / `searchExtra` 插槽均可直接调用导出方法、获取当前查询/排序上下文与加载态。业务因此可用自定义按钮或下拉菜单替换内置导出按钮，自行发起服务端下载并绑定 loading，无需重复拼装查询参数。

## 前置优化：查询参数实现（P1 + P2）

导出依赖「当前所有查询与排序参数」的准确性，先对现有实现做四项聚焦修复（不重构请求链路）：

1. **`searchParams` 由 `ref` 快照改为 `computed<TableSearchParams>`（`useFetchData.ts`）**：抽出 `buildQueryParams()` 统一组装 `innerParams + formSearch + keyword + remoteQuery 分页字段`，`fetchList` 与 `searchParams` 共用；`searchParams.params` 按 `Table.tsx:127-130` 的同序叠加 `props.params`（外部静态参数优先级最高）。`sorters` / `filters` 仍取 `toRaw(sorters.value)` / `toRaw(filters.value)`。消除 `manual: true` 未请求时为 `undefined`、`setParams` 后 30ms debounce 内读到旧快照的滞后问题。
2. **类型建模（`interface.ts`）**：新增 `TableSearchParams = { params: Record<string, any>; sorters?: Sorters; filters?: TableFilters }`，用于 `UseFetchDataAction.searchParams: ComputedRef<TableSearchParams>` 与 `TableExposeType.getSearchParams: () => TableSearchParams`。
3. **修正工具栏插槽 Ref 解包（`ToolBar.vue`）**：7 处 `:search-params="actionsRef?.searchParams"` 改为传已解包值（`actionsRef?.searchParams?.value` 或 `unref`），与 `ToolBarArg.searchParams: TableSearchParams` 声明一致；`Table.tsx` 的 `getSearchParams()` 直接返回该值。示例中的 `unwrap` 兼容保留但不依赖。
4. **回归测试**：`integration-protable.test.ts` 增加断言：`getSearchParams()` 含 `props.params`、同名字段以 `props.params` 为准、`setParams` 后未触发请求即可读到最新值、工具栏插槽 `searchParams` 为已解包对象。

`reset()` 仅重置分页的语义（P3）本次不变，列入非目标。

## 数据流与取值规则

1. **参数合并**：`exportData(params)` > `options.export` > 默认值。
2. **导出上下文组装**（`getExportContext`，供工具栏按钮、插槽与 `handler` 共用）：
   - `searchParams` / `sorters` / `filters`：直接取 `actionsRef.searchParams.value`（已由前置优化保证实时、且 `params` 含 `props.params`）；
   - `params`：取 `props.params`（便于业务单独读取静态参数）；
   - `pagination`：取 `actionsRef.pagination.value`；
   - `dataSource`：取 `actionsRef.dataSource.value`（`remoteQuery` 模式下为当前页，与 Naive UI `getCurrentPageData()` 对齐）；
   - `selectedRowKeys` / `selectedRows`：取工具栏当前选中态。
3. **点击分流**：
   - 若配置 `options.export.onClick`：直接调用 `onClick(context)`，不执行内置数据准备与 CSV 下载；若返回 Promise，等待其完成（业务可在此发起服务端下载接口并触发文件流下载）。
   - 否则调用 `exportData(params)` 并执行下列步骤。
4. **列解析**：`params.columns` 优先；否则取应用 `columnsMap` 后的可见列 `columns.value`，过滤 `hideInTable`、`allowExport === false`、`type` 非数据列。表头文本优先级：`getHeader` > `typeof column.title === 'string' ? column.title : ''` > `dataIndex` 转字符串（数组取 `join('.')`）；若仍为空则用空字符串占位。
5. **行解析**：`params.data` 优先；否则 `scope === 'selected'` 取 `selectedRows.value`，`'all'` 取 `dataSource.value`。
6. **单元格取值**：`getCell` > `renderText` / `valueEnum` 文本映射 > `get(row, dataIndex)` 原始值（支持 `detail.email` 嵌套路径）；`customRender` 返回 VNode 时不解析 DOM，由 `getCell` 覆盖。
7. **输出**：构造 `ExportPayload`；若传 `handler`，先调用 `handler(payload, context)`，返回 `false` 则跳过默认下载；否则执行 CSV 序列化与 Blob 下载。表头与单元格（含 `getHeader` / `getCell` 返回值）统一走同一转义函数，避免自定义返回值破坏 CSV 结构。

## 加载动画与防重复点击

- 工具栏导出按钮复用 `<DownloadOutlined :spin="exportLoading" />`（对齐 `ToolBar.vue:259` 的 `ReloadOutlined :spin` 范式）；配置 `exportIcon` 时渲染自定义图标并同样绑定 `spin`。导出 loading 与表格主体 loading 解耦，仅反映导出进行中。
- `exportLoading` 状态管理：
  1. `options.export.loading` 显式传入时以其为准（业务自主控制服务端下载的 loading）；
  2. 未提供时由组件自动管理：`onClick` / `handler` / `exportData` 返回 Promise 则在调用前置 `true`、`finally` 中置 `false`；同步内置 CSV 下载可在同一次事件循环内置 `true` 后立即复位；
  3. `exportLoading === true` 时忽略重复点击，避免重复发起服务端导出请求。
- 实例方法不强制驱动按钮动画，但 `toolbarActions` 插槽可通过上下文读取 `exportLoading` 自行绑定自定义按钮。

## 边界与错误处理

- 空数据：仍导出仅含表头的 CSV，不抛错；无可见列：`console.warn` 后返回。
- CSV 转义：表头与单元格（含 `getHeader` / `getCell` 返回值）中的 `,`、`"`、`\r\n` 按 RFC 4180 转义；文件头加 UTF-8 BOM（`\uFEFF`）保证 Excel 打开中文不乱码；Blob MIME 为 `text/csv;charset=utf-8`（对齐 Naive UI）。
- 公式注入防护：以 `= + - @` 开头的文本值前置单引号 `'`。
- 资源释放：`<a download>` 点击后异步 `URL.revokeObjectURL`。
- `handler` / `onClick` 抛错：`exportLoading` 在 `finally` 中复位，异常向外抛出 Promise rejection，由业务捕获。
- **服务端分页局限**：`request` + `remoteQuery: true` 时 `dataSource` 仅为当前页，组件**不自动重拉全量接口**；导出全量由业务通过 `options.export.onClick` 透传的 `searchParams` / `sorters` / `filters` / `pagination` 调用服务端导出接口，或传 `data` / 在 `handler` 中自行请求。文档需明确说明。

## 明确不做的范围（YAGNI）

- 不引入 `xlsx` / `exceljs` / `file-saver` 等新依赖；Excel 由业务 `handler` 或服务端接口接入。
- 不实现 `filteredAndSorted` 行范围（一期透传 `sorters` / `filters` 供服务端使用，前端 CSV 仍以 `dataSource` / `selectedRows` 为准）。
- 不提供导出弹窗（列选择、格式选择）、服务端异步任务轮询、进度条；服务端下载通过 `onClick` + `loading` 覆盖实现。
- 不解析 `customRender` 返回的 VNode DOM 文本。
- 不调整 `reset()` 的查询条件重置语义（P3，`reset` 仍仅重置分页）。
- 不提供工具栏选项区自定义渲染 / 内置按钮重排（G3，对齐 ProComponents `optionsRender`；本期用 `toolbar` 整栏插槽覆盖即可）。

## 测试计划

- 参数回归 `packages/components/table/__tests__/integration-protable.test.ts`：`getSearchParams()` 含 `props.params` 且同名字段以外部静态参数为准、`setParams` 后未发请求即可读到最新值、工具栏插槽 `searchParams` 为已解包对象。
- 单元测试 `packages/components/table/__tests__/export.test.ts`：CSV 转义与 BOM、公式注入防护、嵌套 `dataIndex`、`valueEnum` / `renderText`、`allowExport`、列显隐、`scope`、自定义 `data`、`getHeader` / `getCell` 返回值转义、`handler` 覆盖与 `false` 拦截、`ExportContext` 参数透传（含查询参数、排序/筛选、分页、dataSource、选中行）、`onClick` 覆盖与异步 loading、空数据/无可见列。
- E2E `e2e/table.spec.ts`：工具栏导出按钮显隐（`options.export` 开关）、`exportIcon` 渲染、点击触发下载、`onClick` 服务端下载覆盖与 loading 动画、自定义插槽覆盖。

## 文档与同步范围

按项目约定，组件能力变更须同步更新：

1. `docs/component/table.md` 增加 `options.export`（含 `onClick` / `loading` / `exportIcon`）、`ExportContext`、实例方法 `exportData`、`ColumnType.allowExport` 及服务端分页局限说明；`ToolBarArg.searchParams` 类型与解包行为对齐。
2. `docs/examples/table/` 新增导出示例（基础 CSV、Excel handler、服务端下载 `onClick` + 查询/排序参数透传、插槽覆盖）；`toolbar-slots.vue` / `search-slots.vue` 的 `unwrap` 兼容说明更新为已解包对象。
3. `.codebuddy/skills/pro-design-components` 与 `.agents/skills/pro-design-components` 下对应 `docs/table.md` 与 `demo/table.md` 同步。
4. 全部 locale 文件（`packages/components/config-provider/src/locale/*.tsx`）新增 `tableToolBar.export` 词条，中文兜底「导出」。
5. 新增 `.changeset/` 变更说明（含工具栏插槽 `searchParams` 解包修正的兼容性说明）。
