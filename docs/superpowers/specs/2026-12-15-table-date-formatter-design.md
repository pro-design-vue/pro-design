# ProTable dateFormatter 设计

日期：2026-12-15

## 背景

目前 ProTable 的 `valueType` 日期展示默认写死为：

- `date` / `dateRange` → `YYYY-MM-DD`
- `time` / `timeRange` → `HH:mm:ss`

用户希望引入类似 ProComponents 的 `dateFormatter` 能力，在**只读展示层**统一控制日期格式，且保持 API 与 ProComponents 对齐。

## 目标与非目标

**目标**

- 新增 `dateFormatter` 属性，支持表格级、列级、全局配置三级优先级。
- 仅影响 `valueType` 为 `date / dateRange / time / timeRange` 的只读单元格展示。
- API 与 ProComponents 对齐：`dateFormatter` 取值为 `'string' | 'number' | false | function`；其中 `'string'` 表示使用默认字符串格式，`'number'` 表示时间戳，自定义格式需通过函数实现。
- 函数签名在不影响性能和逻辑的前提下增加 `record / column` 上下文。
- 同步更新官方文档、`.codebuddy/skills/pro-design-components` 和 `.agents/skills/pro-design-components` 中的文档与示例。

**非目标**

- 不修改搜索表单中日期的提交格式。
- 不修改可编辑单元格的日期编辑器行为。
- 不影响 `copy`、`tooltipTitle`、`customRender`、`renderText` 的既有逻辑与优先级。
- 不改变日期以外的 `valueType` 展示。

## 决策摘要

| 主题 | 决策 |
| --- | --- |
| 作用范围 | 只读展示层（`valueType` 日期类型） |
| API | 对齐 ProComponents：`'string' | 'number' | false | ((value: dayjs.Dayjs, valueType: string, record?: any, column?: ProTableColumnType) => string \| number)` |
| 层级 | 列级 > 表格级 > 全局配置 > 默认值 `'string'` |
| 默认值 | `'string'`，保持现有展示格式 |
| 缓存 | 字符串/数字/布尔值参与缓存 key；函数不参与缓存 |

## API

```ts
export type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | (
      value: dayjs.Dayjs,
      valueType: string,
      record?: any,
      column?: ProTableColumnType,
    ) => string | number
```

| 位置 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `ProTable.dateFormatter` | `ProTableDateFormatter` | `'string'` | 表格级，对所有日期列生效 |
| `column.dateFormatter` | `ProTableDateFormatter` | - | 列级，优先级最高 |
| `ProConfigProvider.table.dateFormatter` | `ProTableDateFormatter` | - | 全局默认值，优先级最低 |

## 使用示例

```vue
<script setup lang="ts">
const columns = [
  { title: '创建时间', dataIndex: 'createdAt', valueType: 'date' },
  {
    title: '更新时间',
    dataIndex: 'updatedAt',
    valueType: 'date',
    dateFormatter: (value) => value.format('YYYY-MM-DD HH:mm:ss'),
  },
  {
    title: '日志时间',
    dataIndex: 'logAt',
    valueType: 'date',
    dateFormatter: (value, valueType, record) => {
      return record?.isHoliday ? value.format('[节假日]YYYY-MM-DD') : value.format('YYYY-MM-DD')
    },
  },
]
</script>

<template>
  <ProTable :columns="columns" date-formatter="number" />
</template>
```

## 行为定义

针对 `date / dateRange / time / timeRange` 的展示：

| `dateFormatter` | 展示结果 |
| --- | --- |
| `'string'` | 使用默认字符串格式：`date/dateRange` → `YYYY-MM-DD`，`time/timeRange` → `HH:mm:ss` |
| `'number'` | 输出时间戳：`dayjs(value).valueOf()` |
| `false` | 不转换，原样返回原始值 |
| `function` | 对每个有效日期调用 `fn(dayjsValue, valueType, record, column)`，返回自定义字符串/数字 |

对于 `dateRange / timeRange`，函数会逐元素应用，最终用 ` ~ ` 拼接。`'string'` / `'number'` / `false` 同样会对每个元素生效。

## 架构与实现

### 1. 类型层

- 在 `packages/components/table/src/components/interface.ts`：
  - `tableProps` 中新增 `dateFormatter: ProTableDateFormatter`。
  - 列类型 `ProTableColumnType` 中新增 `dateFormatter?: ProTableDateFormatter`。
- 在 `packages/components/config-provider/src/typing.ts` 的 `table` 全局配置中新增 `dateFormatter?: ProTableDateFormatter`。

### 2. 展示工具层

修改 `packages/components/table/src/utils/valueType.ts`：

```ts
function formatDateValue(
  value: any,
  valueType: string,
  dateFormatter?: ProTableDateFormatter,
  record?: any,
  column?: any,
): any {
  const d = toDayjs(value)
  if (!d) return value

  if (dateFormatter === false) return value
  if (dateFormatter === 'number') return d.valueOf()
  if (typeof dateFormatter === 'function') {
    return dateFormatter(d, valueType, record, column)
  }

  // 'string' or default
  return d.format(defaultFormat(valueType))
}

function formatRangeValue(
  value: any,
  valueType: string,
  dateFormatter?: ProTableDateFormatter,
  record?: any,
  column?: any,
): any {
  if (!Array.isArray(value)) return formatDateValue(value, valueType, dateFormatter, record, column)
  return value
    .map((item) => formatDateValue(item, valueType, dateFormatter, record, column))
    .join(' ~ ')
}
```

> 注：当 `dateFormatter` 为函数时，`formatWithValueType` 会传入 `record` 和 `column`。

### 3. 单元格渲染层

在 `packages/components/table/src/components/Body/BodyTextCell.ts` 中：

1. 通过 `useProConfigInject` 获取全局 `table.dateFormatter`。
2. 解析生效的 `dateFormatter`：

```ts
const effectiveDateFormatter =
  column.dateFormatter ?? props.dateFormatter ?? table?.dateFormatter ?? 'string'
```

3. 调用 `formatWithValueType` 时传入 `dateFormatter`、`record`、`column`：

```ts
const display = formatWithValueType(value, valueType, rawDisplayOptions, {
  index: pageIndex - 1,
  valueEnum,
  dateFormatter: effectiveDateFormatter,
  record: item,
  column: column!.originColumn,
})
```

### 4. 缓存

`formatWithValueType` 的 LRU 缓存目前以 `value + valueType + options` 为 key。

- 当 `dateFormatter` 为字符串、数字或布尔时，将其序列化后纳入缓存 key。
- 当 `dateFormatter` 为函数时，不缓存该次结果，避免副作用导致缓存污染。

### 5. 优先级

```
column.dateFormatter
  > ProTable.dateFormatter
  > ProConfigProvider.table.dateFormatter
  > 'string'
```

## 边界情况

- **无效日期**：`toDayjs` 返回 `undefined`，直接返回原始值。
- **`dateFormatter=false` 且原始值为 `dayjs` 对象**：直接展示可能渲染为 `[object Object]`，文档中需提示该场景慎用。
- **`renderText` / `customRender` / `bodyCell` 插槽**：优先级高于 `valueType`，因此 `dateFormatter` 不会覆盖它们。
- **复制行为**：`copy` 仍按原始值序列化，不受 `dateFormatter` 影响。

## 测试计划

### 单元测试

- `formatDateValue`：
  - `'string'` 默认格式
  - `'number'` 输出时间戳
  - `false` 原样返回
  - 自定义函数接收 `record / column`
  - 无效日期原样返回
- `formatRangeValue`：
  - 单值与数组均正确处理
  - 自定义函数逐元素应用并拼接

### 集成测试

- 表格级 `dateFormatter='number'` 时，`valueType: 'date'` 单元格展示时间戳。
- 列级 `dateFormatter` 覆盖表格级。
- 全局配置生效且可被表格级/列级覆盖。
- `renderText` 仍优先于 `dateFormatter`。

### 回归

- `pnpm test:unit`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm docs:build`
- `pnpm build`

## 文档同步

按项目约定，实现后需同步更新：

- `docs/component/table.md`
- `docs/examples/table/` 新增或补充示例
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

## 风险与边界

- 函数型 `dateFormatter` 不参与缓存，高频大数据量场景下可能带来轻微性能损耗，可通过 `memo` 函数或退化为字符串格式优化。
- `dateFormatter=false` 用于展示层语义不够直观，需在文档中明确其只读展示含义。
- 函数签名增加了 `record / column` 参数，与 ProComponents 严格对齐有差异，但能提升展示层业务场景的灵活性，且不影响原有函数调用。
