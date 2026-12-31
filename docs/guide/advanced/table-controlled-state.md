---
title: ProTable 受控状态矩阵
outline: deep
---

# ProTable 受控状态矩阵

2.0 起，`ProTable` 的受控状态统一遵循以下口径。每个状态明确区分「受控键」「非受控初始值键」「双向绑定」「变更回调」，避免 `onChange` 与 `onXxxChange` 重复订阅的歧义。

## 受控 / 非受控规则

- 传了**受控键**（非 `undefined`）：状态由外部完全控制，组件只发出变更通知，不自行改写该值。
- 未传受控键，只传 **默认键**：组件在内部维护状态，并按默认键初始化。
- `v-model:xxx` 等价于同时绑定受控键 `xxx` 与 `onUpdate:xxx`，适用于下表「双向绑定」列为「支持」的状态。
- `onChange` 是**合并通知**：分页、排序、筛选三者任一变化（或首次初始化）都会触发，参数第 3 位是完整的 `Sorters` 映射，第 4 位是 `{ action: 'paginate' | 'sort' | 'filter' | 'init', currentDataSource? }`；只关心单一维度变化时请订阅对应的 `onXxxChange`。

## 状态矩阵

| 状态 | 受控键 | 默认键 | 双向绑定 | 专属变更回调 | 说明 |
| --- | --- | --- | --- | --- | --- |
| 筛选 | `filters` | `defaultFilters` | `v-model:filters` | `onFiltersChange(filters, filterStates, changed?)` | 列级过滤配置统一在 `column.filter`；`filters` 为 `{ [columnKey]: value }` |
| 排序 | `sorters` | `defaultSorters` | `v-model:sorters` | `onSortersChange(sorters, sortStates, changed?)` | `Sorters = Record<string, 'asc' \| 'desc' \| null>`；多列排序需各列 `sorter.multiple` |
| 选中行 | `selectedRowKeys` | `defaultSelectedRowKeys`（`rowSelection` 内） | `v-model:selectedRowKeys` | `rowSelection.onChange(keys, rows)` | 组件强制开启 `preserveSelectedRowKeys`；实例 `setSelectedRowKeys`（覆盖式）/ `cleanSelected` 也会触发上述回调 |
| 展开行 | `expandedRowKeys` | `defaultExpandedRowKeys` / `defaultExpandAllRows` | `v-model:expandedRowKeys` | `onExpand` / `onExpandedRowsChange` | 树形展开键值集合 |
| 分页 | `pagination` | — | `v-model:pagination` | `pagination.onChange(page, pageSize)` | 设为 `false` 显式关闭分页；未传时回退全局 `table.pagination`，再回退默认 `pageSize: 10` |
| 列配置 | `columns` | — | `v-model:columns` | `onUpdate:columns` | 列显隐、排序、列宽拖拽、列拖拽的结果回写；可配合 `columnsState` 持久化 |
| 数据源 | `dataSource` | `defaultData` | `onUpdate:dataSource` | `onDataChange` | `request` 模式下数据源由请求结果驱动，优先于 `dataSource` |
| 提示栏 | `showAlert` | — | `v-model:showAlert` | `onUpdate:showAlert` | 多选行时的选中提示栏显隐；`alwaysShowAlert="false"` 可全局禁用提示栏（默认 `true`），非默认键 |

## 与 `request` 的初始化语义

1. 首次挂载时，若 `defaultFilters` / `defaultSorters` 有有效值，或以受控方式传入了 `filters` / `sorters`，组件会以合并后的初始分页、筛选、排序参数发起首次 `request`，并以 `action: 'init'` 触发一次 `onChange`（保证外部状态与请求参数一致）。
2. `manual` 为 `true` 时不自动发起请求，需调用实例 `reload()`。
3. 任一受控状态变化后，组件会以最新状态重新调用 `request`；本地分页 / 本地筛选排序（`remote-query=false`，或未传 `request` 时使用 `dataSource`）则在本地数据管线上生效。查询模式由 `remote-query` 显式控制，不依赖响应是否返回 `total`，详见 [远程数据加载与查询模式](/component/table-request)。

## 全局配置合并规则

`ProConfigProvider` 的 `table` 配置与实例 props 统一按「**实例显式值 > 全局 > 默认值**」合并：

- 仅 `pagination` 做深合并（实例与全局的分页对象逐字段合并）；
- `options`（含 `options.search`）、`sticky`（含 `pagination` / `scrollbar` 等字段）均按浅覆盖合并；
- `sticky`、`pagination` 的实例默认值为 `undefined`，确保全局配置（如 `sticky: false`）不被实例默认值遮蔽。

详见 [ProConfigProvider 全局配置](../../component/config-provider.md#table)。
