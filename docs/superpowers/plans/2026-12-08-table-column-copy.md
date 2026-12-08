# 表格列一键复制 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 ProTable 列新增 `copy?: boolean`，让只读单元格整格点击即可复制原始单元格值，并复用 `ProClipboard` 的微前端 iframe 支持。

**Architecture:** 新增纯函数 `toClipboardText` 负责原始值到剪贴板字符串的转换；`BodyTextCell` 在默认只读单元格生成后、外层 Tooltip 之前用 `ProClipboard` 包装最终单元格 VNode；不改动搜索、编辑、`valueType`、`renderText`、`valueEnum` 语义。

**Tech Stack:** Vue 3、TypeScript、Ant Design Vue、`@vueuse/core`、`ProClipboard`、Node test runner、Vitepress。

---

### Task 1: 新增复制值序列化工具与测试

**Files:**
- Create: `packages/components/table/src/utils/copy.ts`
- Test: `packages/components/table/__tests__/copy-value.test.ts`

- [ ] **Step 1: 写失败测试**

Create `packages/components/table/__tests__/copy-value.test.ts`:

```ts
import assert from 'node:assert/strict'
import test from 'node:test'
import dayjs from 'dayjs'

import { toClipboardText } from '../src/utils/copy'

test('toClipboardText returns undefined for empty values', () => {
  assert.equal(toClipboardText(null), undefined)
  assert.equal(toClipboardText(undefined), undefined)
  assert.equal(toClipboardText(''), undefined)
})

test('toClipboardText serializes primitive values', () => {
  assert.equal(toClipboardText('abc'), 'abc')
  assert.equal(toClipboardText(123), '123')
  assert.equal(toClipboardText(true), 'true')
  assert.equal(toClipboardText(false), 'false')
})

test('toClipboardText serializes dayjs values', () => {
  assert.equal(
    toClipboardText(dayjs('2026-12-08 10:11:12')),
    '2026-12-08 10:11:12',
  )
  assert.equal(toClipboardText(dayjs('invalid')), undefined)
})

test('toClipboardText serializes arrays and objects', () => {
  assert.equal(toClipboardText([1, 'a']), '[1,"a"]')
  assert.equal(toClipboardText({ a: 1 }), '{"a":1}')
})

test('toClipboardText returns undefined when serialization fails', () => {
  const value: Record<string, any> = {}
  value.self = value
  assert.equal(toClipboardText(value), undefined)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```bash
cd /Users/shen/.config/superpowers/worktrees/pro-design-vue/table-column-copy
pnpm test:unit 2>&1 | tail -30
```

Expected: FAIL，提示找不到 `../src/utils/copy` 或 `toClipboardText`。

- [ ] **Step 3: 写最小实现**

Create `packages/components/table/src/utils/copy.ts`:

```ts
import dayjs from 'dayjs'

export function toClipboardText(value: any): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  if (dayjs.isDayjs(value)) {
    return value.isValid() ? value.format('YYYY-MM-DD HH:mm:ss') : undefined
  }

  if (Array.isArray(value) || typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return undefined
    }
  }

  return String(value)
}
```

- [ ] **Step 4: 运行测试确认通过**

Run:

```bash
pnpm test:unit 2>&1 | tail -30
```

Expected: PASS，新增 5 个测试全部通过。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/utils/copy.ts packages/components/table/__tests__/copy-value.test.ts
git commit -m "feat(components): add table cell copy text utility"
```

---

### Task 2: 给列类型添加 copy 配置

**Files:**
- Modify: `packages/components/table/src/components/interface.ts`

- [ ] **Step 1: 添加 copy 属性**

在 `ColumnType` 中 `valueType` 后新增：

```ts
  copy?: boolean
```

最终片段：

```ts
  search?: ProFormItemType
  valueType?: ValueType | ValueTypeResolver
  copy?: boolean
  colSpan?: number
```

- [ ] **Step 2: 类型检查**

Run:

```bash
pnpm typecheck:web
```

Expected: PASS。

- [ ] **Step 3: 提交**

```bash
git add packages/components/table/src/components/interface.ts
git commit -m "feat(components): add copy column option"
```

---

### Task 3: 在 BodyTextCell 中启用一键复制

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts`

- [ ] **Step 1: 添加 imports**

把顶部 import 区域改为包含以下内容：

```ts
import { useProConfigInject } from '@pro-design-vue/components/config-provider'
import { ProClipboard } from '@pro-design-vue/components/clipboard'
import { toClipboardText } from '../../utils/copy'
```

保留其他现有 import 不变。

- [ ] **Step 2: 保留原始值与复制文本**

把当前的 `value` 计算：

```ts
  const value = column!.dataIndex
    ? column!.renderText
      ? column!.renderText(get(item, column!.dataIndex), item, rowIndex, pageIndex)
      : get(item, column!.dataIndex)
    : undefined
```

替换为：

```ts
  const rawValue = column!.dataIndex ? get(item, column!.dataIndex) : undefined
  const copyText = column!.copy ? toClipboardText(rawValue) : undefined
  const value = column!.dataIndex
    ? column!.renderText
      ? column!.renderText(rawValue, item, rowIndex, pageIndex)
      : rawValue
    : undefined
```

- [ ] **Step 3: 记录自定义渲染标记**

在 `bodyCell` 初始化后：

```ts
  let bodyCell: VNode[] = (recordIndexs && tableSlotsContext.bodyCell?.(cellRenderArgs)) || []
```

紧接着新增：

```ts
  const hasCustomCell = !!ensureValidVNode(bodyCell) || !!cellRender.children
```

- [ ] **Step 4: 包装最终单元格 VNode**

在 `cellVNode = autoHeight ? withDirectives(...) : cellVNode` 之后、`let renderCellVNode: any = null` 之前新增：

```ts
  const shouldCopy =
    !!copyText &&
    columnKey !== SERIAL_NUMBER_COLUMN_KEY &&
    !hasCustomCell &&
    !tableContext.isEditing(rowKey!, columnKey)

  if (shouldCopy) {
    cellVNode = createVNode(ProClipboard, { text: copyText }, { default: () => cellVNode })
  }
```

- [ ] **Step 5: 类型检查**

Run:

```bash
pnpm typecheck:web
```

Expected: PASS。

- [ ] **Step 6: 提交**

```bash
git add packages/components/table/src/components/Body/BodyTextCell.ts
git commit -m "feat(components): copy table cell by click"
```

---

### Task 4: 补充文档、示例与 skill

**Files:**
- Modify: `docs/component/table.md`
- Create: `docs/examples/table/copy.vue`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: Column API 添加 copy 行**

在 `docs/component/table.md` 的 Column API 表格中新增：

```md
| copy | 只读单元格整格点击复制原始值；自定义渲染和编辑态不生效 | `boolean` | `false` |
```

- [ ] **Step 2: 新增复制示例文件**

Create `docs/examples/table/copy.vue`:

```vue
<script setup lang="ts">
import { ProTable, dayjs, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '文本',
    dataIndex: 'text',
    copy: true,
  },
  {
    title: '数字',
    dataIndex: 'number',
    copy: true,
  },
  {
    title: '日期',
    dataIndex: 'date',
    copy: true,
  },
  {
    title: '对象',
    dataIndex: 'json',
    copy: true,
  },
  {
    title: '不可复制',
    key: 'text-no-copy',
    dataIndex: 'text',
  },
]

const dataSource: ProTableProps['dataSource'] = [
  {
    id: 1,
    text: 'hello',
    number: 12345,
    date: dayjs('2026-12-08 10:11:12'),
    json: { a: 1, b: [2, 3] },
  },
]
</script>

<template>
  <ProTable
    row-key="id"
    :columns="columns"
    :data-source="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
  />
</template>
```

- [ ] **Step 3: 在表格文档添加示例引用**

在 `docs/component/table.md` 合适位置新增：

```md
### 一键复制

给列配置 `copy: true` 后，只读单元格整格点击即可复制原始单元格值。复制内容由原始值序列化得到：字符串原样复制，数字/布尔值转为字符串，dayjs 按 `YYYY-MM-DD HH:mm:ss` 格式化，数组/对象用 `JSON.stringify`。

`bodyCell` 插槽、`customRender.children`、编辑态和内建序号列不会启用复制。剪贴板不可用时保持原单元格；微前端 iframe 子应用复用 `ProClipboard` 的父窗口 navigator 能力。

::::demo

table/copy

::::
```

- [ ] **Step 4: 同步两处 skill 文档**

在以下文件的 `ProTable` 列 API 表格中加入同一行 `copy` 说明，并把上述「一键复制」章节精简版加入对应 demo 文档：

```text
.codebuddy/skills/pro-design-components/docs/table.md
.codebuddy/skills/pro-design-components/demo/table.md
.agents/skills/pro-design-components/docs/table.md
.agents/skills/pro-design-components/demo/table.md
```

精简版内容：

```md
## 一键复制

列配置 `copy: true` 后，只读单元格整格点击复制原始值。字符串原样，数字/布尔值用 `String`，dayjs 用 `YYYY-MM-DD HH:mm:ss`，数组/对象用 `JSON.stringify`。`bodyCell`、`customRender.children`、编辑态和序号列不启用复制。微前端复制复用 `ProClipboard` 的 `window.parent.navigator` 能力。
```

- [ ] **Step 5: 构建文档**

Run:

```bash
pnpm docs:build
```

Expected: PASS，`table/copy` demo 被正常编译。

- [ ] **Step 6: 提交**

```bash
git add docs/component/table.md docs/examples/table/copy.vue .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(components): document table column copy"
```

---

### Task 5: 全量回归

**Files:**
- No source changes.

- [ ] **Step 1: 单元测试**

Run:

```bash
pnpm test:unit 2>&1 | tail -20
```

Expected: PASS，测试数比改动前多 5 个。

- [ ] **Step 2: lint 与类型检查**

Run:

```bash
pnpm lint && pnpm typecheck
```

Expected: PASS。

- [ ] **Step 3: 组件库构建**

Run:

```bash
pnpm build
```

Expected: PASS。若 `clean` 阶段因安全策略拒绝删除 `dist`，在确认后允许删除可再生成的 `dist` 并重试。

- [ ] **Step 4: 文档构建**

Run:

```bash
pnpm docs:build
```

Expected: PASS；允许既有的大 chunk 与循环 chunk 警告。

- [ ] **Step 5: 检查兼容性**

Run:

```bash
grep -R -n "copy" packages/components/table/src/components/interface.ts | head -5
grep -R -n "ProClipboard" packages/components/table/src/components/Body/BodyTextCell.ts | head -5
```

Expected: 能找到列 `copy?: boolean` 与 `ProClipboard` 引用；`fieldType`、`valueType` 文档仍保留，未被迁移。

- [ ] **Step 6: 提交回归记录（如无文件变更则跳过）**

若回归中因格式化产生文件变更：

```bash
git add -A
git commit -m "style(components): apply hook formatting for table copy"
```

若无变更，不执行提交。
