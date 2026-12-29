# ProTable 树形表格内置异步加载设计

日期：2026-12-29

## 背景

ProTable 目前支持树形数据展示：当行数据包含 `children`（或 `childrenColumnName` 指定字段）时自动按树形渲染、拍平、缩进。但不支持按需异步加载子节点，用户只能监听 `@expand` 自行请求并把子节点写回 `dataSource`，且需要自行处理响应式刷新、加载态、防重复请求与失败重试。

对比主流组件库：

| 库 | 开关 | 「是否有子节点」判定 | 加载回调 |
| --- | --- | --- | --- |
| Ant Design / AntD Vue `Table` | 无内置懒加载；`childrenColumnName` | `expandType` 看 `rawData.some(item => item?.[childrenColumnName])`，展开图标看 `hasNestChildren` | 靠 `@expand` 自行处理 |
| AntD Vue `Tree` | `loadData` | 无 `children` 且非 `isLeaf` 才触发加载；`isLeaf` 显式标叶子 | `loadData(treeNode) => Promise<void>` |
| Element Plus `Table` | `lazy` + `load` | 行上 `hasChildren: true` 决定展开图标（与 `children` 解耦），`tree-props` 可配字段 | `load(row, treeNode, resolve)` |
| TDesign `EnhancedTable` / `Tree` | `lazy-load` + `load` | `children` / `isLeaf` 或显式标记 | `load(node) => Promise<children>` |
| Naive UI `Tree` | `loadChildren` | `isLeaf` 显式标叶子 | `loadChildren(node)` |

两大流派：Ant Design 系走「隐式字段」（`children` 是否存在）+ `isLeaf` 兜底；Element Plus 走「显式标记」（`hasChildren: true`）。纯隐式判定的歧义在于：若后端对「确实无子节点的叶子」也省略 `children` 字段，则「未加载」与「叶子」无法区分，叶子会显示展开图标并触发无效请求。

## 目标与非目标

**目标**

- 新增 `loadData`，展开未加载节点时异步获取子节点，组件自动挂到 `childrenColumnName` 并刷新表格，用户只需返回子节点数组。
- 判定规则采用「隐式 `children` 字段为主 + 可选 `isLeaf` / `rowIsLeaf` 显式覆盖」，既贴合 Ant Design 生态习惯，又消除叶子省略 `children` 字段的歧义。
- 加载态以展开图标旋转呈现，禁止重复请求；失败保持未加载态可重试，并通过 `onLoadError` 通知。
- 内部不可变写回 `rawData` 并同步 `v-model:dataSource` / `data-change`，`dataSource` 与 `request` 两种模式均可懒加载。
- 同步更新官方文档、示例，以及 `.codebuddy/skills/pro-design-components` 和 `.agents/skills/pro-design-components` 两处 skill 的文档与示例。

**非目标**

- 不改变 `childrenColumnName` 的默认值与语义，不新增 `tree-props` 形式的字段映射对象。
- 不提供「加载中占位行」或「加载失败重试行」等改变行数据的反馈方式（统一用展开图标 loading 态）。
- 不实现通过受控 `expandedRowKeys` 直接赋值展开未加载节点时的自动触发（见边界行为）。
- 不改动 `request` 的分页/过滤/排序管线；`loadData` 与 `request` 正交。

## 决策摘要

| 主题 | 决策 |
| --- | --- |
| 实现架构 | 独立 hook `hooks/core/useTreeLazyLoad.ts`，由 `useProTableCore` 装配，经 `TableContext` 暴露 loading 态 |
| `loadData` 形态 | `(record: T) => Promise<T[]>`，返回子节点数组，组件负责写入与刷新 |
| 主判定 | `childrenColumnName` 字段 `== null` → 可懒加载；为数组（含 `[]`）→ 已加载 |
| 显式覆盖 | `rowIsLeaf?.(record) === true` 或 `record.isLeaf === true` → 叶子，优先级最高 |
| 加载反馈 | 展开图标切为 `LoadingOutlined` 旋转态并禁用点击；失败可重试 + `onLoadError` |
| 数据同步 | 按行不可变替换写入 `rawData`，`emit('update:dataSource')` / `emit('data-change')` |

## API

在 `baseTableProps`（`packages/components/table/src/components/interface.ts`）新增：

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `loadData` | `(record: T) => Promise<T[]>` | - | 展开未加载节点时触发，返回子节点数组；组件自动挂到 `childrenColumnName` 并刷新 |
| `onLoadError` | `(error: Error, record: T) => void` | - | 子节点加载失败回调；与已有的 `onLoad`（`request` 完成回调）语义区分 |
| `rowIsLeaf` | `(record: T) => boolean` | - | 显式标记叶子行，优先级最高；同时自动识别行数据上的 `isLeaf: true` |

`RenderExpandIconProps` 增加 `loading?: boolean`，供自定义展开图标感知加载态。

```ts
export interface RenderExpandIconProps<RecordType> {
  prefixCls: string
  expanded: boolean
  record: RecordType
  expandable: boolean
  onExpand: TriggerEventHandler<RecordType>
  loading?: boolean
}
```

## 使用示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [{ title: '名称', dataIndex: 'name' }]

const dataSource = ref([
  { id: 1, name: '根节点', hasChild: true }, // 无 children 字段 → 可懒加载
  { id: 2, name: '叶子节点' },               // 无 children 字段但 isLeaf: true → 叶子
])

const loadData = async (record: any) => {
  const { data } = await fetchChildren(record.id)
  return data // 返回子节点数组，空数组则该行变为叶子
}
</script>

<template>
  <ProTable
    :columns="columns"
    v-model:data-source="dataSource"
    :load-data="loadData"
    :row-is-leaf="(r) => r.isLeaf === true"
    :pagination="false"
  />
</template>
```

## 详细设计

### 1. 三层判定规则

对每一行，按优先级依次判定：

1. `props.rowIsLeaf?.(record) === true` 或 `record.isLeaf === true` → **叶子**：不显示展开图标、不触发 `loadData`。
2. `record[childrenColumnName]` 为数组 → **已加载**：`length > 0` 显示展开图标；`[]` 视为叶子，不触发 `loadData`。
3. `record[childrenColumnName] == null` 且配置了 `loadData` → **可懒加载**：显示展开图标，展开时触发 `loadData`。

未配置 `loadData` 时，判定完全保持现有行为（仅第 2 层生效，无 `children` 或空数组均为普通行）。

### 2. 现有判定的调整

- `useProTableCore.ts:296` `expandType`：`props.loadData` 存在时直接判定为 `'nest'`，不再要求顶层存在非空 `children`；否则沿用 `rawData.value.some(c => c?.[childrenColumnName.value]?.length)`。
- `BodyRow.vue:253` `hasNestChildren`：按三层判定计算，有 `loadData` 且该行属「可懒加载」时返回 `true`；否则沿用 `Array.isArray(children) && children.length > 0`。`mergedExpandable` 与 `:disabled="!mergedExpandable"` 保持，使 `nest` 模式下图标可点击。
- `ExpandIcon.vue`：新增 `loading` prop，loading 时渲染 `@ant-design/icons-vue` 的 `LoadingOutlined` 并抑制点击；`BodyRow.vue` 传入 `loadingKeys.has(rowKey)`。`RenderExpandIconProps` 扩展 `loading`，自定义 `expandIcon` 可自行处理 loading 态。
- `packages/theme-chalk/src/table/table.less`：在 `&-row-expand-icon` 下补充 loading 态的尺寸/旋转样式。

### 3. `useTreeLazyLoad.ts` 数据流

由 `useProTableCore` 装配，入参包含 `props`、`emit`、`rawData`、`getIndexsByKey`、`childrenColumnName`、`emitDataSourceChange`、`getRowKey`。

内部状态：`const loadingKeys = shallowRef<Set<Key>>(new Set())`，经 `TableContext` 暴露（`loadingKeys`、`isLazyLoading`），供 `BodyRow` / `ExpandIcon` 消费。

`loadChildren(record, key)` 流程：

1. 若 `loadingKeys.value.has(key)`，或该行不满足「可懒加载」（含叶子判定、`loadData` 未配置）→ 直接返回，防重复请求。
2. 以新 Set 写入 `loadingKeys.value` 触发响应式，展开图标切为 loading 态。
3. `const children = await props.loadData(record)`。
4. 成功：
   - 先通过 `getIndexsByKey(key)` 取当前索引路径；若路径不存在（加载期间 `dataSource` 被外部替换），放弃写回，避免污染新数据。
   - 沿路径浅克隆做不可变替换，把目标行的 `[childrenColumnName.value]` 设为 `Array.isArray(children) ? children : []`。
   - `rawData.value = nextData` 替换根数组引用，触发 `useKVMap`（`flush: 'sync'`）、`useFlattenRecords`、`useData` 重算，选择/编辑/虚拟滚动自动联动。
   - 调用 `emitDataSourceChange(nextData)` 发出 `data-change` 与 `update:dataSource`。
5. 失败：调用 `props.onLoadError?.(error, record)`，不写 `children`，保持未加载态以便重试。
6. `finally`：以新 Set 移除 `loadingKeys.value` 中的 `key`；组件卸载标志为真时不写回、不触发 emit。

### 4. 触发点

`useTableInteractions.ts` 的 `onTriggerExpand(record, key)` 在展开（`!hasKey`）时调用 `loadChildren(record, key)`，与现有 `update:expandedRowKeys` / `expand` / `expandedRowsChange` 事件并行，不阻塞展开态更新。该 hook 的 `options` 已有 `emitDataSourceChange`，`useProTableCore` 装配时一并传入 `useTreeLazyLoad` 所需依赖。

## 边界与兼容

- **`request` 模式**：`loadData` 结果写入 `rawData` 并 `emit('update:dataSource')`；若父组件未用 `v-model:dataSource`，下次 `request` / `reload` 会用服务端数据覆盖 `rawData`，懒加载子树随之重置。此为预期行为，写入文档说明。
- **编辑态保护**：`useProTableCore.ts:175` 的 `toRaw(source) === rawData.value` 判断保证通过 `v-model` 回写同一数组引用时只 `triggerRef(rawData)`、不清空编辑态。
- **受控展开**：`loadData` 仅由展开交互（点击展开图标、`expandRowByClick`、自定义 `expandIcon` 内调 `onExpand`）触发；若父组件直接赋值 `expandedRowKeys` 展开未加载节点，不会自动触发 `loadData`，需调用方自行保证数据已加载。
- **既有能力**：`rowExpandable`、`expandRowByClick`、自定义 `expandIcon`、`defaultExpandAllRows` / `defaultExpandedRowKeys` 保持既有语义。
- **空数组与叶子**：`loadData` 返回 `[]` 时写入 `children: []`，该行因第 2 层判定变为叶子，不再显示展开图标、不再触发加载。
- **重复点击**：`loadingKeys` 去重，同一 key 在加载期间再次点击不会重复发请求。

## 测试计划

新增 `packages/components/table/__tests__/tree-lazy-load.test.ts`，覆盖：

- 展开未加载节点触发 `loadData`、子节点写入 `rawData` 并渲染；
- `loadData` 返回空数组后该行变叶子、不重复触发；
- `isLeaf: true` 与 `rowIsLeaf` 覆盖，叶子不显示展开图标、不触发 `loadData`；
- 加载中 `loadingKeys` 生效、重复点击不重复请求；
- 加载失败触发 `onLoadError`、保持未加载态且可再次点击重试；
- 自定义 `childrenColumnName` 下写入与判定一致；
- `v-model:dataSource` / `data-change` 事件同步；
- 加载期间组件卸载或 `dataSource` 被替换时不写回。

## 文档与 skill 同步

- `docs/component/table-expand.md`：新增「异步加载子节点」章节，补充 `loadData` / `onLoadError` / `rowIsLeaf` API 与 `isLeaf` 字段说明，说明 `request` 模式与受控展开边界。
- 新增示例 `docs/examples/table/expand-tree-lazy.vue`，并在 `table-expand.md` 中以 `:::::demo` 引入。
- `.codebuddy/skills/pro-design-components/docs/table-expand.md` 与 `demo/table.md`、`.agents/skills/pro-design-components/docs/table-expand.md` 与 `demo/table.md` 同步对应说明与示例索引。

## 自审

- 无占位符 / TODO；API、判定、数据流、边界与测试计划相互一致。
- 范围聚焦单一特性，适合单个实现计划。
- 判定规则与回调形态均已与用户逐项确认。
