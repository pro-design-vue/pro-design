---
title: ProTable - 查询表单与工具栏
outline: deep
---

# ProTable - 查询表单与工具栏

ProTable 根据列配置自动生成查询表单，并提供标题区与工具栏（密度、刷新、列设置等）。

## 查询表单

`ProTable` 会根据列生成 Form 用于筛选列表数据，最终的值通过 `request` 第 1 个参数返回。通过列配置 `hideInSearch` 和 `hideInTable` 控制列显示在表格还是表单中。

按照规范，table 的表单不需要必选参数，点击搜索会触发 `request` 发起一次查询；如需点击重置也发起查询，配置 `search.resetOnSubmit=true`。表单项按 `fieldType` 生成不同类型，详见 [表单配置](/component/form#fieldtype-列表)。

`search` 支持 `ProQueryFilter` 的所有属性（[配置项](/component/table#searchconfig)），设为 `false` 隐藏搜索表单；设置 `search.items` 时将不使用表格列生成表单项；设置 `search.cardProps=false` 可移除查询表单的 Card 样式。`before-search-submit` 可在提交后、发起 `request` 前改写参数，常用于拆分日期区间、去除空白关键字、补充固定筛选条件，返回值经 `omitUndefined` 后与分页参数合并。`debounce-time` 控制请求防抖（默认 30ms）。

查询表单默认横向（`layout: 'horizontal'`），并按**容器宽度断点自动响应式**切换：宽容器横向多行，窄容器自动切为竖向；仅显式设置 `search.layout: 'vertical'` 时强制全宽度上下布局（[断点规则](/component/query-filter#响应式断点规则)）。

::::demo

table/search

::::

### 自定义查询表单项与自动查询

`search.items` 接收 `ProFormItemType[]`，可完全独立于表格列定义查询条件。设置 `search.submitter=false` 隐藏「搜索 / 重置」按钮，表单值变化后自动提交查询；配合 `debounce-time` 可避免连续输入触发过多请求。

通过 `@submit` / `@reset` 监听查询事件，通过实例方法 `formSearchSubmit()`、`getSearchParams()`、`formAction` 主动提交、读取或重置查询条件。

::::demo

table/search-items

::::

### 查询表单插槽

`ProTable` 会把查询表单相关插槽透传给 `ProQueryFilter`：

- `#submitter`：自定义提交按钮区，参数为 `{ props, action, defaultDoms }`（`defaultDoms` 为默认「搜索 / 重置」按钮，`action` 为 `ProFormActionType`）。内置的展开 / 折叠按钮会自动追加到按钮区。
- `#searchExtra`：工具栏额外操作区，需开启 `options.search` 才会渲染，额外提供 `setParams`。

::::demo

table/search-slots

::::

### 查询参数预处理

`before-search-submit` 在提交后、发起 `request` 前改写参数，返回值经 `omitUndefined` 后与分页参数合并。

::::demo

table/before-search-submit

::::

## 列表工具栏

用于自定义表格的工具栏部分。`ProTable` 默认显示工具栏，设置 `tool-bar=false` 隐藏。

`options` 控制各工具项（[配置项](/component/table#optionconfig)）：`density` 控制密度、`reload` 控制刷新、`setting` 控制列设置、`fullScreen` 控制全屏、`filter` 控制列筛选入口、`search` 控制工具栏搜索框（默认不显示）、`export` 控制工具栏导出（默认 `false`，opt-in）；`reload` / `fullScreen` 支持传入函数接管点击，`options=false` 隐藏所有工具项。

`title` / `sub-title` / `tooltip` 设置标题区，`card-props` 配置外层 Card（设为 `false` 不包裹 Card），`card-bordered` 可分别控制查询表单与表格边框，`footer` 设置表格底部内容（与 `footer` 插槽等价，属性优先）。

::::demo

table/tool-bar

::::

### 工具栏搜索与查询模式

设置 `options.search: true` 或传入配置对象即可显示工具栏搜索框，支持 InputSearch 的全部属性（如 `placeholder`、`enterButton`、`defaultValue`、`onChange`），另有：

| 配置项 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| name | 写入 `request` 第 1 参的字段名 | `string` | `'keyword'` |
| onSearch | 搜索回调，返回 `false` 拦截本次搜索、不触发 `request` | `(keyword: string) => boolean \| Promise<boolean \| undefined> \| undefined` | - |

工具栏搜索的输入在触发搜索时写入 `request` 第 1 参 `params[name]`，并与查询表单、分页参数合并：

- **服务端查询（默认，`remote-query=true`）**：关键词透传给 `request`，由服务端完成模糊匹配并重新计算 `total`，详见 [服务端查询（默认）](/component/table-request#服务端查询默认)。
- **本地查询（`remote-query=false`）**：关键词仍写入 `params` 触发一次 `request`，表格本地管线不按关键词过滤，因此需在 `request` 中按关键词过滤全量数据，再由表格在本地分页、过滤、排序，详见 [本地查询](/component/table-request#本地查询remote-queryfalse)。
- **仅 `dataSource`**：无 `request` 时工具栏搜索不触发数据加载，如需关键词过滤请自行在 `onChange` / `options.search.onSearch` 中处理 `dataSource`。

::::demo

table/toolbar-search

::::

### 工具栏插槽

工具栏相关插槽统一接收 [ToolBarArg](/component/table#toolbararg)：`selectedRowKeys`、`selectedRows`、`actionsRef`（含 `reload`、`reset`、`setParams`、`fullScreen` 等）、`searchParams`（`{ params, sorters, filters }`，已解包对象）、`exportData`、`getExportContext`、`exportLoading`、`onCleanSelected`。`toolbarActions` 与 `searchExtra` 额外提供 `setParams(key, value)`，可直接改写查询参数并触发一次 `request`。

| 插槽 | 说明 | 备注 |
| --- | --- | --- |
| `toolbarTop` | 工具栏顶部内容 | 位于工具栏容器上方 |
| `title` | 自定义标题区 | 提供后替换 `title` 文本 |
| `searchExtra` | 工具栏额外操作区 | 需开启 `options.search` |
| `toolbarActions` | 工具栏右侧操作区 | 位于内置工具按钮之前 |
| `toolbarBottom` | 工具栏底部内容 | 位于工具栏容器下方 |
| `toolbar` | 完全自定义工具栏内容 | 提供后 `title` / `searchExtra` / `toolbarActions` 不再渲染 |
| `footer` | 表格底部内容 | 位于表格主体下方，`footer` 属性优先 |

::::demo

table/toolbar-slots

::::

### 工具栏导出

`options.export: boolean | ProTableExportOptions`（默认 `false`）开启工具栏零依赖 CSV 导出：UTF-8 BOM + RFC 4180 转义 + 公式注入防护。配置 `fileName` / `scope` / `getHeader` / `getCell` / `handler` / `onClick` / `loading` / `exportIcon`，列级 `allowExport: false` 排除敏感列。`onClick(context)` 完全接管按钮点击（透传 `ProTableExportContext` 调用服务端导出接口）；`handler(payload, context)` 在 `exportData` 构建表头与行后替换默认 CSV 实现（返回 `false` 阻止下载）。未提供 `loading` 时按返回 Promise 自动管理 loading 动画，加载期间防重复点击。实例方法 `exportData(params?: ProTableExportDataParams)` 可传 `data` / `columns` 覆盖数据源与列；服务端分页（`request` + `remote-query=true`）不会自动重拉全量，需 `onClick` 透传参数或传 `data`。详见 [导出](/component/table#export)。

::::demo

table/export-basic

::::

::::demo

table/export-server

::::

## 相关 API

### 表格属性

| 名称 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| title | 表格标题 | `string` | - |
| sub-title | 表格子标题 | `string` | - |
| tooltip | 表格标题提示 | `string` | - |
| tool-bar | 标题栏（含标题和工具栏），设为 `false` 时不显示 | `boolean` | `true` |
| options | 工具栏项配置，设为 `false` 不显示，[配置项](/component/table#optionconfig) | `false \| OptionConfig` | `{ search: false, reload: true, density: true, setting: true, fullScreen: true }`（`export` 默认 `false`） |
| search | 是否显示搜索表单，对象为表单配置，[配置项](/component/table#searchconfig) | `false \| SearchConfig` | - |
| card-props | 表格外层 Card 属性，设为 `false` 不包裹 Card | `CardProps \| boolean` | - |
| card-bordered | Card 是否有边框，可分别控制查询表单与表格 | `boolean \| { search?: boolean, table?: boolean }` | - |
| before-search-submit | 查询表单提交前的参数处理，返回值作为最终查询参数 | `(params: Record<string, any>) => any` | - |
| debounce-time | 请求防抖时间 (ms) | `number` | `30` |
| footer | 表格底部内容，与 `footer` 插槽等价，属性优先 | `() => any` | - |

### 事件

| 名称 | 说明 | 类型 |
| --- | --- | --- |
| submit | 搜索表单提交时触发 | `(params: Record<string, any>) => void` |
| reset | 搜索表单重置时触发 | `(params: Record<string, any>) => void` |
| sizeChange | 表格尺寸变更时触发 | `(size: 'large' \| 'middle' \| 'small') => void` |

### 实例方法

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| formAction | 查询表单 action | `ProFormActionType` |
| formSearchSubmit | 提交查询表单 | `() => void` |
| getSearchParams | 获取查询参数快照 | `() => ProTableSearchParams` |
| exportData | 以编程方式触发导出 | `(params?: ProTableExportDataParams) => void \| Promise<void>` |
| reset | 重置分页等状态 | `() => void` |

### 插槽

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| submitter | 查询表单提交按钮区 | `{ props, action, defaultDoms }` |
| toolbarActions | 工具栏操作区 | [ToolBarArg](/component/table#toolbararg) & `{ setParams }` |
| toolbar | 工具栏内容区 | [ToolBarArg](/component/table#toolbararg) |
| searchExtra | 查询表单额外操作区 | [ToolBarArg](/component/table#toolbararg) & `{ setParams }` |
| toolbarTop | 工具栏顶部内容 | [ToolBarArg](/component/table#toolbararg) |
| toolbarBottom | 工具栏底部内容 | [ToolBarArg](/component/table#toolbararg) |
| title | 表格标题区 | [ToolBarArg](/component/table#toolbararg) |
| footer | 表格底部内容 | - |

> `toolbarActions` 与 `searchExtra` 额外提供 `setParams`，可直接改写查询参数。
