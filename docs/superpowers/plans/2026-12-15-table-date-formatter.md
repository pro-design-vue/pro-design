# ProTable dateFormatter 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 ProTable 的只读展示层新增 `dateFormatter` 能力，支持表格级、列级和全局配置三级优先级，API 与 ProComponents 对齐。

**Architecture:** 通过 `ProTable` 组件 prop 和列配置透传 `dateFormatter`，在 `BodyTextCell` 中解析生效的 formatter 后传给 `formatWithValueType`；`valueType.ts` 中的日期格式化函数根据 formatter 类型输出对应展示值。可序列化的 formatter 参与 LRU 缓存 key，函数型 formatter 跳过缓存。

**Tech Stack:** Vue 3, TypeScript, dayjs, pnpm, Node test runner

---

## 文件结构

| 文件 | 操作 | 说明 |
| --- | --- | --- |
| `packages/components/table/src/components/interface.ts` | 修改 | 新增 `ProTableDateFormatter` 类型、`tableProps` 的 `dateFormatter` prop、`ColumnType` 的 `dateFormatter` 字段 |
| `packages/components/config-provider/src/typing.ts` | 修改 | 在 `table` 全局配置中新增 `dateFormatter` 字段 |
| `packages/components/table/src/utils/valueType.ts` | 修改 | 新增 formatter 参数到 `formatDateValue` / `formatRangeValue`，扩展 `formatWithValueType` 的 context，处理缓存 key |
| `packages/components/table/src/components/Body/BodyTextCell.ts` | 修改 | 从 `useProConfigInject` 取全局配置，解析生效 `dateFormatter`，调用 `formatWithValueType` 时传入 |
| `packages/components/table/__tests__/value-type.test.ts` | 修改 | 新增 `dateFormatter` 相关单元测试 |
| `docs/component/table.md` | 修改 | 新增 `dateFormatter` 文档章节 |
| `docs/examples/table/` | 修改/新增 | 新增或补充 `dateFormatter` 示例 |
| `.codebuddy/skills/pro-design-components/docs/table.md` | 修改 | 同步 skill 文档 |
| `.codebuddy/skills/pro-design-components/demo/table.md` | 修改 | 同步 skill 示例 |
| `.agents/skills/pro-design-components/docs/table.md` | 修改 | 同步 agent skill 文档 |
| `.agents/skills/pro-design-components/demo/table.md` | 修改 | 同步 agent skill 示例 |

---

## Task 1: 类型与 API 声明

**Files:**
- Modify: `packages/components/table/src/components/interface.ts`
- Modify: `packages/components/config-provider/src/typing.ts`

- [ ] **Step 1: 在 `interface.ts` 中定义 `ProTableDateFormatter` 类型并加入 `tableProps`**

```ts
export type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((
      value: dayjs.Dayjs,
      valueType: string,
      record?: any,
      column?: any,
    ) => string | number)
```

在 `tableProps` 中新增（注意默认值为 `undefined`，以便支持全局配置 fallback）：

```ts
export const tableProps = <T = DefaultRecordType>() => ({
  // ...existing props
  dateFormatter: {
    type: [String, Boolean, Function] as PropType<ProTableDateFormatter>,
    default: undefined,
  },
})
```

- [ ] **Step 2: 在 `ColumnType` 中新增 `dateFormatter` 字段**

```ts
export interface ColumnType<RecordType = DefaultRecordType>
  extends
    ColumnSharedType,
    Omit<...> {
  // ...existing fields
  dateFormatter?: ProTableDateFormatter
  // ...
}
```

- [ ] **Step 3: 在 config provider 的 `table` 配置中新增 `dateFormatter`**

In `packages/components/config-provider/src/typing.ts`:

```ts
  table?: {
    // ...existing fields
    dateFormatter?: ProTableDateFormatter
  }
```

注意：`ProTableDateFormatter` 类型需要从 table 包导入，确保 typing.ts 顶部 import 该类型。

- [ ] **Step 4: 验证类型无报错**

Run: `pnpm typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add packages/components/table/src/components/interface.ts packages/components/config-provider/src/typing.ts
git commit -m "feat(table): add dateFormatter type declarations"
```

---

## Task 2: 展示工具层实现

**Files:**
- Modify: `packages/components/table/src/utils/valueType.ts`
- Modify: `packages/components/table/__tests__/value-type.test.ts`

- [ ] **Step 1: 在 `valueType.ts` 中新增 `ProTableDateFormatter` 类型并导入 `getDefaultDateFormat`**

```ts
import { getDefaultDateFormat } from './editable'

export type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((
      value: dayjs.Dayjs,
      valueType: string,
      record?: any,
      column?: any,
    ) => string | number)
```

- [ ] **Step 2: 修改 `formatDateValue` / `formatRangeValue` 以接收 formatter 和上下文**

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

  const fmt = valueType === 'time' || valueType === 'timeRange' ? 'HH:mm:ss' : 'YYYY-MM-DD'
  return d.format(fmt)
}

function formatRangeValue(
  value: any,
  valueType: string,
  dateFormatter?: ProTableDateFormatter,
  record?: any,
  column?: any,
): any {
  if (!Array.isArray(value)) {
    return formatDateValue(value, valueType, dateFormatter, record, column)
  }
  return value
    .map((item) => formatDateValue(item, valueType, dateFormatter, record, column))
    .join(' ~ ')
}
```

- [ ] **Step 3: 修改 `formatWithValueTypeInternal` 的日期分支**

```ts
  const dateFormatter = context.dateFormatter
  if (normalized === 'date') return formatDateValue(value, 'date', dateFormatter, context.record, context.column)
  if (normalized === 'dateRange') return formatRangeValue(value, 'dateRange', dateFormatter, context.record, context.column)
  if (normalized === 'time') return formatDateValue(value, 'time', dateFormatter, context.record, context.column)
  if (normalized === 'timeRange') return formatRangeValue(value, 'timeRange', dateFormatter, context.record, context.column)
```

- [ ] **Step 4: 扩展 `formatWithValueType` 的 context 类型并纳入缓存 key**

类型：

```ts
export function formatWithValueType(
  value: any,
  valueType: string,
  options?: any,
  context: {
    index?: number
    valueEnum?: Record<string, any>
    dateFormatter?: ProTableDateFormatter
    record?: any
    column?: any
  } = {},
): any
```

修改 `getFormatCacheKey`：

```ts
function getFormatCacheKey(
  value: any,
  valueType: string,
  options?: any,
  context: {
    index?: number
    valueEnum?: Record<string, any>
    dateFormatter?: ProTableDateFormatter
  } = {},
): string | undefined {
  // ...existing checks
  const dateFormatter = context.dateFormatter
  if (typeof dateFormatter === 'function') return undefined

  const optionsKey = getOptionsCacheKey(options)
  if (optionsKey === undefined) return undefined
  const formatterPart = dateFormatter === undefined ? '' : `:${String(dateFormatter)}`
  const suffix = `:${valueType}:${optionsKey}${formatterPart}`
  // ...rest unchanged
}
```

注意：`dateFormatter` 必须放在 `suffix` 中，确保不同 formatter 产生不同缓存 key。

- [ ] **Step 5: 运行现有测试，确认未破坏日期格式化**

Run: `pnpm test:unit -- packages/components/table/__tests__/value-type.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add packages/components/table/src/utils/valueType.ts
if [ -f packages/components/table/__tests__/value-type.test.ts ]; then git add packages/components/table/__tests__/value-type.test.ts; fi
git commit -m "feat(table): support dateFormatter in valueType"
```

---

## Task 3: 单元格渲染层透传

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts`

- [ ] **Step 1: 在 `BodyTextCell.ts` 中解析生效的 `dateFormatter`**

在 `const { table } = useProConfigInject()` 已存在的前提下，新增：

```ts
const effectiveDateFormatter =
  column!.dateFormatter ??
  tableContext.props.dateFormatter ??
  table?.value?.dateFormatter ??
  'string'
```

注意：`tableContext.props.dateFormatter` 是组件 prop（`tableProps` 中已声明）。

- [ ] **Step 2: 将 `effectiveDateFormatter` 透传给 `formatWithValueType` 调用**

当前 `BodyTextCell.ts` 中有 3 处调用 `formatWithValueType`。对非 `index` 分支的两处调用增加 context：

```ts
const display = formatWithValueType(value, valueType, rawDisplayOptions, {
  index: pageIndex - 1,
  valueEnum,
  dateFormatter: effectiveDateFormatter,
  record: item,
  column: column!.originColumn,
})
```

和

```ts
const display = formatWithValueType(value, valueType, undefined, {
  index: pageIndex - 1,
  dateFormatter: effectiveDateFormatter,
  record: item,
  column: column!.originColumn,
})
```

`index` / `indexBorder` 分支无需 dateFormatter，保持不变。

- [ ] **Step 3: 运行类型检查**

Run: `pnpm typecheck`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add packages/components/table/src/components/Body/BodyTextCell.ts
git commit -m "feat(table): wire dateFormatter into BodyTextCell"
```

---

## Task 4: 单元测试

**Files:**
- Modify: `packages/components/table/__tests__/value-type.test.ts`

- [ ] **Step 1: 新增 `dateFormatter` 单元测试**

```ts
test('formatWithValueType dateFormatter formats dates', () => {
  const date = dayjs('2026-12-08')
  assert.equal(formatWithValueType(date, 'date', undefined, { dateFormatter: 'string' }), '2026-12-08')
  assert.equal(
    formatWithValueType(date, 'date', undefined, { dateFormatter: 'number' }),
    date.valueOf(),
  )
  assert.equal(
    formatWithValueType(date, 'date', undefined, { dateFormatter: false }),
    date,
  )
  assert.equal(
    formatWithValueType(date, 'date', undefined, {
      dateFormatter: (d) => d.format('YYYY/MM/DD'),
    }),
    '2026/12/08',
  )
})

test('formatWithValueType dateFormatter receives record and column', () => {
  const record = { holiday: true }
  const column = { dataIndex: 'date' }
  assert.equal(
    formatWithValueType(dayjs('2026-12-08'), 'date', undefined, {
      dateFormatter: (d, _type, rec, col) =>
        rec?.holiday ? d.format('[节假日]YYYY-MM-DD') : d.format('YYYY-MM-DD'),
      record,
      column,
    }),
    '节假日2026-12-08',
  )
})

test('formatWithValueType dateFormatter handles ranges', () => {
  const range = [dayjs('2026-12-01'), dayjs('2026-12-08')]
  assert.equal(
    formatWithValueType(range, 'dateRange', undefined, { dateFormatter: 'number' }),
    `${range[0].valueOf()} ~ ${range[1].valueOf()}`,
  )
  assert.equal(
    formatWithValueType(range, 'dateRange', undefined, {
      dateFormatter: (d) => d.format('MM-DD'),
    }),
    '12-01 ~ 12-08',
  )
})

test('formatWithValueType dateFormatter is skipped when valueType is not date/time', () => {
  assert.equal(formatWithValueType(0.25, 'percent', undefined, { dateFormatter: 'number' }), '25%')
})
```

- [ ] **Step 2: 运行新增测试，确认失败/通过**

Run: `pnpm test:unit -- packages/components/table/__tests__/value-type.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add packages/components/table/__tests__/value-type.test.ts
git commit -m "test(table): add dateFormatter unit tests"
```

---

## Task 5: 文档与示例

**Files:**
- Modify: `docs/component/table.md`
- Create or modify: `docs/examples/table/date-formatter.vue`（或同类示例文件）
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 在 `docs/component/table.md` 新增 `dateFormatter` 章节**

内容需覆盖：
- 支持的层级：表格级、列级、全局配置
- 类型：`'string' | 'number' | false | function`
- 优先级
- 仅作用于 `date / dateRange / time / timeRange`
- 函数签名 `(value: dayjs.Dayjs, valueType: string, record?, column?) => string | number`
- 使用示例

- [ ] **Step 2: 新增或补充示例文件**

示例需展示：
- 表格级 `dateFormatter="number"`
- 列级自定义函数（使用 `record`）
- 全局配置 + 列级覆盖

- [ ] **Step 3: 同步 skill 文档与示例**

将 `docs/component/table.md` 和示例同步更新到：
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 4: 验证文档构建**

Run: `pnpm docs:build`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add docs/component/table.md docs/examples/table/
git add .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md
.git add .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(table): add dateFormatter docs and examples"
```

---

## Task 6: 回归与校验

- [ ] **Step 1: 运行完整单元测试**

Run: `pnpm test:unit`
Expected: PASS

- [ ] **Step 2: 运行类型检查**

Run: `pnpm typecheck`
Expected: PASS

- [ ] **Step 3: 运行 lint**

Run: `pnpm lint`
Expected: PASS

- [ ] **Step 4: 构建产物**

Run: `pnpm build`
Expected: PASS

- [ ] **Step 5: Commit（如 lint/build 有自动修复则提交）**

```bash
git commit -am "chore(table): verify dateFormatter build and lint" || echo "no changes"
```

---

## Self-Review

1. **Spec coverage:** 所有 spec 要求均有对应任务：类型 API、三级优先级、只读展示层、缓存、测试、文档。
2. **Placeholder scan:** 无 TBD/TODO；每个步骤均含代码或命令。
3. **Type consistency:** 所有地方使用 `ProTableDateFormatter` 类型；`formatWithValueType` context 中 `dateFormatter`、`record`、`column` 命名一致；`tableProps` 中默认值为 `undefined`，确保全局配置 fallback 生效。
