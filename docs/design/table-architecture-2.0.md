# ProTable 2.0 架构大改设计报告

> 状态：S0–S5 已实施并通过全门禁 · 日期：2026-12-25 · 实施结果见文末「九、实施记录」
> 范围：`packages/components/table/**`，以及与之耦合的 `packages/components/config-provider/**`、`packages/components/form/src/fields/FieldEditableTable.tsx`、`packages/components/form/src/utils/editableTable.ts`
> 约束：**公开 API / 组件注册 / 导出契约零破坏，既有功能全保证**；不动发布链路（changeset / 版本 / CI）、不动 form 非表格能力、不动其他组件。

---

## 一、设计目标与判定标准

| 目标 | 量化指标（现状 → 目标） |
|---|---|
| 消除双层 God Component | `InteralTable.vue` 1315 行 → ≤ 260 行；`Table.tsx` 743 行 → ≤ 300 行 |
| 消除类型逃逸 | `InteralTable.vue:1227` `as unknown as DefineComponent<...>` → 移除；`[key:string]:any` 兜底消失 |
| 收窄宽上下文 | `TableContextProps` 120 字段（自身 70 + 继承 5 类型 50）→ 按域拆为 6 个窄 Context；保留兼容聚合读取器供渐进迁移 |
| 解除运行时循环依赖 | form ↔ table 运行时值导入 2 条 → 0 条；依赖方向收敛为单向 `table → form` |
| 统一全局配置合并 | `ConfigProvider` × `ProTable` 11 个字段合并语义 → 单一规则「实例显式值 > 全局 > 默认值」 |
| 功能零回退 | `typecheck` / `lint` / `test:unit` (540) / `test:perf` (21) 全绿；公开导出与全局注册清单不变 |

**核心策略：渐进式重构，不做"大爆炸"重写。** 保留 `useInjectTable()` 作为兼容聚合层，27 个消费者按域逐步迁移到窄 Context；每个阶段独立可测、可回滚。

---

## 二、现状精确盘点（证据基线）

### 2.1 两层职责分布

**`packages/components/table/src/components/Table.tsx`（743 行）** — 已经是较干净的 Pro 外壳，但仍混入大量可抽取逻辑：

| 行号 | 职责 |
|---|---|
| 80-122 | 根 ref、全局配置、hover provide 与 CSS 变量副作用、键盘冒泡拦截 |
| 124-186 | `useFetchData` 请求编排、查询表单 loading 与搜索词合并 |
| 188 | `useContainer(props)` → `ContainerContextKey`（14 字段） |
| 190-301 | 列生成/排序/显隐/resize 回写、查询表单项派生 |
| 303-432 | `preserveRecordsRef` 浅缓存、行选择状态机、虚拟与工具栏显隐 |
| 434-532 | Card 包裹、`interalTableProps = omit(props, INTERNAL_TABLE_OMIT_KEYS)`、自动高度、toolbarActions |
| 534-617 | **28 项 expose**（大部分转发 `tableRef`） |
| 619-740 | render：`FormRender` + `Card(ToolBar + Alert + InteralTable)` |

**`packages/components/table/src/components/InteralTable.vue`（1315 行）** — 真正的复杂度中心：

- 17 处 `use*()`（setup 顶层 16 + `onMounted` 内 1）+ `inject('localeData')` + 4 组 `eagerComputed`，按严格依赖顺序串联：`useKVMap → useProvideEditable → useColumns → useFilter → useSorter → usePagination → useFlattenRecords → useCal → useSelection → useH/VScrollSyncProvide → useData → useCellProps → useProvideTable`。
- **`882-1125` 的 `useProvideTable` 装配块约 244 行、100+ 字段**，其中内嵌 5 个业务回调：`onResizeColumn`(902-918)、`onRowDragEnd`(919-1010)、`onTriggerExpand`(1053-1066)、`updateSelectedRowKeys`(1045-1047)、`onColumnDragEnd`(1081-1116)，合计约 180 行，是文件膨胀主因。
- `220-276` 深/浅监听 + `cloneDeep`；`693-791` sticky 容器测量与解析；`793-847` summary 来源解析；`1156-1222` 模板 bindings 与内联 `watermarkStyle` / 三个 resize 回调。
- `1223-1236` 类型逃逸：因 setup 推断类型超出 TS 声明序列化上限（TS7056，`tsconfig.web.json:19-20` `composite + emitDeclarationOnly` 强制生成声明），以 `as unknown as DefineComponent<ProTableProps, { pos, spinProps, paginationProps, slots, [key:string]:any }>` 收窄，`[key:string]:any` 使模板内 60+ 绑定失去类型检查，并连带削弱 `ProTableInstance = InstanceType<typeof Table> & TableExposeType`（`table/index.ts:126`）。

### 2.2 Context 现状

`src/components/context/` 7 个文件、9 个 `InjectionKey`：

| Context | 字段数 | provider | 消费者 |
|---|---|---|---|
| `TableContextKey` | **120**（自身 70 + 继承 `CalType` 11 / `UseColumnsType` 22 / `FlattenRecordsType` 8 / `FlattenAllRecordsType` 5 / `UseCellPropsRes` 4） | `InteralTable.vue:882` | 27 个文件，渲染层万能入口 |
| `BodyContextKey` | 7 | `Body.vue:191` | 5 文件 |
| `BodyRowsContextKey` / `BodyRowContextKey` | 2 + 3 | `BodyRows.vue:49` / `BodyRow.vue:365` | 2 文件 |
| `HeaderContextKey` | 3 | `HeaderRowsWrap.vue:40` / `AutoHeightHeader/Header.vue:54` | 2 文件 |
| `PopupContextKey` | 5 | `InteralTable.vue:150` | 2 文件 |
| `SummaryCtx` / `SummaryRowCtxKey` | 2 + 3 | `SummaryContextProvider` **表内未挂载（死代码）** / `Summary/Row.vue:34` | 1 文件，实际注入为 `{}` |
| `TableSlotsContext` (`ContextKey`) | 17 具名插槽 | `InteralTable.vue:1240` | 8 文件 |

另有 `ContainerContextKey`（`hooks/useContainer.ts:32`，14 字段，由 `Table.tsx:188` provide）与独立 provide：`EditableKey`、`HScrollSymbolKey`、`VScrollSymbolKey`。

**关键发现**：`Body/ Header/ ColumnSetting/ Filter/ Drag/ Scrollbar/ Summary/ ToolBar/ Form/ AutoHeightHeader/` **没有任何文件直接 import `Table.tsx` 或 `InteralTable.vue`**；全包内唯一引用 `InteralTable.vue` 的是 `Table.tsx:43,663`。所有下层耦合都走注入通道 → 这是可以按域拆分而不触碰外部引用的结构性前提。

`TableContextProps` 中多个字段仅被单一域使用：`paginationInfo` 仅 `BodyTextCell.ts:110`、`realHeaderHeight`/`bottomPaginationHeight` 仅 `InteralTable.vue` 内部、`onColumnDrag`/`dragColumnsHandle` 无消费者、`status`/`watermarkMsg` 仅水印域、`dragRowsHandle`/`insertToRowKey` 仅 `Drag/RowHandler.vue`、`draggingColumnKey`/`columnDrag`/`columnResizable` 仅 Header 域。

### 2.3 form ↔ table 循环依赖

源码共 7 条跨包导入边，**仅 2 条运行时值导入构成真环**：

- `F2`：`form/src/fields/FieldEditableTable.tsx:24` → `import ProTable from '@pro-design-vue/components/table'`（render :277 使用）
- `T2`：`table/src/components/Form/Form.tsx:17` → `import { ProQueryFilter } from '@pro-design-vue/components/form'`（render :116 使用）

经包入口放大后的环链：
```
table/index.ts:45 → Table.tsx:46 → Form/Form.tsx:17 (ProQueryFilter)
  → form/index.ts:13 → registerField.ts:9 → fieldMap.ts:32,59 (静态注册 FieldEditableTable)
  → FieldEditableTable.tsx:24 (ProTable) → table/index.ts:108
```
其余 5 条（`FieldEditableTable.tsx:10-17`、`editableTable.ts:8-12`、`Table.tsx:49`、`interface.ts:8-14`、`valueType.ts:4`）均为 `import type`，编译后擦除。当前仅靠「ESM live binding + 延迟到 render/setup 才访问对端导出」侥幸避免 TDZ；`fieldMap.ts:32,59` 的静态注册还导致「只用 ProForm 的用户必然加载完整 ProTable 运行时」。

### 2.4 ConfigProvider × Table 合并语义（11 处不一致）

全局配置链路：`config-provider.vue:26-48,151-167` → `config-provider-container.vue:26-43` → `context.ts:12-18` `useProConfigInject`；`ProConfigProviderProps.table` 定义 23 个字段（`config-provider/src/typing.ts:24-58`），**`config-provider.vue:38` 解构 `table` 无默认值**，未包 Provider 时 `table` 为 `undefined`。

核心不一致：
- `sticky`：实例默认 `true`（`interface.ts:359-362`）使全局 `sticky:false` 完全失效；对象字段又逐字段 `inst.X ?? glob.X`（`resolveSticky.ts:66-85`），加 `stickyContainer` 单独合并，同一字段三种语义。
- `pagination`：实例默认 `() => ({})`（`interface.ts:343-346`）使 `useFetchData.ts:169` `props.pagination ?? contextPagination.value` 成为死代码，且是唯一使用 lodash `merge` 深合并的字段。
- `options` 浅合并但 `options.search` 子对象实例传值整体覆盖（`Form.tsx:94-106`）。
- `rowKey` 全局类型仅 `string`（`typing.ts:41`）、实例允许 `string | Function`，且 `InteralTable.vue:147` 用 `??`、`Table.tsx:310` 用 `||` 仅支持字符串索引。
- `columnEmptyText` 全局仅 `string`（`typing.ts:53`），实例可 `false` 短路。
- `editErrorDisplay` 实例藏于 `props.editable` 内部，全局在 `table` 顶层，来源不对称。
- `selectRowByClick` / `highlightSelectRow` / `expandRowByClick` 无最终默认兜底。
- `cardBordered` 还回落至 boolean `dark`（`Table.tsx:695,722`）。
- `typing.ts:12-21` 通过深路径 `@pro-design-vue/components/table/src/components/interface` 类型耦合 table 内部结构。
- `ToolBar/DensityIcon.vue:13`、`ToolBar/FullscreenIcon.vue:12` 使用相对路径 `../../../../config-provider` 绕过别名。

### 2.5 antd 内部路径（表格相关）

table 侧 6 处 `ant-design-vue/es/*` 导入中，5 处为纯类型且公开入口已导出（`SpinProps`×2、`TooltipProps`、`InputProps`、`useFetchData.ts:8`），可零风险迁至 `'ant-design-vue'`；仅 `ColumnSetting/CheckboxList.vue:10` 的 `DataNode` 公开入口未导出，需保留或自建最小类型。`config-provider` 与 `form` 侧另有 `AliasToken` / `ValidateMessages` / `FormLabelAlign` / `Rule` / `FormItemInputContext` / `antdDefaultLocale` 等无法简单替换（其中 3 条为运行时值，关联 `full-bundle.ts:79` UMD globals 映射）——**本次不动这些运行时深路径**，仅收敛 table 侧 5 条类型导入。

---

## 三、目标架构总览

```
┌────────────────────────────────────────────────────────────────────┐
│ 门面层  ProTable (Table.tsx, ≤300 行)                              │
│   useProTableRequest / useProTableColumns / useProTableForm /       │
│   useProTableSelection / useProTableHeight  ← 从 setup 抽出          │
│   provide: ContainerContext + EditableTableComponentKey(注册表)      │
│   28 expose（TableExposeType 对齐）                                 │
└──────────────────────────────┬─────────────────────────────────────┘
                               │ props(omit) + 3 事件重绑 + 全量 slots
┌──────────────────────────────▼─────────────────────────────────────┐
│ 内核装配层  ProTableCore (替代 InteralTable.vue, ≤260 行)            │
│   只做「依赖编排 + 模板装配」，零内联业务回调                          │
│   9 个域 composable（见 4.2）按依赖顺序串联                          │
└──────────────────────────────┬─────────────────────────────────────┘
                               │ provide 6 个窄域 Context
┌──────────────────────────────▼─────────────────────────────────────┐
│ 渲染层  Body/ Header/ AutoHeightHeader/ Drag/ Scrollbar/            │
│         Summary/ ColumnSetting/ ToolBar/ Filter/ Form/             │
│   各域组件只注入本域 Context；兼容期 useInjectTable() 聚合读取        │
└────────────────────────────────────────────────────────────────────┘
```

跨包依赖方向收敛为**单向 `table → form`**，`form` 不运行时依赖 `table`；`ConfigProvider` 仅通过 `import type` 消费 table 的稳定公开类型。

---

## 四、详细设计

### 4.1 门面层 `Table.tsx` 瘦身（743 → ≤300 行）

将 setup 中自成一体的块抽为 `src/hooks/pro/` 下的门面 composable，保持外层只做编排与 render：

| 抽取目标 | 来源行号 | 输入 → 输出 |
|---|---|---|
| `useProTableRequest` | 124-186 | `props.request/params/pagination` → `actions, dataSource, loading, pagination, onTableChange, reload, reset` |
| `useProTableColumns` | 190-261 | `props.columns/search` + `counter` → `columns, formItems, onColumnsChange` |
| `useProTableForm` | 262-301, 473, 611-613 | `columns, mergeOptions` → `formItems, formAction, mergeFormSearch` |
| `useProTableSelection` | 303-361, 341-406, 485-492 | `dataSource, props.rowKey` → `selectedRowKeys, rowSelection, setRowSelected, onCleanSelected` |
| `useProTableHeight` | 494-523 | `autoHeight, height, hasFullScreen` → `tableHeight, calcTableHeight` |

保留在 `Table.tsx`：`useContainer(props)`、hover CSS 变量、`interalTableProps` 过滤、Card/ToolBar/Alert/FormRender 的 render 与 28 expose（expose 改为按目标对象分组的显式常量表，便于与 `TableExposeType` 比对）。

**同时修复**：`Table.tsx:66-72` 剔除 `onUpdate:pagination` / `onUpdate:selectedRowKeys` 却未在 `:663-685` 重绑，导致下层这两条 emit 被静默吞掉 → 在门面层显式重绑并纳入受控状态矩阵。

### 4.2 内核装配层：拆分 `InteralTable.vue`（1315 → ≤260 行）

新建 `src/components/ProTableCore.tsx`（或保留 SFC 名 `ProTableCore.vue`，**不再叫 `ProTable`**，消除与 `Table.tsx:75` 同名注册冲突），把 17 处 composable 调用与 5 个内联回调封装为 9 个域 composable，位于 `src/hooks/core/`：

| 域 composable | 来源行号 | 职责与边界 |
|---|---|---|
| `useTableLocale` | 164-187 | `inject('localeData') + props.locale` → `locale`，纯函数式 |
| `useRawTableData` | 220-313 | `rawData/rawColumns` 监听、`deepWatch*` + `cloneDeep`、`emitDataSourceChange`、`useKVMap` 5 项、`expandedRowKeys` → 数据入口域 |
| `useTableDataPipeline` | 382-478 | 串联 `useFilter → useSorter → usePagination → useFlattenRecords → useSelection`；`triggerOnChange` 由参数注入而非闭包捕获 → 数据管线域（**为 P1 增量优化预留统一切面**） |
| `useTableScrollController` | 189-218, 480-630 | 滚动几何、`scrollTo`、动画开关、滚动条可见性、`useH/VScrollSyncProvide`、`useData` → 滚动域 |
| `useTableSticky` | 693-791, 748-758 | sticky 容器校验、`useResizeObserver` 视口测量、`resolveSticky`、`bottomPaginationStyle` |
| `useTableSummary` | 793-847, 159-161 | `summarySource`/`summaryRows`/声明式 summary/冲突告警 |
| `useTablePagination` | 408-439, 657-692, 1207-1209 | 分页参数、`onUpdate:pagination`、初始化 `onChange('init')`、分页样式 |
| `useTableCells` | 849-872 + `useCellProps` | 单元格 props 计算，供 Body 域消费 |
| `useTableDrag` | 902-918, 919-1010, 1045-1066, 1081-1116, 1117 | **优先抽取**：列宽 resize、行拖拽、列拖拽、展开、选择键回写 5 个回调（约 180 行）；仅回写 `rawData/rawColumns` 并 emit，不持宽上下文 |

`ProTableCore` 只剩下：按顺序调用上述 composable → `provide` 6 个域 Context → 渲染 `MeasureWidth / AutoHeightHeader / ProHeader / ProBody / HorizontalScroll / Pagination / PopupContainer` 与模板拆分出的 `TablePagination`、`TabGuard`、`TableFooter` 子组件（原模板 1242-1310 重复块）。

**类型逃逸消除路径**：`useProvideTable` 的 240 行对象字面量消失、`TableContextProps` 收窄、模板绑定减少后，TS7056 不再触发；优先将 `ProTableCore` 写成 TSX（无 SFC 声明序列化问题），以显式 `Props`/`Expose` 类型替代 `as unknown as DefineComponent`；`[key:string]:any` 兜底删除，`TableExposeType`（`interface.ts:1022-1050`）与实际 expose 逐项对齐（补 `setSelected`，`bodyRef`/`rootRef`/`paginationRef` 改为可选）。

### 4.3 域 Context 拆分与渐进兼容

将 `TableContextProps` 120 字段按消费域拆为 6 个窄 Context（定义仍放 `src/components/context/`，新增文件）：

| 新 Context | 主要字段来源 | 目标消费者 |
|---|---|---|
| `TableDataContextKey` | `CalType` + `FlattenRecordsType` + `FlattenAllRecordsType` + `data/rawData/pageData/dataRowPosition` | `Body/BodyRows/BodyRow/BodyTextCell`、`Scrollbar` |
| `TableColumnsContextKey` | `UseColumnsType` + `rawColumns` + `columnDrag/columnResizable/draggingColumnKey` | `Header/*`、`AutoHeightHeader/*`、`Drag/*` |
| `TableLayoutContextKey` | `resolvedSticky/scrollBarSize/realHeaderHeight/bottomPaginationHeight/hasScrollY/bodyHeight/scrollTop/scrollLeft` | `Header/*`、`Scrollbar/*`、`Body/Body.vue` |
| `TableSelectionContextKey` | `selectedRowKeys/rowSelection/updateSelectedRowKeys/所有全选态` | `Header/HeaderExtraCell`、`Body/BodyRow` |
| `TableActionsContextKey` | `triggerOnChange/onResizeColumn/onRowDragEnd/onColumnDragEnd/onTriggerExpand` | `Drag/*`、`Header/*`、`ColumnSetting/*` |
| `TableEditContextKey` | 复用现有 `EditableKey`（`useEditable.ts:625`） | `Body/BodyEditCell`、编辑器 |

清理死字段：`onColumnDrag`、`dragColumnsHandle`、`summaryFixed`（仅 Body props 残留）、`status/watermarkMsg`（license 域按 2.0 决策单独处理）、未挂载的 `SummaryContextProvider`。

**渐进迁移（功能全保证的关键）**：保留 `useInjectTable()` 与 `TableContextKey` 作为兼容聚合器，其内部从 6 个域 Context 组合出原 shape；27 个消费者按域分批改为 `useInjectTableData()` / `useInjectTableColumns()` 等，全部迁移完成后再移除聚合器。这样任何阶段都不会出现"某子目录拿不到字段"的回归。

### 4.4 form ↔ table 运行时循环解耦

采用**依赖倒置 + 单一注册钩子**，把运行时依赖方向收敛为单向 `table → form`：

1. 新建轻量注册模块 `packages/components/form/src/registry/editableTable.ts`（不 import table）：
   ```ts
   type EditableTableComponent = Component | null
   let registered: EditableTableComponent = null
   export const setEditableTableComponent = (c: EditableTableComponent) => { registered = c }
   export const getEditableTableComponent = () => registered
   ```
   从 `form/index.ts` 导出 `setEditableTableComponent`（或从 `registerField` 模块导出）。
2. `form/src/fields/FieldEditableTable.tsx`：删除 `:24` 的 `import ProTable from '@pro-design-vue/components/table'`，改为在 `setup`/render 时 `getEditableTableComponent()`；原 `:10-17` 的 6 个 `import type` 保持（编译擦除，无环）。
3. `table/index.ts`（或 `Table.tsx` 模块顶层）：导入 `setEditableTableComponent` 并在 `ProTable` 装配完成后调用 `setEditableTableComponent(Table)`。此时 `table → form` 已有 `T2` 运行时边，增加注册调用不产生新环。
4. `form/src/utils/editableTable.ts`：仅含纯函数 + `import type`，无需改动运行时结构；将其对 table 的 3 个类型导入改走包入口 `@pro-design-vue/components/table`，与 `FieldEditableTable.tsx` 保持一致。

**行为保证**：
- 主入口 `import ProDesignVue from 'pro-design-vue'` / `app.use` 场景：`table/index.ts` 必被求值 → 注册表自动就绪，`editableTable` 字段行为与现状完全一致。
- 仅 `import { ProForm } from 'pro-design-vue'` 的场景：主包 barrel 仍会加载 `table` 导出，注册表同样就绪；若未来做 per-component 按需引入（见发布报告 P1），需在文档说明使用 `editableTable` 字段时须一并引入 `ProTable`。
- 消除 TDZ 风险与「只用 ProForm 也打包完整 ProTable」的强绑定（按需引入落地后生效）。

**验收**：构建后检查产物无 `FieldEditableTable → table/index` 的运行时 import；`form/__tests__/editable-table.test.ts`、`validation-trigger.test.ts`、`integration-protable.test.ts` 全绿。

### 4.5 ConfigProvider 合并语义统一（同步修改）

确立唯一规则：**实例显式值（`!== undefined`）> 全局 `config.table` > antd `componentSize`（仅 `size`）> 内置默认值**。全局对象与实例对象采用浅合并（`pagination` 例外，明确保留深合并并在文档中标注）。

| 文件与行号 | 修改内容 |
|---|---|
| `config-provider/src/config-provider.vue:38` | `table` 解构补默认 `""` 之外的空对象语义，或在 `config-provider-container.vue:26-43` 保证传入 `{}`，消除 `table?.value?.X` 散落 |
| `config-provider/src/typing.ts:12-21,41,53` | `rowKey` 放宽为 `string \| Function`、`columnEmptyText` 放宽为 `string \| false`；深路径类型改从 `@pro-design-vue/components/table` 公开类型导入（仅 `import type`，不构成运行时环） |
| `table/src/components/interface.ts:343-346,359-362` | `pagination` 默认改 `undefined`（`false` 仍为显式关闭）；`sticky` 默认改 `undefined`，由 `normalizeSticky` 兜底 `true` → 全局 `sticky:false` 生效 |
| `table/src/utils/resolveSticky.ts:66-85` | 统一 `input.sticky ?? input.globalSticky ?? true` + 对象字段逐字段 `inst.X ?? glob.X`；移除 `stickyContainer` 特例合并 |
| `table/src/hooks/useFetchData.ts:161-171` | 保留 `pagination` 深合并，删除 `props.pagination ?? contextPagination.value` 死分支，显式注释其为唯一深合并字段 |
| `table/src/components/Table.tsx:91-99,306-312,695,722` | `options` 统一 `{...global, ...instance}` 浅合并（含 `search` 子对象）；`rowKey` 改 `??` 并支持函数；`cardBordered` 改 `props.cardBordered ?? global.cardBordered ?? dark ?? false` |
| `table/src/components/Form/Form.tsx:94-106` | `options.search` 改为浅合并而非整体覆盖 |
| `table/src/hooks/useEditable.ts:97-101` | 明确 `props.editable?.editErrorDisplay ?? global.editErrorDisplay ?? 'tooltip'` 三级链，并在 `Props` 文档标注 |
| `table/src/components/Body/BodyRow.vue:226,270,388` | `selectRowByClick` / `highlightSelectRow` / `expandRowByClick` 补最终默认 `false` |
| `table/src/components/ToolBar/DensityIcon.vue:13`、`FullscreenIcon.vue:12` | 相对路径改别名 `@pro-design-vue/components/config-provider` |

**受控状态矩阵文档**：在 `docs/guide/advanced/table-controlled-state.md` 新增一份矩阵，逐项列出 `filters`、`sorters`、`selectedRowKeys`、`expandedRowKeys`、`pagination`、`columns`、`dataSource`、`showAlert` 的受控键 / 默认键 / 变更回调 / `onChange` 合并行为 / 与 `request` 的初始化语义，参考 Naive UI 对 `v-model` 与 `default-*` 的显式区分。按项目约定，若新增或修改组件文档/示例，同步更新 `.codebuddy/skills/pro-design-components` 与 `.agents/skills/pro-design-components` 两处。

### 4.6 antd 内部路径收敛（仅表格侧安全项）

将 table 侧 5 条纯类型导入改从公开入口 `'ant-design-vue'`：
`useFetchData.ts:8`、`interface.ts:1,2,7`、`InteralTable.vue:78`（新文件中对应位置）。
`ColumnSetting/CheckboxList.vue:10` 的 `DataNode` 与 config-provider / form 侧的运行时深路径**保持现状**，列为 2.0 明确边界，避免破坏 `full-bundle.ts:79` UMD globals 映射。

---

## 五、公开契约零破坏清单（验收基线）

以下内容在任何阶段都不得改变名称、签名或注册方式：

- **全局组件类型** `typings/global.d.ts:29-33`：`ProTable`、`ProTableColumn`、`ProTableColumnGroup`、`ProTableSummaryRow`、`ProTableSummaryCell`。
- **全局注册** `packages/pro-design-vue/component.ts:25-31,38,56-60`、`defaults.ts`、`make-installer.ts`：5 个 table 组件 + `ProConfigProvider` 先注册；组件 `name` 须保持 `'ProTable'`（仅 `Table.tsx` 保留，`ProTableCore` 改名避免冲突）。
- **table 包入口** `table/index.ts:51-126`：全部运行时具名导出（`ProTableColumn`、`ProTableColumnGroup`、`ProTableSummaryRow`、`ProTableSummaryCell`、`SELECTION_ALL/INVERT/NONE`、`createProTableValidator`、`setLicenseKey`、`default ProTable`）、`ProTable` 静态属性（`.Column/.ColumnGroup/.SummaryRow/.SummaryCell`、`.SELECTION_*`）、全部类型导出（约 40 个 `ProTable*` / `Table*` / `Editable*` / `ProColumnStateType` 等）、`ProTableInstance`。
- **实例方法** `TableExposeType`（`interface.ts:1022-1050`）与 `Table.tsx:534-617` 的 28 项 expose（功能不变，仅补齐类型对齐）。
- **对外 props** `tableProps()`（`interface.ts:653-675`）：2.0 已清理的旧 API 不恢复；本次仅调整 `sticky` / `pagination` 的**默认值策略**与 `ConfigProvider` 合并语义，不增删 prop 名。

---

## 六、分阶段实施与验收门禁

每个阶段结束必须执行同一门禁：`pnpm run typecheck && pnpm run lint && pnpm run test:unit && pnpm run test:perf`（当前基线：typecheck 3/3、lint 0 警告、540/540 单测、21/21 perf 全绿），并核对第五节零破坏清单。

| 阶段 | 内容 | 独立交付物 / 风险 |
|---|---|---|
| **S0 基线加固** | 扩充 L0 集成用例（`integration-protable.test.ts` / `integration-feature-regression.test.ts` 目前仅 24 个真实挂载用例），补 sticky 全局覆盖、pagination 关闭、rowKey 函数、options.search 合并等回归用例 | 低；先有测试保护再改架构 |
| **S1 ConfigProvider 统一** | 执行 4.5 全部修改 + 受控状态矩阵文档（同步两处 skill） | 低；行为变化仅限全局配置覆盖语义，有 S0 用例兜底 |
| **S2 解除循环依赖** | 执行 4.4（注册表 + 删除 F2 运行时导入） | 中；需验证 CJS/UMD 与按需引入两种加载顺序 |
| **S3 内核域拆分** | 按 4.2 抽 9 个域 composable 与 3 个子组件，`ProTableCore` 落地；按 4.3 引入 6 个域 Context + 兼容聚合器 | **高（核心阶段）**；依赖 S0 门禁与 `table-harness.ts` perf 基线不退化 |
| **S4 域 Context 迁移与去逃逸** | 27 个消费者分批改注入窄 Context；移除 `as unknown as DefineComponent` 与兼容聚合器；对齐 `TableExposeType` | 中；逐目录提交，每目录一次门禁 |
| **S5 门面瘦身后收** | 按 4.1 抽 5 个门面 composable，`Table.tsx` 降至 ≤300 行；执行 4.6 类型导入收敛 | 低 |

**建议执行顺序：S0 → S1 → S2 → S3 → S4 → S5。** S1/S2 可先合入（低风险、独立价值高）；S3/S4 是大改主体，务必以 S0 用例和 21 项 perf 护栏为硬门禁。

### 性能护栏（架构重构不得引入退化）

`test:perf` 21 项全绿且关键指标不低于当前基线：`virtual-scroll` 滚动帧 avg ≤ 0.8ms、`cell-render` 滚 1 行 ≤ 16.7ms / 整屏中位数 ≤ 90ms、`perf-deep` 50k 筛选 ≤ 100ms / 排序 ≤ 200ms、`form-core` 精准重算行为断言保持。重构中若发现 `useKVMap` / `useFlattenRecords` / `useCellProps` 需改动，须与 P1 数据层增量优化方案合并评审，避免重复改动。

### 已知未覆盖项（需人工/E2E 验证）

`TEST_REPORT.md:53` 指出：列拖拽手柄、行拖拽视觉效果、列设置弹窗拖拽、筛选下拉 DOM、密度/全屏按钮、查询表单输入尚无自动化覆盖。S3/S4 涉及拖拽与 sticky 的改动，发布前需补 Playwright E2E 或手工回归清单。

---

## 七、风险与回退

| 风险 | 缓解 |
|---|---|
| 域 Context 拆分导致深层组件注入缺失 | 保留 `useInjectTable()` 聚合器至 S4 末期；每目录迁移后即跑门禁 |
| `sticky` 默认 `true → undefined` 改变无 ConfigProvider 场景行为 | `normalizeSticky` 兜底 `true`，保证默认值实质不变；仅全局显式 `false` 时行为修正 |
| `pagination` 默认 `() => ({}) → undefined` 影响分页 UI | `usePagination` 内部兜底空配置；`false` 显式关闭路径不变 |
| 注册表方案在纯按需引入 `ProForm` 时 `editableTable` 字段无组件 | 主包 barrel 加载 table 即可就绪；按需引入落地时补文档与显式注册 API |
| TS7056 在拆分后仍触发 | 退路：将 `ProTableCore` 保持 TSX + 显式类型，或拆分 `defineComponent` 的 props/bindings 声明；禁止回退到 `[key:string]:any` |

---

## 八、与后续 P1 性能改造的衔接

本次架构大改**不改动数据层算法复杂度**（`deepWatchDataSource` + `cloneDeep`、`useKVMap` `flush:'sync'` 全量重建、`useFlattenRecords` 全量 flatten、`useRowSelection` 循环内写 8 ref、`useEditable` 整表复制、`useFilter` O(n×k)、`useSorter.ts:279` 硬编码 `'children'` 另作 P0/P1 修复）。但拆分出的 `useRawTableData`、`useTableDataPipeline`、`useTableCells` 正好为后续「浅响应式 + 按行不可变替换 + 增量重建」提供了单一改动切面，避免再次穿透 God Component。

---

## 九、实施记录（S0–S5）

按第六节顺序完成，每阶段均通过同一门禁（`typecheck` 3/3、`lint` 0 告警、`test:unit`、`test:perf` 21/21）。

| 阶段 | 落地内容 | 门禁结果 |
|---|---|---|
| **S0** | 新增 `table/__tests__/integration-config-merge.test.ts`（8 个 L0 真实挂载基线用例），后补 S1 精确断言共 11 例 | 通过 |
| **S1** | 统一 ConfigProvider × Table 合并规则（实例 > 全局 > 默认）；`sticky`/`pagination` 实例默认改 `undefined`；`rowKey` 支持 `GetRowKey`、`columnEmptyText` 支持 `false`；`config-provider-container.vue` 提供 `{}` 兜底；`typing.ts` 深路径类型改走 table 公开入口（table/index.ts 补原名类型导出）；修 `BodyRow` 三处布尔默认、cardBordered 默认、Density/Fullscreen 别名；新增受控状态矩阵文档并同步两处 skill | 551 单测 / 21 perf |
| **S2** | 新建 `form/src/registry/editableTable.ts`，删除 `FieldEditableTable.tsx` 对 table 的运行时导入；`table/index.ts` 反向 `setEditableTableComponent(Table)`；form → table 仅剩 2 条 `import type` | 551 / 21 |
| **S3** | 删除 `InteralTable.vue`（1314 行）；新建薄壳 `ProTableCore.vue`（138 行）与编排 `hooks/core/useProTableCore.ts`（866 行）；抽出 3 个内核域 composable：`useTableInteractions`（220 行，5 个交互回调）、`useTableSticky`（144 行）、`useTableSummary`（76 行） | 551 / 21 |
| **S4** | 新建 `context/domains.ts`（5 个窄域 Context，编辑域复用 `EditableKey`），与宽 Context 指向同一响应式对象以保证渐进迁移零回退；迁移 `AutoHeightHeader/ColGroup.ts`、`Scrollbar/XScroll.tsx`、`Scrollbar/YScroll.tsx` 至窄 Context；`ProTableCore.vue` 类型断言的 RawBindings 由 4 字段手写 + `[key:string]:any` 改为精确 `ProTableCoreBindings`，消除 any 兜底 | 551 / 21 |
| **S5** | `Table.tsx` 由 743 行降至 488 行，抽出 3 个门面 composable：`useProTableColumns`、`useProTableSelection`、`useProTableHeight`；table 侧 5 处纯类型 antd 导入收敛至 `'ant-design-vue'`（保留 `DataNode` 例外） | 551 / 21 |

### 与目标的差距（如实记录，留作后续迭代）

- `Table.tsx` 488 行（目标 ≤300）与 `useProTableCore.ts` 866 行（目标 ≤260）尚未完全达标：本次以「等价搬迁 + 域边界抽离」为主，未对剩余逻辑做声明式重写。已拆出 6 个域 composable，下一步可继续把 `useRawTableData` / `useTableDataPipeline` / `useTableScrollController` / `useTablePagination` / `useTableCells` 从 `useProTableCore.ts` 抽出，并将 `Table.tsx` 的请求编排、Card/工具栏渲染进一步下沉，逐步逼近行数目标。
- `ProTableCore.vue` 仍保留 `as unknown as DefineComponent<ProTableProps, ProTableCoreBindings>`：这是 TS7056（声明序列化上限）的编译器限制，但 any 兜底与手写字段已消除；彻底去除断言需拆分 `baseTableProps()` 的声明生成方式。
- 27 个宽 Context 消费者中已迁移 3 个，其余按域分批迁移后即可移除 `useInjectTable()` 聚合器。
- 拖拽、sticky、列设置弹窗等无自动化覆盖项仍需按 `TEST_REPORT.md:53` 补 Playwright E2E 或手工回归清单。

---

## 十、2.0 全量修复批次（发布前一次性完成）

在 S0–S5 之后按「不留到后续小版本」原则，完成了审查报告中的全部 P0/P1 与可落地的 P2 项，并逐批过门禁。

| 批次 | 内容 | 证据 / 结果 |
|---|---|---|
| **A 正确性与泄漏** | `useSorter.ts:279` 树排序改用 `childrenColumnName`；`useCellProps.ts` 删除不可达 `hasRowSpan` 分支；`useProTableCore.ts` 卸载 `debounceFn.cancel()`；`useColumnDragHandler.ts` 卸载清理 `clientXTimer`/`scrollTimer`；删除死代码 `usePerf.ts`、失效枚举 `FieldType.EDITOR` 与 `fieldPropsMap.editor`、拼写错误事件 `after-remvoe`；清理 4 处调试 `console.log` | 全门禁通过 |
| **B 数据层性能** | `rawData` 由全表 `cloneDeep` 改为浅拷贝数组（编辑链路本就按行不可变替换）；外层布尔 deep watch 去除；`useRowSelection.ts` 5 个汇总 ref 移出逐行循环并修正 `maxLevel` 只增不减；`useFilter.ts` 比较剔除 column 对象引用 | 21/21 perf 无退化；`useKVMap` `flush:'sync'` 经 `editable-regression.test.ts` 验证为契约，保留 |
| **C API 与类型** | `TableExposeType` 补 `setSelected`、DOM ref 改可选；`page/index.ts` 导出 `src/types.ts`；`getSortData` 导出以便测试 | typecheck 3/3 |
| **D 包与 CI** | 主包补 `files`、修正 `sideEffects` 与 `unpkg`/`jsdelivr` 指向压缩产物；`theme-chalk` 与 `build-constants` 补 `private`/`version`/有效 `main`；CI 增加 `test:perf`、`changeset status`、critical `audit`、`publint` 门禁；`lint` 扩展至 `./scripts` | lint 0 告警 |
| **E 发布链路** | 两份 changeset 目标改 `'pro-design-vue': major`（`changeset status` 实测输出 `major - pro-design-vue`）；版本统一 `2.0.0`；`release.ts` 发布前调用 `gen:version`；docs 依赖改 `workspace:*` 且生产/开发统一走本地源码别名；`scripts/test.sh` 移除 `pnpm i pro-design-vue@latest`；新增 [迁移指南](/guide/advanced/migration-v2) 与 2.0.0 CHANGELOG（同步两处 skill） | `changeset status` 通过 |
| **E 安全债** | 根 `package.json` `pnpm.overrides` 追加 `cross-spawn: ^7.1.0`、`tar: ^7.5.19`（7.x 内兼容升级） | critical 2→0，high 41→32 |
| **F 测试补全** | 新增 `component-exports.test.ts`（15 目录/23 注册/静态属性/版本/注册表/自定义 children 排序 6 例）与 `components-behavior.test.ts`（button/counter/spinner/slot/config-provider 5 例）；`test:unit` 覆盖新增目录；更新 `releaseAutomation.test.ts` 适配 workspace 依赖 | **562/562 单测、21/21 perf** |

| **G 按需样式** | 新增 `theme-chalk/src/table.less`；10 个组件 `style/index.ts` 入口；恢复 `buildModulesStyles`；主包 `exports`/`sideEffects` 对齐；导出 `ProDesignVueResolver`；迁移文档同步两处 skill | `build:theme` 产出 10 个 `pro-*.css`，564 单测 |
| **H v-model 统一** | `ProModal` / `ProDrawer` 改用 `defineModel('open')`，`drawer.getContainer` 与 `modal` 统一为 `() => document.body` | typecheck 3/3、lint 0 告警、E2E 通过 |
| **I Playwright E2E** | 新增 `playwright.config.ts` 与 `e2e/table.spec.ts`、`e2e/modal.spec.ts`（列设置弹窗、列宽拖拽、真实滚动 sticky、defineModel 关闭）；接入 `test:e2e` 与 CI | **4/4 E2E 通过** |

### 唯一保留的边界（如实声明）

- **存量中低危漏洞**：32 high / 20 moderate / 1 low 全部位于开发构建链（`@pnpm/* > node-gyp > tar` 等，其中 20 个 high 需 `tar >= 8.0.0` 才能修复），不进入 `pro-design-vue` 发布包；跨大版本 override 已证实破坏 `node-gyp` 与 `pnpm build:theme`，故以 critical 清零为门禁（详见 `docs/security/dependency-alert-baseline.md`）。
