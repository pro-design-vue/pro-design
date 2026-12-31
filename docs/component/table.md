---
title: ProTable 高级表格
outline: deep
---

# ProTable 高级表格

ProTable 是核心组件之一，该组件致力于解决大数据渲染等复杂高频问题。使用该组件可以流畅滚动 10 万行、10 万列的数据，你不必担心页面卡顿造成用户投诉，进而影响业务进展。

![pro design table](/table.png)

## 使用演示

服务端分页、列筛选、排序与虚拟滚动结合的完整示例：每页 500 条数据，设置 `max-height` 后虚拟滚动默认开启，只渲染可视窗口内的行，避免大数据量卡顿。虚拟滚动与分页相互独立，详见 [滚动、固定与虚拟滚动](/component/table-scroll-virtual#虚拟滚动)。

:::demo

table/demo

:::

## 基本使用

简单表格，使用分页切换数据。使用边框线、斑马纹等清晰呈现各数据单元格边界线，辅助信息区隔。

:::demo

table/basic

:::

## 合并表头/单元格

根据数据结构，可以将表格中的行列进行合并。

- 使用列属性 `colSpan` 设置表头合并。如果是多级表头，请参考下方「表头分组」示例。
- 使用列属性 `customRender` 设置表格内容合并元格，单元格属性 `colSpan`|`rowSpan`, 当设值为 0 时，设置的表格不会渲染。

:::demo

table/group

:::

## 合并单元格 + 虚拟滚动（大数据量）

虚拟滚动下支持大跨度合并：

- **多行合并（`rowSpan`）**：即使合并的起始行已滚出可视区域，只要它的 `rowSpan` 仍覆盖视口，组件会自动把起始行补回渲染窗口；纵向探测按绝对行索引缓存，随数据/列变化失效，普通表格（无自定义渲染列）不受影响。
- **多列合并（`colSpan`）**：锚点列滚出横向可视区时，只要合并区域仍与视口相交，组件会自动回溯补回锚点单元格；锚点列与后续列需按约定由锚点返回 `colSpan: N`、被覆盖列返回 `colSpan: 0`。

#### 竖向虚拟滚动 + 多列多行合并

5000 条数据、开启 `virtual` 纵向虚拟滚动；大区、类别列按 `rowSpan` 超长合并 20 行，子分组合并 10 行，多个列同时参与纵向合并，锚点行滚出视口仍正确渲染。

:::demo

table/virtual-merge-y

:::

#### 横向虚拟滚动 + 多组多列合并

30 列、开启 `xVirtual` 横向虚拟滚动（`scroll.x` 小于列总宽）；每行有两组独立的横向合并块，分布在不同列且跨度 3~5 列，锚点列滚出可视区后自动回溯补回。

:::demo

table/virtual-merge-x

:::

**使用建议**：

- `customRender` / `customCell` 应作为纯函数，仅依据入参（`record`、`index` 等）返回 `rowSpan` / `colSpan`，不要有副作用。
- 纵向探测范围默认可向前回溯至少 500 行（并随窗口行数增大）；若 `rowSpan` 跨度超过该范围，建议关闭 `virtual` 改用分页，或改用每行显示分组标识 + 隐藏相邻行边框的视觉合并方式。
- 横向合并的锚点列与固定列之间不要跨分区合并（回溯遇固定列即停止）。

## 表头分组

表头数据标签可采用分组呈现，表述信息层级包含关系。

- 表头分组的配置只需要在列配置中添加 `children` 子列配置即可。
- 表头分组中的固定列，必须指定第一层 `fixed` 属性，不支持子列固定。
- 表头分组中的列宽设置，只需指定最后一层表头宽度。

:::demo

table/grouping-columns

:::

## Tooltip 自定义提示

使用 `tooltip.title` 自定义更加友好的单元格提示。

使用 `headerTooltip` 配置表头提示。`headerTooltip = true` 使用title配置提示。

使用 `showCellPopover` 配置表头气泡卡片提示。`showCellPopover = true` 使用title配置标题。使用 `headerCellPopover` 插槽定义更加复杂的卡片内容。

你可以全量开启 tooltip，不用担心性能问题。本示例，姓名、邮箱 两列开启了 tooltip。

**自动 tooltip**：配置 `tooltip: true` 后，仅在单元格内容**实际被省略**时悬停弹出完整内容，未溢出不弹出；同时支持单行横向省略与多行省略（`ellipsis: { line: n }`，按 `-webkit-line-clamp` 纵向裁切判定）。多行省略示例见「单元格超出省略」中的地址列：

```ts
{ title: '地址', dataIndex: 'address', ellipsis: { line: 2, showTitle: false }, tooltip: true }
```

若需要改变触发条件，可用 `tooltip.shouldOpen(isEllipsis, args)`，例如始终弹出传 `() => true`；提示内容可用 `tooltip.title` 或 `tooltipTitle` 插槽自定义。

:::demo

table/tooltip

:::

## 日期格式化

`dateFormatter` 用于在只读展示层统一控制 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 的展示格式，同时决定日期类过滤值对外输出的格式；不影响搜索表单提交和编辑态行为。具体过滤值规则见「受控过滤与排序」。

支持三个层级配置，优先级从高到低为：

```
column.dateFormatter
  > ProTable.dateFormatter
  > ProConfigProvider.table.dateFormatter
  > 'string'
```

| 层级 | 配置位置 | 说明 |
| --- | --- | --- |
| 列级 | `column.dateFormatter` | 优先级最高，仅对当前列生效 |
| 表格级 | `ProTable.dateFormatter` | 对当前表格所有日期时间列生效 |
| 全局 | `ProConfigProvider.table.dateFormatter` | 全局默认值，优先级最低 |

`dateFormatter` 类型：

```ts
type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((value: dayjs.Dayjs, valueType: string, record?: any, column?: any) => string | number)
```

不同取值的行为：

| `dateFormatter` | 展示结果 |
| --- | --- |
| `'string'` | 默认字符串格式：`date` / `dateRange` 显示为 `YYYY-MM-DD`，`dateTime` / `dateTimeRange` 显示为 `YYYY-MM-DD HH:mm:ss`，`time` / `timeRange` 显示为 `HH:mm:ss` |
| `'number'` | 输出时间戳，等价于 `dayjs(value).valueOf()` |
| `false` | 不转换，原样返回原始值 |
| `function` | 对每个有效日期调用 `fn(dayjsValue, valueType, record, column)`，返回自定义字符串或数字 |

对于 `dateRange` / `dateTimeRange` / `timeRange`，函数会逐元素应用，最终用 ` ~ ` 拼接；`'string'` / `'number'` / `false` 同样会对每个元素生效。

:::: tip 注意
`dateFormatter` 作用于 `valueType` 为 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange` 的只读单元格，以及日期类过滤值的对外输出；`fromNow` 始终展示相对时间，不受影响。`customRender`、`bodyCell` 插槽和 `renderText` 等优先级高于 `valueType`，因此不会受 `dateFormatter` 影响。`copy` 行为仍按原始值序列化，不受 `dateFormatter` 影响。
::::

::::demo

table/date-formatter

::::

## 一键复制

给列配置 `copy: true` 后，只读单元格整格点击即可复制原始单元格值。复制内容由原始值序列化得到：字符串原样复制，数字/布尔值转为字符串，dayjs 按 `YYYY-MM-DD HH:mm:ss` 格式化，数组/对象用 `JSON.stringify`。

`copy` 也支持对象配置：

- `icon?: boolean`：为 `true` 时在文本后显示复制图标，点击图标复制；为 `false` 或未设置时保持整格点击复制。
- `text?: string | (text, record, rowIndex) => string`：自定义复制内容。传入字符串则直接复制该字符串；传入函数时接收单元格原始值、行记录、行索引，返回要复制的字符串。

`renderText` 只影响展示，不影响复制内容。`bodyCell` 插槽、`customRender.children`、编辑态和内建序号列不会启用复制。剪贴板不可用时保持原单元格；微前端 iframe 子应用复用 `ProClipboard` 的父窗口 navigator 能力。若同时配置 `column.tooltip`，文本被截断时只弹出一个提示，完整内容下方显示“点击单元格复制”，点击后原位显示“已复制到剪切板”。

::::demo

table/copy

::::

图标复制可以和单元格省略、自动换行、`tooltip` 组合使用，复制图标始终紧跟文本：

- 单行省略：文本超出时显示省略号，复制图标紧跟在省略号右侧，不会被省略隐藏。
- 多行省略（`ellipsis: { line: 2 }`）：复制图标显示在最后一行省略号右侧，与最后一行文字垂直居中对齐。
- 自动换行（`wrapText: true`）：复制图标显示在最后一行右侧，与最后一行文字垂直居中对齐，不会被挤到单独一行。
- 块级展示（`valueType: 'jsonCode'`）：复制图标与 `<pre>` 内容同行并顶部对齐，不会被挤到下一行；多行 JSON 内容建议同时设置 `autoHeight: true`，让行高随内容自适应。
- 单元格提示：文本被截断时，单元格提示与复制提示合并为一个，完整内容下方显示“点击图标复制”，点击图标后原位显示“已复制到剪切板”；文本未被截断时，仍只在悬停复制图标时显示“点击复制”。

整格点击复制不会在单元格内插入额外元素，不影响省略和换行。

:::demo

table/copy-ellipsis

:::

## 单元格超出省略

支持单元格文本超出省略，支持文本多行超出省略。表头标题超出自动省略，如果表头标题不想省略，参考自动高度。

使用 `ellipsis` 设置列文本超出省略显示；只要 ellipsis 为真，无论是何种数据类型都会出现超出省略。

使用 `ellipsis: { line: 2 }` 设置列文本多行超出省略显示。配合 `tooltip: true` 即可实现「自动 tooltip」：仅当文本超出指定行数被裁切时悬停弹出完整内容，未超出时不弹出（下方示例的地址列中「北京」一行不弹，其余长地址弹）。

:::demo

table/ellipsis

:::

## 自定义样式

自定义 `Header、Body、Summary、Row、Cell` 的样式。由于有固定列、固定行等功能，没有办法简单地改变样式。

:::demo

table/custom-style

:::

## 自定义表头/单元格

表头标题默认使用 `title` 渲染，自定义标题则有以下 2 种方式：

- 使用 `title` 作为渲染函数，函数参数为：`({ column, sortColumns, filters }) => VNode`。
- 使用 `headerCell` 插槽，插槽参数为：`#headerCell="{ title, column }"`，根据 `column.key` 判断自定义渲染那一列。

单元格默认使用 row[dataIndex] 渲染数据内容，自定义单元格有以下 3 种方式：

- 【推荐】使用 `customRender` 作为渲染函数，函数参数为：`({ value, text, record, index, column }) => { props: {key, class,    style, colSpan, rowSpan }, children: VNode } | VNode`。
- 使用 `bodyCell` 插槽，插槽参数为：`#bodyCell="{ record, column, text, value, index, recordIndexs }"`，根据 `column.key` 判断自定义渲染那一列。
- 使用 `renderText` 渲染函数，函数参数为：`(text, record, rowIndex, pageIndex) => string | number`，只支持返回 ` 字符串`，适合 ` 拼接｜计算` 等操作。

`title` 和 `customRender` 的返回值都是 VNode，因此也可以用 JSX/TSX 编写，写法更贴近模板。`<script setup lang="tsx">` 即可在列配置中直接使用 JSX；文档项目已内置 `@vitejs/plugin-vue-jsx`，无需额外配置。JSX 写法与 `h()` 写法完全等价，按需任选其一。关于 Vite 插件配置、`lang="tsx"` / `lang="jsx"` 取值与完整写法，详见 [TSX / JSX 使用指南](/guide/advanced/tsx-jsx)。

:::demo

table/custom-render

:::

:::demo 使用 JSX/TSX 编写列配置：自定义表头、状态标签、条件样式与操作按钮，等价于 `h()` 写法。

table/custom-render-jsx

:::

## 分页配置

组件默认开启了分页，你不但可以通过表格属性 `pagination` 配置显示或隐藏，还可以配置显示位置。你还可以配置 [Ant Design Vue Pagination](https://www.antdv.com/components/pagination-cn#api) 组件的其它部分属性。

当 `dataSource.length` 长度超过 `pageSize`，单页已无法完整地显示数据，此时会自动开启本地数据分页，组件内部会对 `dataSource` 进行分页。如果希望禁用组件内部分页，可以设置 `pagination=false` 关闭分页。

使用 `request` 时默认由服务端分页（分页参数透传给 `request`，`pagination.total` 取响应 `total`），如需让 `request` 只取全量数据并在本地分页，设置 `remote-query=false`；若使用 `dataSource` 并配合外部分页组件 + 服务端过滤排序，设置 `remote-query=true`。分页、过滤、排序的查询模式由 `remote-query` 统一控制，不依赖响应是否返回 `total`，详见 [远程数据加载与查询模式](/component/table-request)。

::: tip
如果关闭了分页，且表格没有提供高度来源（`height` / `max-height` / `scroll.y` / `auto-height` / 全屏），数据将全量渲染，数据量大将会造成性能问题。提供高度后虚拟滚动默认开启（可通过 `virtual=false` 关闭），详见 [滚动、固定与虚拟滚动](/component/table-scroll-virtual#虚拟滚动)。
:::
:::demo

table/pagination

:::

## 上下文菜单

> 通过 `contextmenuPopup` 插槽即可开启，参数见 [ContextmenuPopupArg](#contextmenupopuparg)。

通过 `contextmenuPopup` 插槽自定义单元格右键菜单内容，写了该插槽即自动开启右键菜单，无需手动设置。

:::demo

table/context-menu

:::

## 工具栏导出

工具栏内置零依赖 CSV 导出（UTF-8 BOM + RFC 4180 转义 + 公式注入防护），默认关闭，通过 `options.export: true` 开启；完整 API 见 [导出](#export)。

:::demo 工具栏导出 CSV
table/export-basic
:::

服务端导出或自定义下载流程可通过 `options.export.onClick` 覆盖按钮点击，透传当前查询、排序、筛选、分页与选中行参数，并在异步期间自动展示 loading：

:::demo 服务端导出与参数透传
table/export-server
:::

## 全局配置

ProTable 的常用配置可以通过 `ProConfigProvider` 的 `table` 字段统一设置。组件上显式传入的 props 优先级更高。

`table` 配置是响应式的：修改全局配置（如 `bordered`）只会更新对应的样式或逻辑，不会重建表格或重新发起 `request`，无需通过给 `ProConfigProvider` 加 `:key` 来强制刷新。

:::demo 表格全局配置
table/global-config
:::

| 配置                           | 作用                                                       |
| ------------------------------ | ---------------------------------------------------------- |
| animateRows                    | 行动画                                                     |
| bordered / cardBordered        | 表格与卡片边框                                             |
| cardProps                      | 是否使用卡片包裹，`false` 时不包裹卡片                     |
| childrenColumnName             | 树形数据子节点字段名                                       |
| expandRowByClick               | 点击整行展开                                               |
| selectRowByClick               | 点击整行切换选中的全局默认（`rowSelection.selectRowByClick` 优先） |
| rowKey                         | 默认行 key                                                 |
| size                           | 表格密度                                                   |
| columnDrag / columnResizable   | 列拖拽与列宽调整                                           |
| editErrorDisplay               | 编辑校验错误展示方式：`inline` / `tooltip`                 |
| expandIconType                 | 展开图标样式                                               |
| rowHover                       | 行悬浮高亮                                                 |
| sticky                         | 页面级吸附默认配置，支持 `offsetTop` / `offsetBottom` / `header` / `summary` / `pagination` / `scrollbar`；`false` 全关 |
| summaryPosition                  | 总结栏默认位置（`'top'` / `'bottom'`） |
| columnEmptyText                | 空值占位文本                                               |
| highlightSelectRow             | 选中行高亮                                                 |
| options                        | 工具栏按钮配置                                             |
| pagination                     | 分页默认配置                                               |
| pagination.fieldNames          | 修改 request 收到的分页参数名                              |
| dateFormatter                  | 过滤日期值格式化策略：`'string'`（默认）/ `'number'` / `false` / 自定义函数 |

`pagination.fieldNames` 会让 `request` 的参数名发生变化，例如改成 `pageNum` 后，`params.current` 就拿不到页码。

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#table)。

## 专题文档

以下主题已拆分为独立文档，包含完整示例与「相关 API」：

### 远程数据加载

详见 [ProTable - 远程数据加载](/component/table-request)。

### 查询表单与工具栏

详见 [ProTable - 查询表单与工具栏](/component/table-toolbar-search)。

### 可编辑表格

详见 [ProTable - 可编辑表格](/component/table-editable)。

### 固定、滚动与虚拟滚动

详见 [ProTable - 滚动、固定与虚拟滚动](/component/table-scroll-virtual)。

### 列宽、拖拽与列状态

详见 [ProTable - 列宽、拖拽与列状态](/component/table-column-drag)。

### 总结栏

详见 [ProTable - 总结栏](/component/table-summary)。

### 值类型

详见 [ProTable - valueType 展示类型](/component/table-value-type)。

### 排序与过滤

详见 [ProTable - 排序表格](/component/table-sort) 与 [ProTable - 过滤表格](/component/table-filter)。

### 选择与提示栏

详见 [ProTable - 选择与提示栏](/component/table-selection)。

### 展开与树形

详见 [ProTable - 展开与树形表格](/component/table-expand)。

## API

### Props

> 仅列出核心通用 props；其余按主题见侧边栏「表格」分组对应子文档的「相关 API」。

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| bordered                  | 是否展示外边框和列边框                                                                                                                            | `boolean`                                                                                 | `false`                                                         |
| size                      | 表格大小                                                                                                                                          | `large` \| `middle` \| `small`                                                            | `'middle'`                                                      |
| stripe                    | 是否显示斑马纹                                                                                                                                    | `boolean`                                                                                 | `false`                                                         |
| direction                 | 表格排版方向，支持 RTL                                                                                                                            | `'rtl'`                                                                                   | -                                                               |
| locale                    | 表格国际化文案，覆盖 `ProConfigProvider` 注入的 locale，[配置项](#tablelocale)                                                                    | `TableLocale`                                                                             | -                                                               |
| show-header               | 是否显示表头                                                                                                                                      | `boolean`                                                                                 | `true`                                                          |
| columns                   | 表格列的配置描述，具体项见[下表](#column)                                                                                                         | `ProTableColumnType[]`                                                                    | `[]`                                                            |
| data-source               | 数据数组                                                                                                                                          | `object[]`                                                                                |                                                                 |
| remote-query              | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`）                                        | `boolean`                                                                                 | -                                                               |
| pagination                | 分页器，参考[Ant Design Vue Pagination](https://www.antdv.com/components/pagination-cn#api)，设为 false 时不展示和进行分页                                  | `PaginationProps`                                                                         | -                                                               |
| row-key                   | 表格行 key 的取值，可以是字符串或一个函数                                                                                                         | `string` \| `(record) => string`                                                          | `'id'`                                                          |
| row-class-name            | 表格行的类名                                                                                                                                      | `string \| (record, index, indent?) => string`                                            | -                                                               |
| custom-row                | 设置行属性                                                                                                                                        | `Function(record, index)`                                                                 | -                                                               |
| custom-cell               | 设置单元格属性, column 如配置了 `customCell`, 优先使用 column.customCell                                                                          | `Function(obj: {record: any; rowIndex: number; column: ColumnType}) `                     | -                                                               |
| custom-header-cell        | 设置头部单元格属性，列的 `customHeaderCell` 优先级更高                                                                                            | `(column) => Record<string, any>`                                                         | -                                                               |
| column-empty-text         | 空值时的显示，不设置时显示 `-`，`false` 可以关闭此功能                                                                                           | `false \| string`                                                                         | `'-'`                                                           |
| row-hover                 | 设置是否显示悬浮效果                                                                                                                              | `boolean`                                                                                 | -                                                               |
| row-hover-delay           | 行悬浮高亮的延迟时间 (ms)                                                                                                                         | `number`                                                                                  | `59`                                                            |

- `size`、`bordered`、`rowKey`、`rowHover`、`columnEmptyText`、`pagination` 等未显式传值时，会回退到 `ProConfigProvider` 的 `table` 配置，详见[全局配置](#全局配置)。合并规则统一为「实例显式值 > 全局 > 默认值」，仅 `pagination` 做深合并；受控状态口径见[受控状态矩阵](../guide/advanced/table-controlled-state.md)。

### Events

> 其余事件见对应专题子文档（如 `update:selectedRowKeys` 见选择与提示栏、`resizeColumn` 见列宽与拖拽）。

| 事件名 | 说明 | 类型 |
| --- | --- | --- |
| change                 | 分页、排序、筛选变化或初始值生效时触发，第 3 参为排序状态 map | `(pagination, filters, sorters: Sorters, { action: 'paginate' \| 'sort' \| 'filter' \| 'init', currentDataSource: T[] }) => void` |
| cellClick              | 单元格点击事件                                               | `(event: MouseEvent, params: [CellRenderArgs](#cellrenderargs)) => void`              |
| keydown                | 表格根节点键盘按下时触发（内部已阻止冒泡）                   | `(event: KeyboardEvent) => void`                                                      |
| update:pagination      | 分页变化时触发，支持 `v-model:pagination`                    | `(pagination: TablePaginationConfig) => void`                                         |
| data-change            | 内部数据源变化                                               | `(data: T[]) => void`                                                                 |

### Exposes

> 其余实例方法见对应专题子文档（如 `scrollTo` 见滚动与虚拟、`reload` 见远程加载、编辑方法见可编辑表格、`exportData` 见[导出](#export)）。

| 事件名称 | 说明 | 参数 |
| --- | --- | --- |
| bodyRef          | 表格 body 容器 ref（经 expose 解包后的值）                          | `HTMLDivElement \| null`                                                                                                             |
| rootRef          | 表格根容器 ref（经 expose 解包后的值）                              | `HTMLDivElement \| null`                                                                                                             |
| paginationRef    | 分页组件 ref（经 expose 解包后的值）                                | `any`                                                                                                                                |
| exportData       | 以编程方式触发导出，参数可覆盖 `options.export` 的配置              | `(params?: ProTableExportDataParams) => void \| Promise<void>`                                                                        |

### Slots

> 其余插槽见对应专题子文档。

| 插槽名 | 说明 | 参数 |
| --- | --- | --- |
| bodyCell             | 个性化单元格                                                   | [CellRenderArgs](#cellrenderargs)                       |
| headerCell           | 个性化头部单元格                                               | `{title, column}`                                       |
| emptyText            | 自定义空数据时的显示内容                                       | -                                                       |
| tooltipTitle         | 单元格 tooltip 内容                                            | [CellRenderArgs](#cellrenderargs)                       |
| headerCellPopover    | 表头气泡卡片内容                                               | `{ title, column }`                                     |
| contextmenuPopup     | 单元格右键菜单内容，写了该插槽即自动开启右键菜单               | [ContextmenuPopupArg](#contextmenupopuparg)             |

#### ToolBarArg {#toolbararg}

工具栏相关插槽（`toolbar` / `title` / `toolbarActions` / `toolbarTop` / `toolbarBottom` / `searchExtra`）统一接收：

```ts
interface ToolBarArg {
  selectedRowKeys: Key[]
  selectedRows: RecordType[]
  actionsRef: TableActionType & { fullScreen: () => void }
  searchParams: ProTableSearchParams
  exportData: (params?: ProTableExportDataParams) => void | Promise<void>
  getExportContext: (e?: MouseEvent) => ProTableExportContext
  exportLoading: boolean
  onCleanSelected: () => void
}
```

`toolbarActions` 与 `searchExtra` 额外提供 `setParams`，可直接改写查询参数；工具栏插槽同时注入 `exportData` / `getExportContext` / `exportLoading`，可在自定义按钮中复用导出能力。

#### AlertArg

```ts
interface AlertArg {
  actionsRef: UseFetchDataAction<any> // 数据操作对象（reload / reset 等）
  selectedRowKeys: Key[] // 当前选中的 key
  selectedRows: RecordType[] // 当前选中的行数据
  onCleanSelected: (keys?: Key[]) => void // 清空选中，或传入 keys 移除指定项
}
```

#### ContextmenuPopupArg {#contextmenupopuparg}

```ts
type ContextmenuPopupArg = Partial<CellRenderArgs> & {
  event: MouseEvent // 右键事件对象
  isExpand?: boolean // 当前行是否处于展开态
  hidePopup: () => void // 关闭右键菜单
}
```

### Column {#column}

| 属性                       | 描述                                                                                                                                                                                                                                         | 类型                                                                                                             | 默认值            |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------- |
| key                        | 确定这个列的唯一值，一般用于 `dataIndex` 重复的情况                                                                                                                                                                                          | `string` \| `number`                                                                                             | -                 |
| dataIndex                  | 与实体映射的 key，映射到查询表单中的 `name`，数组会被转化 [a,b] => Entity.a.b                                                                                                                                                                 | `string` \| `number` \| `readonly (string \| number)[]`                                                          | -                 |
| title                      | 与 antd 中基本相同，但是支持通过传入一个方法                                                                                                                                                                                                 | `string \| number \| object \| ((props: ColumnTitleProps) => any)`                                               | -                 |
| tooltip                    | 单元格是否显示 tooltip，它和 ellipsis.showTitle 是独立不相关的功能，`tooltip` 内容需要额外通过 `tooltip.title` 或 `cellTooltip` 插槽传递。设置为 true 时，使用 cellTooltip 内容。                                                            | `true \| CellTooltip`                                                                                            | -                 |
| ellipsis                   | 超过宽度将自动省略。设置为 true 时，showTitle 默认为 true，支持多行省略                                                                                                                                                                      | `boolean` \| `{showTitle?: boolean,  line?: number}`                                                             | -                 |
| align                      | 设置列的对齐方式                                                                                                                                                                                                                             | `left` \| `right` \| `center`                                                                                    | `'left'`          |
| fixed                      | 列是否固定，可选 true(等效于 left)                                                                                                                                                                                                           | `left` \| `right` \| `true`                                                                                      | `false`           |
| width                      | 列宽度（像素）；显式设置后保持固定，不参与剩余宽度分配，详见「列宽分配规则」                                                                                                                                                                 | `number`                                                                                                         | -                 |
| minWidth                   | 拖动列最小宽度，会受到表格自动调整分配宽度影响                                                                                                                                                                                               | `number`                                                                                                         | 50                |
| maxWidth                   | 拖动列最大宽度，会受到表格自动调整分配宽度影响                                                                                                                                                                                               | `number`                                                                                                         | -                 |
| resizable                  | 是否可拖动调整宽度，此时 width 必须是 number 类型, 仅支持叶子结点                                                                                                                                                                            | `boolean`                                                                                                        | `false`           |
| autoHeight                 | 是否启用自动行高                                                                                                                                                                                                                             | `boolean`                                                                                                        | `false`           |
| hidden                     | 隐藏列，一般不会使用                                                                                                                                                                                                                         | `boolean`                                                                                                        | `false`           |
| sorter                     | 排序配置。`true` 开启单列排序；`CompareFn` 为本地排序函数（参考 [Array.sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) 的 compareFunction）；对象形式 `{ compare?, multiple?, directions?, showTooltip? }`：`compare` 为本地排序函数，`multiple` 为多列排序优先级（数字，只有配置了 `multiple` 的列才参与多列排序），`directions` 为排序切换顺序（默认 `['asc', 'desc']`），`showTooltip` 为表头 tooltip 提示（`boolean \| TooltipProps`，未设置时回退到表格级 `showSorterTooltip`）。`directions` / `showTooltip` 仅在对象形式下生效 | `boolean \| CompareFn \| { compare?: CompareFn, multiple?: number, directions?: SortOrder[], showTooltip?: boolean \| TooltipProps }` | -                 |
| valueEnum                  | 值的枚举，会自动转化把值当成 key 来取出要显示的内容，有color会生成 `Tag`                                                                                                                                                                      | `Record<string, ValueEnumType> \| ValueEnumType[] \| ((row: RecordType) => Record<string, ValueEnumType>)`       | -                 |
| valueStatus                | 单元格状态，设置颜色，内置`'success' \| 'processing' \| 'error' \| 'warning'` 状态，还可以返回自定义颜色值                                                                                                                                    | `ValueStatus \| ((value: any, row: RecordType, valueEnum?: ValueEnumType) => ValueStatus)`                       | -                 |
| renderText                 | 类似 table 的 render，但是必须返回 string，如果只是希望转化枚举，可以使用 valueEnum                                                                                                                                                          | `(text: any, record: RecordType, rowIndex: number, pageIndex: number) => string \| number`                       | -                 |
| copy                       | 只读单元格点击复制原始值；为 `true` 时整格点击复制，为对象时可开启图标复制或自定义复制内容；自定义渲染和编辑态不生效                                                                                                                         | `boolean` \| `{ icon?: boolean, text?: string \| (text, record, rowIndex) => string }`                           | `false`           |
| hideInSearch               | 在查询表单中不展示此项                                                                                                                                                                                                                       | `boolean`                                                                                                        | -                 |
| hideInTable                | 在 Table 中不展示此列                                                                                                                                                                                                                        | `boolean`                                                                                                        | -                 |
| hideInSetting              | 在列设置中不展示此列                                                                                                                                                                                                                         | `boolean`                                                                                                        | -                 |
| filter                     | 表头过滤配置，支持函数简写（等价于 `{ onFilter: fn }`）。配置 `filter.field` 可自定义对外输出字段名：单值为一个字段名，区间用 `'start\|end'` 拆成两个；原列 key 保留，别名作为增量输出，全部对外过滤出口生效。                                                                                                                                      | `boolean \| ((value, record) => boolean) \| FilterConfig`                                                        | -                 |
| disable                    | 列设置中`disabled` 的状态                                                                                                                                                                                                                     | `boolean` \| `{ checkbox: boolean; }`                                                                            | -                 |
| headerTooltip              | 会在列 title 旁边展示一个 icon，鼠标浮动之后展示，值为`true` 时使用title作为提示，查询表单项中的 `tooltp`                                                                                                                                      | `string` \| `true`                                                                                               | -                 |
| showCellPopover            | 会在列 title 旁边展示一个 icon，鼠标浮动之后展示气泡卡片。                                                                                                                                                                                   | `boolean` \| [PopoverProps](https://www.antdv.com/components/popover-cn#api)                                     | -                 |
| colSpan                    | 表头列合并,设置为 0 时，不渲染                                                                                                                                                                                                               | `number`                                                                                                         | -                 |
| rowSpan                    | 表体行合并，设置为 0 时，不渲染。配合 `customRender` 返回 `{ props: { rowSpan } }` 使用                                                                                                                                                      | `number`                                                                                                         | -                 |
| customCell                 | 设置单元格属性                                                                                                                                                                                                                               | `Function(obj: {record: any; rowIndex: number; column: ColumnType})`                                             | -                 |
| customHeaderCell           | 设置头部单元格属性                                                                                                                                                                                                                           | `Function(column)`                                                                                               | -                 |
| customRender               | 生成复杂数据的渲染函数，参数分别为当前行的值，当前行数据，行索引，@return 里面可以设置表格行/列合并,可参考 demo 表格行/列合并                                                                                                                | `(opt: { value, text, record, index, column, startEdit, stopEdit, saveEdit, isEditing }) => any \| RenderedCell` | -                 |
| editable                   | 可编辑单元格配置，`true` 使用默认编辑器，[配置项](/component/table-editable)                                                                                                                                                              | `boolean \| EditableColumnConfig`                                                                                | -                 |
| summary                    | 列级总结栏配置，`true` 自动对当前列求和。完整字段见 [总结栏](/component/table-summary)                                                                        | `boolean \| TableColumnSummaryConfig`                                                                             | -            |
| rowDrag                    | 当前列添加拖拽手柄                                                                                                                                                                                                                           | `boolean \| (arg: { record: RecordType; column: ColumnType }) => boolean`                                        | -                 |
| drag                       | 当前列允许拖拽排序，配合表格 `columnDrag` 属性使用                                                                                                                                                                                           | `boolean`                                                                                                        | -                 |
| flex                       | CSS flex-grow 值，用于 flex 布局时列宽分配                                                                                                                                                                                                   | `number`                                                                                                         | -                 |
| wrapText                   | 列文本是否换行，可配合 `autoHeight` 让行高随内容自适应                                                                                                                                                                                       | `boolean`                                                                                                        | `false`           |
| class                      | 列的类名                                                                                                                                                                                                                                     | `string`                                                                                                         | -                 |
| className                  | 列的 CSS 类名（同 `class`）                                                                                                                                                                                                                  | `string`                                                                                                         | -                 |
| showFilter                 | 列头是否显示筛选图标                                                                                                                                                                                                                         | `boolean`                                                                                                        | `true`            |
| showMenu                   | 列头是否显示菜单图标，`'hover'` 表示悬浮时才显示                                                                                                                                                                                             | `boolean \| 'hover'`                                                                                             | -                 |
| filterIcon                 | 自定义筛选图标                                                                                                                                                                                                                               | `(opt: { filtered: boolean, column: ColumnType }) => any`                                                        | -                 |
| filterDropdownOpen         | 筛选菜单手动控制展开                                                                                                                                                                                                                         | `boolean`                                                                                                        | -                 |
| onFilterDropdownOpenChange | 筛选菜单展开/关闭回调                                                                                                                                                                                                                        | `(open: boolean) => void`                                                                                        | -                 |
| customFilterDropdown       | 自定义整列筛选，菜单需要自行控制关闭                                                                                                                                                                                                         | `boolean`                                                                                                        | `false`           |
| search                     | 搜索表单中为此列单独配置，可覆盖全局 search 的列配置                                                                                                                                                                                         | `ProFormItemType`                                                                                                | -                 |
| fieldType                  | 查询表单组件类型，参考 [表单 fieldType](/component/form#fieldtype-列表)                                                                                                                                                                      | `ProFieldType`                                                                                                   | -                 |
| valueType                  | 列值的只读展示类型，支持字符串或 `(record, type) => valueType`；只影响展示，不影响搜索和编辑                                                                                                                                                 | `string \| ((record, type) => string)`                                                                           | -                 |
| initialValue               | 查询表单项的初始值                                                                                                                                                                                                                           | `any`                                                                                                            | -                 |
| label                      | 列的标签，表格和查询表单均可使用                                                                                                                                                                                                             | `string`                                                                                                         | -                 |
| options                    | 查询表单中 Select/Radio 等组件选项                                                                                                                                                                                                           | `{ label: string, value: any }[]`                                                                                | -                 |
| placeholder                | 查询表单项的 placeholder                                                                                                                                                                                                                     | `string`                                                                                                         | -                 |
| fieldProps                 | 查询表单组件属性透传，用于配置 Select/Input 等组件原生属性                                                                                                                                                                                   | `Record<string, any> \\| ((formData, action, rowData) => Record<string, any>)`                                   | -                 |
| formItemProps              | 透传给查询表单 Form.Item 的属性                                                                                                                                                                                                              | `Record<string, any> \\| ((formData, config) => Record<string, any>)`                                            | -                 |
| disabled                   | 禁用查询表单项                                                                                                                                                                                                                               | `boolean \\| ((formData, rowData) => boolean)`                                                                   | -                 |
| request                    | 异步获取选项数据，适用于 Select/Radio 等组件                                                                                                                                                                                                 | `(params: Record<string, any>, index?: number) => Promise<any[]>`                                                | -                 |
| dependencies               | 依赖字段的 name，当依赖项值变化时会触发 `request` 和 `fieldProps` 重新执行                                                                                                                                                                   | `string[]`                                                                                                       | -                 |
| rules                      | 查询表单校验规则                                                                                                                                                                                                                             | `FormItemProps['rules'] \\| ((formData, action, rowData) => FormItemProps['rules'])`                             | -                 |
| allowExport                | 是否允许被导出；设为 `false` 时该列不进入导出表头与数据（序号、选择、展开等非数据列始终不导出）                                                                                                                                        | `boolean`                                                                                                                                                                                                                                        | `true`            |
| children                   | 表格分组使用                                                                                                                                                                                                                                 | `ProTableColumnType[]`                                                                                           | -                 |

### StickyConfig

`sticky` 为布尔与对象严格等价：`false` 关闭全部吸附层，`true` / 不设置开启全部吸附层；对象形式的各开关默认 `true`，遵循「实例显式值 > 全局 > 默认」。

| 属性         | 说明                                                                        | 类型      | 默认值 |
| ------------ | --------------------------------------------------------------------------- | --------- | ------ |
| offsetTop    | 顶部基准偏移，表头与顶部总结栏的偏移逐级自动叠加                            | `number`  | `0`    |
| offsetBottom | 底部基准偏移，分页器、横向滚动条、底部总结栏的偏移逐级自动叠加              | `number`  | `0`    |
| header       | 表头是否吸顶                                                                | `boolean` | `true` |
| summary      | 总结栏是否吸附；吸顶还是吸底由 `summaryPosition` 决定，未设置则不吸附       | `boolean` | `true` |
| pagination   | 分页器是否吸底                                                              | `boolean` | `true` |
| scrollbar    | 横向滚动条是否吸底，位置由分页栈推导，不支持独立偏移                        | `boolean` | `true` |

吸附采用原生 CSS `position: sticky`，**吸附参考系是祖先链上最近的滚动容器，而非固定相对 `window`**：相对 `window` 吸附需保证表格到 `body` 之间所有祖先 `overflow: visible`；相对某容器吸附则需用固定高度 + `overflow: auto` 的容器包裹表格。表体内部纵向滚动（`scroll.y` / `height` / `maxHeight` / `auto-height`）时整组吸附失效，表头常驻于表体顶部；全屏时用户的 `offsetTop` / `offsetBottom` 归零但层间栈高仍叠加，避免重叠。详细用法与排查见 [表头吸顶 / 分页吸底](/component/table-scroll-virtual#表头吸顶-分页吸底)。

### Scroll

| 参数                     | 说明                                                                                                                                                          | 类型                     | 默认值 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------ |
| scrollToFirstRowOnChange | 当分页、排序、筛选变化后是否滚动到表格顶部                                                                                                                    | boolean                  | -      |
| x                        | 设置横向滚动，也可用于指定滚动区域的宽，可以设置为像素值，百分比，true 和 ['max-content'](https://developer.mozilla.org/zh-CN/docs/Web/CSS/width#max-content) | string \| number \| true | -      |
| y                        | 设置纵向滚动，也可用于指定滚动区域的高，可以设置为像素值                                                                                                      | string \| number         | -      |

- `scroll.y` 未设置时依次回退到 `height`、`max-height`。
- `scrollToFirstRowOnChange` 默认为 `true`，显式设置为 `false` 才会在分页/排序/筛选变化后保持滚动位置。

### RowSelection

选择功能的配置。

| 参数                    | 说明                                                                                  | 类型                                                                                | 默认值     |
| ----------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------- |
| checkStrictly           | checkable 状态下节点选择完全受控（父子数据选中状态不再关联）                          | `boolean`                                                                           | `true`     |
| selectRowByClick        | 点击整行切换选中状态；可由 `ProConfigProvider.table.selectRowByClick` 提供全局默认      | `boolean`                                                                           | `false`    |
| columnWidth             | 自定义列表选择框宽度                                                                  | `string \| number`                                                                  | `48`       |
| columnTitle             | 自定义列表选择框标题                                                                  | `string \| VNode \| (() => VNode)`                                                  | -          |
| fixed                   | 把选择框列固定在左边                                                                  | boolean                                                                             | -          |
| allowCancelRadio        | 是否允许取消单选                                                                      | boolean                                                                             | -          |
| getCheckboxProps        | 选择框的默认属性配置                                                                  | `(record) => Partial<CheckboxProps>`                                                | -          |
| hideSelectAll           | 隐藏全选勾选框与自定义选择项                                                          | boolean                                                                             | false      |
| preserveSelectedRowKeys | 当数据被删除时仍然保留选项的 `key`（组件内部已开启）                                  | boolean                                                                             | `true`     |
| defaultSelectedRowKeys  | 默认选中项的 key 数组                                                                 | `Key[]`                                                                             | `[]`       |
| selectedRowKeys         | 指定选中项的 key 数组，需要和 onChange 配合；也可用组件上的 `v-model:selectedRowKeys` | `Key[]`                                                                             | `[]`       |
| selections              | 自定义选择项, 设为 `true` 时使用默认选择项                                            | object\[] \| boolean                                                                | true       |
| type                    | 多选/单选，`checkbox` or `radio`                                                      | `'checkbox' \| 'radio'`                                                             | `checkbox` |
| onChange                | 选中项发生变化时的回调                                                                | `(selectedRowKeys: Key[], selectedRows: RecordType[]) => void`                      | -          |
| onSelect                | 用户手动选择/取消选择某列的回调                                                       | `(record, selected, selectedRows, nativeEvent) => void`                             | -          |
| onSelectMultiple        | 用户手动多选/取消多选（Shift 连选）的回调                                             | `(selected: boolean, selectedRows: RecordType[], changeRows: RecordType[]) => void` | -          |
| onSelectNone            | 用户清空选择的回调                                                                    | `() => void`                                                                        | -          |
| renderCell              | 自定义选择框单元格                                                                    | `(checked: boolean, record, index, originNode) => any`                              | -          |

### ValueEnum

valueEnum 需要传入一个枚举，ProTable 会自动根据值获取响应的枚举，并且在 form 中生成一个下拉框。看起来是这样的：

```js
const valueEnum = {
  open: {
    text: '未解决',
    color: 'error',
  },
  closed: {
    text: '已解决',
    color: 'success',
  },
}

// 也可以设置为一个function
const valueEnum = (row) =>
  row.isMe
    ? {
        open: {
          text: '未解决',
          color: 'error',
        },
        closed: {
          text: '已解决',
          color: 'success',
        },
      }
    : {
        open: {
          text: '等待解决',
          color: 'error',
        },
        closed: {
          text: '已回应',
          color: 'success',
        },
      }

// 也可以直接传数组，value 取自每一项的 value 字段
const valueEnum = [
  { text: '未解决', value: 'open', status: 'Error' },
  { text: '已解决', value: 'closed', status: 'Success' },
]
```

枚举项类型：

```ts
type ValueEnumType = {
  text: string | number // 展示文本
  label?: string | number // 表单选项文本，缺省用 text
  status?: string // Badge 状态
  color?: string // 文本颜色，优先级低于 status
  disabled?: boolean // 表单选项是否禁用
  value?: string | number | boolean // 数组形式时的取值
  children?: ValueEnumType[] // 级联选项
}
```

- 对象形式以 key 作为单元格值；数组形式以 `value` 作为单元格值。
- 传函数时会在每次渲染该行时调用，可按行数据返回不同枚举。
- `valueEnum` 同时作用于表格展示与查询表单的下拉选项。

## 类型声明 {#types}

本节类型主要面向 **TypeScript 项目**。可直接从 `pro-design-vue` 导入的类型在下表列出，用 `import type` 引入；代码块中标注「仅作结构说明」的类型未在包入口导出，只用于描述参数形态，请勿直接 `import`。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type {
  ProTableColumnType,
  ProTableFilters,
  ProTableSorters,
  ProTableInstance,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const filters = ref<ProTableFilters>({ status: 'active' })
const sorters = ref<ProTableSorters>({ age: 'asc' })
const columns: ProTableColumnType[] = [{ title: '姓名', dataIndex: 'name' }]
</script>

<template>
  <ProTable ref="tableRef" v-model:filters="filters" v-model:sorters="sorters" :columns="columns" />
</template>
```

### 可从 `pro-design-vue` 导入的类型

| 导出名 | 说明 |
| --- | --- |
| `ProTableInstance` | `ref` 绑定模板实例的类型，含 [Exposes](#exposes) 方法与 `ProTableExposeType` |
| `ProTableExposeType` | 表格实例暴露的方法签名 |
| `ProTableProps` | 表格全部 props 类型 |
| `ProTableColumnType` / `ProTableColumnProps` | 单列配置类型（别名） |
| `ProTableColumnGroupType` / `ProTableColumnsType` | 表头分组 / 列数组类型 |
| `ProTableRowSelection` | 选择功能配置，含 `selectRowByClick` |
| `ProTablePaginationConfig` / `ProTableScroll` / `ProTableStickyConfig` | 分页、滚动、吸顶配置 |
| `ProTableFilters` | 表格级过滤状态 map，对应 [TableFilters](#tablefilters) |
| `ProTableSorters` | 表格级排序状态 map，对应 [Sorters](#sortorder) |
| `ProTableValueStatus` | 单元格状态色，对应 [ValueStatus](#sortorder) |
| `ProTableDateFormatter` | 日期展示与日期过滤值输出格式 |
| `ProTableFilterConfig` / `ProTableFilterFieldType` | 列级过滤配置 / 控件类型 |
| `ProTableValueEnumType` | 枚举项类型，见 [ValueEnum](#valueenum) |
| `ProTableOptionConfig` / `OptionConfig` | 工具栏按钮配置 |
| `ProColumnsState` / `ProColumnStateType` / `ProColumnsStateType` | 列状态缓存配置，对应 [ColumnsState](#columnsstate) |
| `ProTableSummaryConfig` / `ProTableSummaryCellConfig` / `ProTableColumnSummaryConfig` | 总结栏配置，见 [总结栏](/component/table-summary) |
| `ProTableSummaryCtx` / `ProTableSummaryMethod` / `ProTableSummaryPosition` / `ProTableSummaryContent` | 总结栏聚合上下文 / 聚合方法 / 位置 / 内容类型 |
| `ProTableValidateRef` / `ProTableValidationError` / `createProTableValidator` | 可编辑表格校验实例类型 / 校验错误 / 校验器工厂，见 [可编辑表格](/component/table-editable) |
| `ProTableExportDataParams` / `ProTableExportPayload` / `ProTableExportContext` / `ProTableExportOptions` | 导出参数 / 载荷 / 上下文 / 配置，见 [导出](#export) |
| `ProTableSearchParams` / `ProTableKey` / `ProTableDensitySize` / `ScrollPosition` | 查询参数 / 行 key / 密度尺寸 / 滚动位置类型 |
| `CellRenderArgs` / `ContextmenuPopupArg` | 单元格渲染参数 / 右键菜单参数 |
| `EditableColumnConfig` / `EditableSaveError` / `EditableValidateScope` / `TableEditableConfig` | 可编辑表格配置，见 [可编辑表格](/component/table-editable) |
| `ProTableChangeEvent` / `ProTableRequest` | 表格 change 事件参数 / request 函数签名 |
| `ProTableColumn` / `ProTableColumnGroup` / `ProTableSummaryRow` / `ProTableSummaryCell` | 列、列分组与总结栏行/单元格组件；`ProTable` 同时挂载同名静态属性 |

### CellTooltip

仅作结构说明，未从包入口导出。

```ts
interface CellTooltip {
  placement?:
    | 'top'
    | 'left'
    | 'right'
    | 'bottom'
    | 'topLeft'
    | 'topRight'
    | 'bottomLeft'
    | 'bottomRight'
    | 'leftTop'
    | 'leftBottom'
    | 'rightTop'
    | 'rightBottom'
  color?: string
  overlayStyle?: CSSProperties
  overlayInnerStyle?: CSSProperties
  overlayClassName?: string
  openClassName?: string
  title?: (args: CellRenderArgs) => any
  align?: TooltipAlignConfig
  // 默认鼠标移入单元格后就会显示，你可以通过该函数自定义是否显示，isEllipsis 是内部计算出的当前单元格是否触发了 ellipsis
  shouldOpen?: (isEllipsis: boolean, args: CellRenderArgs) => boolean // 4.2.4
  // 是否允许进入 tooltip，默认允许
  allowEnter?: boolean // 4.2.4
}
```

### CellRenderArgs

直接导出：`import type { CellRenderArgs } from 'pro-design-vue'`。

```ts
export type CellRenderArgs = {
  record: any
  column: ColumnType<DefaultRecordType> | ColumnGroupType<DefaultRecordType>
  text: any
  value: any
  index: number // 当前页内的行索引
  oldValue?: any // 编辑态下修改前的值
  recordIndexs: number[] // 树形数据中的层级索引
  key?: string | number
  valueStatus?: any
  startEdit: (rowKey: string | number, columnKey?: string | number) => boolean
  stopEdit: (rowKey: string | number, columnKey?: string | number) => boolean
  saveEdit: (rowKey?: string | number) => Promise<[any, Record<string, any>[]]>
  isEditing: boolean
  saving: boolean
}
```

### RowDragGhostArg

仅作结构说明，未从包入口导出。

```ts
interface DragRowsHandleInfo {
  y: number
  top: number
  height: number
  rowKey: Key
  centerY: number
  record: DefaultRecordType
  indexs: number[] // 这是一个索引数组，用以支持树形结构
}

interface RowDragGhostArg<RecordT, ColumnT> {
  record: RecordT
  column: ColumnT
  icon: VNode
  allowed: boolean
  dragging: boolean
  event: MouseEvent | Touch
  preTargetInfo: DragRowsHandleInfo | null
  nextTargetInfo: DragRowsHandleInfo | null
}
```

### DragRowEventInfo

仅作结构说明，未从包入口导出。

```ts
interface DragRowEventInfo {
  top: number
  height: number
  record: DefaultRecordType
  dir: 'down' | 'up'
  rowKey: Key
  event: MouseEvent | Touch
  column: ColumnType
  preTargetInfo: DragRowsHandleInfo | null
  nextTargetInfo: DragRowsHandleInfo | null
  fromIndexs: number[] // 这是一个索引数组，用以支持树形结构
  insertToRowKey: Key
}
```

### DragColumnEventInfo

仅作结构说明，未从包入口导出。

```ts
interface DragColumnEventInfo {
  event: MouseEvent | Touch
  column: ColumnType
  targetColumn: ColumnType
  dir: 'left' | 'right'
}
```

### ColumnDragGhostArg

仅作结构说明，未从包入口导出。

```ts
interface ColumnDragGhostArg<ColumnT> {
  column: ColumnT
  icon: VNode
  allowed: boolean
  dragging: boolean
  event: MouseEvent | Touch
  targetColumn: ColumnT
}
```

### FilterDropdownProps

仅作结构说明，未从包入口导出。

```ts
interface FilterDropdownProps {
  prefixCls: string
  setSelectedKeys: (selectedKeys: Key[]) => void
  selectedKeys: Key[]
  confirm: (param?: FilterConfirmProps) => void
  clearFilters?: () => void
  open: boolean
  column: ColumnType
}

interface FilterConfirmProps {
  closeDropdown: boolean
}
```

**其它类型**：以下类型在文档中用于说明参数结构，包入口导出名见各行说明。

### SortOrder / Sorters / ValueStatus {#sortorder}

排序状态对外导出为 `ProTableSorters`，状态色对外导出为 `ProTableValueStatus`：`import type { ProTableSorters, ProTableValueStatus } from 'pro-design-vue'`。`SortOrder`、`Sorters`、`CompareFn`、`ValueStatus` 为内部名称，未从包入口导出。

```ts
// 排序方向：'asc' | 'desc'（sorters、update:sorters 均按此输出）
type SortOrder = 'desc' | 'asc' | null
// 表格级排序状态：键为列 columnKey，值为该列排序方向
type Sorters = Record<string, SortOrder>
type CompareFn<T> = (a: T, b: T, sortOrder?: SortOrder) => number

// 单元格状态色
type ValueStatus = 'success' | 'processing' | 'error' | 'warning' | (string & {}) | undefined
```

`SorterResult`（含 `order` 字段）、`SortState.sortOrder`、`normalizeSortOrder` 为内部实现，不对外暴露为参数结构；对外排序状态统一使用 `Sorters`。

### ColumnFilterValue / TableFilters / ProTableFilters {#tablefilters}

对外导出为 `ProTableFilters`：`import type { ProTableFilters } from 'pro-design-vue'`；`ColumnFilterValue`、`TableFilters` 为内部名称，未从包入口导出。

```ts
// 单列过滤值：控件值
type ColumnFilterValue = string | number | boolean | object | null
// 表格级过滤值 map：键为列 columnKey，与 Sorters 对称
type TableFilters = Record<string, ColumnFilterValue>
// 对外导出别名，与 ProTableSorters 对称
type ProTableFilters = TableFilters
```

`ColumnFilterValue` 的形态：单值基础类型（字符串 / 数字 / 布尔）、区间 `[start, end]` 或多选数组，日期类对外按 `dateFormatter` 转为字符串或数字，未过滤为 `null`。

### TableLocale

仅作结构说明，未从包入口导出。

```ts
interface TableLocale {
  filterTitle?: string
  filterConfirm?: any
  filterReset?: any
  filterEmptyText?: any
  emptyText?: any | (() => any)
  selectAll?: any
  selectNone?: any
  selectInvert?: any
  selectionAll?: any
  sortTitle?: string
  expand?: string
  collapse?: string
  triggerDesc?: string
  triggerAsc?: string
  cancelSort?: string
}
```

### OptionConfig

直接导出：`import type { OptionConfig, ProTableOptionConfig } from 'pro-design-vue'`。

```ts
type OptionsType = boolean | ((e: any, action?: UseFetchDataAction) => void)

type OptionConfig = {
  density?: boolean // 密度切换
  filter?: boolean // 列筛选入口
  fullScreen?: OptionsType // 全屏按钮，函数形式可接管点击
  reload?: OptionsType // 刷新按钮，函数形式可接管点击
  setting?: boolean | SettingOptionType // 列设置
  search?: (OptionSearchProps & { name?: string }) | boolean // 关键字搜索
  export?: boolean | ProTableExportOptions // 工具栏导出按钮，默认 false（opt-in）
}

type SettingOptionType = {
  draggable?: boolean // 列设置中是否可拖拽排序
  checkable?: boolean // 列设置中是否可勾选显隐
  checkedReset?: boolean // 是否显示重置按钮
  listsHeight?: number // 列设置列表高度
}
```

### 导出 {#export}

工具栏提供零新依赖的 CSV 导出能力，默认关闭（opt-in）。开启后展示下载图标，点击即把表格当前数据导出为 `.csv` 文件；详见 [工具栏导出](#工具栏导出) 示例。

相关类型可从包入口导入：`import type { ProTableExportOptions, ProTableExportContext, ProTableExportDataParams, ProTableExportPayload, ProTableSearchParams } from 'pro-design-vue'`。

```ts
type ProTableExportOptions = Omit<ProTableExportDataParams, 'data' | 'columns'> & {
  fileName?: string // 导出文件名（不含扩展名），默认 'export'，自动补 .csv
  scope?: 'all' | 'selected' // 行范围：'all' 当前 dataSource，'selected' 选中行；默认 'all'
  getHeader?: (column: ProTableColumnType) => string // 自定义表头文本，用于 title 为渲染函数的场景
  getCell?: (value: any, row: Record<string, any>, column: ProTableColumnType) => any // 自定义单元格文本，用于 customRender / 格式化场景
  handler?: (payload: ProTableExportPayload, context: ProTableExportContext) => any | false // 自定义导出实现；返回 false 阻止默认 CSV 下载
  onClick?: (context: ProTableExportContext) => void | Promise<void> // 完全接管导出按钮点击
  loading?: boolean // 显式控制加载动画；未提供时按返回 Promise 自动管理
  exportIcon?: VNode | (() => VNode) // 自定义导出图标，自动透传 spin
}

interface ProTableExportDataParams {
  fileName?: string
  scope?: 'all' | 'selected'
  data?: Record<string, any>[] // 自定义数据源，优先级高于 scope，用于服务端分页导出全量
  columns?: ProTableColumnType[] // 自定义导出列，优先级高于表格可见列
  getHeader?: (column: ProTableColumnType) => string
  getCell?: (value: any, row: Record<string, any>, column: ProTableColumnType) => any
  handler?: (payload: ProTableExportPayload, context: ProTableExportContext) => any | false
}

interface ProTableExportPayload {
  headers: string[]
  rows: any[][]
  columns: ProTableColumnType[]
  data: Record<string, any>[]
  fileName: string
}
```

`ExportContext`（`ProTableExportContext`）在导出点击或实例方法调用时提供当前表格上下文，常用于服务端导出接口透传参数：

| 字段 | 说明 |
| --- | --- |
| searchParams | 当前查询参数快照，与 `request` 第 1 参同源 |
| params | 外部静态参数 `props.params` |
| sorters / filters | 当前排序 / 筛选参数，与 `request` 第 2、3 参同结构 |
| pagination | 当前分页信息（`current` / `pageSize` / `total`） |
| dataSource | 当前表格数据（`remoteQuery` 模式下为当前页） |
| selectedRowKeys / selectedRows | 当前选中行 key 与行数据 |
| event | 触发点击的原生 `MouseEvent`（实例方法调用时为 `undefined`） |
| exportData | 内置导出方法，便于在自定义按钮中复用 |

**`onClick` 与 `handler` 的职责区别**：

- `onClick(context)` 完全接管工具栏导出按钮点击，不构建 payload、不触发默认 CSV 下载；典型场景是透传 `context` 调用服务端导出接口并触发文件流下载。
- `handler(payload, context)` 在 `exportData` 构建出表头与行数据后调用，用于替换默认 CSV 序列化（如生成 Excel）或返回 `false` 阻止默认下载；按钮点击（未提供 `onClick` 时）与实例方法 `exportData` 都会经过 `handler`。

**实例方法 `exportData(params?: ProTableExportDataParams)`**：通过 `tableRef.exportData({ fileName, scope, data, columns, getHeader, getCell, handler })` 以编程方式触发导出，入参会覆盖 `options.export` 中同名配置；工具栏插槽（见 [ToolBarArg](#toolbararg)）也注入了 `exportData`、`getExportContext` 与 `exportLoading`。

**加载与防重复点击**：未提供 `loading` 时，组件根据 `onClick` / `handler` / `exportData` 返回的 Promise 自动管理导出按钮的 loading 动画；提供 `loading` 布尔值则由业务自行外控（如服务端 `fetch` 期间手动置 `true`）。加载期间重复点击会被直接忽略。

**导出内容与格式**：默认导出表格当前可见列，自动跳过 `allowExport: false` 的列、`hideInTable` 列以及序号 / 选择 / 展开等非数据列，并支持 `valueEnum`、`renderText` 与嵌套 `dataIndex`。列级 `allowExport?: boolean`（默认 `true`）可隐藏敏感列。CSV 采用 UTF-8 BOM + RFC 4180 转义 + 公式注入防护，零新增依赖；Excel 等格式可通过 `handler` 或服务端 `onClick` 接入。

**服务端分页局限**：使用 `request` + `remoteQuery: true` 时，`dataSource` 仅包含当前页数据，导出不会自动重拉全量接口。如需导出全量，应通过 `onClick` 透传 `context` 请求后端导出接口，或通过 `exportData({ data })` / `handler` 传入全量数据。

### ColumnsState

`columns-state` 属性类型；对外导出为 `ProColumnsState` / `ProColumnStateType`（`import type { ProColumnsState } from 'pro-design-vue'`），`ColumnStateType`、`ColumnsState` 为内部名称。

```ts
type ColumnStateType = {
  persistenceType?: 'localStorage' | 'sessionStorage'
  persistenceKey?: string
  defaultValue?: Record<string, ColumnsState>
  value?: Record<string, ColumnsState>
  onChange?: (map: Record<string, ColumnsState>) => void
}

type ColumnsState = {
  show?: boolean
  fixed?: true | 'left' | 'right'
  order?: number
  width?: number
  disable?: boolean | { checkbox: boolean }
}
```

### SearchConfig

仅作结构说明，未从包入口导出。`search` 属性为 `false` 或 `ProQueryFilterProps` 加下列字段：

```ts
type SearchConfig = ProQueryFilterProps & {
  cardProps?: CardProps | boolean
  tabName?: string // 多 Tab 查询时的字段名
  style?: CSSProperties
}
```
