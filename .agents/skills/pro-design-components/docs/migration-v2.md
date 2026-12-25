---
outline: deep
---

# 从 1.x 迁移到 2.0

2.0 集中清理了 1.x 的废弃 API，统一了排序、吸顶、汇总与全局配置合并语义，并重构了 ProTable 内核架构。公开组件注册与绝大部分 props 保持兼容，以下为需要调整的破坏性变更。

## 排序 API 收敛

| 1.x | 2.0 |
|---|---|
| `sortOrder` / `defaultSortOrder` | `sorters` / `defaultSorters`（`Sorters = Record<string, SortOrder>`） |
| `v-model:sortOrder` / `update:sortOrder` | `v-model:sorters` / `update:sorters` |
| `onSorterChange` | `onSortersChange(sorters, sortStates, changed)` |
| `onChange` / `request` 第 2 参 `SorterResult[]` | `Sorters` 映射 |
| 列级 `sortDirections` / `showSorterTooltip` | `sorter.directions` / `sorter.showTooltip` |

`SortOrder` 统一为 `'desc' | 'asc' | null`。表级 `showSorterTooltip` 保留作为兜底。

```ts
// 1.x
const sortOrder = ref({ key: 'age', order: 'ascend' })

// 2.0
const sorters = ref<Record<string, 'asc' | 'desc' | null>>({ age: 'asc' })
```

## 吸顶与汇总

- 旧式 `sticky` 布尔与分散字段收敛为单一 `sticky` 对象配置（`offsetHeader`、`offsetSummary`、`offsetScroll`、`container`）。
- 汇总行统一使用 `summaryPosition` 与列级声明式 `column.summary`，1.x 的旧汇总兼容 API 已移除。
- `ProTable` 内部不再注册与门面同名的组件；仅对外暴露 `ProTable`、`ProTableColumn`、`ProTableColumnGroup`、`ProTableSummaryRow`、`ProTableSummaryCell`。

## ConfigProvider 全局配置合并

统一为单一规则：**实例显式值 > 全局 `config.table` > 默认值**（`size` 另回落 antd `componentSize`）。

- `sticky` 与 `pagination` 的实例默认值由 `true` / `() => ({})` 改为 `undefined`：现在全局 `sticky: false` 可以生效；分页仍以 `pagination: false` 显式关闭。
- `rowKey` 全局配置支持 `string | (record) => Key`；`columnEmptyText` 全局配置支持 `string | false`。
- `options` 与 `options.search` 均为浅合并。

各受控状态的受控键、默认键、变更回调与 `onChange` 合并行为见 [ProTable 受控状态矩阵](./table-controlled-state.md)。

## 其他清理

- 删除未启用的 license / watermark 授权相关代码与 `usePerf` 调试钩子。
- 删除 `FormList` 拼写错误的 `after-remvoe` 事件（请使用 `after-remove`）与未实现的 `FieldType.EDITOR` 枚举及其 props 映射。
- form 侧不再在运行时导入 table：`ProForm` 的 `editableTable` 字段由引入主包时自动注册；若采用细粒度按需引入，需一并引入 `ProTable`。
- 发布包新增 `files` 清单与修正后的 `sideEffects`；`unpkg` / `jsdelivr` 指向压缩产物 `dist/index.full.min.js`。
