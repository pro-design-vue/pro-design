## ProTable - 过滤表格

表格级过滤状态与列级过滤配置的完整说明。权威示例与演示见根目录 `docs/component/table-filter.md`。

### 表格级过滤状态：TableFilters

```ts
type ColumnFilterValue = any[] | null | string | number | boolean | object
type TableFilters = Record<string, ColumnFilterValue> // { [columnKey]: value }
```

包入口导出为 `ProTableFilters`。键为列 `columnKey`（未指定时等于 `dataIndex`）；值为单值、数组（多选/区间）或 `null`（清除）。

### 表格属性

| 参数           | 说明                                                                                                        | 类型                    | 默认值     |
| -------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------- | ---------- |
| filters        | 表格级受控过滤状态；存在时 `defaultFilters` 与 `filter.defaultValue` 失效                                   | `TableFilters`          | -          |
| defaultFilters | 表格级非受控默认过滤状态；仅在无 `filters` 时生效                                                           | `TableFilters`          | -          |
| dateFormatter  | 日期展示与日期过滤值对外格式                                                                                | `ProTableDateFormatter` | `'string'` |
| remote-query   | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`） | `boolean`               | -          |

### 表格事件

| 事件           | 说明                                                               | 参数                                                                                                              |
| -------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| update:filters | 受控过滤状态变化（v-model）                                        | `(filters: TableFilters)`                                                                                         |
| filtersChange  | 过滤状态变化（用户操作 / 外部改值 / 列变化均触发，初始渲染不触发） | `(filters: TableFilters, filterStates: FilterState[], changed?: { columnKey: string; value: ColumnFilterValue })` |
| change         | 分页 / 过滤 / 排序变化，或初始值生效（`extra.action === 'init'`）  | `(pagination, filters, sorters, extra)`                                                                           |

`filtersChange` 第 1 参是变化后**全部列**的 map，可直接回写。第 3 参仅在用户操作表头筛选控件时为 `{ columnKey, value }`；外部通过 v-model / prop 改值或列配置变化时触发，`changed` 为 `undefined`。规则与 `sortersChange` 完全一致。

### 列级 filter 配置

新版用 `filter` 配置过滤控件，常用写法：

```ts
filter: true                                            // 按 valueType 推导控件
filter: (value, record) => boolean                      // 函数简写：等价于 { onFilter: fn }
filter: { fieldType: 'text' }                           // 指定控件类型
filter: { fieldType: 'date', fieldProps: { ... } }       // 带控件参数
filter: { fieldType: 'select', valueEnum: { ... } }      // 选项来源
filter: { fieldType: 'text', onFilter: (value, record) => ... } // 自定义匹配
```

函数简写与 `sorter: (a, b) => number` 类似：只提供自定义匹配逻辑，其他属性全部取默认值——`fieldType` 从列 `valueType` 推导（推导不出默认 `text`），`fieldProps` / `valueEnum` / `defaultValue` 均为默认。需要配置这些属性时用对象形式的 `filter.onFilter`。

常用 `fieldType`：`text` / `digit` / `select` / `date` / `dateRange` / `time` / `timeRange` / `digitRange` 等；未指定时按列 `valueType` 推导。

#### 自定义输出字段：filter.field

默认以列 `columnKey` 为键对外输出过滤值。配置 `filter.field` 可改用自定义字段名，便于与后端查询参数对齐；原列 key 保留，别名作为增量字段一并输出。

```ts
// 单值：输出 { name: 'Alice', userName: 'Alice' }
filter: { fieldType: 'text', field: 'userName' }

// 区间：'start|end' 拆成两个字段，输出 { createdAt: [s, e], startTime: s, endTime: e }
filter: { fieldType: 'dateRange', field: 'startTime|endTime' }
```

- 单值（含多选）用一个字段名，别名值等于原列过滤值；区间用 `'start|end'`（按第一个 `|` 拆分），别名值取数组前两项；数组长度不足两项或非数组时不产出，超过两项时仅取前两项。
- 别名复用 `dateFormatter` 格式化后的值，不二次格式化。
- 真实列 key 始终优先：主值无条件写入；别名仅在名称未被占用时写入，别名之间冲突时先写入者保留。
- `v-model:filters`、`onFiltersChange`、`onChange`、`request` 第 3 参均包含别名；内部过滤与受控回写仍用原列 key。

#### 列属性

| 参数         | 说明                                                          | 类型     |
| ------------ | ------------------------------------------------------------- | -------- |
| filter.field | 自定义对外输出字段名：单值为单个字段名，区间为 `'start\|end'` | `string` |

### 日期过滤值的对外格式

日期类过滤值（`date` / `dateRange` / `time` / `timeRange`）通过 `update:filters`、`filtersChange`、`change` 第 2 参、`request` 第 3 参对外输出时，**统一转为字符串或数字，不再返回 dayjs 对象**。

`dateFormatter` 决定输出形态：`'string'`（默认，日期/时间字符串）、`'number'`（时间戳）、`false`（保持 dayjs）、函数（自定义）。区间值逐元素转换；内部过滤匹配仍使用原始 dayjs 值。

### request 第 3 参

```ts
type Request = (
  params,
  sorters?: Sorters,
  filters?: TableFilters,
  abort?: AbortController,
) => Promise<RequestData>
```

第 3 参 `filters` 与 `v-model:filters` 同结构，可直接透传给后端。传 `request` 时默认走服务端查询（`remote-query` 默认 `true`），过滤参数始终传入且不受响应是否返回 `total` 影响；初始过滤值（受控 `filters` 或非受控默认值）在首次请求中传入。如需本地过滤，设置 `remote-query=false`（`request` 只取全量数据）或直接使用 `dataSource`，并为列配置 `filter` 规则。

### 受控用法

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableFilters } from 'pro-design-vue'
const filters = ref<ProTableFilters>({ status: 'active' })
</script>
<template>
  <ProTable :columns="columns" :data-source="data" v-model:filters="filters" />
</template>
```

- 用户操作表头筛选控件 → emit `update:filters` → 写回 ref → 生效。
- 外部改 ref → 覆盖表格过滤；两种来源都会触发 `filtersChange`。
- 只改某列时展开现有对象：`filters.value = { ...filters.value, age: 28 }`，避免覆盖其他列已生效的过滤值。
- 只要传入 `filters`（含 `v-model:filters`），表格级 `defaultFilters` 和列级 `filter.defaultValue` 就**全部失效**，不会参与过滤，也不会回写到外部 ref；需要初始值时请直接初始化 ref，不要混用。
- 存在初始过滤/排序值（受控 `filters` / `sorters` 或非受控默认值）时触发一次 `onChange`（`extra.action === 'init'`），后端模式首次 `request` 携带归一化后的值；`onFiltersChange` / `onSortersChange` 不因初始化触发。

大数据量虚拟滚动示例（20,000 / 50,000 行前端过滤 + `virtual` + `scroll.y`，含生成与过滤响应耗时展示）：`docs/examples/table-filter/virtual-large.vue`，完整说明见根目录 `docs/component/table-filter.md`「大数据量虚拟滚动」。

完整表格属性、事件与列属性参考表（含 `dateFormatter` 输出形态、`filtersChange` 触发来源）统一收录于根目录 `docs/component/table-filter.md` 文末「相关 API」章节。
