# ProTable 重复 dataIndex 列自动消歧 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 ProTable 在没有显式 `key` 的列共用同一个 `dataIndex` 时自动生成唯一 `columnKey`，避免列定位被覆盖导致其中一列空白；同时把 `index` / `indexBorder` 示例改为不依赖 `dataIndex` 的纯展示列。

**Architecture:** 只在 `genProColumnToColumn` 的列转换阶段做一次 O(n) 计数扫描，对"无显式 key 且 dataIndex 重复"的列拼接 `[parentKey, dataIndex, columnsIndex]` 作为 key；`genColumnKey` 工具本身与其他调用点保持不变，下游从转换后的 `item.key` 派生，自动跟随。

**Tech Stack:** Vue 3、TypeScript、`node:test` + `node:assert/strict`、VitePress、pnpm。

---

### Task 1: 实现 columnKey 自动消歧并补单测

**Files:**
- Create: `packages/components/table/__tests__/column-key.test.ts`
- Modify: `packages/components/table/src/utils/genProColumnToColumn.ts:34-78`

- [ ] **Step 1: 写失败测试**

创建 `packages/components/table/__tests__/column-key.test.ts`，内容如下：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'
import { ref } from 'vue'

import { genProColumnToColumn } from '../src/utils/genProColumnToColumn'

const convert = (columns: any[], parents?: any) =>
  genProColumnToColumn(
    {
      columns,
      counter: { columnsMap: ref({}) } as any,
      rowKey: 'id',
      childrenColumnName: 'children',
    },
    parents,
  )

test('duplicate dataIndex without key gets unique column keys', () => {
  const columns = convert([
    { title: 'a', dataIndex: 'id', valueType: 'index', width: 80 },
    { title: 'b', dataIndex: 'id', valueType: 'indexBorder', width: 110 },
  ])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['id-0', 'id-1'],
  )
})

test('single dataIndex without key keeps its original key', () => {
  const columns = convert([{ title: 'a', dataIndex: 'name', width: 100 }])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['name'],
  )
})

test('explicit duplicate keys are left untouched', () => {
  const columns = convert([
    { title: 'a', key: 'x', dataIndex: 'id' },
    { title: 'b', key: 'x', dataIndex: 'id' },
  ])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['x', 'x'],
  )
})

test('columns without dataIndex or key still use positional keys', () => {
  const columns = convert([
    { title: 'a', valueType: 'index' },
    { title: 'b', valueType: 'indexBorder' },
  ])
  assert.deepEqual(
    columns.map((column) => column.key),
    ['0', '1'],
  )
})

test('nested duplicate dataIndex keys include the parent key', () => {
  const columns = convert([
    {
      title: 'group',
      key: 'group',
      children: [
        { title: 'a', dataIndex: 'id' },
        { title: 'b', dataIndex: 'id' },
      ],
    },
  ])
  const children = columns[0]!.children as any[]
  assert.deepEqual(
    children.map((column) => column.key),
    ['group-id-0', 'group-id-1'],
  )
})
```

- [ ] **Step 2: 运行测试确认 RED**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && pnpm test:unit`

Expected: 新增文件中第 1 条与第 5 条失败，实际 key 为 `['id', 'id']` / `['id', 'id']`（而不是带索引后缀）；其余 3 条通过。

- [ ] **Step 3: 实现最小修复**

在 `packages/components/table/src/utils/genProColumnToColumn.ts` 中，把 `const { columns, counter } = params` 之后到 `return columns` 之前插入计数扫描，并替换 `columnKey` 的生成表达式。改动后的完整函数如下：

```ts
export function genProColumnToColumn(
  params: ColumnToColumnParams,
  parents?: ColumnGroupType,
): ColumnToColumnReturnType {
  const { columns, counter } = params

  const dataIndexCounts = new Map<string, number>()
  columns?.forEach((columnProps) => {
    const { key, dataIndex } = columnProps as ColumnGroupType
    if (key || !dataIndex) return
    const rawKey = dataIndex.toString()
    dataIndexCounts.set(rawKey, (dataIndexCounts.get(rawKey) ?? 0) + 1)
  })

  return columns
    ?.map((columnProps, columnsIndex) => {
      const { key, dataIndex, disable, valueEnum, width } = columnProps as ColumnGroupType
      const rawKey = (key || dataIndex)?.toString()
      const isAmbiguous = !key && !!rawKey && (dataIndexCounts.get(rawKey) ?? 0) > 1
      const columnKey = genColumnKey(
        isAmbiguous
          ? [parents?.key, rawKey, columnsIndex]
              .filter((item) => item !== undefined && item !== '')
              .join('-')
          : rawKey,
        [parents?.key, columnsIndex].filter((item) => item !== undefined && item !== '').join('-'),
      )

      const config =
        counter.columnsMap.value[columnKey] ||
        ({
          fixed: columnProps.fixed,
        } as any)
      const tempColumns = {
        index: columnsIndex,
        key: columnKey,
        ...columnProps,
        valueEnum,
        fixed: config.fixed,
        width: config.width ?? width,
        disable: config.disable ?? disable,
        children: (columnProps as ColumnGroupType).children
          ? genProColumnToColumn(
              {
                ...params,
                columns: (columnProps as ColumnGroupType)?.children ?? [],
              },
              { ...columnProps, key: columnKey } as ColumnGroupType,
            )
          : undefined,
      }
      return omitUndefinedAndEmptyArr(tempColumns)
    })
    ?.filter((item) => !item.hideInTable) as unknown as (ColumnType & {
    index?: number
  })[]
}
```

文件顶部的 imports 与类型定义保持不变，不需要新增或删除 import。

- [ ] **Step 4: 运行测试确认 GREEN**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && pnpm test:unit`

Expected: 全部通过（新增 5 条 + 原有 169 条 = 174 条，0 fail）。

- [ ] **Step 5: 同步修复 `useContainer.defaultColumnKeyMap`**

新增 `packages/components/table/src/utils/buildDefaultColumnKeyMap.ts`，封装与 `genProColumnToColumn` 相同的消歧规则（无显式 key 且 dataIndex 重复时生成 `<dataIndex>-<index>`）。

修改 `packages/components/table/src/hooks/useContainer.ts`：
- 从 `../utils/buildDefaultColumnKeyMap` 导入 `buildDefaultColumnKeyMap`；
- 移除内联的 key 生成逻辑，`defaultColumnKeyMap` 改为 `computed(() => buildDefaultColumnKeyMap(props.columns, props.columnsState?.defaultValue))`。

新增 `packages/components/table/__tests__/default-column-key-map.test.ts`，覆盖：
- 重复 `dataIndex` 生成 `id-0` / `id-1` 并携带 `fixed` / `disable` / `show`；
- 单一 `dataIndex`、显式 `key`、无 `dataIndex` 列的 key 不变；
- `columnsState.defaultValue` 以消歧后的 key 参与合并。

- [ ] **Step 6: 运行测试确认 GREEN**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && pnpm test:unit`

Expected: 全部通过（新增 10 条 + 原有 169 条 = 179 条，0 fail）。

- [ ] **Step 7: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/__tests__/column-key.test.ts packages/components/table/__tests__/default-column-key-map.test.ts packages/components/table/src/utils/genProColumnToColumn.ts packages/components/table/src/utils/buildDefaultColumnKeyMap.ts packages/components/table/src/hooks/useContainer.ts
git commit -m "fix(components): disambiguate duplicate dataIndex column keys"
```

---

### Task 2: 示例改为纯 valueType 列并同步文档

**Files:**
- Modify: `docs/examples/table/value-type.vue:175-182`
- Modify: `docs/component/table.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 移除示例两列的 dataIndex 与 key**

把 `docs/examples/table/value-type.vue` 中 `displayColumns` 的前两项改为：

```ts
const displayColumns: ProTableColumnType[] = [
  { title: 'index', valueType: 'index', width: 80 },
  { title: 'indexBorder', valueType: 'indexBorder', width: 110 },
  { title: 'color', dataIndex: 'color', valueType: 'color', width: 140 },
  { title: 'avatar', dataIndex: 'avatar', valueType: 'avatar', width: 90 },
  { title: 'image', dataIndex: 'image', valueType: 'image', width: 90 },
  { title: 'progress', dataIndex: 'progress', valueType: 'progress', width: 180 },
]
```

注意：只改前两项，其余四项保持原样。当前工作区中前两项带有 `key: 'index'` / `key: 'indexBorder'` 和 `dataIndex: 'id'`，必须全部移除。

- [ ] **Step 2: 更新五个文档文件中的 key 约束**

在以下五个文件中，找到上一轮新增的段落：

```md
同一张表同时配置 `index` 与 `indexBorder`（或其他共用 `dataIndex` 的列）时，必须为每列指定不同的 `key`；若 `columnKey` 重复，列定位会互相覆盖，导致其中一列空白。
```

替换为：

```md
无显式 `key` 且 `dataIndex` 重复的列会自动生成唯一列标识（`dataIndex` + 列索引），无需强制指定 `key`。若需要稳定的持久化配置（列宽、显隐、排序），仍推荐显式指定 `key`。`index` / `indexBorder` 不需要 `dataIndex`。
```

五个文件分别是：
- `docs/component/table.md`
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

每个文件中该段落只出现一次，直接精确替换即可。

- [ ] **Step 3: 构建校验**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && pnpm docs:build`

Expected: 构建成功，无 TypeScript 报错。

- [ ] **Step 4: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add docs/examples/table/value-type.vue docs/component/table.md .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(components): make index columns dataIndex-free"
```

---

### Task 3: 全量回归与浏览器验收

**Files:** 无代码改动，仅验证。

- [ ] **Step 1: 静态检查与单测**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm test:unit
pnpm lint
pnpm typecheck
```

Expected: 179/179 单测通过，lint 与 typecheck 均无错误。

- [ ] **Step 2: 重建文档并重启预览服务**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
pnpm docs:build
ps aux | grep -E "vitepress serve .*5001" | grep -v grep
```

杀掉旧的 5001 预览进程，然后：

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue/docs
nohup ./node_modules/.bin/vitepress serve . --port 5001 > /tmp/pd-docs-serve.log 2>&1 &
sleep 4
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:5001/component/table
```

Expected: `200`。

- [ ] **Step 3: 浏览器验收示例**

用 `agent-browser` 打开 `http://127.0.0.1:5001/component/table`，先定位包含 `indexBorder` 表头的 `.pro-table-wrapper`，再断言：

```js
[...w.querySelectorAll('.pro-table-body-cell')].slice(0, 2).map(c => ({
  text: c.textContent,
  style: c.getAttribute('style'),
}))
```

Expected: 第一项 `text: '1'`、`style` 含 `width: 80px; left: 0px;`；第二项 `text: '1'`、`style` 含 `width: 110px; left: 80px;`，且内容包含浅蓝 pill 的 `span`。第二行同理为 `2` / `2`。

同时确认 `.ant-rate` 的计算样式 `paddingLeft` 仍为 `0px`（回归保护上一轮修复）。

验收结束后执行 `agent-browser close`。

- [ ] **Step 4: 检查工作区**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git status --short
```

Expected: 输出为空（工作区干净）。若 pre-commit 格式化钩子留下改动，使用 `git commit --amend --no-edit` 并入上一个提交。

---

## 自审记录

- **Spec 覆盖**：背景与目标 → Task 1；判定规则与改写格式 → Task 1 Step 3；下游跟随 → Task 1 不改 `genColumnKey` 的说明；示例调整 → Task 2 Step 1；测试计划 5 条 → Task 1 Step 1 的 5 个测试；文档/技能同步 → Task 2 Step 2；验证 → Task 3。
- **占位符扫描**：无 TBD / TODO / "类似 Task N" 等占位内容；每个代码步骤均给出完整代码。
- **类型一致性**：`genProColumnToColumn` 的参数名 `params` / `parents`、`counter.columnsMap`、`rawKey`、`isAmbiguous` 在测试与实现中一致；`columnKey` 与 `key` 的使用与现有 `Table.tsx` 派生逻辑一致。
