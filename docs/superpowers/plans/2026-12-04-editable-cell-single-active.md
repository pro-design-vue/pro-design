# 可编辑表格单元格单激活模式 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 cell 模式新增 `singleActive` 开关，让大批量单元格默认普通渲染，仅激活的单元格挂载表单项，失焦自校验退出、失败保持。

**Architecture:** `TableEditableConfig` 新增配置；`useEditable` 暴露 `singleActive` 与单元格退出方法；`BodyCell.vue` 在 singleActive 下忽略 defaultEdit/keepEdit；`BodyEditCell.tsx` 挂载后自动聚焦，并在编辑容器上监听 focusout 自行校验退出。新增 `isFocusOutsideEditor` 工具函数封装弹层排除判定。

**Tech Stack:** Vue 3 TSX、ant-design-vue、Node test runner、pnpm

---

### Task 1: 配置类型与焦点判定工具函数

**Files:**
- Modify: `packages/components/table/src/utils/editable.ts`
- Test: `packages/components/table/__tests__/editable.test.ts`

- [ ] **Step 1: 写失败测试**

在 `editable.test.ts` 顶部 import 增加 `isFocusOutsideEditor`，并追加：

```ts
test('isFocusOutsideEditor detects focus outside editor container', () => {
  const container = document.createElement('div')
  const inside = document.createElement('input')
  container.appendChild(inside)
  document.body.appendChild(container)

  assert.equal(isFocusOutsideEditor({ relatedTarget: inside } as FocusEvent, container), false)
  const outside = document.createElement('button')
  document.body.appendChild(outside)
  assert.equal(isFocusOutsideEditor({ relatedTarget: outside } as FocusEvent, container), true)
  assert.equal(isFocusOutsideEditor({ relatedTarget: null } as FocusEvent, container), true)

  const dropdown = document.createElement('div')
  dropdown.className = 'ant-select-dropdown'
  document.body.appendChild(dropdown)
  assert.equal(isFocusOutsideEditor({ relatedTarget: dropdown } as FocusEvent, container), false)

  container.remove(); outside.remove(); dropdown.remove()
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm test:unit`
Expected: FAIL - `isFocusOutsideEditor is not a function`

- [ ] **Step 3: 实现配置字段与工具函数**

在 `TableEditableConfig` 接口新增：

```ts
  singleActive?: boolean
```

在 `getTableEditable` 返回对象中新增 `singleActive: false` 默认值。

在文件末尾追加：

```ts
const POPUP_SELECTOR = [
  '[class*="-dropdown"]',
  '[class*="-popup"]',
  '[class*="-popover"]',
  '[class*="-tooltip"]',
  '.ant-select-dropdown',
  '.ant-picker-dropdown',
  '.ant-cascader-menu',
].join(',')

export function isFocusOutsideEditor(
  event: FocusEvent,
  container: HTMLElement | null,
): boolean {
  const target = event.relatedTarget
  if (!target || !(target instanceof Node)) return true
  if (container?.contains(target)) return false
  if (target instanceof Element && target.closest(POPUP_SELECTOR)) return false
  return true
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm test:unit`
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/utils/editable.ts packages/components/table/__tests__/editable.test.ts
git commit -m "feat(table): add singleActive config and focus-outside helper"
```

---

### Task 2: useEditable 暴露 singleActive 与退出方法

**Files:**
- Modify: `packages/components/table/src/hooks/useEditable.ts`

- [ ] **Step 1: 在 `EditableContextProps` 接口新增字段**

```ts
  singleActive: ComputedRef<boolean>
  exitCellEdit: (rowKey: Key, columnKey: Key) => void
```

- [ ] **Step 2: 在计算区新增**

```ts
  const singleActive = computed(
    () => !isRowEdit.value && !!config.value?.singleActive,
  )
```

- [ ] **Step 3: 新增 exitCellEdit（放在 closeEditor 定义之后）**

```ts
  const exitCellEdit = (rowKey: Key, columnKey: Key) => {
    const cellKey = getCellKey(rowKey, columnKey)
    closeEditor(cellKey)
    if (editingCells.value[cellKey]) {
      delete editingCells.value[cellKey]
      triggerRef(editingCells)
    }
  }
```

说明：`closeEditor` 只对非 persistent 单元格删除编辑注册，singleActive 下需要强制删除，避免已退出的单元格仍参与 `validateAll()`。

- [ ] **Step 4: 在 provide 与 return 中暴露**

provide 对象新增 `singleActive, exitCellEdit`；return 对象新增 `singleActive, exitCellEdit`。

- [ ] **Step 5: createDefaultEditableContext 补默认值**

```ts
    singleActive: computed(() => false),
    exitCellEdit: () => {},
```

- [ ] **Step 6: 验证**

Run: `pnpm typecheck && pnpm lint`
Expected: PASS

- [ ] **Step 7: 提交**

```bash
git add packages/components/table/src/hooks/useEditable.ts
git commit -m "feat(table): expose singleActive and exitCellEdit"
```

---

### Task 3: BodyCell 在 singleActive 下忽略常驻编辑

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyCell.vue`

- [ ] **Step 1: 修改 isEditing 计算（替换现有 75-80 行）**

```ts
    const isEditing = computed(() => {
      if (!editable.value) return false
      if (isRowEdit.value) return editableCtx.editKeys.value.includes(props.rowKey!)
      if (editableCtx.singleActive.value) {
        return editableCtx.isEditing(props.rowKey!, props.column.columnKey)
      }
      if (config.value?.keepEdit || defaultEdit.value) return true
      return editableCtx.isEditing(props.rowKey!, props.column.columnKey)
    })
```

- [ ] **Step 2: 验证**

Run: `pnpm typecheck && pnpm lint`
Expected: PASS

- [ ] **Step 3: 提交**

```bash
git add packages/components/table/src/components/Body/BodyCell.vue
git commit -m "feat(table): singleActive ignores defaultEdit and keepEdit"
```

---

### Task 4: BodyEditCell 自动聚焦与失焦自校验退出

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyEditCell.tsx`

- [ ] **Step 1: import 新增 nextTick 和工具函数**

```ts
import { defineComponent, ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { isFocusOutsideEditor } from '../../utils/editable'
```

- [ ] **Step 2: 新增编辑器 ref 与容器 ref（放在 editValue 定义后）**

```ts
    const editorRef = ref<any>()
    const editorContainerRef = ref<HTMLElement>()
```

- [ ] **Step 3: 新增自动聚焦与失焦处理函数（放在 onMounted 之前）**

```ts
    const focusEditor = async () => {
      await nextTick()
      const instance = editorRef.value
      if (instance && typeof instance.focus === 'function') {
        instance.focus()
        return
      }
      const container = editorContainerRef.value
      const focusable = container?.querySelector<HTMLElement>(
        'input, textarea, [tabindex]:not([tabindex="-1"])',
      )
      focusable?.focus()
    }

    const handleFocusOut = async (event: FocusEvent) => {
      if (!editableCtx.singleActive.value) return
      if (!isFocusOutsideEditor(event, editorContainerRef.value)) return
      const valid = await validateEdit()
      if (valid === true) {
        editableCtx.exitCellEdit(props.rowKey!, props.column.columnKey!)
      }
    }
```

- [ ] **Step 4: onMounted 中在 setEditingCell 之后添加自动聚焦**

在 `onMounted` 回调末尾追加：

```ts
      if (editableCtx.singleActive.value) focusEditor()
```

- [ ] **Step 5: JSX 绑定 ref 与 focusout**

给编辑容器 `div` 增加：

```tsx
          ref={editorContainerRef}
          onFocusout={handleFocusOut}
```

给 `<Component>` 增加：

```tsx
            ref={editorRef}
```

- [ ] **Step 6: 验证**

Run: `pnpm typecheck && pnpm lint && pnpm test:unit`
Expected: PASS

- [ ] **Step 7: 提交**

```bash
git add packages/components/table/src/components/Body/BodyEditCell.tsx
git commit -m "feat(table): auto focus and focusout self-validation for singleActive cells"
```

---

### Task 5: 文档与 skill 同步

**Files:**
- Modify: `docs/component/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/form.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/form.md`

- [ ] **Step 1: 表格文档表格属性区新增 `singleActive` 行**

在 `editErrorDisplay` 行后追加：

```md
| singleActive  | cell 模式下同时只激活一个单元格，校验失败保持编辑态；开启后忽略 defaultEdit/keepEdit | `boolean` | `false` |
```

- [ ] **Step 2: 表格文档可编辑组件小节追加说明**

```md
大批量可编辑单元格建议设置 `editable.singleActive: true`：所有单元格默认普通渲染，点击/双击才挂载表单项并自动聚焦；失焦时单元格自行校验，通过则退出、失败则保持编辑态，期间可继续激活其他单元格。该开关仅对 cell 模式生效，开启后会忽略列级 `defaultEdit` 与 `keepEdit` 的常驻效果。
```

- [ ] **Step 3: 两处 skill 的 docs/table.md 同步同样的配置行与说明**

- [ ] **Step 4: 两处 skill 的 demo/form.md 追加一条要点**

```md
- 大批量可编辑单元格用 `editable.singleActive: true`：默认普通渲染，点击激活并自动聚焦，失焦自检通过退出、失败保持；仅 cell 模式生效，开启后 `defaultEdit`/`keepEdit` 不再常驻。
```

- [ ] **Step 5: 构建验证**

Run: `pnpm docs:build`
Expected: PASS

- [ ] **Step 6: 提交**

```bash
git add docs/component/table.md .agents/skills/pro-design-components .codebuddy/skills/pro-design-components
git commit -m "docs(table): document singleActive editable cell mode"
```

---

### Task 6: 浏览器实测与完整验证

**Files:** 无源码改动

- [ ] **Step 1: 启动文档服务并打开可编辑组件示例**

Run: `pnpm docs:dev --port 5173`，访问 `http://localhost:<port>/component/form`

- [ ] **Step 2: 准备实测场景**

在 `editable-components` 示例的 ProTable 上临时通过浏览器 devtools 设置 `singleActive`（或在示例源码中临时加配置，验证后还原），确认：
  - 初始渲染 `document.querySelectorAll('.pro-table-cell-editing').length === 0`
  - 点击单元格后数量变为 1，且 `document.activeElement` 是编辑组件内的 input

- [ ] **Step 3: 验证失焦退出与失败保持**

  - 编辑一个无校验错误的单元格，点击表格标题使其失焦 → 编辑态退出
  - 清空一个必填单元格，失焦 → 保持编辑态且出现错误三角
  - 点击其他单元格 → 新单元格激活，失败单元格仍保持
  - 修正失败单元格后失焦 → 退出

- [ ] **Step 4: 完整验证**

Run: `pnpm test:unit && pnpm lint && pnpm typecheck && pnpm docs:build`
Expected: all PASS

- [ ] **Step 5: 提交实测用的临时改动（如有）或确认还原**

```bash
git status --short
```

---

## Spec coverage check

- 配置 `singleActive` → Task 1、2
- 仅 cell 模式生效 → Task 2
- 忽略 defaultEdit/keepEdit → Task 3
- 点击激活 → 现有 `startEdit` + Task 3
- 自动聚焦 → Task 4 Step 2/3/4/5
- focusout 自校验退出/失败保持 → Task 4 Step 3/5
- 弹层排除判定 → Task 1
- 不主动校验其他单元格 → Task 4（handleFocusOut 只处理自身）
- 失败单元格与其他单元格并存 → Task 2 `exitCellEdit` 只退出自身
- validateAll 不受影响 → Task 2 只在 exit 时移除自身注册
- row 模式忽略 → Task 2 singleActive computed
- 文档/skill → Task 5
- 测试 → Task 1、4、6
