## ProTable - 远程数据加载与查询模式

表格「远程数据加载」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-request.md`。

`request` 是 ProTable 最核心的数据加载 API：它接管 `loading`，在查询表单提交、工具栏搜索和 `params` 变化时自动重新请求，并支持服务端分页、过滤、排序与定时轮询。

## 查询模式与 remote-query

分页、过滤、排序的归属由 `remote-query` 统一控制，**不再根据响应是否返回 `total` 推断**（`total` 只用于分页器展示）。

| 组合                                                         | request 收到分页参数           | request 收到 sorters/filters | pagination.total         | 翻页/表头过滤排序触发 request | 本地过滤/排序/分页切片         |
| ------------------------------------------------------------ | ------------------------------ | ---------------------------- | ------------------------ | ----------------------------- | ------------------------------ |
| `request` + 默认（服务端，`remote-query` 未设置即 `true`）   | 是（`pagination: false` 除外） | 是                           | 响应 `total`（无则 `0`） | 是                            | 否                             |
| `request` + `remote-query=false`                             | 否                             | 否                           | `data.length`            | 否                            | 是                             |
| `dataSource` + 默认（本地，`remote-query` 未设置即 `false`） | —                              | —                            | `data.length`            | —                             | 是                             |
| `dataSource` + `remote-query=true`                           | —                              | —                            | 外部 `pagination.total`  | —                             | 否，仅通过 `onChange` 抛出状态 |

## 基本用法

`request` 返回一个对象，需要包含 `data`；`success === false` 会中止渲染；服务端查询模式下建议返回 `total` 用于分页器（未返回时为 `0` 并在开发环境告警）。函数第 2 参为 `sorters`（`Sorters` map，键为 columnKey），第 3 参为 `filters`（过滤值 map），第 4 参为 `AbortController`，可用于取消过期请求。

```ts
const request = async (params, sorters, filters, abort) => {
  const res = await api.list({ ...params, sorters, filters }, abort)
  return { data: res.list, total: res.total, success: true }
}
```

使用 `rowSelection` 时，表格内部已开启 `preserveSelectedRowKeys`，数据更新后会保留选中项的 key。

## 服务端查询（默认）

传 `request` 即默认服务端查询：分页参数（`current` / `pageSize`，可用 `pagination.fieldNames` 改名）、表头排序第 2 参 `sorters`、表头过滤第 3 参 `filters`、查询表单与工具栏搜索（默认 `params.keyword`，可用 `options.search.name` 改名）全部透传给 `request`；默认过滤/排序（`defaultFilters` / `defaultSorters` 或受控值）在首次请求中传入，且不受响应是否返回 `total` 影响。

## 本地查询（remote-query=false）

`request` 只负责拉取全量数据，不接收 `current`/`pageSize`/`sorters`/`filters`；翻页、表头过滤、表头排序在本地进行，需为列配置 `sorter` 比较函数和 `filter` 规则。工具栏搜索的 `keyword` 仍通过 `params` 传给 `request`，因此关键词过滤需在 `request` 中完成。

## dataSource + 外部分页 + 服务端过滤排序

使用 `dataSource` 且 `pagination: false` 配合外部分页组件时，设置 `remote-query=true`：表格只维护 `filters` / `sorters` / `pagination` 状态并通过 `onChange` 抛出，不做本地过滤、排序或切片；外部在 `onChange` 里请求服务端并回传当前页数据。

## 手动触发与轮询

- `manual` 决定是否手动触发首次请求，可通过 `params` 变化或搜索表单手动请求数据，也可调用实例方法 `reload()`。
- `polling` 开启定时轮询，最低不能小于 `2000` ms；函数形式接收当前数据并返回间隔。轮询模式下不显示 loading。

## 相关 API

### 表格属性

| 名称         | 说明                                                                                                                      | 类型                                                                                       | 默认值  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------- |
| request      | 获取 `dataSource` 的方法，第 2 参 `sorters` 为 `Sorters` map，第 3 参 `filters` 为过滤值 map，第 4 参为 `AbortController` | `(params?, sorters, filters, abort: AbortController) => Promise<{data, success?, total?}>` | -       |
| remote-query | 分页、过滤、排序是否由外部（服务端）处理；未设置时随 `request` 推导（有 `request` 为 `true`，否则 `false`）               | `boolean`                                                                                  | -       |
| params       | 用于 `request` 查询的额外参数，变化会触发重新加载                                                                         | `object`                                                                                   | -       |
| default-data | 未请求时的默认数据                                                                                                        | `RecordType[]`                                                                             | `[]`    |
| manual       | 是否手动触发首次请求                                                                                                      | `boolean`                                                                                  | `false` |
| polling      | 是否自动轮询请求，最低 `2000` ms；函数形式接收当前数据并返回间隔                                                          | `number \| ((dataSource: RecordType[]) => number)`                                         | -       |
| loading      | 页面是否加载中                                                                                                            | `boolean \| SpinProps`                                                                     | `false` |

### 事件

| 名称              | 说明                                                      | 类型                                                                                                                 |
| ----------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| load              | 数据加载完成时触发                                        | `(dataSource: RecordType[], extra: any) => void`                                                                     |
| loadingChange     | loading 状态变化时触发                                    | `(loading: boolean \| SpinProps \| undefined) => void`                                                               |
| requestError      | 请求出错时触发                                            | `(error: Error) => void`                                                                                             |
| change            | 分页 / 过滤 / 排序变化或默认值初始化时触发                | `(pagination, filters, sorters, { action: 'paginate' \| 'sort' \| 'filter' \| 'init', currentDataSource? }) => void` |
| data-change       | 内部 dataSource 发生变化时触发                            | `(dataSource: RecordType[]) => void`                                                                                 |
| update:dataSource | 内部 dataSource 发生变化时触发，支持 `v-model:dataSource` | `(dataSource: RecordType[]) => void`                                                                                 |

### 实例方法

| 名称            | 说明                                    | 参数                                          |
| --------------- | --------------------------------------- | --------------------------------------------- |
| reload          | 重新加载数据，使用内置 `request` 时有效 | `(resetPageIndex?: boolean) => Promise<void>` |
| clearDataSource | 清空数据                                | `() => void`                                  |
