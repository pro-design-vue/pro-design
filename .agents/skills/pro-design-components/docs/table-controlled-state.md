## ProTable 受控状态矩阵

2.0 起，ProTable 的受控状态统一遵循以下口径，明确区分「受控键」「非受控初始值键」「双向绑定」「变更回调」。

### 受控 / 非受控规则

- 传了受控键（非 `undefined`）：状态由外部完全控制，组件只发出变更通知。
- 未传受控键，只传默认键：组件在内部维护状态，并按默认键初始化。
- `v-model:xxx` 等价于同时绑定受控键 `xxx` 与 `onUpdate:xxx`。
- `onChange` 是合并通知：分页、排序、筛选任一变化（或首次初始化）都会触发，第 3 参为完整 `Sorters` 映射，第 4 参为 `{ action: 'paginate' | 'sort' | 'filter' | 'init' }`；只关心单一维度请订阅对应的 `onXxxChange`。

### 状态矩阵

| 状态   | 受控键            | 默认键                                            | 双向绑定                  | 专属变更回调                                                                              |
| ------ | ----------------- | ------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| 筛选   | `filters`         | `defaultFilters`                                  | `v-model:filters`         | `onFiltersChange(filters, filterStates, changed?)`                                        |
| 排序   | `sorters`         | `defaultSorters`                                  | `v-model:sorters`         | `onSortersChange(sorters, sortStates, changed?)`                                          |
| 选中行 | `selectedRowKeys` | `defaultSelectedRowKeys`（`rowSelection` 内）     | `v-model:selectedRowKeys` | `rowSelection.onChange(keys, rows)`（实例 `setSelectedRowKeys` / `cleanSelected` 亦触发） |
| 展开行 | `expandedRowKeys` | `defaultExpandedRowKeys` / `defaultExpandAllRows` | `v-model:expandedRowKeys` | `onExpand` / `onExpandedRowsChange`                                                       |
| 分页   | `pagination`      | —                                                 | `v-model:pagination`      | `pagination.onChange(page, pageSize)`                                                     |
| 列配置 | `columns`         | —                                                 | `v-model:columns`         | `onUpdate:columns`                                                                        |
| 数据源 | `dataSource`      | `defaultData`                                     | `onUpdate:dataSource`     | `onDataChange`                                                                            |
| 提示栏 | `showAlert`       | —                                                 | `v-model:showAlert`       | `onUpdate:showAlert`（`alwaysShowAlert="false"` 可禁用）                                  |

### 与 request 的初始化语义

1. 首次挂载时若 `defaultFilters` / `defaultSorters` 有效，或以受控方式传入 `filters` / `sorters`，组件以合并后的初始分页/筛选/排序发起首次 `request`，并以 `action: 'init'` 触发一次 `onChange`。
2. `manual` 为 `true` 时不自动请求，需调用实例 `reload()`。
3. 受控状态变化后组件以最新状态重新调用 `request`；本地分页/筛选排序（`remote-query=false`，或未传 `request` 时使用 `dataSource`）则在本地数据管线上生效。查询模式由 `remote-query` 显式控制，不依赖响应是否返回 `total`。

### 全局配置合并规则

`ProConfigProvider.table` 与实例 props 统一按「实例显式值 > 全局 > 默认值」合并：仅 `pagination` 做深合并；`options`（含 `options.search`）与 `sticky` 各字段浅覆盖；`sticky`、`pagination` 的实例默认值为 `undefined`，确保全局配置（如 `sticky: false`）不被遮蔽。
