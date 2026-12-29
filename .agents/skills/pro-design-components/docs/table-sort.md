## ProTable - 排序表格

表格级排序状态与列级排序配置的完整说明。权威示例与演示见根目录 `docs/component/table-sort.md`。

### 表格级排序状态：Sorters

```ts
type SortOrder = 'asc' | 'desc' | null
type Sorters = Record<string, SortOrder> // { [columnKey]: 'asc' | 'desc' }
```

包入口导出为 `ProTableSorters`。键为列 `columnKey`（未指定时等于 `dataIndex`）；值 `'asc'`/`'desc'`。`SortState.sortOrder`、`SorterResult.order`、`normalizeSortOrder` 为内部实现，不对外暴露。

### 表格属性

| 参数              | 说明                                                                                                        | 类型                      | 默认值 |
| ----------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------- | ------ |
| sorters           | 表格级受控排序状态；存在时覆盖 `defaultSorters`                                                             | `Sorters`                 | -      |
| defaultSorters    | 表格级非受控默认排序状态；仅在无 `sorters` 时生效                                                           | `Sorters`                 | -      |
| showSorterTooltip | 全局表头排序提示，列未设置 `sorter.showTooltip` 时生效                                                      | `boolean \| TooltipProps` | `true` |
| remote-query      | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`） | `boolean`                 | -      |

### 表格事件

| 事件           | 说明                                                               | 参数                                                                                                 |
| -------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| update:sorters | 受控排序状态变化（v-model）                                        | `(sorters: Sorters)`                                                                                 |
| sortersChange  | 排序状态变化（用户操作 / 外部改值 / 列变化均触发，初始渲染不触发） | `(sorters: Sorters, sortStates: SortState[], changed?: { columnKey: string; sortOrder: SortOrder })` |
| change         | 分页 / 过滤 / 排序变化，或初始值生效（`extra.action === 'init'`）  | `(pagination, filters, sorters: Sorters, extra)`                                                     |

`sortersChange` 第 1 参是变化后**全部列**的 map，可直接回写。第 3 参仅在用户点击表头时为 `{ columnKey, sortOrder }`；外部通过 v-model / prop 改值或列配置变化时触发，`changed` 为 `undefined`。

### 列级 sorter 配置

所有列级排序配置聚合在 `sorter` 字段，三种写法：

```ts
sorter: true                                   // 服务端排序，本地不排序
sorter: (a, b) => number                       // 本地比较函数
sorter: { compare?, multiple?, directions?, showTooltip? }  // 对象形式
```

| 字段        | 类型                      | 说明                                                 |
| ----------- | ------------------------- | ---------------------------------------------------- |
| compare     | `(a, b) => number`        | 本地比较函数                                         |
| multiple    | `number`                  | 多列排序优先级，**数字越大越优先**；不配则只支持单列 |
| directions  | `SortOrder[]`             | 方向循环顺序，默认 `['asc','desc']`                  |
| showTooltip | `boolean \| TooltipProps` | 表头排序提示，未设置时回退表格级 `showSorterTooltip` |

`directions` / `showTooltip` 仅对象形式支持；`sorter: true` 与函数写法不支持。列级顶层 `sortDirections` / `showSorterTooltip` 已移除。排序列没有 `defaultValue` 配置，初始排序只能用表格级 `defaultSorters`；多列优先级用 `sorter.multiple`。

### 多列排序规则（方案 2）

- 只有配置 `sorter.multiple` 的列才允许多列同时生效，数字越大越优先。
- 未配置 `multiple` 的列，即使受控 `sorters` 填了多个列，也**只生效第一个有排序的列**，其余忽略。
- 该规则对受控 `sorters`、非受控 `defaultSorters`、用户点击、外部设置全部一致。

### request 第 2 参

```ts
type Request = (
  params,
  sorters?: Sorters,
  filters?: TableFilters,
  abort?: AbortController,
) => Promise<RequestData>
```

第 2 参 `sorters` 与 `v-model:sorters` 同结构，键顺序按 `multiple` 优先级降序。传 `request` 时默认走服务端查询（`remote-query` 默认 `true`），排序参数始终传入且不受响应是否返回 `total` 影响；初始排序值（受控 `sorters` 或非受控 `defaultSorters`）在首次请求中传入。如需本地排序，设置 `remote-query=false`（`request` 只取全量数据）或直接使用 `dataSource`，并为列配置 `sorter` 比较函数。

### 受控用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableSorters } from 'pro-design-vue'
const sorters = ref<ProTableSorters>({ age: 'asc' })
</script>
<template>
  <ProTable :columns="columns" :data-source="data" v-model:sorters="sorters" />
</template>
```

- 用户点击表头 → emit `update:sorters` → 写回 ref → 生效。
- 外部改 ref → 覆盖表格排序。
- `sorters` 存在时 `defaultSorters` 失效，也不会回写到外部 ref；需要初始值时直接初始化 ref，不要混用。
- 存在初始过滤/排序值（受控 `filters` / `sorters` 或非受控默认值）时触发一次 `onChange`（`extra.action === 'init'`），后端模式首次 `request` 携带归一化后的值；`onSortersChange` / `onFiltersChange` 不因初始化触发。

大数据量虚拟滚动示例（20,000 / 50,000 行前端排序 + `virtual` + `scroll.y`，含比较次数与排序耗时统计）：`docs/examples/table-sort/virtual-large.vue`，完整说明见根目录 `docs/component/table-sort.md`「大数据量虚拟滚动」。

完整表格属性、事件与列属性参考表（含 `sorter` 三种写法、对象字段、`sortersChange` 触发来源）统一收录于根目录 `docs/component/table-sort.md` 文末「相关 API」章节。
