# Editable Cell Error Display Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add configurable required marks and cell validation error display modes for ProTable editable cells.

**Architecture:** Put display-mode resolution helpers in `editable.ts`; resolve the effective mode once in the editable context; keep `inline` rendering layout-free with absolutely positioned text; keep `focused` rendering limited to one active Popover via `activeErrorCellKey`.

**Tech Stack:** Vue 3, TypeScript, TSX, Ant Design Vue, existing ProTable hooks and theme-chalk styles.

---

### Task 1: Add error display types and helpers

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts:3-58`
- Test: `packages/components/table/__tests__/editable-display.test.ts`

- [ ] **Step 1: Write the failing test**

Create `packages/components/table/__tests__/editable-display.test.ts` with:

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getEditErrorDisplay,
  isColumnRequired,
} from '../src/utils/editable'

test('getEditErrorDisplay resolves column, table, global, then default', () => {
  assert.equal(
    getEditErrorDisplay(undefined, undefined, undefined),
    'inline',
  )
  assert.equal(
    getEditErrorDisplay(undefined, undefined, 'focused'),
    'focused',
  )
  assert.equal(
    getEditErrorDisplay(undefined, 'inline', 'focused'),
    'inline',
  )
  assert.equal(
    getEditErrorDisplay({ editErrorDisplay: 'focused' }, 'inline', 'focused'),
    'focused',
  )
})

test('isColumnRequired supports explicit required and static rules', () => {
  assert.equal(isColumnRequired({ editable: true }), false)
  assert.equal(
    isColumnRequired({ editable: { required: true } }),
    true,
  )
  assert.equal(
    isColumnRequired({ editable: { required: false, rules: [{ required: true }] } }),
    false,
  )
  assert.equal(
    isColumnRequired({ editable: { rules: [{ required: true }] } }),
    true,
  )
  assert.equal(
    isColumnRequired({ editable: { rules: () => [{ required: true }] } }),
    false,
  )
})
```

- [ ] **Step 2: Run the test to verify failure**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm exec tsx --test packages/components/table/__tests__/editable-display.test.ts
```

Expected: FAIL because `getEditErrorDisplay` and `isColumnRequired` are not exported.

- [ ] **Step 3: Implement the helpers**

In `packages/components/table/src/utils/editable.ts`, add the new type after `EditableTrigger`:

```ts
export type EditErrorDisplay = 'inline' | 'focused'
```

Add `editErrorDisplay` and `required` to `EditableColumnConfig`:

```ts
  required?: boolean
  editErrorDisplay?: EditErrorDisplay
```

Add `editErrorDisplay` to `TableEditableConfig`:

```ts
  editErrorDisplay?: EditErrorDisplay
```

Append the helpers after `getColumnEditable`:

```ts
export function getEditErrorDisplay(
  columnConfig?: EditableColumnConfig<any> | Record<string, never>,
  tableConfig?: EditErrorDisplay,
  globalConfig?: EditErrorDisplay,
): EditErrorDisplay {
  const value = (columnConfig as EditableColumnConfig<any> | undefined)?.editErrorDisplay
  return value ?? tableConfig ?? globalConfig ?? 'inline'
}

export function isColumnRequired(column?: {
  editable?: boolean | EditableColumnConfig<any>
}): boolean {
  const config = getColumnEditable(column?.editable)
  if (!config) return false

  if (typeof config.required === 'boolean') return config.required

  const rules = config.rules
  if (Array.isArray(rules)) {
    return rules.some((rule: any) => rule?.required === true)
  }

  return false
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm exec tsx --test packages/components/table/__tests__/editable-display.test.ts
```

Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable-display.test.ts
git commit -m "feat(components): add editable error display helpers"
```

---

### Task 2: Resolve display mode and active error cell in editable context

**Files:**
- Modify: `packages/components/config-provider/src/typing.ts:29-45`
- Modify: `packages/components/table/src/hooks/useEditable.ts:1-45`
- Modify: `packages/components/table/src/hooks/useEditable.ts:65-154`
- Modify: `packages/components/table/src/hooks/useEditable.ts:203-330`

- [ ] **Step 1: Add global config type**

In `packages/components/config-provider/src/typing.ts`, inside `table?: { ... }`, add:

```ts
    editErrorDisplay?: 'inline' | 'focused',
```

- [ ] **Step 2: Extend editable context**

In `packages/components/table/src/hooks/useEditable.ts`, change the editable utils import to:

```ts
import type { EditErrorDisplay, EditableChange, EditableMode, EditableTrigger } from '../utils/editable'
```

Add the config-provider import after the existing imports:

```ts
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
```

Add these fields to `EditableContextProps`:

```ts
  errorDisplay: ComputedRef<EditErrorDisplay>
  activeErrorCellKey: Ref<string | undefined>
  setActiveErrorCell: (cellKey?: string) => void
```

- [ ] **Step 3: Resolve table-level display mode**

Inside `useProvideEditable`, after `const config = computed(() => getTableEditable(props.editable))`, add:

```ts
  const { table: globalTableConfig } = useProConfigInject()
  const errorDisplay = computed<EditErrorDisplay>(
    () =>
      config.value?.editErrorDisplay ??
      globalTableConfig?.value?.editErrorDisplay ??
      'inline',
  )
  const activeErrorCellKey = shallowRef<string>()
  const setActiveErrorCell = (cellKey?: string) => {
    activeErrorCellKey.value = cellKey
  }
```

- [ ] **Step 4: Update validation to select the first error cell**

In `validateCells`, replace the return block:

```ts
    return {
      errors: errors.filter((item) => item.errorList?.length),
      errorMap: getErrorListMapByErrors(errors),
    }
```

with:

```ts
    const errorList = errors.filter((item) => item.errorList?.length)
    const firstError = errorList[0]
    setActiveErrorCell(
      firstError
        ? getCellKey(firstError.rowKey!, firstError.columnKey!)
        : undefined,
    )
    return {
      errors: errorList,
      errorMap: getErrorListMapByErrors(errors),
    }
```

- [ ] **Step 5: Clear active error cell when its editor closes**

In `closeEditor`, after `editCellKeys.value = ...`, add:

```ts
    if (activeErrorCellKey.value === cellKey) {
      activeErrorCellKey.value = undefined
    }
```

In `clearEdit`, add before `emitKeysChange()`:

```ts
    activeErrorCellKey.value = undefined
```

- [ ] **Step 6: Provide the new context values**

In the `provide(EditableKey, { ... })` block, add:

```ts
    errorDisplay,
    activeErrorCellKey,
    setActiveErrorCell,
```

- [ ] **Step 7: Run typecheck**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm typecheck
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/config-provider/src/typing.ts packages/components/table/src/hooks/useEditable.ts
git commit -m "feat(components): resolve editable error display config"
```

---

### Task 3: Render required mark in table header

**Files:**
- Modify: `packages/components/table/src/components/Header/HeaderCellTitle.vue:8-30`
- Modify: `packages/components/table/src/components/Header/HeaderCellTitle.vue:88-123`
- Modify: `packages/theme-chalk/src/table/table.less`

- [ ] **Step 1: Import required helper**

In `HeaderCellTitle.vue`, add this import after `ensureValidVNode`:

```ts
import { isColumnRequired } from '../../utils/editable'
```

- [ ] **Step 2: Add required computed**

In `setup(props)`, after `autoHeight`, add:

```ts
    const required = computed(() => isColumnRequired(props.column.originColumn))
```

In the returned object, add:

```ts
      required,
```

- [ ] **Step 3: Render the star**

In the template, replace:

```vue
      <component :is="title"></component>
```

with:

```vue
      <span v-if="required" :class="`${prefixCls}-required-mark`">*</span>
      <component :is="title"></component>
```

- [ ] **Step 4: Add star style**

In `packages/theme-chalk/src/table/table.less`, inside the table block near header cell styles, add:

```less
  &-required-mark {
    color: hsl(var(--pro-error));
    margin-inline-start: 4px;
  }
```

- [ ] **Step 5: Run lint and typecheck**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm lint && pnpm typecheck
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/src/components/Header/HeaderCellTitle.vue packages/theme-chalk/src/table/table.less
git commit -m "feat(components): show required mark in editable table header"
```

---

### Task 4: Render inline and focused validation errors

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:8-19`
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:57-116`
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx:211-249`
- Modify: `packages/theme-chalk/src/table/table.less`

- [ ] **Step 1: Add imports**

In `BodyEditCell.tsx`, add:

```ts
import { getCellKey } from '../utils/util'
import {
  getColumnDefaultEdit,
  getColumnEditable,
  getEditErrorDisplay,
  withFullWidthStyle,
} from '../../utils/editable'
```

Replace the existing `editable` import with the block above.

- [ ] **Step 2: Add computed display state**

After `const config = computed(() => getColumnEditable(props.column?.editable))`, add:

```ts
    const cellKey = computed(() =>
      getCellKey(props.rowKey!, props.column!.columnKey),
    )
    const errorMessage = computed(() => errorList.value?.[0]?.message)
    const errorDisplay = computed(() =>
      getEditErrorDisplay(config.value, editableCtx.errorDisplay.value),
    )
    const isInlineError = computed(() => errorDisplay.value === 'inline')
    const showPopover = computed(
      () =>
        !isInlineError.value &&
        !!errorMessage.value &&
        editableCtx.activeErrorCellKey.value === cellKey.value,
    )
    const showErrorIcon = computed(
      () =>
        !isInlineError.value &&
        !!errorMessage.value &&
        !showPopover.value,
    )
```

- [ ] **Step 3: Reserve input space only for inline errors**

Replace the `componentProps` computed body with:

```ts
    const componentProps = computed(() => {
      const propsConfig = config.value?.props
      const tmpProps = isFunction(propsConfig)
        ? propsConfig(cellParams.value)
        : { ...(propsConfig ?? {}) }
      delete tmpProps.onChange
      delete tmpProps.value
      delete tmpProps.options
      const objectStyle =
        tmpProps.style && typeof tmpProps.style === 'object' && !Array.isArray(tmpProps.style)
          ? tmpProps.style
          : {}
      return withFullWidthStyle({
        ...tmpProps,
        style: {
          ...objectStyle,
          ...(isInlineError.value && errorMessage.value ? { paddingRight: '104px' } : {}),
        },
      })
    })
```

- [ ] **Step 4: Replace the render body**

Replace the whole `return () => { ... }` in `BodyEditCell.tsx` with:

```tsx
    return () => {
      const Component = config.value?.component ?? Input
      const tmpListeners = { ...editOnListeners.value }
      delete tmpListeners.onChange

      const editor = (
        <div
          class={`${props.prefixCls}-cell-inner`}
          onFocusin={() => {
            if (errorMessage.value) editableCtx.setActiveErrorCell(cellKey.value)
          }}
          onFocusout={() => {
            if (editableCtx.activeErrorCellKey.value === cellKey.value) {
              editableCtx.setActiveErrorCell(undefined)
            }
          }}
        >
          <Component
            value={editValue.value}
            onUpdate:value={(value: any) => {
              editValue.value = value
              updateEditRow()
            }}
            onChange={onEditChange}
            {...componentProps.value}
            {...tmpListeners}
            options={options.value}
            loading={loading.value}
            status={errorMessage.value ? 'error' : undefined}
          />
          {isInlineError.value && errorMessage.value ? (
            <span
              class={`${props.prefixCls}-cell-error-inline`}
              title={errorMessage.value}
            >
              {errorMessage.value}
            </span>
          ) : null}
          {showErrorIcon.value ? (
            <span class={`${props.prefixCls}-cell-error-icon`}>!</span>
          ) : null}
        </div>
      )

      const cellNode = (
        <div
          {...cellProps.value}
          class={cellClass.value}
          tabindex="-1"
          role="cell"
          data-column-key={columnKey.value}
        >
          {isInlineError.value ? (
            editor
          ) : (
            <Popover
              open={showPopover.value}
              trigger="focus"
              placement="bottomLeft"
              overlayClassName={`${props.prefixCls}-cell-error`}
              content={errorMessage.value}
            >
              {editor}
            </Popover>
          )}
        </div>
      )

      return cellNode
    }
```

- [ ] **Step 5: Add inline and icon styles**

In `packages/theme-chalk/src/table/table.less`, add near the editable cell styles:

```less
  &-cell-error-inline {
    position: absolute;
    right: 8px;
    top: 50%;
    max-width: 96px;
    overflow: hidden;
    color: hsl(var(--pro-error));
    text-overflow: ellipsis;
    transform: translateY(-50%);
    user-select: none;
    white-space: nowrap;
  }

  &-cell-error-icon {
    position: absolute;
    right: 8px;
    top: 50%;
    color: hsl(var(--pro-error));
    font-weight: 700;
    pointer-events: none;
    transform: translateY(-50%);
    user-select: none;
  }
```

Ensure `.@{table-prefix-cls}-cell-inner` has `position: relative`; if the rule already exists, add the property there instead of duplicating the selector.

- [ ] **Step 6: Run lint and typecheck**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm lint && pnpm typecheck
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/src/components/Body/BodyEditCell.tsx packages/theme-chalk/src/table/table.less
git commit -m "feat(components): render editable cell validation errors"
```

---

### Task 5: Add documentation

**Files:**
- Modify: `docs/component/table.md`

- [ ] **Step 1: Document the new API**

Add a section describing:

```md
### 可编辑校验错误展示

- `editable.editErrorDisplay`: `inline | focused`，默认 `inline`
- 列 `editable.editErrorDisplay` 可覆盖表格和全局配置
- ConfigProvider 的 `table.editErrorDisplay` 可提供全局默认值
- 列 `editable.required` 控制表头必填星号；未设置时兼容静态 `rules` 中的 `required: true`
- `required: false` 优先于 `rules.required`
```

Add a short usage example:

```vue
<ProTable
  :editable="{ editErrorDisplay: 'focused' }"
  :columns="[
    {
      title: '姓名',
      dataIndex: 'name',
      editable: {
        required: true,
        rules: [{ required: true, message: '请输入姓名' }],
      },
    },
  ]"
/>
```

- [ ] **Step 2: Run markdown lint**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm lint
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add docs/component/table.md
git commit -m "docs: document editable error display option"
```

---

### Task 6: Full verification

**Files:** no source changes unless a verification failure is found.

- [ ] **Step 1: Run unit tests**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm test:unit
```

Expected: all tests pass.

- [ ] **Step 2: Browser verification**

Start the play app:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm --filter @pro-design-vue/play dev -- --port 3000
```

Verify:

1. A column with `editable.required: true` shows a red `*` before the header title.
2. A column with static `rules: [{ required: true }]` and no explicit `required` shows the star.
3. `required: false` hides the star even when rules contain `required: true`.
4. Default mode shows error text at the right edge of the cell, vertically centered, with no row-height change.
5. Error text cannot be selected with the mouse.
6. Long error text is ellipsized and `title` shows the full message on hover.
7. `focused` mode shows exactly one Popover when multiple cells are invalid.
8. Clicking save focuses the first invalid cell and shows its Popover.
9. Global, table, and column config precedence behaves as specified.

- [ ] **Step 3: Run full regression**

Run:

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm exec vue-tsc -p docs/tsconfig.json --noEmit
pnpm docs:build
```

Expected: all commands pass.

- [ ] **Step 4: Clean temporary visualization artifacts**

Append this line to `.gitignore` if it is not already present:

```gitignore
.superpowers/
```

Stop the brainstorming visual server with:

```bash
/Users/shen/.agents/skills/superpowers/brainstorming/scripts/stop-server.sh /Users/shen/Desktop/pro-design/pro-design-vue/.superpowers/brainstorm/43843-1796021113
```

Do not commit temporary mockup artifacts.
