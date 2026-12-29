---
title: ProTable - 排序表格
outline: deep
---

# ProTable - 排序表格

ProTable 的排序分为**表格级排序状态**和**列级排序配置**两部分：表格通过 `sorters` 描述"哪些列正在排序、方向如何"，列通过 `sorter` 描述"这一列是否可排序、如何比较、优先级、提示"等。本文说明全部用法，重点介绍受控排序与多列排序规则。

## 表格级排序状态：Sorters

表格级排序状态类型为 `Sorters`，本质是一个以列 `columnKey` 为键、排序方向为值的映射：

```ts
type SortOrder = 'asc' | 'desc' | null
type Sorters = Record<string, SortOrder>
// 例：{ age: 'asc', score: 'desc' }
```

- 键是列的 `columnKey`（未显式指定时等于 `dataIndex`）。
- 值是 `'asc'` / `'desc'`。
- 该类型从包入口导出为 `ProTableSorters`，可直接 `import type { ProTableSorters } from 'pro-design-vue'`。

::: tip 内部实现说明
`SortState.sortOrder`、`SorterResult.order`、`normalizeSortOrder` 属于内部实现，不对外暴露为参数结构。所有对外排序状态统一使用 `Sorters`。
:::

## 列级配置：sorter

所有与排序有关的列级配置都聚合在 `sorter` 字段里，支持布尔、比较函数与对象三种写法；对象形式可配置多列优先级、方向循环顺序与表头提示，完整写法与字段见下方 [相关 API > 列属性](#列属性)。


::: tip 注意
`directions` 和 `showTooltip` 只有在使用**对象形式的 `sorter`** 时才能配置。`sorter: true` 与 `sorter: function` 写法没有地方承载这两个字段。
:::

## 基本使用

单列排序的三种写法，以及自定义方向循环顺序。

:::demo

table-sort/basic

:::

## 多列排序

多列排序必须给参与列配置 `sorter.multiple`（数字优先级）。数字越大越优先，表格会按优先级依次比较，只有前一列相等时才用下一列。

**重要规则（方案 2）**：

- 只有配置了 `sorter.multiple` 的列才允许多列同时生效。
- **未配置 `sorter.multiple` 的列，即使在受控 `sorters` 里填了多个列，也只生效第一个有排序的列**，其余会被忽略。
- 该规则对受控（`sorters`）、非受控（`defaultSorters`）、用户点击表头、外部代码改值**全部一致**。

:::demo

table-sort/multiple

:::

## 大数据量虚拟滚动

开启 `virtual` 并设置 `scroll.y` 后，排序在完整数据源上计算，但只渲染可视窗口内的行与列，支持 20,000 / 50,000 行级别的前端排序。下例演示单列排序与多列排序（分数降序 → 年龄升序），并统计每次排序的比较次数与耗时，可直观对比不同数据量下的排序成本。

::::demo

table-sort/virtual-large

::::

## 受控排序

## v-model:sorters

用 `v-model:sorters` 双向绑定表格级排序状态：

- **用户操作**：点击表头 → 表格 emit `update:sorters` → 写回绑定的 ref → 表格按新值排序。
- **外部设置**：直接修改绑定的 ref → 表格排序被覆盖为新值。
- 这与普通表单控件的 v-model 语义一致：用户操作可写回，外部设置能覆盖。

## 非受控：defaultSorters

不需要外部控制时，用 `defaultSorters` 提供初始排序，后续由用户点击表头自行切换：

```vue
<ProTable :columns="columns" :data-source="dataSource" :default-sorters="{ age: 'asc' }" />
```

::: tip `sorters` 存在时 `defaultSorters` 失效
`sorters`（含 `v-model:sorters`）是受控值，优先级高于 `defaultSorters`。两者同时传入时 `defaultSorters` 被忽略，也不会通过 `update:sorters` 回写到外部 ref。需要初始值时请直接初始化绑定的 ref，不要混用。
:::

::: tip 默认值会触发首次 onChange 与 request
过滤/排序状态存在初始值时（受控 `filters` / `sorters`，或非受控默认值）视为数据发生变化：会触发一次 `onChange`（`extra.action === 'init'`），后端模式下的首次 `request` 也会携带归一化后的过滤/排序值。`onSortersChange` / `onFiltersChange` 不因初始化触发。
:::

## onSortersChange

排序变化事件，签名：

```ts
onSortersChange: (
  sorters: Sorters,                 // 变化后【全部列】的排序状态 map
  sortStates: SortState[],          // 内部完整状态（含 column / multiplePriority）
  changed?: { columnKey: string; sortOrder: SortOrder }, // 用户操作时才有
) => void
```

- 第 1 参是**全部列**的排序 map，可直接用于回写或其它消费，无需自行合并。
- 第 2 参是内部完整状态，包含每列的 `column`、`sortOrder`、`multiplePriority`。
- 第 3 参描述本次操作的列，用于只想关心"用户点了哪一列"的场景。

**只要排序状态发生变化就触发**，包括：

触发来源与 `changed` 第 3 参的对应关系见文末 [相关 API > 表格事件](#表格事件)。

- 初始渲染设置初始值不算"变化"，不触发。
- 与 `onFiltersChange` 的触发规则完全一致。

:::demo

table-sort/controlled

:::

## 服务端排序（request）

`request` 的签名为：

```ts
type Request = (
  params,
  sorters?: Sorters,   // 第 2 参：排序状态 map
  filters?: TableFilters,
  abort?: AbortController,
) => Promise<RequestData>
```

- 第 2 参 `sorters` 与 `v-model:sorters` 是**同一种结构**（`{ [columnKey]: order }`），可直接透传给后端。
- map 的键顺序按 `sorter.multiple` 优先级降序排列，便于服务端按优先级处理多列排序。
- 传 `request` 时默认走服务端查询（`remote-query` 默认 `true`），排序参数始终传给 `request`，且不受响应是否返回 `total` 影响；初始排序值（受控 `sorters`，或非受控 `defaultSorters`）在首次请求中传入，同时触发一次 `onChange`（`extra.action === 'init'`）。
- 服务端排序列通常写成 `sorter: true`（本地不排序）。
- 如需本地排序，设置 `remote-query=false`（`request` 只取全量数据）或直接使用 `dataSource`；此时列需配置 `sorter` 比较函数，详见[本地查询](/component/table-request#本地查询remote-queryfalse)。

:::demo

table-sort/remote

:::

:::demo

table/remote-query-server

:::

:::demo

table/remote-query-local

:::

服务端排序与本地排序的完整示例见 [远程数据加载与查询模式](/component/table-request)：

- `table/remote-query-server`：默认服务端查询（含默认排序参数）
- `table/remote-query-local`：`remote-query=false` 本地排序

## onChange 事件

`onChange` 签名为 `(pagination, filters, sorters, extra)`，其中第 3 参 `sorters` 与表格级 `sorters` 是同一种 `Sorters` map，不是数组。

```ts
const onChange = (pagination, filters, sorters, extra) => {
  // sorters: { age: 'asc', score: 'desc' }
  if (extra.action === 'sort') {
    console.log('当前排序：', sorters)
  }
}
```

## 相关 API

### 表格属性

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| sorters | 表格级受控排序状态；存在时覆盖 `defaultSorters` | `Sorters` | - |
| defaultSorters | 表格级非受控默认排序状态；仅在无 `sorters` 时生效 | `Sorters` | - |
| showSorterTooltip | 全局表头排序提示，列未设置 `sorter.showTooltip` 时生效 | `boolean \| TooltipProps` | `true` |
| remote-query | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`） | `boolean` | - |

### 表格事件

| 事件 | 说明 | 参数 |
| --- | --- | --- |
| update:sorters | 受控排序状态变化（v-model） | `(sorters: Sorters)` |
| sortersChange | 排序状态变化（用户操作 / 外部改值 / 列变化） | `(sorters, sortStates, changed?)` |
| change | 分页 / 过滤 / 排序变化，或默认值初始化（`extra.action === 'init'`） | `(pagination, filters, sorters, extra)` |

`onSortersChange` 的触发来源与 `changed` 第 3 参：

| 触发来源 | `changed` 第 3 参 |
| --- | --- |
| 用户点击表头 | `{ columnKey, sortOrder }` |
| 外部通过 v-model / `sorters` prop 改值 | `undefined`（一次可能改多列，没有单一操作列） |
| 列配置变化导致生效排序值变化 | `undefined` |

### 列属性

| 参数 | 说明 | 类型 |
| --- | --- | --- |
| sorter | 排序配置 | `boolean \| CompareFn \| { compare?, multiple?, directions?, showTooltip? }` |

`sorter` 的三种写法：

| 写法 | 说明 | 是否支持 directions / showTooltip |
| --- | --- | --- |
| `sorter: true` | 服务端排序，本地不排序，交给 `request` 处理 | 否 |
| `sorter: (a, b) => number` | 本地比较函数，点击表头在方向间循环 | 否 |
| `sorter: { compare?, multiple?, directions?, showTooltip? }` | 对象形式，可配置多列优先级、方向、提示 | 是 |

对象形式的字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `compare` | `(a, b) => number` | 本地比较函数；不传时等价于服务端排序 |
| `multiple` | `number` | 多列排序优先级，**数字越大优先级越高**；不配置则该列只支持单列排序 |
| `directions` | `SortOrder[]` | 点击表头时的方向循环顺序，默认 `['asc', 'desc']` |
| `showTooltip` | `boolean \| TooltipProps` | 表头排序提示；未设置时回退到表格级 `showSorterTooltip` |

排序列**没有 `defaultValue` 配置**：初始排序只能通过表格级 `defaultSorters` 设置；多列排序的优先级用 `sorter.multiple` 表示，不需要额外的默认值字段。

## 排序与过滤组合示例

对某列数据排序，通过 `sorter` 属性指定：`sorter: (a, b) => number`，或对象形式 `{ compare?, multiple?, directions?, showTooltip? }`。表格使用 `request` 时，`sorters` 与 `filters` 会传给 `request` 第 2、3 个参数。

:::demo

table/sorter-filter

:::

## 表格级受控过滤与排序

通过 `filters` / `sorters` 在表格级统一控制过滤与排序状态，示例隐藏了查询表单与工具栏：

::::demo

table/table-level-state

::::
