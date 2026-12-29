---
title: ProTable - 过滤表格
outline: deep
---

# ProTable - 过滤表格

ProTable 的过滤分为**表格级过滤状态**和**列级过滤配置**两部分：表格通过 `filters` 描述"哪些列正在过滤、过滤值是什么"，列通过 `filter` 描述"这一列用哪种控件、如何匹配"。本文说明全部用法，重点介绍受控过滤、事件触发时机与日期过滤值的对外格式。

## 表格级过滤状态：TableFilters

表格级过滤状态类型为 `TableFilters`：

```ts
type ColumnFilterValue = string | number | boolean | object | null
type TableFilters = Record<string, ColumnFilterValue>
// 例：{ name: 'Ali', status: 'active', age: [18, 60] }
```

- 键是列的 `columnKey`（未显式指定时等于 `dataIndex`）。
- 值是对应列的过滤值：单值控件为基础类型，区间为 `[start, end]`，多选为数组，清除为 `null`。
- 该类型从包入口导出为 `ProTableFilters`，可直接 `import type { ProTableFilters } from 'pro-design-vue'`。

## 列级配置：filter

用 `filter` 配置过滤控件，常用写法：

```ts
filter: true                                             // 按 valueType 推导控件
filter: (value, record) => boolean                       // 函数简写：等价于 { onFilter: fn }
filter: { fieldType: 'text' }                            // 指定控件类型
filter: { fieldType: 'date', fieldProps: { ... } }        // 带控件参数
filter: { fieldType: 'select', valueEnum: {...} }         // 选项来源
filter: { fieldType: 'text', onFilter: (value, record) => ... } // 自定义匹配
```

函数简写与 `sorter: (a, b) => number` 类似：只提供自定义匹配逻辑，其他属性全部取默认值——`fieldType` 从列 `valueType` 推导（推导不出默认 `text`），`fieldProps` / `valueEnum` / `defaultValue` 均为默认。需要配置这些属性时，用对象形式的 `filter.onFilter`。

常用 `fieldType`：`text` / `digit` / `select` / `date` / `dateRange` / `time` / `timeRange` / `digitRange` 等；未指定时按列 `valueType` 推导。

## 自定义输出字段：filter.field

默认情况下过滤值对外以列 `columnKey` 为键输出。配置 `filter.field` 可改用自定义字段名，便于与后端查询参数对齐；原列 key 保留，别名作为增量字段一并输出。

```ts
// 单值：输出 { name: 'Alice', userName: 'Alice' }
filter: { fieldType: 'text', field: 'userName' }

// 区间：'start|end' 拆成两个字段，输出 { createdAt: [s, e], startTime: s, endTime: e }
filter: { fieldType: 'dateRange', field: 'startTime|endTime' }
```

- 单值（含多选）用一个字段名，别名值等于原列过滤值。
- 区间用 `'start|end'`（按第一个 `|` 拆分），别名值取数组前两项；数组长度不足两项或非数组时不产出，超过两项时仅取前两项。
- 别名字段复用 `dateFormatter` 格式化后的值，不二次格式化。
- 真实列 key 始终优先：主值无条件写入；别名仅在名称未被占用时写入，别名之间冲突时先写入者保留。
- 全部对外过滤出口（`v-model:filters`、`onFiltersChange`、`onChange`、`request` 第 3 参）均包含别名；内部过滤与受控回写仍用原列 key。

## 基本使用

单值、多选、区间与日期过滤。

:::demo

table-filter/basic

:::

## 大数据量虚拟滚动

开启 `virtual` 并设置 `scroll.y` 后，过滤在完整数据源上计算，但只渲染可视窗口内的行与列，支持 20,000 / 50,000 行级别的前端过滤。下例提供单值、数字、下拉与区间过滤，可切换数据量、一键设置组合过滤，并展示生成耗时与最近一次过滤响应耗时。

::::demo

table-filter/virtual-large

::::

## 受控过滤

## v-model:filters

用 `v-model:filters` 双向绑定表格级过滤状态：

- **用户操作**：在表头筛选控件确认 → 表格 emit `update:filters` → 写回绑定的 ref → 表格按新值过滤。
- **外部设置**：直接修改绑定的 ref → 表格过滤被覆盖为新值。
- **局部更新**：只改某列时建议展开现有对象，例如 `filters.value = { ...filters.value, age: 28 }`，避免把其他列已生效的过滤值一起覆盖掉。
- 语义与普通表单控件的 v-model 一致：用户操作可写回，外部设置能覆盖。

## 非受控：defaultFilters

不需要外部控制时，用 `defaultFilters` 提供初始过滤，后续由用户操作自行切换：

```vue
<ProTable :columns="columns" :data-source="dataSource" :default-filters="{ status: 'active' }" />
```

::: tip `filters` 存在时 `defaultFilters` 与 `defaultValue` 失效
`filters`（含 `v-model:filters`）是受控值。只要传入 `filters`，表格级 `defaultFilters` 和列级 `filter.defaultValue` 就**全部失效**，不会参与过滤，也不会通过 `update:filters` 回写到外部 ref。需要初始值时请直接初始化绑定的 ref，例如 `const filters = ref<ProTableFilters>({ status: 'active' })`，不要混用。
:::

::: tip 默认值会触发首次 onChange 与 request
过滤/排序状态存在初始值时（受控 `filters` / `sorters`，或非受控默认值）视为数据发生变化：会触发一次 `onChange`（`extra.action === 'init'`），后端模式下的首次 `request` 也会携带归一化后的过滤/排序值。`onFiltersChange` / `onSortersChange` 不因初始化触发。
:::

:::demo

table-filter/controlled

:::

## 事件触发时机

`onFiltersChange` 签名：

```ts
onFiltersChange: (
  filters: TableFilters,                 // 变化后【全部列】的过滤值 map
  filterStates: FilterState[],           // 内部完整状态
  changed?: { columnKey: string; value: ColumnFilterValue }, // 本次操作的列（用户操作时才有）
) => void
```

**只要过滤状态发生变化就触发**，包括：

触发来源与 `changed` 第 3 参的对应关系见文末 [相关 API > 表格事件](#表格事件)。
- 第 1 参是**全部列**的过滤 map，可直接用于回写或上报。
- 第 2 参是内部完整状态，含每列的 `column`、`key`、`filteredKeys`。
- 初始渲染设置初始值不算"变化"，不触发。

::: tip 与排序一致
`onSortersChange` 的触发规则完全相同：用户点表头、外部 v-model/prop 改值、列变化都会触发；用户操作时第 3 参 `changed = { columnKey, sortOrder }`，外部改值/列变化时 `changed` 为 `undefined`。
:::

## 日期过滤值的对外格式

日期类过滤值（`fieldType` 为 `date` / `dateRange` / `time` / `timeRange`）通过 `onUpdate:filters`、`onFiltersChange`、`onChange` 第 2 参、`request` 第 3 参对外输出时，**统一转为字符串或数字，不再返回 dayjs 对象**。

由表格级 `dateFormatter` 决定输出形态：

由表格级 `dateFormatter` 决定输出形态，取值与输出格式见文末 [相关 API > 表格属性](#表格属性)。

区间值 `[start, end]` 的每个元素分别转换。内部过滤匹配仍使用原始 dayjs 值，不受 `dateFormatter` 影响。

:::demo

table-filter/date-format

:::

## 服务端过滤（request）

`request` 签名为：

```ts
type Request = (
  params,
  sorters?: Sorters,
  filters?: TableFilters,   // 第 3 参：过滤状态 map
  abort?: AbortController,
) => Promise<RequestData>
```

- 第 3 参 `filters` 与 `v-model:filters` 是同一种结构，可直接透传给后端。
- 传 `request` 时默认走服务端查询（`remote-query` 默认 `true`），过滤参数始终传给 `request`，且不受响应是否返回 `total` 影响；初始过滤值（受控 `filters`，或非受控 `defaultFilters` / `filter.defaultValue`）在首次请求中传入，同时触发一次 `onChange`（`extra.action === 'init'`）。
- 如需本地过滤，设置 `remote-query=false`（`request` 只取全量数据）或直接使用 `dataSource`；此时列需配置 `filter` 的 `onFilter` 或默认过滤规则，详见[本地查询](/component/table-request#本地查询remote-queryfalse)。

服务端过滤与本地过滤的完整示例见 [远程数据加载与查询模式](/component/table-request)（`table/remote-query-server`、`table/remote-query-local`、`table/remote-query-external-pagination`）：

:::demo

table/remote-query-server

:::

:::demo

table/remote-query-local

:::

:::demo

table/remote-query-external-pagination

:::

## 相关 API

### 表格属性

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| filters | 表格级受控过滤状态；存在时 `defaultFilters` 与 `filter.defaultValue` 失效 | `TableFilters` | - |
| defaultFilters | 表格级非受控默认过滤状态；仅在无 `filters` 时生效 | `TableFilters` | - |
| dateFormatter | 日期展示与日期过滤值对外格式 | `ProTableDateFormatter` | `'string'` |
| remote-query | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`） | `boolean` | - |

`dateFormatter` 对本节日期输出形态的影响：

| dateFormatter | 输出 | 说明 |
| --- | --- | --- |
| `'string'`（默认） | 字符串 | `time` → `HH:mm:ss`；`dateTime` → `YYYY-MM-DD HH:mm:ss`；其余 → `YYYY-MM-DD` |
| `'number'` | 数字 | dayjs 时间戳（`valueOf()`） |
| `false` | 原值 | 显式不格式化，保持 dayjs |
| 函数 | 自定义 | `(value, valueType, record, column) => string \| number` |

### 表格事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| update:filters | 受控过滤状态变化（v-model） | `(filters: TableFilters)` |
| filtersChange | 过滤状态变化（用户操作 / 外部改值 / 列变化） | `(filters, filterStates, changed?)` |
| change | 分页 / 过滤 / 排序变化，或默认值初始化（`extra.action === 'init'`） | `(pagination, filters, sorters, extra)` |

`filtersChange` 的触发来源与 `changed` 第 3 参：

| 触发来源 | `changed` 第 3 参 |
| --- | --- |
| 用户在表头筛选控件操作 | `{ columnKey, value }`（本次操作的列） |
| 外部通过 v-model / `filters` prop 改值 | `undefined`（一次可能改多列，没有单一操作列） |
| 列配置变化导致生效过滤值变化 | `undefined` |

### 列属性

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| filter | 过滤配置，函数写法等价于 `{ onFilter: fn }` | `boolean \| ((value, record) => boolean) \| FilterConfig` |
| filter.field | 自定义对外输出字段名：单值为单个字段名，区间为 `'start\|end'` | `string` |
| filterIcon | 自定义表头过滤图标 | `({ filtered, column }: { filtered: boolean; column?: ColumnType }) => VNodeChild` |
| filterDropdownOpen / onFilterDropdownOpenChange | 受控筛选下拉展开状态 / 回调 | `boolean` / `(open: boolean) => void` |
| customFilterDropdown | 启用 `#customFilterDropdown` 插槽自定义下拉 | `boolean` |

### 插槽

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| customFilterDropdown | 自定义筛选菜单，需配合 `column.customFilterDropdown` | [FilterDropdownProps](/component/table#filterdropdownprops) |
| customFilterIcon | 自定义筛选图标 | `{ filtered, column }` |
| menuPopup | 自定义筛选菜单弹出内容 | `{ column }` |
| menuIcon | 自定义筛选菜单图标 | `{ column, filtered }` |

## 更多示例

### 清除过滤与常用 fieldType

- 控件内清除：通过 `filter.fieldProps.allowClear` 开启清除按钮，点击即可清空当前列过滤并立即生效。
- 代码清除：使用表格级受控 `v-model:filters`，删除对应 `columnKey` 即可清空该列过滤。

以下示例覆盖常用的 `filter.fieldType` 类型与清除方式：

::::demo

table/filter-advanced

::::

::::demo

table/filter

::::
