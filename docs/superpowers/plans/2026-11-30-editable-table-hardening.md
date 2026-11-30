# Editable Table Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden ProTable editing with visible row validation, per-row default cell editing, single-row edit mode, row insertion demos, valueEnum documentation, and virtual-scroll-safe state handling.

**Architecture:** Keep editable state centralized in `useEditable.ts`. Store public arrays for compatibility and internal sets for O(1) lookups. Keep validator registrations alive for the lifetime of an open cell key rather than the mounted editor, so virtual scrolling cannot lose validation or save context. Limit non-virtual rendering separately from virtual rendering.

**Tech Stack:** Vue 3, TypeScript, VitePress, Ant Design Vue, `node:test` via `tsx`.

---

### Task 1: Extend editable types and normalizers

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts:17-54`
- Modify: `packages/components/table/src/utils/editable.ts:64-76`
- Test: `packages/components/table/__tests__/editable.test.ts`

- [ ] **Step 1: Write failing tests for `defaultEdit` functions and `onlyOne`**

Add imports and tests to `packages/components/table/__tests__/editable.test.ts`:

```ts
import {
  getColumnDefaultEdit,
  getColumnEditable,
  getTableEditable,
  withFullWidthStyle,
} from '../src/utils/editable'
```

Append:

```ts
test('getColumnDefaultEdit supports boolean and function forms', () => {
  const context = {
    value: '',
    record: { id: 1 },
    recordIndexs: [0],
    column: { dataIndex: 'name' },
    updateValue: () => {},
  }

  assert.equal(getColumnDefaultEdit({ defaultEdit: true }, context), true)
  assert.equal(getColumnDefaultEdit({ defaultEdit: false }, context), false)
  assert.equal(
    getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 1 }, context),
    true,
  )
  assert.equal(
    getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 2 }, context),
    false,
  )
})

test('getTableEditable trims initial edit keys when onlyOne is enabled', () => {
  const result = getTableEditable({ onlyOne: true, defaultEditKeys: [1, 2, 3] })

  assert.equal(result?.onlyOne, true)
  assert.deepEqual(result?.editKeys, [1])
})
```

- [ ] **Step 2: Run tests and verify they fail**

Run:

```bash
pnpm exec tsx --test packages/components/table/__tests__/editable.test.ts
```

Expected: FAIL because `getColumnDefaultEdit` is not exported and `onlyOne` is not returned.

- [ ] **Step 3: Implement the types and helpers**

In `packages/components/table/src/utils/editable.ts`, change `defaultEdit`:

```ts
defaultEdit?: boolean | ((context: EditableContext<T>) => boolean)
```

Add to `TableEditableConfig<T>`:

```ts
onlyOne?: boolean
onOnlyOneReject?: (keys: EditableKey[]) => void
```

Add helper after `getColumnEditable`:

```ts
export function getColumnDefaultEdit<T extends Record<string, any>>(
  config: EditableColumnConfig<T> | Record<string, never> | undefined,
  context: EditableContext<T>,
): boolean {
  const value = (config as EditableColumnConfig<T> | undefined)?.defaultEdit
  return typeof value === 'function' ? value(context) : !!value
}
```

Replace `getTableEditable` with:

```ts
export function getTableEditable<T>(
  editable?: boolean | TableEditableConfig<T>,
): TableEditableConfig<T> | undefined {
  if (!editable) return undefined
  const config = editable === true ? {} : editable
  const editKeys = config.editKeys ?? config.defaultEditKeys ?? []
  return {
    mode: 'cell',
    trigger: 'click',
    applyOnSave: true,
    onlyOne: false,
    ...config,
    editKeys: config.onlyOne ? editKeys.slice(0, 1) : editKeys,
  }
}
```

- [ ] **Step 4: Run tests and verify they pass**

Run:

```bash
pnpm exec tsx --test packages/components/table/__tests__/editable.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable.test.ts
git commit -m "feat(components): support function defaultEdit and onlyOne config"
```

---

### Task 2: Harden editable state management

**Files:**
- Modify: `packages/components/table/src/hooks/useEditable.ts:1-321`

- [ ] **Step 1: Update imports and context contract**

Replace the import block with:

```ts
import type { ComputedRef, InjectionKey, Ref, ShallowRef } from 'vue'
import type {
  DefaultRecordType,
  ErrorListObjectType,
  GetRowKey,
  Key,
  ProTableProps,
  TableEditingCell,
  TableErrorListMap,
  TablePromiseErrorData,
} from '../components/interface'
import type { EditableChange, EditableMode, EditableTrigger } from '../utils/editable'

import { computed, inject, provide, shallowRef, triggerRef } from 'vue'
import { message } from 'ant-design-vue'
import { cloneDeep } from '@pro-design-vue/utils'
import { getTableEditable } from '../utils/editable'
import { getCellKey } from '../utils/util'
```

Replace `EditableContextProps.setEditingCell` with:

```ts
setEditingCell: (cell: TableEditingCell) => void
```

- [ ] **Step 2: Replace eager default context with lazy factory**

Replace the final `useInjectEditable` implementation with:

```ts
function createDefaultEditableContext(): EditableContextProps {
  return {
    enabled: computed(() => false),
    mode: computed<EditableMode>(() => 'cell'),
    trigger: computed<EditableTrigger>(() => 'click'),
    editCellKeys: shallowRef<string[]>([]),
    editKeys: shallowRef<Key[]>([]),
    editRowsMap: shallowRef<Record<Key, Record<string, any>>>({}),
    openEditor: () => {},
    closeEditor: () => {},
    setEditingCell: () => {},
    isEditing: () => false,
    startEdit: () => false,
  }
}

export const useInjectEditable = () => {
  return inject<EditableContextProps | null>(EditableKey, null) ?? createDefaultEditableContext()
}
```

- [ ] **Step 3: Replace state initialization and remove the editable prop watcher**

Replace lines `59-74` with:

```ts
  const editCellKeys = shallowRef<string[]>([])
  const editKeys = shallowRef<Key[]>([...(config.value?.editKeys ?? [])])
  const editRowsMap = shallowRef<Record<Key, Record<string, any>>>({})
  const editingCells = shallowRef<Record<string, TableEditingCell>>({})

  const editCellKeySet = shallowRef(new Set<string>())
  const editKeySet = shallowRef(new Set<Key>(editKeys.value))

  const syncEditKeySets = () => {
    editCellKeySet.value = new Set(editCellKeys.value)
    editKeySet.value = new Set(editKeys.value)
  }
```

Delete the entire `watch(() => props.editable, ...)` block.

- [ ] **Step 4: Use sets for editing checks and keep validators registered**

Replace `isEditing`, `openEditor`, `closeEditor`, and `setEditingCell` with:

```ts
  const emitKeysChange = () => config.value?.onChange?.(editKeys.value)

  const isEditing = (rowKey: Key, columnKey?: Key) => {
    if (columnKey !== undefined) {
      return editCellKeySet.value.has(getCellKey(rowKey, columnKey))
    }
    return editKeySet.value.has(rowKey)
  }

  const openEditor = (cellKey: string) => {
    if (!editCellKeySet.value.has(cellKey)) {
      editCellKeys.value = [...editCellKeys.value, cellKey]
      syncEditKeySets()
    }
  }

  const closeEditor = (cellKey: string) => {
    editCellKeys.value = editCellKeys.value.filter((key) => key !== cellKey)
    syncEditKeySets()
    if (editingCells.value[cellKey]) {
      delete editingCells.value[cellKey]
      triggerRef(editingCells)
    }
  }

  const setEditingCell = (cell: TableEditingCell) => {
    const cellKey = getCellKey(cell.rowKey, cell.columnKey)
    editingCells.value[cellKey] = cell
    triggerRef(editingCells)
  }
```

- [ ] **Step 5: Normalize error-map keys and row filtering**

Replace `getErrorListMapByErrors` key construction:

```ts
      const key = getCellKey(rowKey!, columnKey!)
```

Replace the `validateCells` filter:

```ts
    const cellKeys = Object.keys(editingCells.value).filter((cellKey) =>
      rowKey === undefined ? true : editingCells.value[cellKey]!.rowKey === rowKey,
    )
```

- [ ] **Step 6: Add onlyOne guard and enforce it in startEdit/addEditRow**

Add these helpers immediately before `startEdit`:

```ts
  const shouldBlockEdit = () =>
    isRowEdit.value && !!config.value?.onlyOne && editKeys.value.length > 0

  const rejectOnlyOne = () => {
    const keys = [...editKeys.value]
    if (config.value?.onOnlyOneReject) {
      config.value.onOnlyOneReject(keys)
    } else {
      message.warning('同一时间只能编辑一行')
    }
  }
```

Replace `startEdit` with:

```ts
  const startEdit = (rowKey: Key, columnKey?: Key) => {
    if (!enabled.value) return false
    if (columnKey !== undefined) {
      openEditor(getCellKey(rowKey, columnKey))
      return true
    }
    if (isRowEdit.value && !editKeys.value.includes(rowKey)) {
      if (shouldBlockEdit()) {
        rejectOnlyOne()
        return false
      }
      editKeys.value = [...editKeys.value, rowKey]
      syncEditKeySets()
      editRowsMap.value[rowKey] = cloneDeep(getRecordByKey(rowKey))
      triggerRef(editRowsMap)
      emitKeysChange()
    }
    return true
  }
```

Replace `addEditRow` with:

```ts
  const addEditRow = (record: DefaultRecordType, position: 'top' | 'bottom' = 'bottom') => {
    if (shouldBlockEdit()) {
      rejectOnlyOne()
      return false
    }
    const rowKey = getRowKey.value(record, -1)
    if (rowKey === undefined || rowKey === null) return false
    if (position === 'top') rawData.value.unshift(record)
    else rawData.value.push(record)
    triggerRef(rawData)
    return startEdit(rowKey)
  }
```

- [ ] **Step 7: Keep sets in sync on stop/clear**

In `stopEdit`, after assigning the filtered `editKeys.value`, add:

```ts
      syncEditKeySets()
```

In `clearEdit`, replace the whole function with:

```ts
  const clearEdit = () => {
    editCellKeys.value = []
    editKeys.value = []
    editRowsMap.value = {}
    editingCells.value = {}
    syncEditKeySets()
    triggerRef(editingCells)
    emitKeysChange()
  }
```

- [ ] **Step 8: Run typecheck and commit**

Run:

```bash
pnpm typecheck
```

Expected: PASS.

```bash
git add packages/components/table/src/hooks/useEditable.ts
git commit -m "perf(components): harden editable state and single-row guard"
```

---

### Task 3: Remove unused editable injection from BodyRow

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyRow.vue:66-81,320-330`

- [ ] **Step 1: Remove the unused editable context**

Delete:

```ts
    const { mode, editKeys } = useInjectEditable()
    const isRowEdit = computed(() => mode.value === 'row')
```

Delete the entire `isCurrentEditRow` computed block.

Delete `isCurrentEditRow,` from the setup return object.

- [ ] **Step 2: Remove the now-unused import**

If `useInjectEditable` is no longer referenced in this file, remove it from the import list.

- [ ] **Step 3: Verify and commit**

Run:

```bash
pnpm typecheck
```

Expected: PASS.

```bash
git add packages/components/table/src/components/Body/BodyRow.vue
git commit -m "perf(components): drop unused editable injection in body rows"
```

---

### Task 4: Evaluate defaultEdit per cell in BodyCell

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyCell.vue:12-18,43-102,83-94`

- [ ] **Step 1: Update imports**

Replace:

```ts
import { defineComponent, computed, watch, onMounted } from 'vue'
```

with:

```ts
import { defineComponent, computed } from 'vue'
```

Replace:

```ts
import { getColumnEditable } from '../../utils/editable'
```

with:

```ts
import { getColumnDefaultEdit, getColumnEditable } from '../../utils/editable'
```

- [ ] **Step 2: Remove raw openEditor helper**

Delete:

```ts
    const openEditor = () => editableCtx.openEditor(key.value)
    const closeEditor = () => editableCtx.closeEditor(key.value)
```

Keep `closeEditor` if used by the template; otherwise remove both.

- [ ] **Step 3: Add defaultEdit evaluation and simplify isEditing**

After `cellParams`, add:

```ts
    const defaultEdit = computed(() => getColumnDefaultEdit(config.value, cellParams.value))
```

Replace `isEditing` with:

```ts
    const isEditing = computed(() => {
      if (!editable.value) return false
      if (isRowEdit.value) return editableCtx.editKeys.value.includes(props.rowKey!)
      if (config.value?.keepEdit || defaultEdit.value) return true
      return editableCtx.isEditing(props.rowKey!, props.column.columnKey)
    })
```

- [ ] **Step 4: Route cell clicks through startEdit**

In `onCellEvent`, replace:

```ts
        openEditor()
```

with:

```ts
        editableCtx.startEdit(props.rowKey!, props.column.columnKey)
```

- [ ] **Step 5: Remove defaultEdit mount/key watchers**

Delete:

```ts
    watch(key, () => {
      if (config.value?.defaultEdit && !isRowEdit.value) openEditor()
    })

    onMounted(() => {
      if (config.value?.defaultEdit && !isRowEdit.value) openEditor()
    })
```

- [ ] **Step 6: Run typecheck and commit**

Run:

```bash
pnpm typecheck
```

Expected: PASS.

```bash
git add packages/components/table/src/components/Body/BodyCell.vue
git commit -m "feat(components): evaluate defaultEdit per cell"
```

---

### Task 5: Keep validators alive when editors unmount

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:173-206`

- [ ] **Step 1: Change mount registration**

In `onMounted`, replace:

```ts
      editableCtx.setEditingCell(
        {
          recordIndexs: recordIndexs.value,
          column: props.column,
          rowKey: props.rowKey!,
          originRecord: props.item,
          rowIndex: props.rowIndex,
          columnKey: props.column.columnKey!,
          validateEdit,
        },
        true,
      )
```

with:

```ts
      editableCtx.setEditingCell({
        recordIndexs: recordIndexs.value,
        column: props.column,
        rowKey: props.rowKey!,
        originRecord: props.item,
        rowIndex: props.rowIndex,
        columnKey: props.column.columnKey!,
        validateEdit,
      })
```

- [ ] **Step 2: Stop unregistering on unmount**

In `onUnmounted`, delete the `editableCtx.setEditingCell(..., false)` call and keep only:

```ts
    onUnmounted(() => {
      config.value?.onEdited?.(cellParams.value)
    })
```

- [ ] **Step 3: Run typecheck and commit**

Run:

```bash
pnpm typecheck
```

Expected: PASS.

```bash
git add packages/components/table/src/components/Body/BodyEditCell.tsx
git commit -m "fix(components): retain editor validators across virtual scroll"
```

---

### Task 6: Restore full rendering for non-virtual tables

**Files:**
- Modify: `packages/components/table/src/utils/virtual.ts`
- Modify: `packages/components/table/src/hooks/useData.ts:14,45`
- Test: `packages/components/table/__tests__/virtual.test.ts`

- [ ] **Step 1: Write failing tests**

Add `getTableSliceEndIndex` to the import in `packages/components/table/__tests__/virtual.test.ts`.

Append:

```ts
test('getTableSliceEndIndex keeps the full range for non-virtual tables', () => {
  assert.equal(getTableSliceEndIndex({ virtual: false, virtualMaxCount: 10 }, 0, 5000), 5001)
})

test('getTableSliceEndIndex applies the cap for virtual tables', () => {
  assert.equal(getTableSliceEndIndex({ virtual: true, virtualMaxCount: 10 }, 5, 5000), 15)
})
```

- [ ] **Step 2: Run tests and verify they fail**

Run:

```bash
pnpm exec tsx --test packages/components/table/__tests__/virtual.test.ts
```

Expected: FAIL because `getTableSliceEndIndex` is not exported.

- [ ] **Step 3: Implement the helper**

Append to `packages/components/table/src/utils/virtual.ts`:

```ts
export function getTableSliceEndIndex(
  props: { virtual?: boolean; virtualMaxCount?: number },
  startIndex: number,
  endIndex: number,
): number {
  return props.virtual ? getVirtualSliceLimit(props, startIndex, endIndex) : endIndex + 1
}
```

- [ ] **Step 4: Use the helper in useData**

Replace:

```ts
import { getVirtualSliceLimit } from '../utils/virtual'
```

with:

```ts
import { getTableSliceEndIndex } from '../utils/virtual'
```

Replace:

```ts
      const lastIndex = getVirtualSliceLimit(_props, startIndex.value, endIndex.value)
```

with:

```ts
      const lastIndex = getTableSliceEndIndex(_props, startIndex.value, endIndex.value)
```

- [ ] **Step 5: Run tests and commit**

Run:

```bash
pnpm exec tsx --test packages/components/table/__tests__/virtual.test.ts
```

Expected: PASS.

```bash
git add packages/components/table/src/utils/virtual.ts packages/components/table/src/hooks/useData.ts packages/components/table/__tests__/virtual.test.ts
git commit -m "fix(components): avoid capping non-virtual table rendering"
```

---

### Task 7: Update docs and demos

**Files:**
- Modify: `docs/component/table.md`
- Modify: `docs/examples/table/editable.vue`
- Modify: `docs/examples/table/cell-editable.vue`

- [ ] **Step 1: Update table-level config docs**

In the table-level editable config table, add rows:

```md
| onlyOne         | 行编辑模式下同时只允许一行处于编辑态，新增/切换会被阻止并提示 | `boolean`                                                  | `false`  |
| onOnlyOneReject | `onlyOne` 阻止编辑时触发，未配置时使用默认提示               | `(keys: Key[]) => void`                                    | -        |
```

- [ ] **Step 2: Update column-level config docs**

Replace the `defaultEdit` row with:

```md
| defaultEdit   | 单元格默认进入编辑态，仅在单元格模式生效，支持按行数据判断 | `boolean \| (context) => boolean`                          | `false` |
```

Add after the config table:

```md
Select 编辑器未传 `editable.props.options` 时会自动使用列的 `valueEnum` 生成选项，优先级为 `request 结果 > props.options > valueEnum`。显式传入 `options: []` 表示不展示选项，不会回退到 `valueEnum`。`valueEnum` 的 key 为字符串，数字类型的值需要使用字符串 key 才能正确回显。
```

- [ ] **Step 3: Update the row editing demo**

In `docs/examples/table/editable.vue`:

- Import `Space` from `ant-design-vue`.
- Add state:

```ts
const validateResult = ref('')
const nextId = ref(4)
```

- Replace `saveEdit` with:

```ts
const saveEdit = async (key: string | number) => {
  const success = await tableRef.value?.saveEdit(key)
  validateResult.value = success ? '保存成功' : '保存失败'
}
```

- Add:

```ts
const addRow = () => {
  const success = tableRef.value?.addEditRow({
    id: nextId.value++,
    name: '新用户',
    age: 20,
    email: 'new@example.com',
    status: '1',
  })
  validateResult.value = success ? '已新增并进入编辑' : '请先保存或取消当前编辑行'
}
```

- Add an email rule to the email column:

```ts
editable: {
  component: Input,
  trigger: 'dblclick',
  rules: [{ pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' }],
},
```

- Replace the `:editable` binding with:

```vue
    :editable="{
      mode: 'row',
      onlyOne: true,
      editKeys,
      onChange: (keys) => (editKeys = keys),
      onValidate: (result) => {
        validateResult.value = result.errors.length ? `校验失败：${result.errors.length} 项` : ''
      },
      onSave: (changes) => console.log('save', changes),
    }"
```

- Replace the self-closing `<ProTable />` with a toolbar slot:

```vue
  >
    <template #toolbarActions>
      <Space>
        <AButton type="primary" @click="addRow">新增行</AButton>
        <span>{{ validateResult }}</span>
      </Space>
    </template>
  </ProTable>
```

- [ ] **Step 4: Update the cell editing demo**

In `docs/examples/table/cell-editable.vue`, replace the name column `editable` block with:

```ts
    editable: {
      component: Input,
      defaultEdit: ({ record }) => record.id === 1,
      rules: [{ required: true, message: '请输入姓名' }],
    },
```

Replace the status column `editable` block with:

```ts
    editable: {
      component: Select,
    },
```

- [ ] **Step 5: Update demo descriptions**

In `docs/component/table.md`, replace the row-editing paragraph with:

```md
每行操作列提供「编辑 / 保存 / 取消」按钮；示例开启 `onlyOne`，已有行编辑时会阻止新增或切换并提示。校验失败会阻止保存，并在表格上方显示结果。
```

Replace the cell-editing paragraph with:

```md
所有配置 `editable` 的数据列均可编辑，编辑器默认占满单元格宽度；示例使用 `defaultEdit` 让第一行按行数据默认进入编辑态，并在顶部提供校验和保存按钮。
```

- [ ] **Step 6: Run docs typecheck and commit**

Run:

```bash
pnpm exec vue-tsc -p docs/tsconfig.json --noEmit
```

Expected: PASS.

```bash
git add docs/component/table.md docs/examples/table/editable.vue docs/examples/table/cell-editable.vue
git commit -m "docs(docs): demonstrate editable table enhancements"
```

---

### Task 8: Full regression and browser verification

**Files:** none

- [ ] **Step 1: Run all automated checks**

Run sequentially:

```bash
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm exec vue-tsc -p docs/tsconfig.json --noEmit
pnpm docs:build
```

Expected: all commands exit 0. `docs:build` may keep existing chunk-size warnings.

- [ ] **Step 2: Start docs server and open Table page**

Run:

```bash
nohup pnpm docs:dev --host 127.0.0.1 --port 5173 > /tmp/pro-design-docs-vue.log 2>&1 & echo $!
```

Use the printed local port from the log with `playwright-cli` and open `/component/table`.

- [ ] **Step 3: Verify row demo**

Expected:

- Every row has `编辑`; clicking it enters row edit mode.
- Entering edit mode on a second row or clicking `新增行` shows the single-row warning and does not add a row.
- Clearing the name or entering an invalid email then clicking `保存` shows validation failure and keeps edit mode.
- A valid save writes back and exits edit mode.

- [ ] **Step 4: Verify cell demo**

Expected:

- First row name cell renders as an editor without clicking.
- Other rows' name cells render as text until clicked.
- Status column uses `valueEnum` options without explicit `props.options`.
- Editing a cell, scrolling it out of view, clicking `校验全部`, then `保存全部` validates and saves the edit.

- [ ] **Step 5: Verify non-virtual rendering**

Open a non-virtual table demo with more than 2000 rows or use a temporary browser evaluation on an existing page. Confirm the DOM contains rows beyond index 2000.

- [ ] **Step 6: Clean up temporary browser artifacts and commit if any docs fixes were needed**

Remove `.playwright-cli` snapshots and temporary YAML files created during verification. If verification required source changes, commit them with the appropriate conventional type and scope.
