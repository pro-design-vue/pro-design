## ProTable - 查询表单与工具栏

表格「查询表单与工具栏」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-toolbar-search.md`。

ProTable 根据列配置自动生成查询表单，并提供标题区与工具栏（密度、刷新、列设置等）。

## 查询表单

`ProTable` 会根据列生成 Form 用于筛选列表数据，最终的值通过 `request` 第 1 个参数返回。通过列配置 `hideInSearch` 和 `hideInTable` 控制列显示在表格还是表单中。

按照规范，table 的表单不需要必选参数，点击搜索会触发 `request` 发起一次查询；如需点击重置也发起查询，配置 `search.resetOnSubmit=true`。表单项按 `fieldType` 生成不同类型，详见 [表单配置](/component/form#fieldtype-列表)。

`search` 支持 `ProQueryFilter` 的所有属性（[配置项](table.md#searchconfig)），设为 `false` 隐藏搜索表单；设置 `search.items` 时将不使用表格列生成表单项；设置 `search.cardProps` 添加标签搜索。`before-search-submit` 可在提交后、发起 `request` 前改写参数，常用于拆分日期区间、去除空白关键字、补充固定筛选条件，返回值经 `omitUndefined` 后与分页参数合并。`debounce-time` 控制搜索防抖（ms）。

## 列表工具栏

用于自定义表格的工具栏部分。`ProTable` 默认显示工具栏，设置 `tool-bar=false` 隐藏。

`options` 控制各工具项（[配置项](table.md#optionconfig)）：`density` 控制密度、`reload` 控制刷新、`setting` 控制列设置、`search` 控制工具栏搜索框（默认不显示）；`options=false` 隐藏所有工具。

`title` / `sub-title` / `tooltip` 设置标题区，`card-props` 配置外层 Card（设为 `false` 不包裹 Card），`card-bordered` 可分别控制查询表单与表格边框，`footer` 设置表格底部内容（与 `footer` 插槽等价，属性优先）。

工具栏搜索开启后，关键词写入 `request` 第 1 参 `params[name]`（默认 `name: 'keyword'`，可用 `options.search.name` 修改）；`onSearch` 返回 `false` 可拦截本次搜索。服务端查询（默认）下由 `request` 完成关键词过滤；本地查询（`remote-query=false`）下关键词仍写入 `params`，因此也需在 `request` 中按关键词过滤全量数据，再由表格在本地分页、过滤、排序。详见 `docs/component/table-toolbar-search.md` 与示例 `table/toolbar-search`。

## 相关 API

### 表格属性

| 名称                 | 说明                                                               | 类型                                               | 默认值                                                          |
| -------------------- | ------------------------------------------------------------------ | -------------------------------------------------- | --------------------------------------------------------------- |
| title                | 表格标题                                                           | `string`                                           | -                                                               |
| sub-title            | 表格子标题                                                         | `string`                                           | -                                                               |
| tooltip              | 表格标题提示                                                       | `string`                                           | -                                                               |
| tool-bar             | 标题栏（含标题和工具栏），设为 `false` 时不显示                    | `boolean`                                          | `true`                                                          |
| options              | 工具栏项配置，设为 `false` 不显示，[配置项](table.md#optionconfig) | `false \| OptionConfig`                            | `{ search: false, reload: true, density: true, setting: true }` |
| search               | 是否显示搜索表单，对象为表单配置，[配置项](table.md#searchconfig)  | `false \| SearchConfig`                            | -                                                               |
| card-props           | 表格外层 Card 属性，设为 `false` 不包裹 Card                       | `CardProps \| boolean`                             | -                                                               |
| card-bordered        | Card 是否有边框，可分别控制查询表单与表格                          | `boolean \| { search?: boolean, table?: boolean }` | -                                                               |
| before-search-submit | 查询表单提交前的参数处理，返回值作为最终查询参数                   | `(params: Record<string, any>) => any`             | -                                                               |
| debounce-time        | 搜索防抖时间 (ms)                                                  | `number`                                           | -                                                               |
| footer               | 表格底部内容，与 `footer` 插槽等价，属性优先                       | `() => any`                                        | -                                                               |

### 事件

| 名称       | 说明               | 类型                                             |
| ---------- | ------------------ | ------------------------------------------------ |
| submit     | 搜索表单提交时触发 | `(params: Record<string, any>) => void`          |
| reset      | 搜索表单重置时触发 | `(params: Record<string, any>) => void`          |
| sizeChange | 表格尺寸变更时触发 | `(size: 'large' \| 'middle' \| 'small') => void` |

### 实例方法

| 名称             | 说明             | 参数                        |
| ---------------- | ---------------- | --------------------------- |
| formAction       | 查询表单 action  | `ProFormActionType`         |
| formSearchSubmit | 提交查询表单     | `() => void`                |
| getSearchParams  | 获取查询表单参数 | `() => Record<string, any>` |
| reset            | 重置分页等状态   | `() => void`                |

### 插槽

| 名称           | 说明               | 参数                                                |
| -------------- | ------------------ | --------------------------------------------------- |
| toolbarActions | 工具栏操作区       | [ToolBarArg](table.md#toolbararg) & `{ setParams }` |
| toolbar        | 工具栏内容区       | [ToolBarArg](table.md#toolbararg)                   |
| searchExtra    | 查询表单额外操作区 | [ToolBarArg](table.md#toolbararg) & `{ setParams }` |
| toolbarTop     | 工具栏顶部内容     | [ToolBarArg](table.md#toolbararg)                   |
| toolbarBottom  | 工具栏底部内容     | [ToolBarArg](table.md#toolbararg)                   |
| title          | 表格标题区         | [ToolBarArg](table.md#toolbararg)                   |
| footer         | 表格底部内容       | -                                                   |

> `toolbarActions` 与 `searchExtra` 额外提供 `setParams`，可直接改写查询参数。
