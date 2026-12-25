## ProTable - 远程数据加载

表格「远程数据加载」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-request.md`。

`request` 是 ProTable 最核心的数据加载 API：它接管 `loading`，在查询表单提交和 `params` 变化时自动重新请求，并支持服务端过滤排序与定时轮询。

## 基本用法

`request` 返回一个对象，需要包含 `data`；`success === false` 会中止渲染；未返回 `total` 时按 `data.length` 走前端分页。函数第 2 参为 `sorters`（`Sorters` map，键为 columnKey），第 3 参为 `filters`（过滤值 map），第 4 参为 `AbortController`，可用于取消过期请求。

```ts
const request = async (params, sorters, filters, abort) => {
  const res = await api.list({ ...params, sorters, filters }, abort)
  return { data: res.list, total: res.total, success: true }
}
```

使用 `rowSelection` 时，表格内部已开启 `preserveSelectedRowKeys`，数据更新后会保留选中项的 key。

## 服务端过滤与排序

把筛选和排序交给服务端时，列不需要指定具体的 `onFilter` 和 `sorter` 函数。使用 `remote-filter-sort` 可强制在 `request` 模式下把过滤和排序交给服务端处理；不设置时，若响应未返回 `total`（走前端分页），过滤和排序默认在本地处理。分页模式始终由响应是否返回 `total` 决定。

## 手动触发与轮询

- `manual` 决定是否手动触发首次请求，可通过 `params` 变化或搜索表单手动请求数据，也可调用实例方法 `reload()`。
- `polling` 开启定时轮询，最低不能小于 `2000` ms；函数形式接收当前数据并返回间隔。轮询模式下不显示 loading。

## 相关 API

### 表格属性

| 名称               | 说明                                                                                                                      | 类型                                                                                       | 默认值  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------- |
| request            | 获取 `dataSource` 的方法，第 2 参 `sorters` 为 `Sorters` map，第 3 参 `filters` 为过滤值 map，第 4 参为 `AbortController` | `(params?, sorters, filters, abort: AbortController) => Promise<{data, success?, total?}>` | -       |
| params             | 用于 `request` 查询的额外参数，变化会触发重新加载                                                                         | `object`                                                                                   | -       |
| default-data       | 未请求时的默认数据                                                                                                        | `RecordType[]`                                                                             | `[]`    |
| manual             | 是否手动触发首次请求                                                                                                      | `boolean`                                                                                  | `false` |
| polling            | 是否自动轮询请求，最低 `2000` ms；函数形式接收当前数据并返回间隔                                                          | `number \| ((dataSource: RecordType[]) => number)`                                         | -       |
| remote-filter-sort | `request` 模式下强制把过滤和排序交给服务端处理；分页仍按响应是否返回 `total` 判断                                         | `boolean`                                                                                  | `false` |
| loading            | 页面是否加载中                                                                                                            | `boolean \| SpinProps`                                                                     | `false` |

### 事件

| 名称              | 说明                                                      | 类型                                             |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------ |
| load              | 数据加载完成时触发                                        | `(dataSource: RecordType[], extra: any) => void` |
| loadingChange     | loading 状态变化时触发                                    | `(loading: boolean \| SpinProps) => void`        |
| requestError      | 请求出错时触发                                            | `(error: Error) => void`                         |
| data-change       | 内部 dataSource 发生变化时触发                            | `(dataSource: RecordType[]) => void`             |
| update:dataSource | 内部 dataSource 发生变化时触发，支持 `v-model:dataSource` | `(dataSource: RecordType[]) => void`             |

### 实例方法

| 名称            | 说明                                    | 参数                                          |
| --------------- | --------------------------------------- | --------------------------------------------- |
| reload          | 重新加载数据，使用内置 `request` 时有效 | `(resetPageIndex?: boolean) => Promise<void>` |
| clearDataSource | 清空数据                                | `() => void`                                  |
