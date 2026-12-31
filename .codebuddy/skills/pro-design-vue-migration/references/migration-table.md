# 1.x → 2.0 破坏性变更对照表

与官方文档 [从 1.x 迁移到 2.0](https://pro-design.shene.org.cn/guide/advanced/migration-v2) 对齐；1.x API 可在 [1.6.1 文档归档](https://pro-design.shene.org.cn/v1/) 查阅。

| 领域               | 1.x                                                                                                                                                                                                                  | 2.0                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 排序受控键         | `sortOrder` / `defaultSortOrder` / `v-model:sortOrder`                                                                                                                                                               | `sorters` / `defaultSorters` / `v-model:sorters`（`Record<string, 'asc' \| 'desc' \| null>`）                                                                                        |
| 排序回调           | `onSorterChange`；`onChange` / `request` 第 2 参 `SorterResult[]`                                                                                                                                                    | `onSortersChange(sorters, sortStates, changed)`；第 2 参为 `Sorters` 映射                                                                                                            |
| 列级排序配置       | `sortDirections` / `showSorterTooltip`                                                                                                                                                                               | `sorter.directions` / `sorter.showTooltip`；多列排序需 `sorter.multiple`                                                                                                             |
| 过滤回调与类型     | `onFiltersChange` 无 `changed`；日期过滤值为 dayjs 对象                                                                                                                                                              | `onFiltersChange(filters, filterStates, changed)`；导出 `ProTableFilters`；日期值默认格式化为字符串（`dateFormatter: false` 保留原值）                                               |
| 列级过滤配置       | `filters` / `filterMultiple` / `onFilter` / `filterDropdown` / `filterDropdownVisible` / `column.slots.filterIcon`                                                                                                   | `column.filter`（`true` \| 函数简写 \| `FilterConfig`）、`filterIcon`、`customFilterDropdown` + `#customFilterDropdown`；`filterDropdownOpen` / `onFilterDropdownOpenChange`         |
| 查询模式           | `remote-filter-sort`，按响应是否含 `total` 推断                                                                                                                                                                      | `remote-query`（有 `request` 默认 `true`，否则 `false`），不依赖 `total`；初始化发出 `onChange`（`extra.action === 'init'`）                                                         |
| 吸顶与汇总         | `paginationSticky` / `horizontalScrollSticky` / `summaryFixed` / `sticky.offsetHeader` / `HeaderSticky` / `BottomSticky` / `SummaryFixed` / `ProTableSummary` / `topSummary` / `bottomSummary` / `pagination.offset` | `sticky`（`offsetTop` / `offsetBottom` / `header` / `summary` / `pagination` / `scrollbar`）、`summaryPosition`、列级 `column.summary`、`ProTableSummaryRow` / `ProTableSummaryCell` |
| 行选择与 rowKey    | `rowSelection.onSelectAll` / `onSelectInvert`；`rowKey(record, index)`；顶层 `select-row-by-click`；`setSelected` 追加                                                                                               | 移除 `onSelectAll` / `onSelectInvert` 与 `rowKey` 第 2 参；`rowSelection.selectRowByClick`；`setSelectedRowKeys(keys, rows?)` 覆盖式设置                                             |
| 列标题与插槽       | `ColumnTitleProps.sortOrder` / `sortColumn`、`ColumnType.slots`                                                                                                                                                      | `sortColumns`、`v-slot:bodyCell` / `v-slot:headerCell`                                                                                                                               |
| 排序方向枚举       | `'asc' \| 'desc' \| null` 及 `'ascend' \| 'descend'` 别名                                                                                                                                                            | 仅 `'asc' \| 'desc' \| null`                                                                                                                                                         |
| 可编辑列与全局配置 | `EditableColumnConfig.inlineError`；全局配置与实例合并规则不统一                                                                                                                                                     | `editErrorDisplay`；统一「实例显式值 > 全局 `config.table` > 默认值」                                                                                                                |
| 全局注册与指令     | `<Icon>`；无自动指令注册                                                                                                                                                                                             | `<ProIcon>`；`app.use(ProDesign)` 自动注册 `v-resize` / `v-cellResize`                                                                                                               |
| 浮层事件与 expose  | `ProModal` / `ProDrawer` 事件二次触发、无命令式方法                                                                                                                                                                  | 统一 `@close`、`@full-screen` / `@fullScreen`；新增 `open()` / `close()` / `toggleFullscreen()`                                                                                      |
| 表单与其他清理     | `after-remvoe`、`FieldType.EDITOR`、`FormList` / `FormListItem` 死事件、form 运行时导入 table                                                                                                                        | `after-remove`、移除 `FieldType.EDITOR` 与死声明；`editableTable` 由主包自动注册                                                                                                     |

## 改造示例

### 排序：`sortOrder` → `sorters`

```ts
// 1.x
const sortOrder = ref({ key: 'age', order: 'ascend' })
// 2.0
const sorters = ref<Record<string, 'asc' | 'desc' | null>>({ age: 'asc' })
```

### 查询模式：`remote-filter-sort` → `remote-query`

```vue
<!-- 1.x（依赖响应是否含 total 推断） -->
<ProTable :remote-filter-sort="false" :request="loadData" />
<!-- 2.0（显式声明，有 request 默认 true） -->
<ProTable :remote-query="true" :request="loadData" />
```

### 吸顶与汇总：`summaryFixed` / `topSummary` → `sticky` + `summaryPosition`

```vue
<!-- 1.x -->
<ProTable :summary-fixed="true" :top-summary="true" />
<!-- 2.0 -->
<ProTable :summary-position="'top'" :sticky="{ summary: true }" />
```

### 选中：`setSelected` → `setSelectedRowKeys`（覆盖式）

```ts
// 1.x（名为设置、实为追加）
tableRef.value.setSelected([1, 2])
// 2.0（覆盖式，追加需自行合并）
tableRef.value.setSelectedRowKeys([...existing, 1, 2])
```

### 过滤：列级 `filters` → `column.filter`，`onFiltersChange` 三参

```ts
// 1.x
{ title: '状态', filters: [{ text: '启用', value: '1' }], onFilter: (v, r) => r.status === v }
// 2.0
{ title: '状态', filter: { fieldType: 'select', valueEnum: { 1: '启用' }, onFilter: (v, r) => r.status === v } }
// 2.0 回调与初始化
const onFiltersChange = (filters, filterStates, changed) => {}
// onChange 首次带 extra.action === 'init'；后端模式首次 request 携带归一化 filters/sorters
```

### 日期过滤值：默认字符串

1.x 回调收到 dayjs 对象；2.0 默认字符串，`dateFormatter: 'number'` 为数字，需要原始 dayjs 值时对列设置 `dateFormatter: false`。
