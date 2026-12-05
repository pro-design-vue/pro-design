# Editable Value Handling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复 ProTable editable 的 4 类问题：日期字符串化、customRender 默认展示、非填充组件点击失活、singleActive 下 keepEdit 常驻。

**Architecture:** 在 `utils/editable.ts` 集中实现日期双向转换、展示值格式化、change 值提取等纯函数；`BodyEditCell`、`BodyTextCell`、`useEditable`、`BodyCell` 做最小调用。保持 singleActive 核心语义不变，keepEdit 作为明确例外。

**Tech Stack:** Vue 3 + TypeScript + ant-design-vue + dayjs（antd 传递依赖，根目录 devDep catalog）+ node:test + jsdom。

---

## File Structure

- `packages/components/table/src/utils/editable.ts` — 新增日期分类/格式、双向转换、展示格式化、change 值提取纯函数；扩展 `getEditorValueProps`。
- `packages/components/table/src/components/Body/BodyEditCell.tsx` — 编辑态调用日期转换、值提取；persistent 与非填充组件不失活判断。
- `packages/components/table/src/components/Body/BodyTextCell.ts` — 普通渲染新增默认展示（数组/boolean/dayjs）。
- `packages/components/table/src/components/Body/BodyCell.vue` — singleActive 下 keepEdit 常驻判断。
- `packages/components/table/src/hooks/useEditable.ts` — startEdit 清理与 exitCellEdit 跳过 persistent。
- `packages/components/table/__tests__/editable-value.test.ts` — 新增纯函数单测。
- `docs/examples/form/editable-components.vue` — 日期字段改字符串。
- `docs/examples/table/editable-single-active.vue` — 日期字段改字符串，补 keepEdit 示例列。
- `docs/component/table.md` + 两处 skill 文档 — 同步说明。

---

### Task 1: 日期转换纯函数

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`
- Test: `packages/components/table/__tests__/editable-value.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'

import {
  fromEditorDateValue,
  getDateValueKind,
  getDefaultDateFormat,
  toEditorDateValue,
} from '../src/utils/editable'

test('getDateValueKind classifies date/time/range components', () => {
  assert.equal(getDateValueKind({ name: 'ADatePicker' }), 'date')
  assert.equal(getDateValueKind({ name: 'TimePicker' }), 'time')
  assert.equal(getDateValueKind({ name: 'ARangePicker' }), 'range-date')
  assert.equal(getDateValueKind({ name: 'TimeRangePicker' }), 'range-time')
  assert.equal(getDateValueKind({ name: 'ASelect' }), undefined)
})

test('getDefaultDateFormat per kind', () => {
  assert.equal(getDefaultDateFormat('date'), 'YYYY-MM-DD')
  assert.equal(getDefaultDateFormat('time'), 'HH:mm:ss')
  assert.equal(getDefaultDateFormat('range-date'), 'YYYY-MM-DD')
  assert.equal(getDefaultDateFormat('range-time'), 'HH:mm:ss')
})

test('toEditorDateValue parses string to dayjs and keeps dayjs', () => {
  const parsed = toEditorDateValue('2026-12-05', 'date')
  assert.equal(dayjs.isDayjs(parsed), true)
  assert.equal(parsed.format('YYYY-MM-DD'), '2026-12-05')

  const existing = dayjs('2026-12-05')
  assert.equal(toEditorDateValue(existing, 'date'), existing)
})

test('toEditorDateValue handles range arrays', () => {
  const parsed = toEditorDateValue(['2026-12-01', '2026-12-05'], 'range-date')
  assert.equal(parsed.length, 2)
  assert.equal(dayjs.isDayjs(parsed[0]), true)
  assert.equal(parsed[1].format('YYYY-MM-DD'), '2026-12-05')
})

test('fromEditorDateValue formats dayjs back to string with format override', () => {
  assert.equal(fromEditorDateValue(dayjs('2026-12-05'), 'date'), '2026-12-05')
  assert.equal(
    fromEditorDateValue(dayjs('2026-12-05 10:30:00'), 'date', 'YYYY/MM/DD HH:mm'),
    '2026/12/05 10:30',
  )
  assert.equal(
    fromEditorDateValue([dayjs('2026-12-01'), dayjs('2026-12-05')], 'range-date'),
    ['2026-12-01', '2026-12-05'],
  )
  assert.equal(fromEditorDateValue('', 'date'), '')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && pnpm test:unit 2>&1 | grep -E "editable-value|fail"`
Expected: 失败，提示 `getDateValueKind` 等未导出。

- [ ] **Step 3: 实现纯函数**

在 `packages/components/table/src/utils/editable.ts` 顶部 import 区加入：
```ts
import dayjs from 'dayjs'
```

在 `getComponentName` 之后加入：
```ts
export type DateValueKind = 'date' | 'time' | 'range-date' | 'range-time'

const DATE_COMPONENT_KINDS: Record<string, DateValueKind> = {
  ADatePicker: 'date',
  DatePicker: 'date',
  datePicker: 'date',
  ATimePicker: 'time',
  TimePicker: 'time',
  timePicker: 'time',
  ARangePicker: 'range-date',
  RangePicker: 'range-date',
  rangePicker: 'range-date',
  ATimeRangePicker: 'range-time',
  TimeRangePicker: 'range-time',
  timeRangePicker: 'range-time',
}

export function getDateValueKind(component?: any): DateValueKind | undefined {
  const name = getComponentName(component)
  return name ? DATE_COMPONENT_KINDS[name] : undefined
}

export function getDefaultDateFormat(kind: DateValueKind): string {
  return kind === 'time' || kind === 'range-time' ? 'HH:mm:ss' : 'YYYY-MM-DD'
}

export function toEditorDateValue(value: any, kind: DateValueKind, format?: string): any {
  const fmt = format ?? getDefaultDateFormat(kind)
  const parse = (item: any) => (typeof item === 'string' && item ? dayjs(item, fmt) : item)
  if (kind === 'range-date' || kind === 'range-time') {
    return Array.isArray(value) ? value.map(parse) : value
  }
  return parse(value)
}

export function fromEditorDateValue(value: any, kind: DateValueKind, format?: string): any {
  const fmt = format ?? getDefaultDateFormat(kind)
  const formatOne = (item: any) => (dayjs.isDayjs(item) ? item.format(fmt) : item)
  if (kind === 'range-date' || kind === 'range-time') {
    return Array.isArray(value) ? value.map(formatOne) : value
  }
  return formatOne(value)
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && pnpm test:unit 2>&1 | grep -E "# tests|# pass|# fail"`
Expected: 全部通过。

- [ ] **Step 5: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable-value.test.ts
git commit -m "feat(table): add date value conversion helpers"
```

---

### Task 2: 编辑态日期双向转换

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts:328`（`getEditorValueProps`）
- Modify: `packages/components/table/__tests__/editor-value-props.test.ts`
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:124-132,250-256`

- [ ] **Step 1: 写失败测试**

在 `editor-value-props.test.ts` 追加：
```ts
test('getEditorValueProps parses date strings for editor and formats back on change', () => {
  let written: any
  const props = getEditorValueProps(
    { name: 'ADatePicker' },
    '2026-12-05',
    (value) => { written = value },
  )
  assert.equal(dayjs.isDayjs(props.value), true)
  assert.equal(props.value.format('YYYY-MM-DD'), '2026-12-05')
  props['onUpdate:value'](dayjs('2026-12-06'))
  assert.equal(written, '2026-12-06')
})

test('getEditorValueProps respects format override', () => {
  let written: any
  const props = getEditorValueProps(
    { name: 'ADatePicker' },
    '2026/12/05',
    (value) => { written = value },
    'YYYY/MM/DD',
  )
  assert.equal(props.value.format('YYYY/MM/DD'), '2026/12/05')
  props['onUpdate:value'](dayjs('2026/12/06'))
  assert.equal(written, '2026/12/06')
})
```

文件顶部补 `import dayjs from 'dayjs'`。

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test:unit 2>&1 | grep -E "editor-value-props|fail"`
Expected: 失败，因为 `getEditorValueProps` 还没有第 4 个参数且不转换日期。

- [ ] **Step 3: 扩展 getEditorValueProps**

把 `getEditorValueProps` 改为：
```ts
export function getEditorValueProps(
  component: any,
  value: any,
  onChange: (value: any) => void,
  format?: string,
) {
  const name = getComponentName(component)
  if (name && ['ASwitch', 'Switch', 'switch', 'ACheckbox', 'Checkbox', 'checkbox'].includes(name)) {
    return {
      checked: value,
      'onUpdate:checked': onChange,
    }
  }
  const normalizedValue =
    value === '' && name && SELECT_PLACEHOLDER_COMPONENTS.includes(name) ? undefined : value
  const kind = getDateValueKind(component)
  if (kind) {
    return {
      value: toEditorDateValue(normalizedValue, kind, format),
      'onUpdate:value': (next: any) => onChange(fromEditorDateValue(next, kind, format)),
    }
  }
  return {
    value: normalizedValue,
    'onUpdate:value': onChange,
  }
}
```

- [ ] **Step 4: BodyEditCell 传入 format**

在 `BodyEditCell.tsx` 的 `componentProps` computed 中，把 `withDefaultEditProps` 调用改为也提取 format：
```ts
const editFormat = editProps.value?.format
```
在 render 的 `<Component>` 调用中（约 361 行），把 `getEditorValueProps` 调用改为：
```tsx
{...getEditorValueProps(
  Component,
  editValue.value,
  (value: any) => {
    editValue.value = value
    updateEditRow()
  },
  editFormat,
)}
```

注意：`componentProps` 里已 `delete tmpProps.value` / `onChange` / `options`，但 `format` 会保留并透传给 antd 组件（antd 的 format 属性正是期望的），无需删除。

- [ ] **Step 5: 运行 lint/typecheck/单测**

Run: `pnpm lint && pnpm typecheck && pnpm test:unit 2>&1 | grep -E "# tests|# pass|# fail"`
Expected: 全部通过。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/src/components/Body/BodyEditCell.tsx packages/components/table/__tests__/editor-value-props.test.ts
git commit -m "feat(table): convert date values to strings at editor boundary"
```

---

### Task 3: 普通渲染默认展示（数组/boolean/dayjs）

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`（新增 `formatDisplayValue`）
- Modify: `packages/components/table/__tests__/editable-value.test.ts`
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts:158-198`

- [ ] **Step 1: 写失败测试**

追加到 `editable-value.test.ts`：
```ts
import { formatDisplayValue } from '../src/utils/editable'

test('formatDisplayValue renders arrays via valueEnum then join', () => {
  assert.equal(formatDisplayValue(['a', 'b'], { a: { text: '甲' } }), '甲、b')
  assert.equal(formatDisplayValue([1, 2], { '1': { text: '一' } }), '一、2')
})

test('formatDisplayValue renders boolean as 是/否', () => {
  assert.equal(formatDisplayValue(true), '是')
  assert.equal(formatDisplayValue(false), '否')
})

test('formatDisplayValue renders dayjs as string', () => {
  assert.equal(formatDisplayValue(dayjs('2026-12-05')), '2026-12-05')
  assert.equal(formatDisplayValue(dayjs('2026-12-05 10:30:00'), undefined, 'HH:mm:ss'), '10:30:00')
})

test('formatDisplayValue passes through primitives', () => {
  assert.equal(formatDisplayValue('abc'), 'abc')
  assert.equal(formatDisplayValue(123), 123)
  assert.equal(formatDisplayValue(null), null)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test:unit 2>&1 | grep -E "formatDisplayValue|fail"`
Expected: 失败，`formatDisplayValue` 未导出。

- [ ] **Step 3: 实现 formatDisplayValue**

在 `editable.ts` 的 `fromEditorDateValue` 之后加入：
```ts
export function formatDisplayValue(
  value: any,
  valueEnum?: Record<string, any>,
  format?: string,
): any {
  if (value === null || value === undefined) return value
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        const option = valueEnum?.[item] ?? valueEnum?.[String(item)]
        return option?.text ?? String(item)
      })
      .join('、')
  }
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (dayjs.isDayjs(value)) return value.format(format ?? 'YYYY-MM-DD')
  return value
}
```

- [ ] **Step 4: BodyTextCell 使用默认展示**

在 `BodyTextCell.ts` 的 `cellValue` 计算中（约 189-191 行），把：
```ts
cellValue = value === null || value === undefined || value === '' ? emptyText : value
```
改为两处（valueEnum 分支的 else 与最终 else）：
```ts
const display = formatDisplayValue(value)
cellValue = display === null || display === undefined || display === '' ? emptyText : display
```

文件顶部 import 区加入：
```ts
import { formatDisplayValue } from '../../utils/editable'
```

- [ ] **Step 5: 验证 customRender 优先级未被破坏**

Run: `pnpm test:unit 2>&1 | grep -E "# tests|# pass|# fail"` 并在浏览器检查示例：带 `customRender` 的列仍显示自定义内容（BodyTextCell 中 `cellRender.children` 判断在默认展示之前，代码顺序不变）。

Expected: 全部通过；customRender 列显示正常。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/src/components/Body/BodyTextCell.ts packages/components/table/__tests__/editable-value.test.ts
git commit -m "feat(table): default display for array/boolean/date cell values"
```

---

### Task 4: 非填充组件点击不失活 + 修正 change 值

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`（新增 `INTERACTIVE_NON_FILL_COMPONENTS`、`extractChangeValue`）
- Modify: `packages/components/table/__tests__/editable-value.test.ts`
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:224,293-304`

- [ ] **Step 1: 写失败测试**

追加：
```ts
import { extractChangeValue, shouldSkipFocusOutExit } from '../src/utils/editable'

test('shouldSkipFocusOutExit for interactive non-fill components', () => {
  assert.equal(shouldSkipFocusOutExit({ name: 'ASwitch' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'Checkbox' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'RadioGroup' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'ARate' }), true)
  assert.equal(shouldSkipFocusOutExit({ name: 'AInput' }), false)
})

test('extractChangeValue unwraps checkbox/radio events', () => {
  assert.equal(extractChangeValue({ name: 'Checkbox' }, { target: { checked: true } }), true)
  assert.equal(extractChangeValue({ name: 'RadioGroup' }, { target: { value: 'b' } }), 'b')
  assert.equal(extractChangeValue({ name: 'ASwitch' }, true), true)
  assert.equal(extractChangeValue({ name: 'AInput' }, 'text'), 'text')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test:unit 2>&1 | grep -E "shouldSkipFocusOutExit|extractChangeValue|fail"`
Expected: 失败，函数未导出。

- [ ] **Step 3: 实现纯函数**

在 `editable.ts` 中加入：
```ts
const INTERACTIVE_NON_FILL_COMPONENTS = [
  'ASwitch', 'Switch', 'switch',
  'ACheckbox', 'Checkbox', 'checkbox',
  'ACheckboxGroup', 'CheckboxGroup', 'checkboxGroup',
  'ARadioGroup', 'RadioGroup', 'radioGroup',
  'ARate', 'Rate', 'rate',
]

export function shouldSkipFocusOutExit(component?: any): boolean {
  const name = getComponentName(component)
  return !!name && INTERACTIVE_NON_FILL_COMPONENTS.includes(name)
}

export function extractChangeValue(component: any, value: any): any {
  const name = getComponentName(component)
  if (!name) return value
  if (['ACheckbox', 'Checkbox', 'checkbox'].includes(name)) {
    return value?.target?.checked ?? value
  }
  if (['ARadioGroup', 'RadioGroup', 'radioGroup'].includes(name)) {
    return value?.target?.value ?? value
  }
  if (['ASwitch', 'Switch', 'switch'].includes(name) && typeof value === 'object') {
    return value?.target?.checked ?? value
  }
  return value
}
```

- [ ] **Step 4: BodyEditCell 应用**

在 import 区加入：
```ts
extractChangeValue,
shouldSkipFocusOutExit,
```

在 `onEditChange`（约 224 行）开头，`val` 进入用户回调前先提取：
```ts
const resolvedVal = extractChangeValue(component.value, val)
```
并把 `editProps.value?.onChange?.(val, ...args, cellParams.value)` 改为：
```ts
editProps.value?.onChange?.(resolvedVal, ...args, cellParams.value)
```

在 `handleFocusOut`（约 293 行）开头加入：
```ts
if (shouldSkipFocusOutExit(component.value)) return
```
放在 `if (!editableCtx.singleActive.value) return` 之后。

- [ ] **Step 5: 验证**

Run: `pnpm lint && pnpm typecheck && pnpm test:unit 2>&1 | grep -E "# tests|# pass|# fail"`
Expected: 全部通过。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/src/components/Body/BodyEditCell.tsx packages/components/table/__tests__/editable-value.test.ts
git commit -m "fix(table): keep non-fill editors active and normalize change values"
```

---

### Task 5: singleActive 下 keepEdit 常驻

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyCell.vue:75-83`
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:137-139,293-304`
- Modify: `packages/components/table/src/hooks/useEditable.ts:154-161,359-379`
- Modify: `packages/components/table/__tests__/editable-value.test.ts`

- [ ] **Step 1: 写失败测试**

追加：
```ts
import { collectOtherEditingCells } from '../src/utils/editable'

test('collectOtherEditingCells excludes persistent cells when requested', () => {
  const cells = {
    '1_name': { rowKey: 1, columnKey: 'name', persistent: false },
    '1_locked': { rowKey: 1, columnKey: 'locked', persistent: true },
    '2_name': { rowKey: 2, columnKey: 'name', persistent: false },
  }
  const others = collectOtherEditingCells(cells, '1_name', { excludePersistent: true })
  assert.equal(others.length, 1)
  assert.equal(others[0].columnKey, 'name')
  assert.equal(others[0].rowKey, 2)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test:unit 2>&1 | grep -E "exclude persistent|fail"`
Expected: 失败，第三参数未支持。

- [ ] **Step 3: 扩展 collectOtherEditingCells**

把 `editable.ts` 中该函数改为：
```ts
export function collectOtherEditingCells<T extends { persistent?: boolean }>(
  editingCells: Record<string, T>,
  activeCellKey: string,
  options?: { excludePersistent?: boolean },
): T[] {
  return Object.entries(editingCells)
    .filter(([key, cell]) => {
      if (key === activeCellKey) return false
      if (options?.excludePersistent && cell.persistent) return false
      return true
    })
    .map(([, cell]) => cell)
}
```

- [ ] **Step 4: BodyCell.vue 的 isEditing**

把 `isEditing` computed 改为：
```ts
const isEditing = computed(() => {
  if (!editable.value) return false
  if (isRowEdit.value) return editableCtx.editKeys.value.includes(props.rowKey!)
  if (editableCtx.singleActive.value) {
    if (config.value?.keepEdit) return true
    return editableCtx.isEditing(props.rowKey!, props.column.columnKey)
  }
  if (config.value?.keepEdit || defaultEdit.value) return true
  return editableCtx.isEditing(props.rowKey!, props.column.columnKey)
})
```

- [ ] **Step 5: BodyEditCell persistent 调整**

把 `persistent` computed 改为（singleActive 下 defaultEdit 不常驻）：
```ts
const persistent = computed(
  () =>
    !!config.value?.keepEdit ||
    (!editableCtx.singleActive.value && getColumnDefaultEdit(config.value, cellParams.value)),
)
```

在 `handleFocusOut` 开头加入（在 shouldSkipFocusOutExit 之后）：
```ts
if (persistent.value) return
```

- [ ] **Step 6: useEditable 清理与退出跳过 persistent**

`startEdit` 中（约 368 行）把：
```ts
collectOtherEditingCells(editingCells.value, cellKey).forEach((cell) => {
```
改为：
```ts
collectOtherEditingCells(editingCells.value, cellKey, { excludePersistent: true }).forEach((cell) => {
```

`exitCellEdit`（约 154 行）改为：
```ts
const exitCellEdit = (rowKey: Key, columnKey: Key) => {
  const cellKey = getCellKey(rowKey, columnKey)
  if (editingCells.value[cellKey]?.persistent) return
  closeEditor(cellKey)
  if (editingCells.value[cellKey]) {
    delete editingCells.value[cellKey]
    triggerRef(editingCells)
  }
}
```

- [ ] **Step 7: 验证**

Run: `pnpm lint && pnpm typecheck && pnpm test:unit 2>&1 | grep -E "# tests|# pass|# fail"`
Expected: 全部通过。

- [ ] **Step 8: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/src/components/Body/BodyCell.vue packages/components/table/src/components/Body/BodyEditCell.tsx packages/components/table/src/hooks/useEditable.ts packages/components/table/__tests__/editable-value.test.ts
git commit -m "feat(table): honor keepEdit under singleActive mode"
```

---

### Task 6: 示例与文档同步 + 全量回归

**Files:**
- Modify: `docs/examples/form/editable-components.vue`
- Modify: `docs/examples/table/editable-single-active.vue`
- Modify: `docs/component/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`

- [ ] **Step 1: 示例日期字段改字符串**

`form/editable-components.vue`：
- 删除 `import dayjs from 'dayjs'` 与 `type Dayjs = ReturnType<typeof dayjs>`。
- `RecordItem` 中 `date: string; dateRange: string[]; time: string; timeRange: string[]`。
- `createInitialData()` 中改为：
```ts
date: '2026-01-01',
dateRange: ['2026-01-01', '2026-01-02'],
time: '10:00:00',
timeRange: ['09:00:00', '18:00:00'],
```

`table/editable-single-active.vue`：
- 删除 `import dayjs from 'dayjs'`。
- `birthday` 字段改为 `index % 4 === 0 ? '' : \`199${index % 10}-01-01\``。
- 增加一列 `locked`（标题「常驻编辑(keepEdit)」）用 `component: Input, keepEdit: true`，并在提示文案中说明它常驻。

- [ ] **Step 2: 文档同步**

在 `docs/component/table.md` 的「编辑组件」段落中补充：
- 日期类组件数据层使用字符串，编辑时内部转换为 dayjs，提交后转回字符串；默认格式 DatePicker/RangePicker `YYYY-MM-DD`、TimePicker/TimeRangePicker `HH:mm:ss`，可通过 `editable.props.format` 覆盖。
- 普通渲染内置展示：数组用 valueEnum 映射后以 `、` 连接、boolean 显示「是/否」、dayjs 显示字符串；`customRender` 仍优先且不影响编辑态。
- Switch/Checkbox/CheckboxGroup/RadioGroup/Rate 点击后保持编辑态，只在切换其他单元格时退出；`onChange` 回调收到实际值。
- `singleActive` 下 `keepEdit: true` 的列常驻编辑，不参与单激活清理与失焦退出（会与激活单元格并存）；`defaultEdit` 仍被忽略。

同步这两段到 `.agents/skills/pro-design-components/docs/table.md` 与 `.codebuddy/skills/pro-design-components/docs/table.md` 的对应位置。

- [ ] **Step 3: 浏览器端到端验证**

启动文档服务 `pnpm docs:dev -- --port 2001`（若未启动），用 playwright-cli 验证：
1. 日期单元格普通渲染显示字符串；点击编辑显示格式化日期；修改后提交数据为字符串。
2. 选项列（valueEnum）普通渲染显示文本，编辑下拉显示相同文本。
3. Switch/Checkbox/RadioGroup 点击后 `.pro-table-cell-editing` 仍为该单元格；点击其他单元格才退出。
4. `keepEdit` 列始终编辑；点击其他单元格后它仍在；`validateAll` 覆盖它。
5. console 无组件相关 error。

- [ ] **Step 4: 全量回归**

Run:
```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm test:unit && pnpm lint && pnpm typecheck && pnpm docs:build
```
Expected: 全部通过（单测数量应为 115 + Task1/3/4/5 新增数）。

- [ ] **Step 5: 提交**

```bash
git add docs/examples/form/editable-components.vue docs/examples/table/editable-single-active.vue docs/component/table.md .agents/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/docs/table.md
git commit -m "docs(table): sync editable value handling examples and docs"
```
