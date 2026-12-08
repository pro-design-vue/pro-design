# valueType 索引列修复 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复 ProTable `valueType: 'index' | 'indexBorder'` 的空值处理、跨页序号和优先级问题，并优化 `indexBorder` 数字在边框内的居中样式。

**Architecture:** `formatWithValueType` 在处理空值前优先处理索引类型；`BodyTextCell` 计算 `isIndexValueType`，在自定义渲染之后、`valueEnum` 之前直接走索引格式化，并传入 `pageIndex - 1`，使序号跨页连续。

**Tech Stack:** Vue 3、TypeScript、Vitepress、Node test runner。

---

### Task 1: 修复 formatter 的索引分支与样式

**Files:**
- Modify: `packages/components/table/src/utils/valueType.ts`
- Modify: `packages/components/table/__tests__/value-type.test.ts`

- [ ] **Step 1: 写失败测试**

在 `packages/components/table/__tests__/value-type.test.ts` 末尾新增：

```ts
test('formatWithValueType handles index valueTypes before empty values', () => {
  assert.equal(formatWithValueType(undefined, 'index', undefined, { index: 0 }), 1)
  assert.equal(formatWithValueType(null, 'index', undefined, { index: 9 }), 10)
  assert.equal(formatWithValueType('ignored', 'index', undefined, { index: 2 }), 3)
  assert.equal(formatWithValueType(undefined, 'text'), undefined)

  const bordered = formatWithValueType(undefined, 'indexBorder', undefined, { index: 0 })
  assert.equal(bordered.type, 'span')
  assert.equal(bordered.props?.style?.display, 'inline-flex')
  assert.equal(bordered.props?.style?.alignItems, 'center')
  assert.equal(bordered.props?.style?.justifyContent, 'center')
  assert.equal(bordered.props?.style?.minWidth, 24)
  assert.equal(bordered.props?.style?.height, 22)
  assert.equal(bordered.props?.style?.lineHeight, 1)
  assert.equal(bordered.children, '1')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```bash
cd /Users/shen/.config/superpowers/worktrees/pro-design-vue/value-type-index
pnpm test:unit 2>&1 | tail -30
```

Expected: FAIL，索引空值当前返回 `undefined` / `null`，且 `indexBorder` 样式不匹配。

- [ ] **Step 3: 修改 `formatWithValueType`**

把当前函数开头的空值判断和后面的 index 分支替换为：

```ts
export function formatWithValueType(
  value: any,
  valueType: string,
  options?: any,
  context: { index?: number; valueEnum?: Record<string, any> } = {},
): any {
  const normalized = normalizeValueType(valueType)

  if (normalized === 'index') return (context.index ?? 0) + 1
  if (normalized === 'indexBorder') {
    return createVNode(
      'span',
      {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 24,
          height: 22,
          padding: '0 5px',
          border: '1px solid #d9d9d9',
          borderRadius: 2,
          lineHeight: 1,
        },
      },
      String((context.index ?? 0) + 1),
    )
  }

  if (value === null || value === undefined || value === '') return value

  const valueEnum = normalizeDisplayOptions(options) ?? context.valueEnum
  const textValueEnum = toTextValueEnum(valueEnum)
```

然后删除文件后面原有的 `if (normalized === 'index') ...` 与 `if (normalized === 'indexBorder') ...` 两段，避免重复。

- [ ] **Step 4: 运行测试确认通过**

Run:

```bash
pnpm test:unit 2>&1 | tail -30
```

Expected: PASS，新增 1 个测试通过，全部测试通过。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/utils/valueType.ts packages/components/table/__tests__/value-type.test.ts
git commit -m "fix(components): handle index valueType before empty values"
```

---

### Task 2: 在 BodyTextCell 中启用跨页序号与优先级

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyTextCell.ts`

- [ ] **Step 1: 添加索引类型标记**

在：

```ts
  const valueType = resolveValueType(column?.valueType, props.item)
```

后面新增：

```ts
  const isIndexValueType = valueType === 'index' || valueType === 'indexBorder'
```

- [ ] **Step 2: 在 valueEnum 之前处理索引列**

把默认单元格分支中：

```ts
      if (cellRender.children) {
        cellValue = cellRender.children
      } else if (valueEnum) {
```

替换为：

```ts
      if (cellRender.children) {
        cellValue = cellRender.children
      } else if (isIndexValueType) {
        const display = formatWithValueType(undefined, valueType, undefined, {
          index: pageIndex - 1,
        })
        cellValue = display
      } else if (valueEnum) {
```

- [ ] **Step 3: 统一传 pageIndex**

把两处：

```ts
            index: rowIndex,
```

和：

```ts
          index: rowIndex,
```

都替换为：

```ts
            index: pageIndex - 1,
```

注意保持各自缩进。

- [ ] **Step 4: 类型检查**

Run:

```bash
pnpm typecheck:web
```

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/components/table/src/components/Body/BodyTextCell.ts
git commit -m "fix(components): use page index for valueType index"
```

---

### Task 3: 更新文档、示例与两处 skill

**Files:**
- Modify: `docs/component/table.md`
- Modify: `docs/examples/table/value-type.vue`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 更新索引列说明**

在 `docs/component/table.md` 的 valueType 表格中，把：

```md
| 展示型 | `index` | 当前行序号 |
| 展示型 | `indexBorder` | 带边框的当前行序号 |
```

改为：

```md
| 展示型 | `index` | 当前行序号，跨页连续，不需要 `dataIndex` |
| 展示型 | `indexBorder` | 带边框且数字居中的当前行序号，跨页连续，不需要 `dataIndex` |
```

在该章节的注意事项中新增一段：

```md
`index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽和 `customRender.children` 仍然优先。分页时使用跨页连续序号，无分页时等同于页内序号。
```

- [ ] **Step 2: 更新示例**

在 `docs/examples/table/value-type.vue` 的 `displayColumns` 中新增一列：

```ts
  { title: '无 dataIndex 索引', key: 'plainIndex', valueType: 'index', width: 110 },
```

把它放在 `index` 与 `indexBorder` 两列之间。

- [ ] **Step 3: 同步两处 skill**

在 `.codebuddy/skills/pro-design-components/docs/table.md` 和 `.agents/skills/pro-design-components/docs/table.md` 中同步 index/indexBorder 说明。

在 `.codebuddy/skills/pro-design-components/demo/table.md` 和 `.agents/skills/pro-design-components/demo/table.md` 中同步注意事项，并加入：

```vue
{
  title: '无 dataIndex 索引',
  key: 'plainIndex',
  valueType: 'index',
},
```

- [ ] **Step 4: 构建文档**

Run:

```bash
pnpm docs:build
```

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add docs/component/table.md docs/examples/table/value-type.vue .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(components): document valueType index behavior"
```

---

### Task 4: 全量回归

**Files:**
- No source changes.

- [ ] **Step 1: 单元测试**

Run:

```bash
pnpm test:unit 2>&1 | tail -20
```

Expected: PASS，测试数比改动前多 1 个。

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

Expected: PASS。若 `clean` 阶段因安全策略拒绝删除 `dist`，报告 NEEDS_CONTEXT，说明需要允许删除可再生成的 `dist`。

- [ ] **Step 4: 文档构建**

Run:

```bash
pnpm docs:build
```

Expected: PASS；允许既有的大 chunk 与循环 chunk 警告。

- [ ] **Step 5: 兼容性检查**

Run:

```bash
grep -R -n "indexBorder" docs/component/table.md docs/examples/table/value-type.vue | head -10
grep -R -n "pageIndex - 1" packages/components/table/src/components/Body/BodyTextCell.ts | head -10
```

Expected: 能找到 indexBorder 文档/示例和 `pageIndex - 1` 传参；`fieldType`、`copy`、`valueType` 未迁移。

- [ ] **Step 6: 提交格式化改动（如有）**

若回归产生格式化改动：

```bash
git add -A
git commit -m "style(components): apply hook formatting for valueType index"
```

若无改动，跳过。
