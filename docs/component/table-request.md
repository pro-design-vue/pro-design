---
title: ProTable - 远程数据加载与查询模式
outline: deep
---

# ProTable - 远程数据加载与查询模式

`request` 是 ProTable 最核心的数据加载 API：它接管 `loading`，在查询表单提交、工具栏搜索和 `params` 变化时自动重新请求，并支持服务端分页、过滤、排序与定时轮询。

## 查询模式与 `remote-query`

分页、过滤、排序的归属由 **`remote-query`** 统一控制，**不再根据响应是否返回 `total` 推断**（`total` 只用于分页器展示）。

| `remote-query` | 默认值 | 含义 |
| --- | --- | --- |
| 未设置 + 有 `request` | `true` | 服务端查询：分页、表头过滤、表头排序、查询表单、工具栏搜索全部交给 `request` |
| 未设置 + 仅 `dataSource` | `false` | 本地查询：对 `dataSource` 在本地执行过滤、排序、分页 |
| `true` | — | 强制服务端查询（也可用于 `dataSource` + 外部分页 + 服务端过滤排序） |
| `false` | — | 强制本地查询（`request` 只负责取全量数据，分页/过滤/排序在本地执行） |

四种组合的行为：

| 组合 | `request` 收到分页参数 | `request` 收到 `sorters`/`filters` | `pagination.total` | 翻页/表头过滤排序触发 `request` | 本地过滤/排序/分页切片 |
| --- | --- | --- | --- | --- | --- |
| `request` + 默认（服务端） | 是（`pagination: false` 除外） | 是 | 响应 `total`（无则 `0`） | 是 | 否 |
| `request` + `remote-query=false` | 否 | 否 | `data.length` | 否 | 是 |
| `dataSource` + 默认（本地） | — | — | `data.length` | — | 是 |
| `dataSource` + `remote-query=true` | — | — | 外部 `pagination.total` | — | 否，仅通过 `onChange` 抛出状态 |

## 基本用法

`request` 返回一个对象，需要包含 `data`；`success === false` 会中止渲染；服务端查询模式下建议返回 `total` 用于分页器（未返回时 `total` 为 `0`，并在开发环境给出警告）。函数签名：

```ts
type Request = (
  params,                       // 分页参数 + 查询表单 + 工具栏搜索 + params
  sorters?: Sorters,            // 第 2 参：表头排序状态 map，键为 columnKey
  filters?: TableFilters,       // 第 3 参：表头过滤值 map，键为 columnKey
  abort?: AbortController,      // 第 4 参：可用于取消过期请求
) => Promise<{ data, total?, success? }>

const request: ProTableRequest = async (params, sorters, filters, abort) => {
  const res = await api.list({ ...params, sorters, filters }, abort)
  return { data: res.list, total: res.total, success: true }
}
```

使用 `rowSelection` 时，表格内部已开启 `preserveSelectedRowKeys`，数据更新后会保留选中项的 key。

## 服务端查询（默认）

传了 `request` 即默认服务端查询，无需额外配置 `remote-query`：

- **分页**：`params` 携带 `current` / `pageSize`（可用 `pagination.fieldNames` 改名），翻页和切换每页条数会重新请求。
- **表头排序**：列写 `sorter: true`，排序状态以 `Sorters` map 传给 `request` 第 2 参；多列排序键顺序按 `sorter.multiple` 优先级降序。
- **表头过滤**：列写 `filter: true` 或 `filter: { fieldType, valueEnum }`，过滤值以 `TableFilters` map 传给 `request` 第 3 参。
- **查询表单 / 工具栏搜索**：表单值与工具栏关键词合并进 `params` 第 1 参。
- **默认状态**：`defaultSorters` / `defaultFilters`（或受控 `sorters` / `filters`）会在首次请求中传入，并触发一次 `onChange`（`extra.action === 'init'`）；响应是否返回 `total` 不影响后续请求继续携带这些参数。

:::demo

table/remote-query-server

:::

## 本地查询（`remote-query=false`）

如果 `request` 只负责拉取全量数据，希望分页、表头过滤、表头排序在本地完成，设置 `remote-query=false`：

- `request` 不再收到 `current` / `pageSize`、`sorters`、`filters`；翻页、表头过滤和排序不会重新请求。
- 列需要配置本地排序比较函数（如 `sorter: (a, b) => a.age - b.age`）和过滤规则（`filter: true` 或 `filter: { onFilter }`），详见[排序](/component/table-sort)与[过滤](/component/table-filter)。
- `pagination.total` 取 `data.length`，表格按 `current` / `pageSize` 本地切片。
- 工具栏搜索的关键词仍通过 `params` 传给 `request`，因此关键词过滤需在 `request` 中完成。

:::demo

table/remote-query-local

:::

## `dataSource` + 外部分页 + 服务端过滤排序

使用 `dataSource` 且关闭内置分页（`pagination: false`）、由外部分页组件控制页码时，设置 `remote-query=true`：

- ProTable 只维护 `filters` / `sorters` / `pagination` 状态，通过 `onChange` 抛出，不对 `dataSource` 做本地过滤、排序或切片。
- 在 `onChange` 里读取分页、过滤、排序状态请求服务端，再把当前页数据回传 `dataSource`；列写 `sorter: true`、`filter: { fieldType }` 即可启用表头交互。

:::demo

table/remote-query-external-pagination

:::

## 工具栏搜索与查询表单

- **查询表单**：由列配置自动生成，提交后触发 `request`，值与分页参数一起进入第 1 参；`before-search-submit` 可在提交前改写参数，详见[查询表单与工具栏](/component/table-toolbar-search)。
- **工具栏搜索**：通过 `options.search` 开启，关键词默认写入 `params.keyword`，可用 `options.search.name` 修改字段名、`onSearch` 返回 `false` 拦截本次搜索。服务端查询下由 `request` 处理关键词；本地查询下 `keyword` 同样写入 `params`，仍需由 `request` 过滤数据。

:::demo

table/toolbar-search

:::

:::demo

table/search

:::

## 手动触发与轮询

- `manual` 决定是否手动触发首次请求，可通过 `params` 变化或搜索表单手动请求数据，也可调用实例方法 `reload()`。
- `polling` 开启定时轮询，最低不能小于 `2000` ms；函数形式接收当前数据并返回间隔。轮询模式下不显示 loading。

:::demo

table/polling

:::

## 相关 API

### 表格属性

| 名称 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| request | 获取 `dataSource` 的方法，第 2 参 `sorters` 为 `Sorters` map，第 3 参 `filters` 为过滤值 map，第 4 参为 `AbortController` | `(params?, sorters, filters, abort: AbortController) => Promise<{data, success?, total?}>` | - |
| remote-query | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`） | `boolean` | - |
| params | 用于 `request` 查询的额外参数，变化会触发重新加载 | `object` | - |
| default-data | 未请求时的默认数据 | `RecordType[]` | `[]` |
| manual | 是否手动触发首次请求 | `boolean` | `false` |
| polling | 是否自动轮询请求，最低 `2000` ms；函数形式接收当前数据并返回间隔 | `number \| ((dataSource: RecordType[]) => number)` | - |
| loading | 页面是否加载中 | `boolean \| SpinProps` | `false` |

### 事件

| 名称 | 说明 | 类型 |
| --- | --- | --- |
| load | 数据加载完成时触发 | `(dataSource: RecordType[], extra: any) => void` |
| loadingChange | loading 状态变化时触发 | `(loading: boolean \| SpinProps \| undefined) => void` |
| requestError | 请求出错时触发 | `(error: Error) => void` |
| change | 分页 / 过滤 / 排序变化或默认值初始化时触发 | `(pagination, filters, sorters, { action: 'paginate' \| 'sort' \| 'filter' \| 'init', currentDataSource?: RecordType[] }) => void` |
| data-change | 内部 dataSource 发生变化时触发 | `(dataSource: RecordType[]) => void` |
| update:dataSource | 内部 dataSource 发生变化时触发，支持 `v-model:dataSource` | `(dataSource: RecordType[]) => void` |

### 实例方法

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| reload | 重新加载数据，使用内置 `request` 时有效 | `(resetPageIndex?: boolean) => Promise<void>` |
| clearDataSource | 清空数据 | `() => void` |
