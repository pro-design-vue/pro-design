# ProTable 重复 dataIndex 列自动消歧设计

## 背景

`valueType: 'index'` / `'indexBorder'` 示例曾把两列都写成 `dataIndex: 'id'` 且不写 `key`，导致两列的 `columnKey` 都是 `id`。`useCellProps` 以 `columnKey` 为键写入 `allCellProps[rowKey]`，后列覆盖前列；两列 body cell 因此都拿到 `left: 80px, width: 110px`，`index` 列被挤到 `indexBorder` 的位置并被遮挡，视觉上"没有值"。

现有 `genProColumnToColumn.ts:43-47` 有一行被注释掉的 `key || (dataIndex ? \`${dataIndex}-${columnsIndex}\` : '')`，说明该问题曾被意识到但未曾启用。文档 `Column.key` 的注释要求调用方在 `dataIndex` 重复时显式指定 `key`，但组件层缺少容错。

## 目标

- 同层级中"无显式 `key` 且 `dataIndex` 重复"的列自动生成唯一 `columnKey`，无需调用方加 `key`。
- 单列、`dataIndex` 不重复的列、无 `dataIndex` 的列、显式 `key` 的列：生成规则与行为完全不变。
- `index` / `indexBorder` 示例移除 `dataIndex` 与 `key`，成为纯 `valueType` 列，验证这两个类型不依赖单元格值。
- 同步更新官方文档与两处 skill 文档/示例。

## 非目标

- 不自动改写显式 `key` 重复的列。显式 `key` 是调用方明确意图，重复属于配置错误，组件不得自行改写。
- 不修改 `genColumnKey` 工具函数本身。它还有 `useContainer`、`CheckboxList`、`ColumnSetting`、`Table.tsx` 等多个调用点，全局改会扩大影响面。
- 不重构 `allCellProps` / `keyColumnMap` 的存储结构。
- 不改变 `index` / `indexBorder` 的 formatter 行为、序号计算或样式。

## 设计

### 判定规则

在 `genProColumnToColumn` 每次列转换开始处，先对当前层级的 `columns` 做一次 O(n) 计数扫描：

- 用 `Map<string, number>` 统计每个 `dataIndex.toString()` 出现的次数。
- 仅统计**无显式 `key`** 的列。显式 `key` 沿用现有 truthy 语义：`key` 为 `0` 或 `''` 时按缺省处理，与当前 `key || dataIndex?.toString()` 行为一致。
- 无 `dataIndex` 的列不参与计数，继续走现有的 `[parents?.key, columnsIndex]` 兜底分支。

扫描结果的 `Map` 只用于当前调用层级；递归子列时在子调用内重新统计，父列 key 已包含路径信息。

### 改写格式

对判定为"重复且无显式 key"的列：

```
columnKey = [parents?.key, dataIndex.toString(), columnsIndex].filter((item) => item !== undefined && item !== '').join('-')
```

例如顶层两列 `dataIndex: 'id'` 分别得到 `id-0`、`id-1`。嵌套子列因拼接了 `parents.key`（父列的最终 `columnKey`），跨层级也不会冲突。注意过滤条件必须保留索引 `0`：若使用 `filter(Boolean)`，第一列会得到 `id` 而非 `id-0`。

其余列保持原逻辑：

```
columnKey = genColumnKey(key || dataIndex?.toString(), [parents?.key, columnsIndex].filter((item) => item !== undefined && item !== '').join('-'))
```

改写只发生在列初始化阶段，一次 O(n) 扫描，不增加 `allCellProps` 的 watchEffect 频率，不影响每帧渲染性能。

### 下游跟随

`Table.tsx`、`CheckboxList.vue`、`ColumnSetting.vue` 均从转换后的 `item.key` 继续派生，无需改动，自动获得唯一 key。

`useContainer.defaultColumnKeyMap` 原本直接读取原始 `props.columns` 并调用 `genColumnKey(key ?? dataIndex, index)`，对重复 `dataIndex` 会生成同一个旧 key。为保持默认列状态（`fixed`、`disable`、`show` 初始值）与持久化配置与转换后的列 key 对齐，将同样的消歧规则封装到 `buildDefaultColumnKeyMap`：先统计无显式 key 且 dataIndex 重复的列，再在生成 key 时拼接 `<dataIndex>-<index>`。该规则与 `genProColumnToColumn` 保持一致，开销仍为 O(n)。

### 示例调整

`docs/examples/table/value-type.vue` 的 `displayColumns` 中：

- `index` 列：移除 `dataIndex: 'id'` 与上一轮加的 `key: 'index'`，保留 `title` / `valueType` / `width`。
- `indexBorder` 列：同样移除 `dataIndex: 'id'` 与 `key: 'indexBorder'`。

两列此时 `key` 与 `dataIndex` 均缺省，走索引兜底生成 `0` / `1`，不触发重复消歧；消歧逻辑由单测覆盖。

## 测试计划

新增 `genProColumnToColumn` 单元测试，构造最小 `counter`（`columnsMap: ref({})`）并断言：

1. 同层级两个 `dataIndex: 'id'` 且无 `key` → 生成 `id-0` 与 `id-1`，互不相等。
2. 单个 `dataIndex: 'id'` 且无 `key` → 仍为 `id`（回归保护）。
3. 两列显式 `key: 'x'` 相同 → 均保持 `x`（尊重调用方意图）。
4. 无 `dataIndex` 且无 `key` → 仍为索引 key `0` / `1`。
5. 嵌套子列同 `dataIndex` 且无 `key` → key 带父级路径前缀，跨层级不冲突。

新增 `buildDefaultColumnKeyMap` 单元测试，断言：

1. 重复 `dataIndex` 列生成 `id-0` / `id-1`，且 `fixed` / `disable` / `show` 正确携带。
2. 单一 `dataIndex`、显式 `key`、无 `dataIndex` 列的 key 与 `genProColumnToColumn` 一致。
3. `columnsState.defaultValue` 以消歧后的 key 参与合并。

## 文档与 skill 同步

- `docs/component/table.md`：删除上一轮新增的"共用 `dataIndex` 必须指定不同 `key`，否则其中一列空白"，改为说明组件会自动消歧、显式 `key` 仍推荐用于稳定持久化；明确 `index` / `indexBorder` 不需要 `dataIndex`。
- `.codebuddy/skills/pro-design-components/docs/table.md`、`.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`、`.agents/skills/pro-design-components/demo/table.md`

四处 skill 文档与官方保持一致。

## 验证

- 新增单测与现有 169 条单测全部通过。
- `pnpm lint`、`pnpm typecheck`、`pnpm docs:build` 全部通过。
- 重建并重启文档预览后，浏览器确认：`index` 列显示 `1` / `2` 且 cell 位于 `left: 0px, width: 80px`；`indexBorder` 显示 pill `1` / `2` 且位于 `left: 80px, width: 110px`。
- 工作区干净，提交到 `dev`。
