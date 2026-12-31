## ProTable - 总结栏

表格「总结栏」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-summary.md`。

表格支持在表尾展示总结行，用于汇总列数据或展示自定义统计信息。支持三种配置方式，同时存在时优先级为：**插槽 `#summary` > 表格级 `summary` prop > 列级 `column.summary`**。

## 列级 `column.summary`

最简单，适合单行合计、平均值等，位置由 `summary-position` 统一控制。配置为 `true` 时按默认 `sum` 聚合，或传入 `TableColumnSummaryConfig` 指定聚合方式、精度、前后缀、静态文案或自定义渲染。

```vue
<ProTable
  :dataSource="dataSource"
  :columns="[
    { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
    { title: '年龄', dataIndex: 'age', summary: true },
    { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
  ]"
  summary-position="bottom"
/>
```

列级单元格配置（`TableColumnSummaryConfig`，不含定位字段，仅支持单行）：

| 属性                              | 说明                                                            | 类型                                    |
| --------------------------------- | --------------------------------------------------------------- | --------------------------------------- |
| `text`                            | 静态文案，存在时直接展示，不再按 `method` 聚合                  | `SummaryContent`                        |
| `method`                          | 聚合方式，默认 `sum`                                            | `SummaryMethod`                         |
| `value`                           | 自定义计算，返回值再经 `precision` / `prefix` / `suffix` 格式化 | `(ctx: SummaryCtx) => number \| string` |
| `render`                          | 自定义渲染，优先级最高                                          | `(ctx: SummaryCtx) => SummaryContent`   |
| `precision` / `prefix` / `suffix` | 小数位数、前缀、后缀                                            | `number` / `string` / `string`          |
| `align` / `colSpan`               | 对齐方式、跨列数                                                | `AlignType` / `number`                  |

## 表格级 `summary` prop

完全声明式，支持多行、跨列合并。`summary` 为 `TableSummaryConfig | TableSummaryConfig[]`，每行 `cells` 为 `TableSummaryCellConfig`。相比列级配置，额外支持定位字段 `columnKey` / `dataIndex` / `index`（优先级依次递减，推荐 `dataIndex`）。

```vue
<ProTable
  :columns="columns"
  summary-position="bottom"
  :summary="[
    {
      cells: [
        { dataIndex: 'name', text: '本页合计' },
        { dataIndex: 'age' },
        { dataIndex: 'score' },
      ],
    },
    {
      cells: [
        { dataIndex: 'name', text: '平均年龄' },
        { dataIndex: 'age', method: 'avg', precision: 1 },
      ],
    },
  ]"
/>
```

同样支持 `colSpan`，例如把「姓名」「年龄」两列合并为合计说明：

```vue
:summary="[{ cells: [{ dataIndex: 'name', text: '合计', colSpan: 2, align: 'center' }, { dataIndex:
'score' }] }]"
```

## `#summary` 插槽

最灵活，使用 `pro-table-summary-row` / `pro-table-summary-cell` 自定义总结行结构。

## 相关 API

### 表格属性

| 名称            | 说明                                                                                                                                                                  | 类型                                         | 默认值 |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------ |
| summary         | 表格级总结栏声明式配置，数组元素恒为行对象                                                                                                                            | `TableSummaryConfig \| TableSummaryConfig[]` | -      |
| summaryPosition | 总结栏在表体内的位置：`'top'` 吸顶、`'bottom'` 吸底；不设置时常驻表体底部且不与 `sticky` 联动。是否吸附由 `sticky.summary` 控制（默认开启），`sticky: false` 时不吸附 | `'top' \| 'bottom'`                          | -      |

### 列属性（ColumnType）

| 名称    | 说明           | 类型                                  | 默认值 |
| ------- | -------------- | ------------------------------------- | ------ |
| summary | 列级总结栏配置 | `boolean \| TableColumnSummaryConfig` | -      |

### 插槽

| 名称    | 说明                                                           | 参数 |
| ------- | -------------------------------------------------------------- | ---- |
| summary | 总结栏，配合 `ProTableSummaryRow` / `ProTableSummaryCell` 使用 | -    |

示例见 `docs/examples/table/summary.vue`，完整说明见根目录 `docs/component/table-summary.md`。
