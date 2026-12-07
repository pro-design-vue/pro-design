# 可编辑表格 fieldType 与选项组件增强 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 ProTable 编辑态新增 `fieldType` 内置组件配置、统一自定义组件契约与 `onChange` 联动能力，并落地已设计的选项组件 request / 文本写入 / 样式修复。

**Architecture:** 在 `utils/editable.ts` 集中维护字段类型映射、编辑器解析和值/文本工具；`BodyEditCell.tsx` 只消费解析结果并处理写入链路；`BodyTextCell.ts` 复用解析结果推导展示格式；文档与两处 skill 同步迁移，保证 API 与示例一致。

**Tech Stack:** Vue 3、TypeScript、ant-design-vue 4.x、Node `node:test`、pnpm、Less。

---

## File Structure

- Create: `packages/components/table/src/components/Body/EditableColor.tsx` — 表格内置颜色输入封装。
- Modify: `packages/components/table/src/utils/editable.ts` — 类型、映射、解析器、值转换、文本提取。
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx` — 编辑态渲染、写入、回调、request。
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts` — 普通展示态格式推导。
- Modify: `packages/theme-chalk/src/table/table.less` — 无边框组件 margin 与 Rate padding。
- Create: `packages/components/table/__tests__/editable-fieldtype.test.ts` — 字段类型解析单测。
- Modify: `packages/components/table/__tests__/editable.test.ts` — 补充新 context 字段。
- Modify: `packages/components/table/__tests__/editor-value-props.test.ts` — 补充强制 value 契约测试。
- Modify: `packages/components/table/__tests__/editable-value.test.ts` — 补充文本提取和 valueEnum value 测试。
- Modify: docs / examples / skills — 列于 Task 8。

---

### Task 1: 创建表格内置颜色组件

**Files:**
- Create: `packages/components/table/src/components/Body/EditableColor.tsx`

- [ ] **Step 1: 写入组件实现**

```tsx
/*
 * @Description: Lightweight color editor for ProTable editable cells
 */
import type { PropType } from 'vue'
import { defineComponent, ref } from 'vue'

export default defineComponent({
  name: 'EditableColor',
  inheritAttrs: false,
  props: {
    value: {
      type: [String, Number, Boolean, Object, Array] as PropType<any>,
      default: undefined,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    onChange: {
      type: Function as PropType<(value?: string) => void>,
      default: undefined,
    },
    'onUpdate:value': {
      type: Function as PropType<(value?: string) => void>,
      default: undefined,
    },
  },
  setup(props, { attrs, expose }) {
    const inputRef = ref<HTMLInputElement>()

    const emitValue = (value?: string) => {
      ;(props as any)['onUpdate:value']?.(value)
      props.onChange?.(value)
    }

    const handleInput = (event: Event) => {
      emitValue((event.target as HTMLInputElement).value)
    }

    expose({
      focus: () => inputRef.value?.click(),
    })

    return () => (
      <input
        {...attrs}
        ref={inputRef}
        type="color"
        value={props.value || '#000000'}
        disabled={props.disabled}
        onInput={handleInput}
        style={{
          width: '100%',
          height: '100%',
          padding: 0,
          border: 0,
          ...(attrs.style as Record<string, any>),
        }}
      />
    )
  },
})
```

- [ ] **Step 2: 类型检查**

Run: `pnpm typecheck:web`

Expected: PASS。

- [ ] **Step 3: 提交**

```bash
git add packages/components/table/src/components/Body/EditableColor.tsx
git commit -m "feat(components): add editable color field"
```

---

### Task 2: 添加 fieldType 映射与解析器

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`
- Create: `packages/components/table/__tests__/editable-fieldtype.test.ts`

- [ ] **Step 1: 写失败测试**

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  EDITABLE_FIELD_COMPONENT_MAP,
  normalizeEditableFieldType,
  resolveEditableEditor,
} from '../src/utils/editable'

const context: any = {
  value: undefined,
  record: {},
  recordIndexs: [0],
  column: {},
  updateValue: () => {},
  updateRecord: () => {},
  setFieldValue: () => {},
}

test('normalizeEditableFieldType supports camelCase and kebab-case', () => {
  assert.equal(normalizeEditableFieldType('treeSelect'), 'treeSelect')
  assert.equal(normalizeEditableFieldType('tree-select'), 'treeSelect')
  assert.equal(normalizeEditableFieldType(undefined), 'text')
})

test('normalizeEditableFieldType warns once for unsupported values', () => {
  const originalWarn = console.warn
  const messages: string[] = []
  console.warn = (message?: any) => {
    messages.push(String(message))
  }
  try {
    assert.equal(normalizeEditableFieldType('not-a-real-field'), 'text')
    assert.equal(normalizeEditableFieldType('not-a-real-field'), 'text')
  } finally {
    console.warn = originalWarn
  }
  assert.equal(messages.length, 1)
  assert.match(messages[0]!, /not-a-real-field/)
})

test('resolveEditableEditor gives component highest priority', () => {
  const Custom = { name: 'CustomEditor' }
  const result = resolveEditableEditor(
    { component: Custom, fieldType: 'select' },
    context,
    EDITABLE_FIELD_COMPONENT_MAP.text,
  )

  assert.equal(result.Component, Custom)
  assert.equal(result.isCustom, true)
  assert.equal(result.fieldType, undefined)
})

test('resolveEditableEditor maps fieldType and falls back to text', () => {
  const fallback = EDITABLE_FIELD_COMPONENT_MAP.text

  assert.equal(
    resolveEditableEditor({ fieldType: 'tree-select' as any }, context, fallback).Component,
    EDITABLE_FIELD_COMPONENT_MAP.treeSelect,
  )
  assert.equal(resolveEditableEditor({}, context, fallback).Component, fallback)
  assert.equal(resolveEditableEditor({ fieldType: 'bad' as any }, context, fallback).Component, fallback)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/editable-fieldtype.test.ts`

Expected: FAIL，`normalizeEditableFieldType is not a function`。

- [ ] **Step 3: 扩展 `EditableContext` 与类型定义**

在 `packages/components/table/src/utils/editable.ts` 顶部 import 区加入：

```ts
import type {
  ErrorListObjectType,
  TableErrorListMap,
  TablePromiseErrorData,
  DataIndex,
} from '../components/interface'
```

把现有 `EditableContext` 与 `EditableColumnConfig` 替换为：

```ts
export interface EditableContext<T = Record<string, any>> {
  value: any
  record: T
  recordIndexs: number[]
  column: { key?: EditableKey; dataIndex?: DataIndex }
  updateValue: (value: any) => void
  updateRecord: (patch: Partial<T>) => void
  setFieldValue: (dataIndex: DataIndex, value: any) => void
}

export type EditableFieldType =
  | 'text'
  | 'digit'
  | 'textarea'
  | 'password'
  | 'select'
  | 'treeSelect'
  | 'cascader'
  | 'autoComplete'
  | 'checkbox'
  | 'checkboxGroup'
  | 'radioGroup'
  | 'switch'
  | 'slider'
  | 'rate'
  | 'color'
  | 'date'
  | 'dateRange'
  | 'time'
  | 'timeRange'

export interface EditableColumnConfig<T = Record<string, any>> {
  component?: any | ((context: EditableContext<T>) => any)
  fieldType?: EditableFieldType | `${EditableFieldType}`
  fieldProps?: Record<string, any> | ((context: EditableContext<T>) => Record<string, any>)
  onChange?: (value: any, ...args: [...any[], EditableContext<T>]) => void
  trigger?: EditableTrigger | EditableTrigger[]
  defaultEdit?: boolean | ((context: EditableContext<T>) => boolean)
  keepEdit?: boolean
  inlineError?: boolean
  required?: boolean
  editErrorDisplay?: EditErrorDisplay
  editable?: (context: EditableContext<T>) => boolean
  props?: Record<string, any> | ((context: EditableContext<T>) => Record<string, any>)
  on?: (context: EditableContext<T>) => Record<string, (...args: any[]) => void>
  rules?: any[] | ((context: EditableContext<T>) => any[])
  onEdited?: (context: EditableContext<T>) => void
  valueGetter?: (context: EditableContext<T>) => any
  valueSetter?: (context: EditableContext<T>) => boolean | Promise<any>
  request?: (params: Record<string, any>) => Promise<Record<string, any>[]>
  dependencies?: (string | number | readonly (string | number)[])[]
}
```

> 说明：本步骤先保留 `props` / `on`，避免一次改动过多导致类型错误；Task 5 会从接口中删除它们。

- [ ] **Step 4: 加入组件导入与映射**

在 `packages/components/table/src/utils/editable.ts` 的 dayjs import 后加入：

```ts
import {
  AutoComplete,
  Cascader,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Input,
  InputNumber,
  RadioGroup,
  RangePicker,
  Rate,
  Select,
  Slider,
  Switch,
  TimePicker,
  TimeRangePicker,
  TreeSelect,
} from 'ant-design-vue'
import { kebabToCamelCase } from '@pro-design-vue/utils'

import EditableColor from '../components/Body/EditableColor'
import { noteOnce } from './warning'
```

在 `EditableFieldType` 定义后加入：

```ts
export const EDITABLE_FIELD_COMPONENT_MAP: Record<EditableFieldType, any> = {
  text: Input,
  digit: InputNumber,
  textarea: Input.TextArea,
  password: Input.Password,
  select: Select,
  treeSelect: TreeSelect,
  cascader: Cascader,
  autoComplete: AutoComplete,
  checkbox: Checkbox,
  checkboxGroup: CheckboxGroup,
  radioGroup: RadioGroup,
  switch: Switch,
  slider: Slider,
  rate: Rate,
  color: EditableColor,
  date: DatePicker,
  dateRange: RangePicker,
  time: TimePicker,
  timeRange: TimeRangePicker,
}

const EDITABLE_FIELD_TYPE_SET = new Set<string>(Object.keys(EDITABLE_FIELD_COMPONENT_MAP))

export function normalizeEditableFieldType(fieldType?: string): EditableFieldType {
  if (!fieldType) return 'text'
  const normalized = fieldType.includes('-') ? kebabToCamelCase(fieldType) : fieldType
  if (EDITABLE_FIELD_TYPE_SET.has(normalized)) return normalized as EditableFieldType

  noteOnce(
    false,
    `[pro-design-vue] Unsupported editable fieldType "${fieldType}", falling back to "text".`,
  )
  return 'text'
}

```

- [ ] **Step 5: 加入 `resolveEditableEditor`**

在现有 `resolveEditComponent` 后加入：

```ts
export interface ResolvedEditableEditor {
  Component: any
  fieldType?: EditableFieldType
  isCustom: boolean
}

export function resolveEditableEditor<T = Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
  fallback: any,
): ResolvedEditableEditor {
  if (config?.component) {
    return {
      Component: resolveEditComponent(config.component, context, fallback),
      isCustom: true,
    }
  }

  const fieldType = normalizeEditableFieldType(config?.fieldType)
  return {
    Component: EDITABLE_FIELD_COMPONENT_MAP[fieldType] ?? fallback,
    fieldType,
    isCustom: false,
  }
}
```

- [ ] **Step 6: 运行测试确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/editable-fieldtype.test.ts`

Expected: PASS。

- [ ] **Step 7: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable-fieldtype.test.ts
git commit -m "feat(components): resolve editable field types"
```

---

### Task 3: 为自定义组件强制 value 契约

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`
- Modify: `packages/components/table/__tests__/editor-value-props.test.ts`
- Modify: `packages/components/table/__tests__/editable.test.ts`

- [ ] **Step 1: 写失败测试**

在 `packages/components/table/__tests__/editor-value-props.test.ts` 末尾加入：

```ts
test('getEditorValueProps forces value contract for custom components', () => {
  const props = getEditorValueProps({ name: 'ASwitch' }, true, () => {}, undefined, true)
  assert.equal(props.value, true)
  assert.equal('checked' in props, false)
  assert.equal(typeof props['onUpdate:value'], 'function')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/editor-value-props.test.ts`

Expected: FAIL，`checked` 仍存在或 `value` 不存在。

- [ ] **Step 3: 修改 `getEditorValueProps`**

把 `getEditorValueProps` 签名和首个判断替换为：

```ts
export function getEditorValueProps(
  component: any,
  value: any,
  onChange: (value: any) => void,
  format?: any,
  forceValue = false,
) {
  const name = getComponentName(component)
  if (
    !forceValue &&
    name &&
    ['ASwitch', 'Switch', 'switch', 'ACheckbox', 'Checkbox', 'checkbox'].includes(name)
  ) {
    return {
      checked: value,
      'onUpdate:checked': onChange,
    }
  }
  // 保持后续原有逻辑不变
```

保留函数后续原有逻辑直到结尾。

- [ ] **Step 4: 补齐已有测试 context**

在 `packages/components/table/__tests__/editable.test.ts` 中，两个现有 context 对象都补上：

```ts
    updateRecord: () => {},
    setFieldValue: () => {},
```

- [ ] **Step 5: 运行相关测试确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/editor-value-props.test.ts packages/components/table/__tests__/editable.test.ts packages/components/table/__tests__/editable-fieldtype.test.ts`

Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editor-value-props.test.ts packages/components/table/__tests__/editable.test.ts
git commit -m "feat(components): support custom editor value contract"
```

---

### Task 4: 补齐选项文本工具与 valueEnum value 兼容

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`
- Modify: `packages/components/table/__tests__/editable-value.test.ts`

- [ ] **Step 1: 写失败测试**

在 `packages/components/table/__tests__/editable-value.test.ts` 的 import 列表中加入：

```ts
  extractOptionText,
```

并新增测试：

```ts
test('extractOptionText resolves option labels and joins arrays', () => {
  assert.equal(extractOptionText('a', [{ label: '甲', value: 'a' }], 'select'), '甲')
  assert.equal(
    extractOptionText(['a', 'b'], [{ label: '甲', value: 'a' }], 'checkboxGroup'),
    '甲、b',
  )
  assert.equal(extractOptionText('x', [{ label: '甲', value: 'a' }], 'radioGroup'), undefined)
})

test('extractOptionText resolves cascader paths and tree labels', () => {
  assert.equal(
    extractOptionText(
      'gz',
      [{ label: '广东', value: 'gd', children: [{ label: '广州', value: 'gz' }] }],
      'cascader',
    ),
    '广东 / 广州',
  )
  assert.equal(
    extractOptionText('gz', [{ title: '广州', value: 'gz' }], 'treeSelect'),
    '广州',
  )
  assert.equal(
    extractOptionText(
      ['gd', 'gz'],
      [{ label: '广东', value: 'gd', children: [{ label: '广州', value: 'gz' }] }],
      'cascader',
    ),
    '广东 / 广州',
  )
})

test('formatDisplayValue falls back to valueEnum value field', () => {
  assert.equal(formatDisplayValue('a', { a: null as any }), 'a')
  assert.equal(
    formatDisplayValue('a', { first: { value: 'a', text: '甲' } }),
    '甲',
  )
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/editable-value.test.ts`

Expected: FAIL，`extractOptionText is not a function` 或 valueEnum 回退断言失败。

- [ ] **Step 3: 增加 `getValueEnumOption` 并替换 `formatDisplayValue` 查找**

在 `formatDisplayValue` 前加入：

```ts
function getValueEnumOption(valueEnum: Record<string, any> | undefined, value: any): any {
  if (!valueEnum) return undefined
  const direct = valueEnum[value] ?? valueEnum[String(value)]
  if (direct != null) return direct

  const entry = Object.entries(valueEnum).find(([, option]) => {
    if (!option || typeof option !== 'object') return false
    const candidate = (option as any).value
    return candidate !== null && candidate !== undefined && String(candidate) === String(value)
  })
  return entry?.[1]
}
```

把 `formatDisplayValue` 中这一行：

```ts
      const option = valueEnum?.[item] ?? valueEnum?.[String(item)]
```

替换为：

```ts
      const option = getValueEnumOption(valueEnum, item)
```

并加入单值查找逻辑。在 `formatDisplayValue` 的 `if (typeof value === 'boolean')` 之前插入：

```ts
  const singleOption = getValueEnumOption(valueEnum, value)
  if (singleOption != null) {
    const label = typeof singleOption === 'object' ? singleOption.text : singleOption
    return label ?? value
  }
```

- [ ] **Step 4: 加入 `extractOptionText`**

在 `formatDisplayValue` 后加入：

```ts
function findOptionNode(options: any[], target: string): any | undefined {
  for (const option of options ?? []) {
    if (!option || typeof option !== 'object') {
      if (String(option) === target) return { label: String(option) }
      continue
    }
    if (String(option.value ?? option.key ?? '') === target) return option
    const children = option.children ?? option.options ?? option.treeData
    if (Array.isArray(children)) {
      const child = findOptionNode(children, target)
      if (child) return child
    }
  }
  return undefined
}

function findCascaderPath(options: any[], target: string): any[] | undefined {
  for (const option of options ?? []) {
    if (!option || typeof option !== 'object') continue
    const children = option.children ?? option.options
    if (String(option.value ?? option.key ?? '') === target) return [option]
    if (Array.isArray(children)) {
      const childPath = findCascaderPath(children, target)
      if (childPath) return [option, ...childPath]
    }
  }
  return undefined
}

function findOptionText(value: any, options: any[], kind?: EditableFieldType): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'object') {
    return value.label ?? value.text ?? value.title ?? undefined
  }

  const target = String(value)
  if (kind === 'cascader') {
    const path = findCascaderPath(options, target)
    return (
      path
        ?.map((node) => node.label ?? node.text ?? node.title)
        .filter(Boolean)
        .join(' / ') || undefined
    )
  }

  const option = findOptionNode(options, target)
  return option ? (option.label ?? option.text ?? option.title) : undefined
}

export function extractOptionText(
  value: any,
  options: any[] = [],
  kind?: EditableFieldType,
): string | undefined {
  if (kind === 'cascader' && Array.isArray(value)) {
    const leaf = value[value.length - 1]
    if (leaf === null || leaf === undefined) return undefined
    const path = findCascaderPath(options, String(leaf))
    const text = path
      ?.map((node) => node.label ?? node.text ?? node.title)
      .filter(Boolean)
      .join(' / ')
    return text || undefined
  }

  const isArray = Array.isArray(value)
  const values = isArray ? value : [value]
  const texts = values
    .map((item) => {
      const found = findOptionText(item, options, kind)
      if (found) return found
      if (isArray && (typeof item === 'string' || typeof item === 'number')) return String(item)
      return undefined
    })
    .filter((text): text is string => !!text)
  return texts.length ? texts.join('、') : undefined
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/editable-value.test.ts`

Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable-value.test.ts
git commit -m "feat(components): extract editable option display text"
```

---

### Task 5: 重构 BodyEditCell 渲染与写入链路

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx`
- Modify: `packages/components/table/src/utils/editable.ts`
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts`（仅最小 `props -> fieldProps` 读取，避免本任务类型检查失败；Task 6 完成完整改造）

- [ ] **Step 1: 更新 imports 与配置类型**

在 type import 中加入 `DataIndex`：

```ts
import type {
  AllValidateResult,
  DataIndex,
  FinallyColumnType,
  Key,
  ValueEnumType,
} from '../interface'
```

同时从 `packages/components/table/src/utils/editable.ts` 的 `EditableColumnConfig` 中删除这两行：

```ts
  props?: Record<string, any> | ((context: EditableContext<T>) => Record<string, any>)
  on?: (context: EditableContext<T>) => Record<string, (...args: any[]) => void>
```

同时把 `BodyTextCell.ts` 中现有的 `editConfig?.props` 读取临时改为 `editConfig?.fieldProps`，仅用于消除类型错误；Task 6 会完整替换该段。

把 utils import 列表中的 `resolveEditComponent` 替换为 `resolveEditableEditor`，并加入 `extractOptionText`：

```ts
  extractChangeValue,
  extractOptionText,
  fromEditorDateValue,
  getColumnDefaultEdit,
  getColumnEditable,
  getComponentName,
  getDateValueKind,
  getEditErrorDisplay,
  getEditorValueProps,
  getEditPlaceholderKind,
  isFocusOutsideEditor,
  matchesValidateScope,
  resolveEditableEditor,
  shouldKeepEditing,
  shouldSkipFocusOutExit,
  withDefaultEditProps,
  withFullWidthStyle,
```

- [ ] **Step 2: 修复 `parsingValueEnumToArray`**

把对象分支替换为：

```ts
    if (typeof value === 'object' && value?.text) {
      const enumValue =
        typeof (value as any).value === 'string' || typeof (value as any).value === 'number'
          ? (value as any).value
          : key
      enumArray.push({
        text: value.text as unknown as string,
        value: enumValue,
        label: value.text as unknown as string,
        disabled: value.disabled,
      })
      return
    }
```

- [ ] **Step 3: 增加编辑行 helper 与 context 方法**

在 `cellParams` 前加入：

```ts
    const ensureEditRow = () => {
      let row = editableCtx.editRowsMap.value[props.rowKey!]
      if (!row) {
        row = { ...editRow.value }
        editableCtx.editRowsMap.value[props.rowKey!] = row
      }
      return row
    }
```

把 `cellParams` 替换为：

```ts
    const cellParams = computed(() => ({
      column: props.column,
      record: editRow.value,
      recordIndexs: recordIndexs.value,
      value: editValue.value,
      updateValue: (value: any) => {
        editValue.value = value
      },
      updateRecord: (patch: Partial<any>) => {
        const row = ensureEditRow()
        Object.entries(patch ?? {}).forEach(([key, value]) => set(row, key, value))
      },
      setFieldValue: (dataIndex: DataIndex, value: any) => {
        set(ensureEditRow(), dataIndex as string | string[], value)
      },
    }))
```

- [ ] **Step 4: 替换 component 解析、fieldProps，并删除 `editable.on`**

把 `component` computed 替换为：

```ts
    const editor = computed(() =>
      resolveEditableEditor(config.value as any, cellParams.value, Input),
    )
```

把 `editProps` computed 中的 `config.value?.props` 改为：

```ts
      const propsConfig = config.value?.fieldProps
```

删除整段 `editOnListeners`：

```ts
    const editOnListeners = computed(() => config.value?.on?.(cellParams.value) ?? {})
```

- [ ] **Step 5: 更新 `updateEditRow` 支持文本字段**

把 `updateEditRow` 替换为：

```ts
    const updateEditRow = (text?: string) => {
      const dataIndex = props.column.dataIndex!
      const row = editableCtx.editRowsMap.value[props.rowKey!]
      if (row) {
        set(row, dataIndex, editValue.value)
        set(row, `${String(dataIndex)}Text`, text)
        return
      }
      const nextRow = { ...editRow.value }
      set(nextRow, dataIndex, editValue.value)
      set(nextRow, `${String(dataIndex)}Text`, text)
      editableCtx.editRowsMap.value[props.rowKey!] = nextRow
    }
```

- [ ] **Step 6: 修改 `onEditChange`**

把整个 `onEditChange` 替换为：

```ts
    const onEditChange = async (val: any, ...args: any[]) => {
      const Component = editor.value.Component
      if (
        getComponentName(Component) === 'ASlider' &&
        typeof val === 'number' &&
        editValue.value !== val
      ) {
        editValue.value = val
      }

      const kind = getDateValueKind(Component)
      const resolvedVal = kind
        ? fromEditorDateValue(val, kind, editProps.value?.format)
        : extractChangeValue(Component, val)
      if (editValue.value !== resolvedVal) editValue.value = resolvedVal

      const text = extractOptionText(resolvedVal, options.value, editor.value.fieldType)
      const valueSetter = config.value?.valueSetter
      if (valueSetter) {
        await valueSetter(cellParams.value)
      } else {
        updateEditRow(text)
      }

      const changeHandler = editProps.value?.onChange ?? config.value?.onChange
      if (changeHandler) changeHandler(resolvedVal, ...args, cellParams.value)

      const submittedValue = editValue.value
      const version = ++validateVersion.value
      const valid = await validateEdit(version)
      if (version !== validateVersion.value) return
      if (valid === true) commitCurrentValue(submittedValue)
    }
```

- [ ] **Step 7: 无 dependencies 时激活加载一次**

在 `onMounted` 的 `setEditingCell({...})` 调用后加入：

```ts
      if (config.value?.request && !(config.value.dependencies ?? []).length) {
        requestOptions(editRow.value)
      }
```

- [ ] **Step 8: 更新渲染段**

在 render 函数开头把：

```ts
      const Component = component.value
      const tmpListeners = { ...editOnListeners.value }
      delete tmpListeners.onChange
```

替换为：

```ts
      const Component = editor.value.Component
      const groupDisabled =
        loading.value && ['checkboxGroup', 'radioGroup'].includes(editor.value.fieldType as string)
          ? { disabled: true }
          : {}
```

把 `<Component>` 的 props 中 `getEditorValueProps` 调用改为传入 `forceValue`：

```tsx
            {...getEditorValueProps(
              Component,
              editValue.value,
              (value: any) => {
                editValue.value = value
                updateEditRow(
                  extractOptionText(value, options.value, editor.value.fieldType),
                )
              },
              editProps.value?.format,
              editor.value.isCustom,
            )}
```

删除 `{...tmpListeners}`，并在 `loading={loading.value}` 后加入：

```tsx
            {...groupDisabled}
```

- [ ] **Step 9: 类型检查**

Run: `pnpm typecheck:web`

Expected: PASS。

- [ ] **Step 10: 提交**

```bash
git add packages/components/table/src/components/Body/BodyEditCell.tsx packages/components/table/src/utils/editable.ts
git commit -m "feat(components): refactor editable cell editor resolution"
```

---

### Task 6: 更新 BodyTextCell 展示格式推导

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts`

- [ ] **Step 1: 更新 imports**

在 utils import 中加入：

```ts
  normalizeEditableFieldType,
```

替换后 import 块为：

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

- [ ] **Step 2: 替换格式推导**

把第 88-92 行替换为：

```ts
  const editConfig = getColumnEditable(column!.editable)
  const fieldType = editConfig?.component
    ? undefined
    : normalizeEditableFieldType(editConfig?.fieldType)
  const editableComponent = editConfig?.component ?? EDITABLE_FIELD_COMPONENT_MAP[fieldType ?? 'text']
  const dateKind = getDateValueKind(editableComponent)
  const editProps =
    editConfig?.fieldProps && typeof editConfig.fieldProps === 'object'
      ? editConfig.fieldProps
      : undefined
  const displayFormat = dateKind ? (editProps?.format ?? getDefaultDateFormat(dateKind)) : undefined
```

- [ ] **Step 3: 类型检查**

Run: `pnpm typecheck:web`

Expected: PASS。

- [ ] **Step 4: 提交**

```bash
git add packages/components/table/src/components/Body/BodyTextCell.ts
git commit -m "fix(components): derive editable display format from fieldType"
```

---

### Task 7: 补齐无边框组件边距与 Rate padding

**Files:**
- Modify: `packages/theme-chalk/src/table/table.less`

- [ ] **Step 1: 修改 checkbox/radio 组样式**

在 `.@{ant-prefix}-checkbox-group, .@{ant-prefix}-radio-group` 规则内，`height: 100%;` 后加入：

```less
      margin: 1px;
```

- [ ] **Step 2: 增加 Switch 与 Rate 规则**

把现有 rate 规则：

```less
    .@{ant-prefix}-rate {
      font-size: 16px;
      line-height: 1;
    }
```

替换为：

```less
    .@{ant-prefix}-switch {
      margin: 1px;
    }

    .@{ant-prefix}-rate {
      margin: 1px;
      padding: 0 1px;
      font-size: 16px;
      line-height: 1;
    }
```

- [ ] **Step 3: 构建主题确认**

Run: `pnpm build:theme`

Expected: PASS。

- [ ] **Step 4: 提交**

```bash
git add packages/theme-chalk/src/table/table.less
git commit -m "style(theme-chalk): polish editable cell control spacing"
```

---

### Task 8: 同步文档、示例与 skill

**Files:**
- Modify: `docs/component/table.md`
- Modify: `docs/examples/table/cell-editable.vue`
- Modify: `docs/examples/table/editable.vue`
- Modify: `docs/examples/table/editable-dependencies.vue`
- Modify: `docs/examples/table/editable-single-active.vue`
- Modify: `docs/examples/form/editable-components.vue`
- Modify: `docs/examples/form/editable-table-field.vue`
- Modify: `docs/component/form.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/form.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/demo/form.md`

- [ ] **Step 1: 批量迁移 `props` 到 `fieldProps`**

在上述文件的 `editable: { ... }` 配置块中，把所有 `props:` 改为 `fieldProps:`。

对每个文件运行确认：

```bash
grep -RInE "editable:|props:|fieldProps:" docs/component/table.md docs/component/form.md docs/examples/table docs/examples/form/editable-components.vue docs/examples/form/editable-table-field.vue .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .codebuddy/skills/pro-design-components/demo/form.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/demo/form.md
```

Expected: editable 配置块中不再出现 `props:`，全部为 `fieldProps:`。

- [ ] **Step 2: 更新列级 editable 配置表**

在 `docs/component/table.md` 的列级 editable 表中：

- 把 `component` 说明改为“自定义编辑器，优先级最高；存在时忽略 fieldType”。
- 新增 `fieldType` 行：`ProFieldType 可编辑子集 | 'autoComplete'`，默认 `text`。
- 把 `props` 行改为 `fieldProps`。
- 删除 `on` 行。
- 新增 `onChange` 行：`(value, ...rest) => void`，`rest` 最后一项为 `context`；说明 `fieldProps.onChange` 优先。

- [ ] **Step 3: 增加自定义组件契约表**

在 `docs/component/table.md` 的 `component` 配置说明后加入：

```md
`editable.component` 是自定义编辑器入口，优先级高于 `fieldType`。自定义组件需要遵循以下契约：

| 类别 | 名称 | 说明 |
| --- | --- | --- |
| prop | `value` | 当前编辑值 |
| prop | `options` | 由 request / fieldProps.options / valueEnum 解析出的选项 |
| prop | `loading` | request 加载状态 |
| prop | `status` | 校验错误时为 `error` |
| event | `update:value` | 同步编辑值 |
| event | `change` | 触发表格校验与提交，仅 `update:value` 不会提交 |
| expose | `focus()` | 可选，供单元格自动聚焦 |
```

- [ ] **Step 4: 增加联动写入示例**

在 `docs/component/table.md` 增加示例：

```vue
{
  title: '城市',
  dataIndex: 'city',
  editable: {
    fieldType: 'select',
    fieldProps: {
      options: [{ label: '广州', value: 'gz' }],
      onChange: (value, ...rest) => {
        const context = rest[rest.length - 1]
        context.setFieldValue('district', value === 'gz' ? '天河' : undefined)
      },
    },
  },
}
```

- [ ] **Step 5: 增加转换示例**

在 `docs/component/table.md` 增加示例：

```vue
{
  title: '标签',
  dataIndex: 'tags',
  editable: {
    fieldType: 'select',
    fieldProps: {
      mode: 'multiple',
      options: [{ label: '设计', value: 'design' }, { label: '开发', value: 'dev' }],
    },
    valueGetter: ({ value }) => (typeof value === 'string' ? value.split(',') : value),
    valueSetter: ({ value, updateValue }) => {
      updateValue(Array.isArray(value) ? value.join(',') : value)
    },
  },
}
```

说明：`valueSetter` 的返回值不会自动写回，必须通过 `updateValue` / `setFieldValue` / `updateRecord` 显式写回。

- [ ] **Step 6: 同步 skill 文档**

把 `.codebuddy/skills/pro-design-components/docs/table.md` 与 `.agents/skills/pro-design-components/docs/table.md` 的列级 editable 配置表、自定义组件契约和示例同步为 `docs/component/table.md` 的同等内容。

把 `.codebuddy/skills/pro-design-components/demo/table.md` 与 `.agents/skills/pro-design-components/demo/table.md` 中的 `props:` 改为 `fieldProps:`，并加入联动写入示例。

把 `docs/component/form.md`、`.codebuddy/skills/pro-design-components/demo/form.md` 与 `.agents/skills/pro-design-components/demo/form.md` 中所有 `editable.props` 文案改为 `editable.fieldProps`，并把可编辑表格示例里的 `props:` 改为 `fieldProps:`。

- [ ] **Step 7: 文档构建确认**

Run: `pnpm docs:build`

Expected: PASS。

- [ ] **Step 8: 提交**

```bash
git add docs/component/table.md docs/examples/table docs/examples/form/editable-components.vue docs/examples/form/editable-table-field.vue .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(components): migrate editable fieldType config"
```

---

### Task 9: 全量回归

**Files:**
- No source changes。

- [ ] **Step 1: 单元测试**

Run: `pnpm test:unit`

Expected: PASS。

- [ ] **Step 2: Lint**

Run: `pnpm lint`

Expected: PASS。

- [ ] **Step 3: 类型检查**

Run: `pnpm typecheck`

Expected: PASS。

- [ ] **Step 4: 文档构建**

Run: `pnpm docs:build`

Expected: PASS。

- [ ] **Step 5: 检查残留旧 API**

Run:

```bash
grep -RIn "editable\.props" docs packages .codebuddy/skills/pro-design-components .agents/skills/pro-design-components --exclude-dir=dist --exclude-dir=superpowers || true
grep -RIn "config\.value\?\.on\?\." packages/components/table/src || true
```

Expected: 无输出。

- [ ] **Step 6: 最终提交（如有修复）**

```bash
git add -A
git commit -m "fix(components): address editable fieldType regression findings"
```

---

## Self-Review Notes

- 覆盖 `2026-12-07-editable-fieldtype-design.md`：fieldType 映射、component 优先级、fieldProps 改名、on 删除、onChange 优先级与顺序、updateRecord/setFieldValue、valueGetter/valueSetter、文档迁移。
- 覆盖 `2026-12-07-editable-option-components-design.md`：valueEnum value、request 全组件、无 dependencies 激活加载、loading 转 disabled、Text 字段写入、样式修复。
- 类型名统一：`EditableFieldType`、`EditableContext`、`resolveEditableEditor`、`EDITABLE_FIELD_COMPONENT_MAP`、`extractOptionText`。
- `valueSetter` 分支保持“接管写回”，`onChange` 在其后调用；普通分支先写当前字段再调用 `onChange`。
