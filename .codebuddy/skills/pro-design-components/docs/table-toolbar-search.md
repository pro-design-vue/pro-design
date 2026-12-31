## ProTable - 查询表单与工具栏

表格「查询表单与工具栏」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-toolbar-search.md`。

ProTable 根据列配置自动生成查询表单，并提供标题区与工具栏（密度、刷新、列设置等）。

## 查询表单

`ProTable` 会根据列生成 Form 用于筛选列表数据，最终的值通过 `request` 第 1 个参数返回。通过列配置 `hideInSearch` 和 `hideInTable` 控制列显示在表格还是表单中。

按照规范，table 的表单不需要必选参数，点击搜索会触发 `request` 发起一次查询；如需点击重置也发起查询，配置 `search.resetOnSubmit=true`。表单项按 `fieldType` 生成不同类型，详见 [表单配置](form.md#fieldtype-列表)。

`search` 支持 `ProQueryFilter` 的所有属性（`配置项`（详见 `docs/component/table.md#searchconfig`）），设为 `false` 隐藏搜索表单；设置 `search.items` 时将不使用表格列生成表单项；设置 `search.cardProps=false` 可移除查询表单的 Card 样式。`before-search-submit` 可在提交后、发起 `request` 前改写参数，常用于拆分日期区间、去除空白关键字、补充固定筛选条件，返回值经 `omitUndefined` 后与分页参数合并。`debounce-time` 控制请求防抖（默认 30ms）。查询表单默认横向（`layout: 'horizontal'`），按容器宽度断点自动响应式切换（窄容器自动竖向），仅 `search.layout: 'vertical'` 强制全宽度上下布局；详见 `query-filter.md`。完整示例：`docs/examples/table/search.vue`。

### 自定义查询表单项与自动查询

`search.items` 接收 `ProFormItemType[]`，可完全独立于表格列定义查询条件。设置 `search.submitter=false` 隐藏「搜索 / 重置」按钮，表单值变化后自动提交查询；配合 `debounce-time` 可避免连续输入触发过多请求。通过 `@submit` / `@reset` 监听查询事件，通过实例方法 `formSearchSubmit()`、`getSearchParams()`、`formAction` 主动提交、读取或重置查询条件。完整示例：`docs/examples/table/search-items.vue`。

```vue
<ProTable
  ref="tableRef"
  :columns="columns"
  :request="request"
  :search="{ items: searchItems, submitter: false, resetOnSubmit: true }"
  :debounce-time="300"
  @submit="onSubmit"
  @reset="onReset"
/>
```

### 查询表单插槽

`ProTable` 会把查询表单相关插槽透传给 `ProQueryFilter`：

- `#submitter`：自定义提交按钮区，参数为 `{ props, action, defaultDoms }`（`defaultDoms` 为默认「搜索 / 重置」按钮，`action` 为 `ProFormActionType`）。内置的展开 / 折叠按钮会自动追加到按钮区。
- `#searchExtra`：工具栏额外操作区，需开启 `options.search` 才会渲染，额外提供 `setParams`。

完整示例：`docs/examples/table/search-slots.vue`。

```vue
<ProTable :columns="columns" :request="request" :options="{ search: true }">
  <template #submitter="{ action, defaultDoms }">
    <component :is="() => defaultDoms" />
    <ProButton @click="action.reset()">重置表单</ProButton>
  </template>
  <template #searchExtra="{ setParams }">
    <Select :options="statusOptions" @change="setParams('status', $event)" />
  </template>
</ProTable>
```

### 查询参数预处理

`before-search-submit` 在提交后、发起 `request` 前改写参数，返回值经 `omitUndefined` 后与分页参数合并。完整示例：`docs/examples/table/before-search-submit.vue`。

## 列表工具栏

用于自定义表格的工具栏部分。`ProTable` 默认显示工具栏，设置 `tool-bar=false` 隐藏。

`options` 控制各工具项（`配置项`（详见 `docs/component/table.md#optionconfig`））：`density` 控制密度、`reload` 控制刷新、`setting` 控制列设置、`fullScreen` 控制全屏、`filter` 控制列筛选入口、`search` 控制工具栏搜索框（默认不显示）、`export` 控制工具栏导出（默认 `false`，opt-in）；`reload` / `fullScreen` 支持传入函数接管点击，`options=false` 隐藏所有工具项。

`title` / `sub-title` / `tooltip` 设置标题区，`card-props` 配置外层 Card（设为 `false` 不包裹 Card），`card-bordered` 可分别控制查询表单与表格边框，`footer` 设置表格底部内容（与 `footer` 插槽等价，属性优先）。完整示例：`docs/examples/table/tool-bar.vue`。

### 工具栏搜索与查询模式

工具栏搜索开启后，关键词写入 `request` 第 1 参 `params[name]`（默认 `name: 'keyword'`，可用 `options.search.name` 修改）；`onSearch` 返回 `false` 可拦截本次搜索。服务端查询（默认）下由 `request` 完成关键词过滤；本地查询（`remote-query=false`）下关键词仍写入 `params`，因此也需在 `request` 中按关键词过滤全量数据，再由表格在本地分页、过滤、排序。详见 `docs/component/table-toolbar-search.md` 与示例 `table/toolbar-search`。

### 工具栏插槽

工具栏相关插槽统一接收 `ToolBarArg`（详见 `docs/component/table.md#toolbararg`）：`selectedRowKeys`、`selectedRows`、`actionsRef`（含 `reload`、`reset`、`setParams`、`fullScreen` 等）、`searchParams`（`{ params, sorters, filters }`，已解包对象）、`exportData`、`getExportContext`、`exportLoading`、`onCleanSelected`。`toolbarActions` 与 `searchExtra` 额外提供 `setParams(key, value)`，可直接改写查询参数并触发一次 `request`。

| 插槽             | 说明                 | 备注                                                       |
| ---------------- | -------------------- | ---------------------------------------------------------- |
| `toolbarTop`     | 工具栏顶部内容       | 位于工具栏容器上方                                         |
| `title`          | 自定义标题区         | 提供后替换 `title` 文本                                    |
| `searchExtra`    | 工具栏额外操作区     | 需开启 `options.search`                                    |
| `toolbarActions` | 工具栏右侧操作区     | 位于内置工具按钮之前                                       |
| `toolbarBottom`  | 工具栏底部内容       | 位于工具栏容器下方                                         |
| `toolbar`        | 完全自定义工具栏内容 | 提供后 `title` / `searchExtra` / `toolbarActions` 不再渲染 |
| `footer`         | 表格底部内容         | 位于表格主体下方，`footer` 属性优先                        |

完整示例：`docs/examples/table/toolbar-slots.vue`。

```vue
<ProTable :columns="columns" :request="request" :options="{ search: true }">
  <template #toolbarTop="{ selectedRowKeys, searchParams }">
    <div>已选 {{ selectedRowKeys.length }} 行，查询参数 {{ JSON.stringify(searchParams?.params ?? {}) }}</div>
  </template>
  <template #title="{ actionsRef, onCleanSelected }">
    <span>用户列表</span>
    <ProButton size="small" @click="actionsRef.reload()">刷新</ProButton>
  </template>
  <template #toolbarActions="{ selectedRowKeys, setParams }">
    <ProButton type="primary">新建（{{ selectedRowKeys.length }}）</ProButton>
    <ProButton @click="setParams('status', '1')">只看启用</ProButton>
  </template>
  <template #toolbarBottom="{ selectedRows }">
    <div>当前选中 {{ selectedRows.map((r) => r.name).join('、') || '无' }}</div>
  </template>
  <template #footer>表格底部内容</template>
</ProTable>
```

### 工具栏导出

`options.export: boolean | ProTableExportOptions`（默认 `false`）开启工具栏零依赖 CSV 导出：UTF-8 BOM + RFC 4180 转义 + 公式注入防护。配置 `fileName` / `scope` / `getHeader` / `getCell` / `handler` / `onClick` / `loading` / `exportIcon`，列级 `allowExport: false` 排除敏感列。`onClick(context)` 完全接管按钮点击（透传 `ProTableExportContext` 调用服务端导出接口）；`handler(payload, context)` 在 `exportData` 构建表头与行后替换默认 CSV 实现（返回 `false` 阻止下载）。未提供 `loading` 时按返回 Promise 自动管理 loading 动画，加载期间防重复点击。实例方法 `exportData(params?: ProTableExportDataParams)` 可传 `data` / `columns` 覆盖数据源与列；服务端分页（`request` + `remote-query=true`）不会自动重拉全量，需 `onClick` 透传参数或传 `data`。详见 `docs/component/table.md#export`，示例 `docs/examples/table/export-basic.vue`、`docs/examples/table/export-server.vue`。

```vue
<ProTable
  :columns="columns"
  :data-source="data"
  :options="{ export: true, reload: false, density: false, setting: false }"
  :pagination="false"
  row-key="id"
/>
```

## 相关 API

### 表格属性

| 名称                 | 说明                                                                                       | 类型                                               | 默认值                                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| title                | 表格标题                                                                                   | `string`                                           | -                                                                                                          |
| sub-title            | 表格子标题                                                                                 | `string`                                           | -                                                                                                          |
| tooltip              | 表格标题提示                                                                               | `string`                                           | -                                                                                                          |
| tool-bar             | 标题栏（含标题和工具栏），设为 `false` 时不显示                                            | `boolean`                                          | `true`                                                                                                     |
| options              | 工具栏项配置，设为 `false` 不显示，`配置项`（详见 `docs/component/table.md#optionconfig`） | `false \| OptionConfig`                            | `{ search: false, reload: true, density: true, setting: true, fullScreen: true }`（`export` 默认 `false`） |
| search               | 是否显示搜索表单，对象为表单配置，`配置项`（详见 `docs/component/table.md#searchconfig`）  | `false \| SearchConfig`                            | -                                                                                                          |
| card-props           | 表格外层 Card 属性，设为 `false` 不包裹 Card                                               | `CardProps \| boolean`                             | -                                                                                                          |
| card-bordered        | Card 是否有边框，可分别控制查询表单与表格                                                  | `boolean \| { search?: boolean, table?: boolean }` | -                                                                                                          |
| before-search-submit | 查询表单提交前的参数处理，返回值作为最终查询参数                                           | `(params: Record<string, any>) => any`             | -                                                                                                          |
| debounce-time        | 请求防抖时间 (ms)                                                                          | `number`                                           | `30`                                                                                                       |
| footer               | 表格底部内容，与 `footer` 插槽等价，属性优先                                               | `() => any`                                        | -                                                                                                          |

### 事件

| 名称       | 说明               | 类型                                             |
| ---------- | ------------------ | ------------------------------------------------ |
| submit     | 搜索表单提交时触发 | `(params: Record<string, any>) => void`          |
| reset      | 搜索表单重置时触发 | `(params: Record<string, any>) => void`          |
| sizeChange | 表格尺寸变更时触发 | `(size: 'large' \| 'middle' \| 'small') => void` |

### 实例方法

| 名称             | 说明               | 参数                                                           |
| ---------------- | ------------------ | -------------------------------------------------------------- |
| formAction       | 查询表单 action    | `ProFormActionType`                                            |
| formSearchSubmit | 提交查询表单       | `() => void`                                                   |
| getSearchParams  | 获取查询参数快照   | `() => ProTableSearchParams`                                   |
| exportData       | 以编程方式触发导出 | `(params?: ProTableExportDataParams) => void \| Promise<void>` |
| reset            | 重置分页等状态     | `() => void`                                                   |

### 插槽

| 名称           | 说明               | 参数                                                                        |
| -------------- | ------------------ | --------------------------------------------------------------------------- |
| submitter      | 查询表单提交按钮区 | `{ props, action, defaultDoms }`                                            |
| toolbarActions | 工具栏操作区       | `ToolBarArg`（详见 `docs/component/table.md#toolbararg`） & `{ setParams }` |
| toolbar        | 工具栏内容区       | `ToolBarArg`（详见 `docs/component/table.md#toolbararg`）                   |
| searchExtra    | 查询表单额外操作区 | `ToolBarArg`（详见 `docs/component/table.md#toolbararg`） & `{ setParams }` |
| toolbarTop     | 工具栏顶部内容     | `ToolBarArg`（详见 `docs/component/table.md#toolbararg`）                   |
| toolbarBottom  | 工具栏底部内容     | `ToolBarArg`（详见 `docs/component/table.md#toolbararg`）                   |
| title          | 表格标题区         | `ToolBarArg`（详见 `docs/component/table.md#toolbararg`）                   |
| footer         | 表格底部内容       | -                                                                           |

> `toolbarActions` 与 `searchExtra` 额外提供 `setParams`，可直接改写查询参数。
