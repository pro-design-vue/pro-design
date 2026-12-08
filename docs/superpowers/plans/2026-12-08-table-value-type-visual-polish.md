# valueType 展示视觉优化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 优化 ProTable valueType 只读展示：indexBorder 浅蓝 pill、color 色块增强、rate 星级收紧、slider 改为进度条 + 数值、image hover 只显示眼睛图标，并更新示例展示 autoHeight。

**Architecture:** 所有改动集中在 `packages/components/table/src/utils/valueType.ts` 的 VNode props/style；不新增 CSS 类，不改单元格 padding，不改搜索/编辑/复制/索引逻辑。

**Tech Stack:** Vue 3、TypeScript、Ant Design Vue、`@ant-design/icons-vue`、Vitepress、Node test runner。

---

### Task 1: 更新 valueType 展示样式与测试

**Files:**
- Modify: `packages/components/table/src/utils/valueType.ts`
- Modify: `packages/components/table/__tests__/value-type.test.ts`

- [ ] **Step 1: 更新测试期望**

把测试文件顶部 import 改为：

```ts
import { Image, Rate } from 'ant-design-vue'
```

把 `formatWithValueType formats display values` 中以下断言：

```ts
  assert.equal(formatWithValueType('#1677ff', 'color').type, 'span')
  assert.equal(formatWithValueType(4.5, 'rate').type, Rate)
  assert.equal(formatWithValueType(60, 'slider').type, Slider)
```

替换为：

```ts
  const color = formatWithValueType('#1677ff', 'color')
  assert.equal(color.type, 'span')
  assert.equal(color.props?.style?.gap, 8)
  assert.equal(color.children?.[0]?.props?.style?.width, 18)
  assert.equal(color.children?.[0]?.props?.style?.height, 18)
  assert.equal(color.children?.[0]?.props?.style?.border, '1px solid rgba(0, 0, 0, 0.18)')
  assert.equal(color.children?.[0]?.props?.style?.boxShadow, '0 1px 3px rgba(0, 0, 0, 0.18)')

  const rate = formatWithValueType(4.5, 'rate')
  assert.equal(rate.type, Rate)
  assert.equal(rate.props?.style?.fontSize, 16)
  assert.equal(rate.props?.style?.lineHeight, 1)
  assert.equal(rate.props?.style?.margin, 0)

  const slider = formatWithValueType(60, 'slider')
  assert.equal(slider.type, 'span')
  assert.equal(slider.props?.style?.display, 'inline-flex')
  assert.equal(slider.props?.style?.gap, 8)
  assert.ok(Array.isArray(slider.children))
  assert.equal(slider.children?.[1]?.children, '60')

  const image = formatWithValueType('/table.png', 'image')
  assert.equal(image.type, Image)
  assert.equal(typeof image.props?.previewMask, 'function')
```

把 `formatWithValueType handles index valueTypes before empty values` 中 indexBorder 样式断言：

```ts
  assert.equal(bordered.props?.style?.minWidth, 24)
  assert.equal(bordered.props?.style?.height, 22)
  assert.equal(bordered.props?.style?.lineHeight, 1)
```

替换为：

```ts
  assert.equal(bordered.props?.style?.minWidth, 28)
  assert.equal(bordered.props?.style?.height, 24)
  assert.equal(bordered.props?.style?.padding, '0 8px')
  assert.equal(bordered.props?.style?.border, '1px solid #91caff')
  assert.equal(bordered.props?.style?.background, '#e6f4ff')
  assert.equal(bordered.props?.style?.color, '#1677ff')
  assert.equal(bordered.props?.style?.borderRadius, 6)
  assert.equal(bordered.props?.style?.fontWeight, 600)
  assert.equal(bordered.props?.style?.lineHeight, 1)
```

- [ ] **Step 2: 运行测试确认失败**

Run:

```bash
cd /Users/shen/.config/superpowers/worktrees/pro-design-vue/value-type-visual-polish
pnpm test:unit 2>&1 | tail -40
```

Expected: FAIL，当前样式与断言不一致。

- [ ] **Step 3: 更新 imports**

把：

```ts
import { Avatar, Image, Progress, Rate, Slider } from 'ant-design-vue'
```

改为：

```ts
import { EyeOutlined } from '@ant-design/icons-vue'
import { Avatar, Image, Progress, Rate } from 'ant-design-vue'
```

- [ ] **Step 4: 更新 indexBorder 样式**

把 `indexBorder` 分支的 style 对象改为：

```ts
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 28,
          height: 24,
          padding: '0 8px',
          border: '1px solid #91caff',
          background: '#e6f4ff',
          color: '#1677ff',
          borderRadius: 6,
          fontWeight: 600,
          lineHeight: 1,
        },
```

- [ ] **Step 5: 更新 color 样式**

把 `color` 分支改为：

```ts
  if (normalized === 'color') {
    return createVNode(
      'span',
      { style: { display: 'inline-flex', alignItems: 'center', gap: 8 } },
      [
        createVNode('span', {
          style: {
            display: 'inline-block',
            width: 18,
            height: 18,
            borderRadius: 4,
            backgroundColor: String(value),
            border: '1px solid rgba(0, 0, 0, 0.18)',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.18)',
          },
        }),
        createVNode('span', null, String(value)),
      ],
    )
  }
```

- [ ] **Step 6: 更新 rate 与 slider**

把 `rate` 和 `slider` 分支改为：

```ts
  if (normalized === 'rate') {
    const number = toFiniteNumber(value)
    if (number === undefined) return value
    return createVNode(Rate, {
      value: number,
      allowHalf: true,
      disabled: true,
      style: { fontSize: 16, lineHeight: 1, margin: 0 },
    })
  }
  if (normalized === 'slider') {
    const number = toFiniteNumber(value)
    if (number === undefined) return value
    const percent = Math.min(100, Math.max(0, number))
    return createVNode(
      'span',
      { style: { display: 'inline-flex', alignItems: 'center', gap: 8 } },
      [
        createVNode(
          'span',
          {
            style: {
              display: 'inline-block',
              width: 96,
              height: 6,
              background: '#f5f5f5',
              borderRadius: 3,
              overflow: 'hidden',
            },
          },
          [
            createVNode('span', {
              style: {
                display: 'block',
                width: `${percent}%`,
                height: '100%',
                background: '#1677ff',
              },
            }),
          ],
        ),
        createVNode('span', { style: { color: '#1677ff', fontWeight: 600 } }, String(number)),
      ],
    )
  }
```

- [ ] **Step 7: 更新 image hover 遮罩**

把 `image` 分支改为：

```ts
  if (normalized === 'image') {
    return createVNode(Image, {
      src: value,
      width: 32,
      height: 32,
      preview: { src: value },
      previewMask: () =>
        createVNode(
          'span',
          {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 16,
            },
          },
          [createVNode(EyeOutlined)],
        ),
    })
  }
```

- [ ] **Step 8: 运行测试确认通过**

Run:

```bash
pnpm test:unit 2>&1 | tail -40
```

Expected: PASS，169/169 通过。

- [ ] **Step 9: 类型检查**

Run:

```bash
pnpm typecheck:web
```

Expected: PASS。

- [ ] **Step 10: 提交**

```bash
git add packages/components/table/src/utils/valueType.ts packages/components/table/__tests__/value-type.test.ts
git commit -m "fix(components): polish valueType visual display"
```

---

### Task 2: 更新示例、文档与两处 skill

**Files:**
- Modify: `docs/component/table.md`
- Modify: `docs/examples/table/value-type.vue`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 更新示例列**

在 `docs/examples/table/value-type.vue` 的 `textColumns` 中把：

```ts
  { title: 'jsonCode', dataIndex: 'jsonCode', valueType: 'jsonCode', width: 220 },
```

改为：

```ts
  { title: 'jsonCode', dataIndex: 'jsonCode', valueType: 'jsonCode', autoHeight: true, width: 220 },
```

在 `displayColumns` 中删除这一行：

```ts
  { title: '无 dataIndex 索引', key: 'plainIndex', valueType: 'index', width: 110 },
```

- [ ] **Step 2: 更新官方文档**

在 `docs/component/table.md` 的 valueType 章节更新对应描述：

```md
| 展示型 | `indexBorder` | 浅蓝 pill 样式的当前行序号，跨页连续，不需要 `dataIndex` |
| 展示型 | `color` | 18×18 色块 + 色值 |
| 展示型 | `rate` | 紧凑只读星级，支持半星 |
| 展示型 | `slider` | 只读进度条 + 数值 |
| 展示型 | `image` | antdv `Image`，hover 只显示眼睛图标 |

本轮视觉优化不改单元格左右 padding；星级尺寸与外边距收紧只作用于 valueType 的只读星级展示。
```

- [ ] **Step 3: 同步两处 skill**

在 `.codebuddy/skills/pro-design-components/docs/table.md` 和 `.agents/skills/pro-design-components/docs/table.md` 同步上述valueType 表格行和说明。

在 `.codebuddy/skills/pro-design-components/demo/table.md` 和 `.agents/skills/pro-design-components/demo/table.md` 同步相同的展示说明，并保留现有示例代码块。

- [ ] **Step 4: 构建文档**

Run:

```bash
pnpm docs:build
```

Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add docs/component/table.md docs/examples/table/value-type.vue .codebuddy/skills/pro-design-components/docs/table.md .codebuddy/skills/pro-design-components/demo/table.md .agents/skills/pro-design-components/docs/table.md .agents/skills/pro-design-components/demo/table.md
git commit -m "docs(components): polish valueType examples"
```

---

### Task 3: 全量回归

**Files:**
- No source changes.

- [ ] **Step 1: 单元测试**

Run:

```bash
pnpm test:unit 2>&1 | tail -20
```

Expected: PASS，169/169。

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
grep -R -n "无 dataIndex 索引" docs/examples/table/value-type.vue || echo "removed"
grep -R -n "autoHeight: true" docs/examples/table/value-type.vue | head -5
grep -R -n "previewMask" packages/components/table/src/utils/valueType.ts | head -5
```

Expected: `无 dataIndex 索引` 已删除；jsonCode 列有 `autoHeight: true`；image 有 `previewMask`。

- [ ] **Step 6: 提交格式化改动（如有）**

若回归产生格式化改动：

```bash
git add -A
git commit -m "style(components): apply hook formatting for valueType visual polish"
```

若无改动，跳过。
