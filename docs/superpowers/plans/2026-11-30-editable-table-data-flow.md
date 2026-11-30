# 可编辑表格数据流重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 ProTable 可编辑功能使用表格内部 `rawData` 作为真实数据源，cell 模式校验通过后提交即写回，row 模式保存后写回，并提供 `[err, data]` 返回、row 专用 API、校验范围 API、Form validator 和 `v-model:dataSource` 支持。

**Architecture:** `props.dataSource` 只在初始化和父级更新时深拷贝覆盖内部 `rawData`；`editRowsMap` 保留为编辑草稿；保存/提交通过统一的内部 helper 写回 `rawData` 并同时 emit `data-change` 与 `update:dataSource`。Form 场景不增加 `value/onChange`，改用 `rules.validator` 调 `validateAll()`，表单提交后再由用户调用 `saveEdit()` 获取数据。

**Tech Stack:** Vue 3、TypeScript、Ant Design Vue、Node 内置 `node:test`、pnpm、lefthook + commitlint。

**Performance constraints:** 禁止在渲染路径深拷贝；`props.dataSource` 只在 watch 回调中深拷贝一次；cell/row 写回只克隆目标行；移除 `watch(rawData)` 的事件 emit，改为显式 helper，避免重复事件和额外 watcher。

---

### Task 1: 类型、配置清理与 scope helper

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`
- Modify: `packages/components/table/__tests__/editable.test.ts`

- [ ] **Step 1: 在 `editable.ts` 顶部补充错误与 scope 类型**

将文件开头现有 import 保持为：

```ts
import type { TablePromiseErrorData } from '../components/interface'
```

在 `export type EditErrorDisplay = 'inline' | 'focused'` 后追加：

```ts
export type EditableValidateScope = {
  rowKey?: EditableKey
  columnKey?: EditableKey
}

export type EditableSaveError =
  | {
      type: 'validate'
      errors: ErrorListObjectType[]
      errorMap: TableErrorListMap
      firstErrorKey?: string
    }
  | { type: 'save'; reason: unknown }
  | { type: 'row'; reason: 'not-found' }
```

同时在顶部 import 中补齐：

```ts
import type {
  ErrorListObjectType,
  TableErrorListMap,
  TablePromiseErrorData,
} from '../components/interface'
```

- [ ] **Step 2: 移除 `applyOnSave` 配置**

把 `TableEditableConfig` 中的：

```ts
applyOnSave?: boolean
```

删除。

把 `getTableEditable` 的返回对象从：

```ts
return {
  mode: 'cell',
  trigger: 'click',
  applyOnSave: true,
  onlyOne: false,
  ...config,
  editKeys: config.onlyOne ? editKeys.slice(0, 1) : editKeys,
}
```

改为：

```ts
return {
  mode: 'cell',
  trigger: 'click',
  onlyOne: false,
  ...config,
  editKeys: config.onlyOne ? editKeys.slice(0, 1) : editKeys,
}
```

- [ ] **Step 3: 增加 scope 匹配 helper**

在 `getColumnEditable` 后追加：

```ts
export function matchesValidateScope(
  scope: EditableValidateScope | undefined,
  target: { rowKey?: EditableKey; columnKey?: EditableKey },
): boolean {
  if (!scope) return true
  if (scope.rowKey === undefined || target.rowKey === undefined) return false
  if (scope.rowKey !== target.rowKey) return false
  if (scope.columnKey === undefined) return true
  return target.columnKey !== undefined && scope.columnKey === target.columnKey
}
```

- [ ] **Step 4: 更新单元测试**

在 `packages/components/table/__tests__/editable.test.ts` 中把 `getTableEditable(true)` 的断言从：

```ts
assert.deepEqual(getTableEditable(true), {
  mode: 'cell',
  trigger: 'click',
  applyOnSave: true,
  onlyOne: false,
  editKeys: [],
})
```

改为：

```ts
assert.deepEqual(getTableEditable(true), {
  mode: 'cell',
  trigger: 'click',
  onlyOne: false,
  editKeys: [],
})
```

把 `getTableEditable fills missing fields of an object config` 中的：

```ts
assert.equal(result.applyOnSave, true)
```

删除。

在 import 中加入 `matchesValidateScope`：

```ts
import {
  getColumnDefaultEdit,
  getColumnEditable,
  getTableEditable,
  matchesValidateScope,
  withFullWidthStyle,
} from '../src/utils/editable'
```

在文件末尾追加：

```ts
test('matchesValidateScope matches all, row and cell scopes', () => {
  const target = { rowKey: 1, columnKey: 'name' }

  assert.equal(matchesValidateScope(undefined, target), true)
  assert.equal(matchesValidateScope({}, target), false)
  assert.equal(matchesValidateScope({ rowKey: 1 }, target), true)
  assert.equal(matchesValidateScope({ rowKey: 2 }, target), false)
  assert.equal(matchesValidateScope({ rowKey: 1, columnKey: 'name' }, target), true)
  assert.equal(matchesValidateScope({ rowKey: 1, columnKey: 'age' }, target), false)
  assert.equal(matchesValidateScope({ columnKey: 'name' }, target), false)
})
```

- [ ] **Step 5: 运行测试**

Run: `pnpm test:unit`

Expected: PASS。`editable.test.ts` 中 `matchesValidateScope matches all, row and cell scopes` 通过，且无 `applyOnSave` 断言残留。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable.test.ts
git commit -m "components: add editable validate scope types"
```

---

### Task 2: Form validator helper 与导出

**Files:**
- Create: `packages/components/table/src/utils/formValidator.ts`
- Modify: `packages/components/table/index.ts`
- Create: `packages/components/table/__tests__/form-validator.test.ts`

- [ ] **Step 1: 创建 `formValidator.ts`**

写入完整内容：

```ts
import type {
  ErrorListObjectType,
  TableErrorListMap,
  TablePromiseErrorData,
} from '../components/interface'

export interface ProTableValidateRef {
  value?: {
    validateAll?: () => Promise<TablePromiseErrorData>
  }
}

export type ProTableValidationError = Error & {
  errors: ErrorListObjectType[]
  errorMap: TableErrorListMap
}

export function createProTableValidator(tableRef: ProTableValidateRef) {
  return async (): Promise<void> => {
    const result = await tableRef.value?.validateAll()
    if (!result || result.errors.length === 0) return

    const firstError = result.errors[0]
    const message = firstError?.errorList?.[0]?.message || '表格校验未通过'
    const error = new Error(message) as ProTableValidationError
    error.errors = result.errors
    error.errorMap = result.errorMap
    throw error
  }
}
```

- [ ] **Step 2: 在 table 包入口导出 helper 和类型**

在 `packages/components/table/index.ts` 中新增独立的类型导出块，不要把这些类型加入 `interface.ts` 的 type export 块。

在具名导出块中加入：

```ts
  createProTableValidator,
```

并在 import 区加入：

```ts
import { createProTableValidator } from './src/utils/formValidator'
```

同时从 `./src/utils/editable` 直接导出新增类型：

```ts
export type {
  EditableSaveError,
  EditableValidateScope,
} from './src/utils/editable'
export type {
  ProTableValidateRef,
  ProTableValidationError,
} from './src/utils/formValidator'
```

- [ ] **Step 3: 写 helper 测试**

创建 `packages/components/table/__tests__/form-validator.test.ts`，写入：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import { createProTableValidator } from '../src/utils/formValidator'

test('createProTableValidator passes when table has no errors', async () => {
  const tableRef = {
    value: {
      validateAll: async () => ({ errors: [], errorMap: {} }),
    },
  }

  await createProTableValidator(tableRef)()
})

test('createProTableValidator throws first validation message', async () => {
  const errors = [
    {
      rowKey: 1,
      columnKey: 'name',
      errorList: [{ message: '请输入姓名' }],
    },
  ]
  const errorMap = { '1_name': errors[0]!.errorList }
  const tableRef = {
    value: {
      validateAll: async () => ({ errors, errorMap }),
    },
  }

  await assert.rejects(createProTableValidator(tableRef)(), /请输入姓名/)
})

test('createProTableValidator passes when table ref is empty', async () => {
  await createProTableValidator({})()
})
```

- [ ] **Step 4: 运行测试**

Run: `pnpm test:unit`

Expected: PASS。`form-validator.test.ts` 三个测试通过。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/utils/formValidator.ts packages/components/table/index.ts packages/components/table/__tests__/form-validator.test.ts
git commit -m "components: add pro table form validator"
```

---

### Task 3: InteralTable 内部数据源与显式事件 helper

**Files:**
- Modify: `packages/components/table/src/components/InteralTable.vue`

- [ ] **Step 1: 引入 `cloneDeep`**

把现有 import：

```ts
import { omit, debounce, isPromise } from '@pro-design-vue/utils'
```

改为：

```ts
import { omit, debounce, isPromise, cloneDeep } from '@pro-design-vue/utils'
```

- [ ] **Step 2: 新增统一事件 helper**

在 `const rawData = shallowRef<DefaultRecordType[]>([])` 后追加：

```ts
const emitDataSourceChange = (data: DefaultRecordType[]) => {
  emit('data-change', data)
  emit('update:dataSource', data)
}
```

- [ ] **Step 3: dataSource 同步改为深拷贝且不再由 watch 发事件**

把现有 dataSource watch 代码块：

```ts
watch(
  () => props.deepWatchDataSource,
  () => {
    dataSourceWatchStopHandle && dataSourceWatchStopHandle()
    dataSourceWatchStopHandle = watch(
      () => props.dataSource,
      () => {
        rawData.value = toRaw(props.dataSource) || EMPTY_LIST
        triggerRef(rawData)
      },
      { immediate: true, deep: !!props.deepWatchDataSource },
    )
  },
  { immediate: true, deep: true },
)
```

改为：

```ts
watch(
  () => props.deepWatchDataSource,
  () => {
    dataSourceWatchStopHandle && dataSourceWatchStopHandle()
    dataSourceWatchStopHandle = watch(
      () => props.dataSource,
      () => {
        rawData.value = cloneDeep(props.dataSource || EMPTY_LIST)
        triggerRef(rawData)
      },
      { immediate: true, deep: !!props.deepWatchDataSource },
    )
  },
  { immediate: true, deep: true },
)
```

删除以下 watch：

```ts
watch(rawData, (newData) => {
  emit('data-change', newData)
})
```

- [ ] **Step 4: 拖拽结束改用统一事件 helper**

把 drag 结束中的：

```ts
triggerRef(rawData)
emit('update:dataSource', rawData.value)
```

改为：

```ts
triggerRef(rawData)
emitDataSourceChange(rawData.value)
```

- [ ] **Step 5: 把事件 helper 传给可编辑 hook**

在 `useProvideEditable(props, { ... })` 参数对象中，在 `rawData,` 后追加：

```ts
emitDataSourceChange,
```

- [ ] **Step 6: 检查无重复 emit**

Run: `rg "emit\\('update:dataSource'|emit\\('data-change'" packages/components/table/src/components/InteralTable.vue`

Expected: 只出现 `emitDataSourceChange` 函数内部两行，以及 drag 处对 helper 的调用不算 emit 字面量。

- [ ] **Step 7: 类型检查**

Run: `pnpm typecheck`

Expected: PASS。若暂时因后续 API 未实现报错，只记录与 `emitDataSourceChange` 无关的错误，后续任务修复。

- [ ] **Step 8: 提交**

```bash
git add packages/components/table/src/components/InteralTable.vue
git commit -m "components: isolate internal table data source"
```

---

### Task 4: useEditable 校验范围与清空校验

**Files:**
- Modify: `packages/components/table/src/hooks/useEditable.ts`

- [ ] **Step 1: 更新 import 与 context 类型**

把类型 import 中追加：

```ts
  EditableSaveError,
  EditableValidateScope,
```

把工具 import 改为：

```ts
import { getColumnEditable, getEditErrorDisplay, getTableEditable, matchesValidateScope } from '../utils/editable'
```

在 `EditableContextProps` 接口中追加：

```ts
  clearValidateToken: Ref<number>
  clearValidateScope: Ref<EditableValidateScope | undefined>
  commitCellEdit: (
    rowKey: Key,
    dataIndex: string | number | readonly (string | number)[],
    value: any,
  ) => void
```

在 `useProvideEditable` 参数类型中追加：

```ts
    emitDataSourceChange: (data: DefaultRecordType[]) => void
```

并把解构参数中加入 `emitDataSourceChange`。

- [ ] **Step 2: 增加清空校验状态**

在 `activeErrorCellKey` 定义后追加：

```ts
const clearValidateToken = shallowRef(0)
const clearValidateScope = shallowRef<EditableValidateScope | undefined>(undefined)
```

- [ ] **Step 3: 把 `validateCells` 改为按 scope 过滤**

把 `validateCells` 函数整体替换为：

```ts
const validateCells = async (
  scope?: EditableValidateScope,
): Promise<TablePromiseErrorData> => {
  const cellKeys = Object.keys(editingCells.value).filter((cellKey) => {
    const cell = editingCells.value[cellKey]!
    return matchesValidateScope(scope, {
      rowKey: cell.rowKey,
      columnKey: cell.columnKey,
    })
  })

  const errors = await Promise.all(
    cellKeys.map(async (cellKey) => {
      const cell = editingCells.value[cellKey]!
      const result = await cell.validateEdit()
      return {
        ...cell,
        errorList: result === true ? [] : result,
      } as ErrorListObjectType
    }),
  )

  const errorList = errors.filter((item) => item.errorList?.length)
  const firstError = errorList[0]
  const firstErrorKey = firstError
    ? getCellKey(firstError.rowKey!, firstError.columnKey!)
    : undefined
  setActiveErrorCell(firstErrorKey)

  const firstErrorDisplay = firstError
    ? getEditErrorDisplay(
        getColumnEditable((firstError.column as any)?.editable),
        errorDisplay.value,
      )
    : errorDisplay.value
  if (firstErrorDisplay === 'focused') focusErrorCell(firstErrorKey)

  return {
    errors: errorList,
    errorMap: getErrorListMapByErrors(errors),
  }
}
```

- [ ] **Step 4: 更新 `validateEdit` 并新增 `validateAll` / `clearValidate`**

把现有 `validateEdit` 替换为：

```ts
const validateEdit = async (
  scope?: EditableValidateScope,
): Promise<TablePromiseErrorData> => {
  const result = await validateCells(scope)
  config.value?.onValidate?.(result)
  return result
}

const validateAll = () => validateEdit()

const clearValidate = (scope?: EditableValidateScope) => {
  clearValidateScope.value = scope
  clearValidateToken.value += 1

  const activeKey = activeErrorCellKey.value
  const activeCell = activeKey ? editingCells.value[activeKey] : undefined
  if (
    activeKey &&
    (!activeCell ||
      matchesValidateScope(scope, {
        rowKey: activeCell.rowKey,
        columnKey: activeCell.columnKey,
      }))
  ) {
    activeErrorCellKey.value = undefined
  }
}
```

- [ ] **Step 5: provide 中暴露新状态**

在 `provide(EditableKey, { ... })` 对象里追加：

```ts
    clearValidateToken,
    clearValidateScope,
    commitCellEdit: () => {},
```

`commitCellEdit` 此处先放空实现；Task 6 会替换为真实实现。

- [ ] **Step 6: 更新默认 editable context**

在 `createDefaultEditableContext()` 返回对象中追加：

```ts
    clearValidateToken: shallowRef(0),
    clearValidateScope: shallowRef<EditableValidateScope | undefined>(undefined),
    commitCellEdit: () => {},
```

- [ ] **Step 7: return 中暴露新 API**

在 `return { ... }` 中把 `validateEdit` 保留，并追加：

```ts
    validateAll,
    clearValidate,
```

- [ ] **Step 8: 类型检查**

Run: `pnpm typecheck`

Expected: PASS 或仅剩后续任务未补齐的 API 类型错误。

- [ ] **Step 9: 提交**

```bash
git add packages/components/table/src/hooks/useEditable.ts
git commit -m "components: support scoped table validation"
```

---

### Task 5: useEditable 保存 API、错误契约与 row 别名

**Files:**
- Modify: `packages/components/table/src/hooks/useEditable.ts`

- [ ] **Step 1: 增加写回与清理 helper**

在 `updateRowData` 函数上替换为：

```ts
const updateRowData = (rowKey: Key, nextRow?: DefaultRecordType) => {
  const editRow = nextRow ?? editRowsMap.value[rowKey]
  if (!editRow) return
  const indexs = getIndexsByKey(rowKey)
  if (indexs.length === 1) {
    rawData.value.splice(indexs[0]!, 1, editRow)
  } else if (indexs.length > 1) {
    let current = rawData.value
    for (let i = 0; i < indexs.length - 1; i += 1) {
      const index = indexs[i]!
      if (i === indexs.length - 2) {
        current[index] = editRow
        break
      }
      current = (current[index]?.children ?? []) as DefaultRecordType[]
    }
  }
  triggerRef(rawData)
}

const finishEdit = (rowKey: Key, columnKey?: Key) => {
  if (columnKey !== undefined) {
    closeEditor(getCellKey(rowKey, columnKey))
    return
  }
  editKeys.value = editKeys.value.filter((key) => key !== rowKey)
  syncEditKeySets()
  const cellKeys = Object.keys(editingCells.value).filter(
    (cellKey) => editingCells.value[cellKey]!.rowKey === rowKey,
  )
  cellKeys.forEach(closeEditor)
  delete editRowsMap.value[rowKey]
  triggerRef(editRowsMap)
  emitKeysChange()
}
```

- [ ] **Step 2: 添加首个错误 key helper**

在 `getEditData` 前追加：

```ts
const getFirstErrorKey = (errors: ErrorListObjectType[]): string | undefined => {
  const first = errors[0]
  return first ? getCellKey(first.rowKey!, first.columnKey!) : undefined
}
```

- [ ] **Step 3: 替换 `saveEdit` 实现**

把现有 `saveEdit` 整体替换为：

```ts
const saveEdit = async (
  rowKey?: Key,
): Promise<[EditableSaveError | undefined, DefaultRecordType[]]> => {
  if (!enabled.value) return [undefined, rawData.value]

  const scope = rowKey === undefined ? undefined : { rowKey }
  const result = await validateEdit(scope)

  if (result.errors.length) {
    return [
      {
        type: 'validate',
        errors: result.errors,
        errorMap: result.errorMap,
        firstErrorKey: getFirstErrorKey(result.errors),
      },
      rawData.value,
    ]
  }

  const keys = getAffectedRowKeys(rowKey)
  if (!keys.length) return [undefined, rawData.value]

  const changes = getEditData(rowKey)
  const saveResult = await config.value?.onSave?.(changes)
  if (
    saveResult === false ||
    (saveResult &&
      typeof saveResult === 'object' &&
      (saveResult as { success?: boolean }).success === false)
  ) {
    return [{ type: 'save', reason: saveResult }, rawData.value]
  }

  keys.forEach((key) => updateRowData(key))
  keys.forEach((key) => finishEdit(key))
  emitDataSourceChange(rawData.value)
  return [undefined, rawData.value]
}
```

- [ ] **Step 4: 新增 row 专用方法**

在 `saveEdit` 后追加：

```ts
const startEditRow = (rowKey: Key): boolean => {
  if (!isRowEdit.value) return false
  return startEdit(rowKey)
}

const stopEditRow = (rowKey: Key): boolean => {
  if (!isRowEdit.value) return false
  return stopEdit(rowKey)
}

const saveEditRow = async (
  rowKey: Key,
): Promise<[EditableSaveError | undefined, DefaultRecordType]> => {
  const [err, data] = await saveEdit(rowKey)
  const row = getRecordByKey(rowKey)
  if (!row) return [{ type: 'row', reason: 'not-found' }, data]
  return [err, row]
}
```

- [ ] **Step 5: `clearEdit` 清空校验 token**

在 `clearEdit` 函数中 `activeErrorCellKey.value = undefined` 后追加：

```ts
clearValidateScope.value = undefined
clearValidateToken.value += 1
```

- [ ] **Step 6: return 中暴露新方法**

在 `return { ... }` 中追加：

```ts
    startEditRow,
    stopEditRow,
    saveEditRow,
```

- [ ] **Step 7: 检查 `applyOnSave` 已无引用**

Run: `rg "applyOnSave" packages/components/table/src packages/components/table/__tests__`

Expected: 无输出。

- [ ] **Step 8: 类型检查**

Run: `pnpm typecheck`

Expected: PASS。

- [ ] **Step 9: 提交**

```bash
git add packages/components/table/src/hooks/useEditable.ts
git commit -m "components: return data from table save APIs"
```

---

### Task 6: cell 提交、新增行与删除行写回内部数据源

**Files:**
- Modify: `packages/components/table/src/hooks/useEditable.ts`

- [ ] **Step 1: 实现 `commitCellEdit`**

在 `updateRowData` 后追加：

```ts
const commitCellEdit = (
  rowKey: Key,
  dataIndex: string | number | readonly (string | number)[],
  value: any,
) => {
  const originRecord = getRecordByKey(rowKey)
  if (!originRecord) return
  const nextRow = cloneDeep(originRecord)
  set(nextRow, dataIndex as string, value)
  updateRowData(rowKey, nextRow)
  emitDataSourceChange(rawData.value)
}
```

- [ ] **Step 2: 替换 provide 中的空实现**

把 Task 4 放入 provide 的：

```ts
    commitCellEdit: () => {},
```

改为：

```ts
    commitCellEdit,
```

- [ ] **Step 3: 替换 `addEditRow`**

把现有 `addEditRow` 整体替换为：

```ts
const addEditRow = (record: DefaultRecordType, position: 'top' | 'bottom' = 'bottom') => {
  if (shouldBlockEdit()) {
    rejectOnlyOne()
    return false
  }
  const rowKey = getRowKey.value(record, -1)
  if (rowKey === undefined || rowKey === null) return false

  if (isRowEdit.value) {
    editRowsMap.value[rowKey] = cloneDeep(record)
    triggerRef(editRowsMap)
    return startEdit(rowKey)
  }

  const nextRecord = cloneDeep(record)
  if (position === 'top') rawData.value.unshift(nextRecord)
  else rawData.value.push(nextRecord)
  triggerRef(rawData)
  emitDataSourceChange(rawData.value)
  return startEdit(rowKey)
}
```

- [ ] **Step 4: 新增 `removeEditRow`**

在 `addEditRow` 后追加：

```ts
const removeEditRow = (rowKey: Key): boolean => {
  const indexs = getIndexsByKey(rowKey)
  if (!indexs.length) return false

  if (indexs.length === 1) {
    rawData.value.splice(indexs[0]!, 1)
  } else {
    let current = rawData.value
    for (let i = 0; i < indexs.length - 1; i += 1) {
      const index = indexs[i]!
      if (i === indexs.length - 2) {
        current[index]?.children?.splice(indexs[indexs.length - 1]!, 1)
        break
      }
      current = (current[index]?.children ?? []) as DefaultRecordType[]
    }
  }

  delete editRowsMap.value[rowKey]
  triggerRef(editRowsMap)
  finishEdit(rowKey)
  triggerRef(rawData)
  emitDataSourceChange(rawData.value)
  return true
}
```

- [ ] **Step 5: return 中暴露 `removeEditRow`**

在 `return { ... }` 中追加：

```ts
    removeEditRow,
```

- [ ] **Step 6: 类型检查**

Run: `pnpm typecheck`

Expected: PASS。

- [ ] **Step 7: 提交**

```bash
git add packages/components/table/src/hooks/useEditable.ts
git commit -m "components: commit editable changes to internal data"
```

---

### Task 7: BodyEditCell 接入 cell 提交与 clearValidate

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx`

- [ ] **Step 1: 更新 import**

在 `import type` 区加入：

```ts
import type { EditableValidateScope } from '../../utils/editable'
```

把现有 `utils/editable` import 改为包含 `matchesValidateScope`：

```ts
import {
  getColumnEditable,
  getEditErrorDisplay,
  getColumnDefaultEdit,
  matchesValidateScope,
  withFullWidthStyle,
} from '../../utils/editable'
```

如果原文件已有 `withFullWidthStyle` 的其他 import，合并到同一条，不要重复导入。

- [ ] **Step 2: 增加 clearValidate watcher**

在 `watch(errorMessage, ...)` 后追加：

```ts
watch(
  () => [editableCtx.clearValidateToken.value, editableCtx.clearValidateScope.value] as const,
  ([, scope]) => {
    const target = {
      rowKey: props.rowKey,
      columnKey: props.column.columnKey,
    }
    if (!matchesValidateScope(scope as EditableValidateScope | undefined, target)) return
    errorList.value = []
    if (editableCtx.activeErrorCellKey.value === cellKey.value) {
      editableCtx.setActiveErrorCell(undefined)
    }
  },
)
```

- [ ] **Step 3: 替换 `onEditChange` 为校验通过后提交**

把现有 `onEditChange` 整体替换为：

```ts
const onEditChange = async (val: any, ...args: any[]) => {
  const valueSetter = config.value?.valueSetter
  if (valueSetter) {
    valueSetter(cellParams.value)
  } else {
    editProps.value?.onChange?.(val, ...args, cellParams.value)
    editOnListeners.value?.onChange?.(cellParams.value)
    updateEditRow()
  }

  const valid = await validateEdit()
  if (valid === true && !isRowEdit.value) {
    editableCtx.commitCellEdit(props.rowKey!, props.column.dataIndex!, editValue.value)
  }
}
```

- [ ] **Step 4: 类型检查**

Run: `pnpm typecheck`

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/components/Body/BodyEditCell.tsx
git commit -m "components: validate before cell commit"
```

---

### Task 8: expose、类型声明、文档与回归验证

**Files:**
- Modify: `packages/components/table/src/components/InteralTable.vue`
- Modify: `packages/components/table/src/components/Table.tsx`
- Modify: `packages/components/table/src/components/interface.ts`
- Modify: `docs/component/table.md`

- [ ] **Step 1: 更新 `TableExposeType`**

在 `packages/components/table/src/components/interface.ts` 中把：

```ts
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
  stopEdit: (rowKey: Key, columnKey?: Key) => boolean
  saveEdit: (rowKey?: Key) => Promise<boolean>
  validateEdit: (rowKey?: Key) => Promise<TablePromiseErrorData>
  getEditData: () => EditableChange[]
  clearEdit: () => void
  addEditRow: (record: DefaultRecordType, position?: 'top' | 'bottom') => boolean
```

替换为：

```ts
  startEdit: (rowKey: Key, columnKey?: Key) => boolean
  stopEdit: (rowKey: Key, columnKey?: Key) => boolean
  startEditRow: (rowKey: Key) => boolean
  stopEditRow: (rowKey: Key) => boolean
  saveEdit: (rowKey?: Key) => Promise<[EditableSaveError | undefined, DefaultRecordType[]]>
  saveEditRow: (rowKey: Key) => Promise<[EditableSaveError | undefined, DefaultRecordType]>
  validateEdit: (scope?: EditableValidateScope) => Promise<TablePromiseErrorData>
  validateAll: () => Promise<TablePromiseErrorData>
  clearValidate: (scope?: EditableValidateScope) => void
  getEditData: (rowKey?: Key) => EditableChange[]
  clearEdit: () => void
  addEditRow: (record: DefaultRecordType, position?: 'top' | 'bottom') => boolean
  removeEditRow: (rowKey: Key) => boolean
```

把同文件现有 type import：

```ts
import type { EditableChange, EditableColumnConfig, TableEditableConfig } from '../utils/editable'
```

改为：

```ts
import type {
  EditableChange,
  EditableColumnConfig,
  EditableSaveError,
  EditableValidateScope,
  TableEditableConfig,
} from '../utils/editable'
```

- [ ] **Step 2: 更新 `InteralTable.vue` expose**

把 `useProvideEditable` 的解构从：

```ts
    const {
      openEditor,
      closeEditor,
      startEdit,
      stopEdit,
      saveEdit,
      validateEdit,
      getEditData,
      clearEdit,
      addEditRow,
      isEditing,
    } = useProvideEditable(props, {
```

改为：

```ts
    const {
      openEditor,
      closeEditor,
      startEdit,
      stopEdit,
      startEditRow,
      stopEditRow,
      saveEdit,
      saveEditRow,
      validateEdit,
      validateAll,
      clearValidate,
      getEditData,
      clearEdit,
      addEditRow,
      removeEditRow,
      isEditing,
    } = useProvideEditable(props, {
```

在 `expose({ ... })` 中把现有可编辑相关 expose 扩展为：

```ts
      startEdit,
      stopEdit,
      startEditRow,
      stopEditRow,
      saveEdit,
      saveEditRow,
      validateEdit,
      validateAll,
      clearValidate,
      getEditData,
      clearEdit,
      addEditRow,
      removeEditRow,
```

同时确认 `useProvideTable` 透传的 `startEdit`、`stopEdit`、`saveEdit` 保持原有位置不变，不删除。

- [ ] **Step 3: 更新 `Table.tsx` expose 与 import**

在 `Table.tsx` 顶部 type import 中加入：

```ts
  EditableSaveError,
  EditableValidateScope,
```

路径从 `../utils/editable` 引入。

把 expose 中现有可编辑相关片段：

```ts
      startEdit: (rowKey: Key, columnKey?: Key) => {
        return tableRef.value?.startEdit(rowKey, columnKey)
      },
      stopEdit: (rowKey: Key, columnKey?: Key) => {
        return tableRef.value?.stopEdit(rowKey, columnKey)
      },
      saveEdit: (rowKey?: Key) => {
        return tableRef.value?.saveEdit(rowKey)
      },
      validateEdit: (rowKey?: Key) => {
        return tableRef.value?.validateEdit(rowKey)
      },
      getEditData: () => {
        return tableRef.value?.getEditData()
      },
      clearEdit: () => {
        return tableRef.value?.clearEdit()
      },
      addEditRow: (record: Record<string, any>, position?: 'top' | 'bottom') => {
        return tableRef.value?.addEditRow(record, position)
      },
```

替换为：

```ts
      startEdit: (rowKey: Key, columnKey?: Key) => {
        return tableRef.value?.startEdit(rowKey, columnKey)
      },
      stopEdit: (rowKey: Key, columnKey?: Key) => {
        return tableRef.value?.stopEdit(rowKey, columnKey)
      },
      startEditRow: (rowKey: Key) => {
        return tableRef.value?.startEditRow(rowKey)
      },
      stopEditRow: (rowKey: Key) => {
        return tableRef.value?.stopEditRow(rowKey)
      },
      saveEdit: (rowKey?: Key) => {
        return tableRef.value?.saveEdit(rowKey) as Promise<
          [EditableSaveError | undefined, Record<string, any>[]]
        >
      },
      saveEditRow: (rowKey: Key) => {
        return tableRef.value?.saveEditRow(rowKey) as Promise<
          [EditableSaveError | undefined, Record<string, any>]
        >
      },
      validateEdit: (scope?: EditableValidateScope) => {
        return tableRef.value?.validateEdit(scope)
      },
      validateAll: () => {
        return tableRef.value?.validateAll()
      },
      clearValidate: (scope?: EditableValidateScope) => {
        return tableRef.value?.clearValidate(scope)
      },
      getEditData: (rowKey?: Key) => {
        return tableRef.value?.getEditData(rowKey)
      },
      clearEdit: () => {
        return tableRef.value?.clearEdit()
      },
      addEditRow: (record: Record<string, any>, position?: 'top' | 'bottom') => {
        return tableRef.value?.addEditRow(record, position)
      },
      removeEditRow: (rowKey: Key) => {
        return tableRef.value?.removeEditRow(rowKey)
      },
```

- [ ] **Step 4: 更新文档配置表**

在 `docs/component/table.md` 的可编辑表格配置表中删除 `applyOnSave` 行，保留 `onSave` 行并把说明改为：

```md
| onSave | row 模式保存回调，返回 `false` 或 `{ success: false }` 可中止保存，不决定是否写回内部数据 | `(changes) => void \| boolean \| EditableSaveResult \| Promise<any>` | - |
```

- [ ] **Step 5: 更新文档实例方法表**

把 `docs/component/table.md` 中实例方法表相关行替换为：

```md
| startEditRow | 开始行编辑，仅 row 模式生效 | `(rowKey: Key) => boolean` |
| stopEditRow | 停止行编辑，仅 row 模式生效 | `(rowKey: Key) => boolean` |
| saveEdit | 校验并保存，返回内部完整数据源 | `(rowKey?: Key) => Promise<[err, dataSource]>` |
| saveEditRow | 校验并保存指定行，返回该行数据 | `(rowKey: Key) => Promise<[err, rowData]>` |
| validateEdit | 按 scope 校验全部/行/单元格 | `(scope?: { rowKey?, columnKey? }) => Promise<TablePromiseErrorData>` |
| validateAll | 校验全部编辑单元格 | `() => Promise<TablePromiseErrorData>` |
| clearValidate | 清空全部/行/单元格校验错误 | `(scope?: { rowKey?, columnKey? }) => void` |
| getEditData | 获取编辑变更 | `(rowKey?: Key) => EditableChange[]` |
| addEditRow | 新增编辑行 | `(record, position?) => boolean` |
| removeEditRow | 从内部数据源删除行 | `(rowKey: Key) => boolean` |
```

- [ ] **Step 6: 更新文档事件与 Form 示例**

在 Events 表中加入：

```md
| data-change | 内部 dataSource 发生变化 | `dataSource: RecordType[]` |
| update:dataSource | 内部 dataSource 发生变化，支持 `v-model:dataSource` | `dataSource: RecordType[]` |
```

在可编辑章节末尾加入：

````md
#### Form.Item 校验

表格不作为 Form 受控字段，不新增 `value` / `onChange`。Form 提交时通过 `Form.Item` 的 `rules.validator` 调用表格校验：

```ts
import { createProTableValidator } from '@pro-design-vue/components'

const rules = [{ validator: createProTableValidator(tableRef) }]

const onFinish = async () => {
  const result = await tableRef.value?.saveEdit()
  if (!result) return
  const [err, data] = result
  if (err) return
  // 提交 data
}
```
````

- [ ] **Step 7: 运行全量验证**

Run: `pnpm test:unit`

Expected: PASS。

Run: `pnpm typecheck`

Expected: PASS。

Run: `pnpm lint`

Expected: PASS 或仅有已知且与本次改动无关的告警。

Run: `pnpm build`

Expected: PASS。

- [ ] **Step 8: 浏览器回归**

在 `play/src/views/HomeView.vue` 中验证：

1. cell 模式修改后数据立即显示并触发下拉刷新不丢失。
2. row 模式编辑中 `props.dataSource` 不变，点击保存后父级绑定数据通过 `update:dataSource` 更新。
3. `v-model:dataSource` 不产生循环渲染。
4. inline/focused 错误展示、必填星号、Select 宽度和点击穿透仍正常。

Expected: 无控制台报错，无死循环，功能与改动前一致。

- [ ] **Step 9: 提交**

```bash
git add packages/components/table/src/components/InteralTable.vue packages/components/table/src/components/Table.tsx packages/components/table/src/components/interface.ts docs/component/table.md
git commit -m "components: expose editable data flow APIs"
```

---

### Task 9: 最终自检与差异清理

**Files:**
- Modify: 仅当发现遗漏时修改对应文件。

- [ ] **Step 1: 搜索旧 API 残留**

Run: `rg "applyOnSave|saveEdit: \\(rowKey\\?: Key\\) => Promise<boolean>|validateEdit: \\(rowKey\\?: Key\\)" packages/components/table docs/component/table.md`

Expected: 无输出。

- [ ] **Step 2: 搜索事件重复触发**

Run: `rg "emit\\('data-change'|emit\\('update:dataSource'" packages/components/table/src`

Expected: 只在 `emitDataSourceChange` 中出现两次。

- [ ] **Step 3: 搜索新 API 覆盖**

Run: `rg "startEditRow|stopEditRow|saveEditRow|validateAll|clearValidate|removeEditRow|createProTableValidator" packages/components/table docs/component/table.md`

Expected: 每个名称至少在类型、hook、expose、index 或文档中出现。

- [ ] **Step 4: 全量验证**

Run: `pnpm test:unit && pnpm typecheck && pnpm lint && pnpm build`

Expected: PASS。

- [ ] **Step 5: 最终提交（仅当 Step 1-4 产生修改）**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/src/utils/formValidator.ts packages/components/table/src/hooks/useEditable.ts packages/components/table/src/components/InteralTable.vue packages/components/table/src/components/Table.tsx packages/components/table/src/components/interface.ts packages/components/table/src/components/Body/BodyEditCell.tsx packages/components/table/index.ts packages/components/table/__tests__/editable.test.ts packages/components/table/__tests__/form-validator.test.ts docs/component/table.md
git commit -m "components: polish editable data flow"
```

If Step 1-4 produce no changes, do not create an empty commit.
