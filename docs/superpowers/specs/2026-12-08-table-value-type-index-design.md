# valueType 索引列修复设计

## 背景

ProTable 的 `valueType: 'index' | 'indexBorder'` 已实现，但用户反馈“不好使”。排查后确认存在三个真实问题：

1. `formatWithValueType` 在空值判断时提前返回，而索引列通常不需要 `dataIndex`，导致 `value` 为 `undefined` 时显示 `-`。
2. `BodyTextCell` 给 `formatWithValueType` 传的是页内 `rowIndex`（0-based），分页时每页都从 1 开始，和内建序号列的跨页连续序号不一致。
3. `valueEnum` 分支在 `formatWithValueType` 之前，若索引列同时配了 `valueEnum`，会遮蔽索引展示。

另外，`renderText` 也基于原始单元格值计算，对索引列没有意义，应忽略。

## 目标

- 修正 `index` / `indexBorder` 的空值处理，使索引列不需要 `dataIndex`。
- 让索引列使用现有 `pageIndex`，分页时跨页连续。
- 明确索引列的优先级：`bodyCell` 插槽与 `customRender.children` 最高；索引高于 `valueEnum` 与 `renderText`。
- 优化 `indexBorder` 的内联样式，使数字在边框内水平、垂直居中。

## 非目标

1. 不新增 `indexMode` 或类似配置。
2. 不改内建序号列 `SERIAL_NUMBER_COLUMN_KEY` 的行为。
3. 不调整索引列默认对齐方式。
4. 不把 `indexBorder` 样式迁移到 `table.less`。
5. 不改搜索、编辑、`valueType` 其他类型的行为。

## 行为定义

### 序号口径

使用 `BodyTextCell` 已有的 `pageIndex`：

```ts
const pageIndex = current && pageSize ? (current - 1) * pageSize + rowIndex + 1 : rowIndex + 1
```

`pageIndex` 是 1-based。传给 `formatWithValueType` 时仍使用 0-based 的 `context.index`，即 `pageIndex - 1`。

最终展示：

```ts
(context.index ?? 0) + 1
```

### dataIndex

索引列不再要求配置 `dataIndex`：

- `index`：显示数字序号。
- `indexBorder`：显示带边框的数字序号。
- 单元格原始值、`valueEnum`、`renderText` 均不参与计算。

### 优先级

从高到低：

1. `bodyCell` 插槽返回值
2. `customRender.children`
3. `valueType: 'index' | 'indexBorder'`
4. `valueEnum`
5. 原有展示兜底

## 实现要点

### `formatWithValueType`

文件：`packages/components/table/src/utils/valueType.ts`

- 将 `index` / `indexBorder` 分支移动到空值判断之前：
  - `if (value === null || value === undefined || value === '') return value`
  - 索引分支必须在它之前执行。
- `index` 返回 `(context.index ?? 0) + 1`。
- `indexBorder` 返回带内联边框的 VNode，并优化为：
  - `display: inline-flex`
  - `align-items: center`
  - `justify-content: center`
  - `min-width: 24px`
  - `height: 22px`
  - `padding: 0 5px`
  - `line-height: 1`
  - 保留圆角和边框

只调整 `indexBorder` VNode 自身的样式，不改列的 `align`，也不迁移到 `table.less`。

### `BodyTextCell`

文件：`packages/components/table/src/components/Body/BodyTextCell.ts`

- 在计算 `valueType` 后新增：

```ts
const isIndexValueType = valueType === 'index' || valueType === 'indexBorder'
```

- 默认单元格分支中，在 `cellRender.children` 之后、`valueEnum` 之前增加索引分支：

```ts
if (isIndexValueType) {
  const display = formatWithValueType(undefined, valueType, undefined, {
    index: pageIndex - 1,
  })
  cellValue = display
}
```

- 其他 `formatWithValueType` 调用也统一传 `index: pageIndex - 1`，保证行为一致。
- `renderText` 仍保留给其他 `valueType`；索引列不调用它生成展示值。

## 测试计划

在 `packages/components/table/__tests__/value-type.test.ts` 中补充：

- `formatWithValueType(undefined, 'index', undefined, { index: 0 })` 返回 `1`。
- `formatWithValueType(null, 'index', undefined, { index: 9 })` 返回 `10`。
- `formatWithValueType('ignored', 'index', undefined, { index: 2 })` 返回 `3`，证明索引忽略原始值。
- `formatWithValueType(undefined, 'indexBorder', undefined, { index: 0 })` 返回 VNode，且 VNode style 含 `display: inline-flex`、`justifyContent: center`、`minWidth: 24px`。
- 普通 `text` 空值仍返回空值，证明提前分支没有改变其他类型。

回归命令：

- `pnpm test:unit`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`
- `pnpm docs:build`

## 文档与示例

需要同步：

- `docs/component/table.md`：索引列说明改为“不需要 dataIndex、跨页连续、自定义插槽优先”，并说明 `indexBorder` 数字在边框内居中。
- `docs/examples/table/value-type.vue`：展示型表格增加一个不配 `dataIndex` 的索引列。
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

文档需明确：索引列不使用单元格值、`valueEnum` 和 `renderText`，但仍高于普通展示兜底；`bodyCell` 与 `customRender.children` 仍然优先。

## 后续子项目

子项目 C：新增 `dateTime`、自定义日期格式与 string/Date 输入支持。
