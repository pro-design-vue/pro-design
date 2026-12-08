# 表格 valueType 基础展示能力 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 1.0 中新增列顶层 `valueType`，只驱动只读单元格展示；保持 `fieldType`、搜索表单和编辑态完全不变。

**Architecture:** 新增表格自有 `utils/valueType.ts` 负责类型解析、选项归一化和展示格式化；`BodyTextCell.ts` 读取列 `valueType` 并调用展示 formatter。没有搜索映射层，没有 API 替换或迁移。

**Tech Stack:** Vue 3、TypeScript、ant-design-vue 4.x、dayjs、Node `node:test`、pnpm。

---

## File Structure

- Create: `packages/components/table/src/utils/valueType.ts` — valueType 展示工具。
- Create: `packages/components/table/__tests__/value-type.test.ts` — 纯函数测试。
- Modify: `packages/components/table/src/components/interface.ts` — 列类型新增 `valueType`，保留 `fieldType`。
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts` — 只读展示使用 valueType。
- Modify docs/examples/skills — 新增 valueType 说明和示例，不改 fieldType 文档。

---

### Task 1: 新增 valueType 展示工具与单测

**Files:**
- Create: `packages/components/table/src/utils/valueType.ts`
- Create: `packages/components/table/__tests__/value-type.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'

import {
  formatWithValueType,
  normalizeDisplayOptions,
  normalizeValueType,
  resolveValueType,
} from '../src/utils/valueType'

test('normalizeValueType supports kebab-case and defaults to text', () => {
  assert.equal(normalizeValueType('tree-select'), 'treeSelect')
  assert.equal(normalizeValueType('date-range'), 'dateRange')
  assert.equal(normalizeValueType(undefined), 'text')
  assert.equal(normalizeValueType(() => 'date'), 'text')
})

test('resolveValueType supports static and function forms', () => {
  assert.equal(resolveValueType('date', {}), 'date')
  assert.equal(
    resolveValueType((record: any) => (record.kind === 'time' ? 'time' : 'text'), {
      kind: 'time',
    }),
    'time',
  )
})

test('normalizeDisplayOptions supports arrays and maps', () => {
  assert.deepEqual(
    normalizeDisplayOptions([
      { label: '甲', value: 'a' },
      { title: '乙', value: 'b' },
    ]),
    { a: '甲', b: '乙' },
  )
  assert.deepEqual(normalizeDisplayOptions({ a: { text: '甲' } }), { a: { text: '甲' } })
})

test('formatWithValueType formats display values', () => {
  assert.equal(formatWithValueType(dayjs('2026-12-08'), 'date'), '2026-12-08')
  assert.equal(
    formatWithValueType([dayjs('2026-12-01'), dayjs('2026-12-08')], 'dateRange'),
    '2026-12-01 ~ 2026-12-08',
  )
  assert.equal(formatWithValueType(0.25, 'percent'), '25%')
  assert.equal(formatWithValueType(true, 'switch'), '是')
  assert.equal(formatWithValueType('secret', 'password'), '••••••')
  assert.equal(formatWithValueType('a', 'select', { a: { text: '甲' } }), '甲')
  assert.equal(formatWithValueType(undefined, 'date'), undefined)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/value-type.test.ts`

Expected: FAIL，`valueType.ts` 不存在。

- [ ] **Step 3: 实现 `valueType.ts`**

```ts
import { createVNode } from 'vue'
import { Avatar, Image, Progress } from 'ant-design-vue'
import type { ProFieldType } from '@pro-design-vue/components/form'
import { kebabToCamelCase } from '@pro-design-vue/utils'
import dayjs from 'dayjs'

import { extractOptionText, formatDisplayValue, getDefaultDateFormat } from './editable'

export type ValueType =
  | `${ProFieldType}`
  | 'percent'
  | 'second'
  | 'code'
  | 'jsonCode'
  | 'index'
  | 'indexBorder'
  | 'avatar'
  | 'image'
  | 'progress'

export type ValueTypeResolver = (
  record: any,
  type: string,
) => ValueType | `${ValueType}` | undefined

export function normalizeValueType(valueType?: string | ValueTypeResolver): string {
  if (!valueType || typeof valueType === 'function') return 'text'
  return valueType.includes('-') ? kebabToCamelCase(valueType) : valueType
}

export function resolveValueType(
  valueType: ValueType | ValueTypeResolver | undefined,
  record: any,
  type = 'table',
): string {
  if (typeof valueType === 'function') {
    return normalizeValueType(valueType(record, type))
  }
  return normalizeValueType(valueType)
}

export function normalizeDisplayOptions(options: any): Record<string, any> | undefined {
  if (!options) return undefined
  if (Array.isArray(options)) {
    const result: Record<string, any> = {}
    options.forEach((option) => {
      if (option === null || option === undefined) return
      if (typeof option !== 'object') {
        result[String(option)] = String(option)
        return
      }
      const value = option.value ?? option.key
      if (value === null || value === undefined) return
      result[String(value)] = option.label ?? option.text ?? option.title ?? option
    })
    return result
  }
  return options
}

function formatDateValue(value: any, format?: string): any {
  if (!dayjs.isDayjs(value)) return value
  if (!value.isValid()) return value
  return value.format(format ?? 'YYYY-MM-DD')
}

function formatRangeValue(value: any, format?: string): any {
  if (!Array.isArray(value)) return formatDateValue(value, format)
  return value.map((item) => formatDateValue(item, format)).join(' ~ ')
}

function formatSeconds(value: any): any {
  const total = Number(value)
  if (!Number.isFinite(total)) return value
  if (total < 60) return `${total}秒`
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  if (minutes < 60) return seconds ? `${minutes}分${seconds}秒` : `${minutes}分`
  const hours = Math.floor(minutes / 60)
  const restMinutes = minutes % 60
  return restMinutes || seconds
    ? `${hours}小时${restMinutes ? `${restMinutes}分` : ''}${seconds ? `${seconds}秒` : ''}`
    : `${hours}小时`
}

export function formatWithValueType(
  value: any,
  valueType: string,
  options?: any,
  format?: string,
  context: { index?: number; valueEnum?: Record<string, any> } = {},
): any {
  if (value === null || value === undefined || value === '') return value

  const normalized = normalizeValueType(valueType)
  const valueEnum = normalizeDisplayOptions(options) ?? context.valueEnum

  if (normalized === 'date') return formatDateValue(value, format)
  if (normalized === 'dateRange') return formatRangeValue(value, format ?? 'YYYY-MM-DD')
  if (normalized === 'time') return formatDateValue(value, format ?? getDefaultDateFormat('time'))
  if (normalized === 'timeRange') return formatRangeValue(value, format ?? getDefaultDateFormat('time'))

  if (normalized === 'password') return '••••••'
  if (normalized === 'switch') return value ? '是' : '否'
  if (normalized === 'percent') {
    const number = Number(value)
    return Number.isFinite(number) ? `${Math.round(number * 10000) / 100}%` : value
  }
  if (normalized === 'second') return formatSeconds(value)
  if (normalized === 'index' || normalized === 'indexBorder') return (context.index ?? 0) + 1

  if (normalized === 'cascader' && Array.isArray(options)) {
    return extractOptionText(value, options, 'cascader') ?? value
  }
  if (
    ['select', 'checkboxGroup', 'radioGroup', 'treeSelect', 'cascader'].includes(normalized)
  ) {
    return formatDisplayValue(value, valueEnum, format)
  }

  if (normalized === 'avatar') {
    return createVNode(Avatar, { src: value, size: 22, shape: 'circle' })
  }
  if (normalized === 'image') {
    return createVNode(Image, { src: value, width: 32, height: 32, preview: { src: value } })
  }
  if (normalized === 'progress') {
    return createVNode(Progress, { percent: Number(value) || 0, size: 'small' })
  }

  return formatDisplayValue(value, valueEnum, format)
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/value-type.test.ts`

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/utils/valueType.ts packages/components/table/__tests__/value-type.test.ts
git commit -m "feat(components): add table valueType display utilities"
```

---

### Task 2: 列类型新增 valueType（保留 fieldType）

**Files:**
- Modify: `packages/components/table/src/components/interface.ts`

- [ ] **Step 1: 新增类型 import**

在 editable type import 后加入：

```ts
import type { ValueType, ValueTypeResolver } from '../utils/valueType'
```

- [ ] **Step 2: 新增列属性**

在 `search?: ProFormItemType` 后加入：

```ts
  valueType?: ValueType | ValueTypeResolver
```

不要修改 `Omit<ProFormItemType, ...>`，不要删除 `fieldType`。

- [ ] **Step 3: 类型检查**

Run: `pnpm typecheck:web`

Expected: PASS。

- [ ] **Step 4: 提交**

```bash
git add packages/components/table/src/components/interface.ts
git commit -m "feat(components): add column valueType"
```

---

### Task 3: 只读单元格按 valueType 渲染

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts`

- [ ] **Step 1: 更新 imports**

把当前 editable utils import：

```ts
import {
  EDITABLE_FIELD_COMPONENT_MAP,
  formatDisplayValue,
  getColumnEditable,
  getDateValueKind,
  getDefaultDateFormat,
  normalizeEditableFieldType,
} from '../../utils/editable'
```

替换为：

```ts
import {
  formatWithValueType,
  normalizeDisplayOptions,
  resolveValueType,
} from '../../utils/valueType'
```

- [ ] **Step 2: 替换展示配置推导**

把第 88-100 行替换为：

```ts
  const rawDisplayOptions =
    runFunction(column?.valueEnum, props.item) ??
    (isObject(column?.fieldProps) ? column.fieldProps.options : undefined)
  const valueEnum = normalizeDisplayOptions(rawDisplayOptions)
  const valueType = resolveValueType(column?.valueType, props.item)
  const displayFormat = isObject(column?.fieldProps) ? column.fieldProps.format : undefined
```

- [ ] **Step 3: 替换格式化调用**

把 valueEnum 分支里的：

```ts
          const display = formatDisplayValue(value, valueEnum, displayFormat)
```

替换为：

```ts
          const display = formatWithValueType(value, valueType, rawDisplayOptions, displayFormat, {
            index: rowIndex,
            valueEnum,
          })
```

把无 valueEnum 分支里的：

```ts
        const display = formatDisplayValue(value, undefined, displayFormat)
```

替换为：

```ts
        const display = formatWithValueType(value, valueType, undefined, displayFormat, {
          index: rowIndex,
        })
```

- [ ] **Step 4: 类型检查**

Run: `pnpm typecheck:web`

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/components/Body/BodyTextCell.ts
git commit -m "feat(components): render cells by valueType"
```

---

### Task 4: 补充文档与示例（不改 fieldType 文档）

**Files:**
- Modify: `docs/component/table.md`
- Modify: `docs/examples/table/demo.vue`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 文档新增 valueType 说明**

在 `docs/component/table.md` 的 Column API 表新增 `valueType` 行：

```md
| valueType | 列值的只读展示类型，支持字符串或 `(record, type) => valueType`；只影响展示，不影响搜索和编辑 |
```

补充说明：日期类 `valueType` 的只读展示格式来自列顶层 `fieldProps.format`，不再读取 `editable.fieldProps.format`；这是展示与编辑态解耦后的行为变化。

在展示相关章节新增一个示例：

```vue
{
  title: '创建时间',
  dataIndex: 'createdAt',
  valueType: 'date',
},
{
  title: '完成率',
  dataIndex: 'percent',
  valueType: 'percent',
},
{
  title: '状态',
  dataIndex: 'status',
  valueType: 'select',
  valueEnum: {
    open: { text: '进行中', status: 'Processing' },
    closed: { text: '已关闭', status: 'Default' },
  },
}
```

- [ ] **Step 2: 示例新增 valueType 列**

在 `docs/examples/table/demo.vue` 中新增至少两列：

```ts
{
  title: '日期',
  dataIndex: 'date',
  valueType: 'date',
},
{
  title: '百分比',
  dataIndex: 'percent',
  valueType: 'percent',
}
```

并确保该示例的数据中有对应字段。

- [ ] **Step 3: 同步两处 skill**

把上述 API 说明和示例同步到：

- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

不要改 skill 文档里的 Form `fieldType` 说明。

- [ ] **Step 4: 文档构建**

Run: `pnpm docs:build`

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add docs/component/table.md docs/examples/table/demo.vue .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(components): document valueType display"
```

---

### Task 5: 全量回归

**Files:**
- No source changes。

- [ ] **Step 1: 测试**

Run: `pnpm test:unit`

Expected: PASS。

- [ ] **Step 2: Lint**

Run: `pnpm lint`

Expected: PASS。

- [ ] **Step 3: Typecheck**

Run: `pnpm typecheck`

Expected: PASS。

- [ ] **Step 4: Docs build**

Run: `pnpm docs:build`

Expected: PASS。

- [ ] **Step 5: 验证 fieldType 未被移除**

Run:

```bash
grep -n "fieldType" packages/components/table/src/components/interface.ts
grep -n "fieldType" docs/component/table.md
```

Expected: `fieldType` 仍存在；搜索文档未被替换为 `valueType`。

- [ ] **Step 6: 提交（如有修复）**

```bash
git add -A
git commit -m "fix(components): address valueType basic regression findings"
```

---

## Self-Review Notes

- 覆盖 `2026-12-08-table-value-type-basic-design.md`：新增 valueType、只做展示、保留 fieldType、编辑态不变。
- 没有搜索映射逻辑，没有 Table.tsx 修改。
- 没有删除或迁移 `fieldType`。
- 没有 `dateFormatter` / `valueTypeMap`。
