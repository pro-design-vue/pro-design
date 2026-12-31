## 基础表格（静态数据）

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType, type ProTableValueEnumType } from 'pro-design-vue'

const SexValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '未知' },
  1: { value: '1', text: '男' },
  2: { value: '2', text: '女' },
}

const StatusValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '禁用', color: 'error' },
  1: { value: '1', text: '启用', color: 'success' },
}

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  { title: '性别', dataIndex: 'sex', valueEnum: SexValueEnum, width: 60 },
  { title: '邮箱', dataIndex: 'detail.email' },
  { title: '状态', dataIndex: 'status', valueEnum: StatusValueEnum },
]

const dataSource = ref(
  Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    name: ['王五', '张三', '李四'][i % 3],
    age: [20, 31, 18, 45][i % 4],
    status: `${i % 2}`,
    sex: `${i % 3}`,
    detail: { email: `user${i}@example.com` },
  })),
)
</script>

<template>
  <ProTable
    :tool-bar="false"
    :search="false"
    :columns
    :dataSource
    :pagination="{ pageSize: 5 }"
    stripe
    bordered
  />
</template>
```

## JSX/TSX 渲染列配置

`title` 和 `customRender` 的返回值都是 VNode，除了 `h()` 渲染函数，也可以用 JSX/TSX 编写，写法更贴近模板。需安装并在 Vite 中注册 `@vitejs/plugin-vue-jsx`（文档项目已在 `docs/.vitepress/config/vite.ts` 启用 `vueJsx()`）。TS 项目用 `<script setup lang="tsx">`，纯 JS 项目用 `<script setup lang="jsx">`；JSX 与 `h()` 完全等价，按需任选其一。

- 完整指南：`docs/guide/advanced/tsx-jsx.md`（Vite 插件、`lang` 取值、模板语法对照、独立 `.tsx` 文件）
- 示例目录：`docs/examples/tsx/`（`basic.vue`、`jsx.vue`、`h-vs-tsx.vue`），另见 `docs/examples/table/custom-render-jsx.vue`

```vue
<script setup lang="tsx">
import { ref } from 'vue'
import { Avatar, Button, Space, Tag } from 'ant-design-vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', status: 'online' },
  { id: 2, name: '李四', age: 32, email: 'lisi@example.com', status: 'offline' },
])

const columns: ProTableColumnType[] = [
  {
    title: () => (
      <span>
        姓名 <span style={{ color: '#999' }}>（JSX 表头）</span>
      </span>
    ),
    dataIndex: 'name',
    customRender: ({ text, record }) => (
      <Space>
        <Avatar size="small">{String(text).slice(0, 1)}</Avatar>
        <span style={{ color: Number(record.age) > 30 ? '#f00' : 'inherit' }}>{text}</span>
      </Space>
    ),
  },
  {
    title: '状态',
    dataIndex: 'status',
    customRender: ({ text }) =>
      text === 'online' ? <Tag color="success">在线</Tag> : <Tag color="default">离线</Tag>,
  },
  {
    title: '操作',
    key: 'action',
    customRender: ({ record }) => (
      <Space>
        <Button type="link" size="small" onClick={() => console.log('查看', record.id)}>
          查看
        </Button>
        <Button type="link" size="small" onClick={() => console.log('编辑', record.id)}>
          编辑
        </Button>
      </Space>
    ),
  },
]
</script>

<template>
  <ProTable
    :columns="columns"
    :data-source="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
  />
</template>
```

## 远程加载数据

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProFieldType, ProTable, type ProTableColumnType } from 'pro-design-vue'
import type { ProTableExposeType } from 'pro-design-vue'

const tableRef = ref<ProTableExposeType>()

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', sorter: true },
  { title: '邮箱', dataIndex: 'email' },
  { title: '创建时间', dataIndex: 'createTime', fieldType: ProFieldType.DATE },
  {
    title: '分数区间',
    dataIndex: 'score',
    // 原列 key score 保留，另增量输出 minScore: s / maxScore: e
    filter: { fieldType: 'digitRange', field: 'minScore|maxScore' },
  },
]

const request = async (params: any, sorters: any, filters: any) => {
  // params: { current, pageSize, keyword, ... }
  // sorters: { [columnKey]: 'asc' | 'desc' }（多列按键顺序即优先级）
  // filters: { [columnKey]: value }（单值 / 数组 / null）；配置 filter.field 时原列 key 保留，另增量输出别名，如 { score: [60, 90], minScore: 60, maxScore: 90 }
  const response = await fetch('/api/users', { method: 'POST', body: JSON.stringify(params) })
  const result = await response.json()
  return {
    data: result.records,
    success: true,
    total: result.total,
  }
}
</script>

<template>
  <!-- 传 request 默认 remote-query=true：分页、过滤、排序、查询表单与工具栏搜索全部走服务端 -->
  <ProTable ref="tableRef" :columns :request row-key="id" stripe />
</template>
```

本地查询（`remote-query=false`，request 只取全量数据，分页/过滤/排序在本地完成；列需配置 `sorter` 比较函数与 `filter` 规则）：

```vue
<ProTable :columns :request="fetchAll" :remote-query="false" row-key="id" />
```

`dataSource` + 外部分页 + 服务端过滤排序（`remote-query=true`，表格只抛状态、不做本地过滤/排序/切片）：

```vue
<ProTable
  :columns
  :data-source="pageRows"
  :remote-query="true"
  :pagination="false"
  @change="onChange"
/>
```

## 查询表单

`ProTable` 根据列自动生成查询表单（`hideInSearch` / `hideInTable` 控制列显示在表格还是表单），条件经 `request` 第 1 参返回；点击搜索触发 `request`，如需重置也发起查询配置 `search.resetOnSubmit=true`。完整示例：`docs/examples/table/search.vue`。

```vue
<script setup lang="ts">
import type { ProTableColumnType } from 'pro-design-vue'
import { ProFieldType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', hideInSearch: false },
  { title: '年龄', dataIndex: 'age', hideInSearch: false, fieldType: ProFieldType.DIGIT },
  {
    title: '状态',
    dataIndex: 'status',
    valueEnum: {
      0: { text: '禁用' },
      1: { text: '启用' },
    },
    hideInSearch: false,
    fieldType: ProFieldType.SELECT,
  },
  { title: '邮箱', dataIndex: 'email' },
  {
    title: '创建时间',
    dataIndex: 'createTime',
    hideInSearch: false,
    fieldType: ProFieldType.DATE_RANGE,
  },
]
</script>

<template>
  <ProTable
    :columns
    :request="request"
    row-key="id"
    :search="{
      labelWidth: 80,
      resetOnSubmit: true,
    }"
  />
</template>
```

设置 `search.items` 可完全自定义查询项（不再由列生成）；`search.submitter=false` 隐藏按钮并在值变化时自动查询，配合 `debounce-time` 防抖；`@submit` / `@reset` 监听查询事件，实例方法 `formSearchSubmit()` / `getSearchParams()` / `formAction` 可主动提交、读取或重置。完整示例：`docs/examples/table/search-items.vue`。

```vue
<ProTable
  ref="tableRef"
  :columns="columns"
  :request="request"
  :search="{ items: searchItems, submitter: false, resetOnSubmit: true }"
  :debounce-time="300"
  @submit="onSubmit"
/>
```

## 工具栏与插槽

`options` 控制 `density`（密度）、`reload`（刷新）、`setting`（列设置）、`fullScreen`（全屏）、`filter`（列筛选入口）、`search`（工具栏搜索框，默认不显示）、`export`（工具栏 CSV 导出，默认 `false`），`reload` / `fullScreen` 可传函数接管点击，`options=false` 隐藏所有工具项。`title` / `sub-title` / `tooltip` 设置标题区，`card-props` 配置外层 Card（设为 `false` 不包裹 Card），`card-bordered` 可分别控制查询表单与表格边框，`footer` 设置表格底部内容（属性优先于 `#footer` 插槽）。`tool-bar=false` 隐藏整个标题栏与工具栏。

`options.search` 开启工具栏搜索框，关键词进入 `request` 第 1 参 `params.keyword`（可用 `name` 改名、`onSearch` 返回 `false` 拦截）；服务端查询（默认）由 `request` 完成关键词过滤，本地查询（`remote-query=false`）下关键词仍写入 `params`，也需在 `request` 中按关键词过滤全量数据。完整示例：`docs/examples/table/tool-bar.vue`、`docs/examples/table/toolbar-search.vue`。

工具栏插槽统一接收 `ToolBarArg`（`selectedRowKeys` / `selectedRows` / `actionsRef` / `searchParams` / `onCleanSelected`），`toolbarActions` 与 `searchExtra` 额外提供 `setParams(key, value)` 直接改写查询参数并触发 `request`。`#submitter` 自定义查询表单提交按钮区，参数为 `{ props, action, defaultDoms }`，内置展开 / 折叠按钮自动追加；`#searchExtra` 需开启 `options.search` 才会渲染。完整示例：`docs/examples/table/search-slots.vue`、`docs/examples/table/toolbar-slots.vue`。

```vue
<script setup lang="ts">
import { Select } from 'ant-design-vue'
import { ProButton, ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
]

const request = async () => ({ data: [], success: true, total: 0 })
const options = {
  density: true,
  reload: true,
  setting: true,
  search: { name: 'keyword', placeholder: '搜索姓名', enterButton: true },
}
</script>

<template>
  <ProTable :columns :request="request" :options :row-selection="{}">
    <template #submitter="{ action, defaultDoms }">
      <component :is="() => defaultDoms" />
      <ProButton @click="action.reset()">重置表单</ProButton>
    </template>
    <template #title="{ actionsRef }">
      <span>用户列表</span>
      <ProButton size="small" @click="actionsRef.reload()">刷新</ProButton>
    </template>
    <template #toolbarActions="{ selectedRowKeys, setParams }">
      <ProButton type="primary">新建（{{ selectedRowKeys.length }}）</ProButton>
      <ProButton @click="setParams('status', '1')">只看启用</ProButton>
    </template>
    <template #searchExtra="{ setParams }">
      <Select placeholder="状态" :options="[]" @change="setParams('status', $event)" />
    </template>
    <template #toolbarTop="{ selectedRowKeys }">已选 {{ selectedRowKeys.length }} 行</template>
    <template #toolbarBottom="{ selectedRows }">当前选中 {{ selectedRows.length }} 行</template>
    <template #footer>表格底部内容</template>
  </ProTable>
</template>
```

`#toolbar` 完全替换默认工具栏容器内容（此时 `#title` / `#toolbarActions` / `#searchExtra` 不再渲染）；`#toolbarTop` / `#toolbarBottom` 分别位于工具栏容器上下方。

## 工具栏导出

`options.export: boolean | ProTableExportOptions`（默认 `false`，opt-in）开启零依赖 CSV 导出（UTF-8 BOM + RFC 4180 转义 + 公式注入防护）；列级 `allowExport: false` 排除敏感列，实例方法 `exportData(params?)` 可传 `data` / `columns` 覆盖导出数据或列。完整 API 见 `docs/component/table.md#export` 与 `docs/table.md#工具栏导出`。

基础 CSV 导出（完整示例：`docs/examples/table/export-basic.vue`）：

```vue
<template>
  <ProTable
    :columns="columns"
    :data-source="data"
    :options="options"
    :pagination="false"
    row-key="id"
  />
</template>

<script lang="ts" setup>
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  {
    title: '状态',
    dataIndex: 'status',
    valueEnum: { open: { text: '启用' }, closed: { text: '停用' } },
  },
]

const data = [
  { id: 1, name: '张三', age: 28, status: 'open' },
  { id: 2, name: '李四', age: 32, status: 'closed' },
]

const options = {
  export: true,
  reload: false,
  density: false,
  setting: false,
}
</script>
```

服务端导出与查询/排序参数透传：`onClick` 覆盖按钮点击，返回 Promise 期间自动展示 loading（完整示例：`docs/examples/table/export-server.vue`）：

```vue
<template>
  <ProTable
    :columns="columns"
    :request="request"
    :options="options"
    :search="{ items: [{ name: 'name', label: '姓名' }] }"
    row-key="id"
  />
</template>

<script lang="ts" setup>
import { ProTable, type ProTableColumnType, type ProTableExportOptions } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
]

const request = async () => ({
  data: [{ id: 1, name: '张三', age: 28 }],
  total: 1,
  success: true,
})

// onClick 覆盖按钮点击，透传当前所有查询参数、排序/筛选与分页给服务端导出接口；
// 返回 Promise 期间按钮自动展示 loading 动画，无需手动管理。
const options = {
  export: {
    onClick: async (context) => {
      // 实际项目：调用后端导出接口并触发文件流下载，例如
      // const blob = await fetch('/api/export', {
      //   method: 'POST',
      //   body: JSON.stringify({
      //     params: context.searchParams,
      //     sorters: context.sorters,
      //     filters: context.filters,
      //     pagination: context.pagination,
      //     selectedRowKeys: context.selectedRowKeys,
      //   }),
      // }).then((res) => res.blob())
      void context
    },
  } satisfies ProTableExportOptions,
}
</script>
```

## 虚拟滚动

```vue
<script setup lang="ts">
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const largeDataSet = Array.from({ length: 10000 }, (_, index) => ({
  id: index,
  index,
  col1: `列1-${index}`,
  col2: `列2-${index}`,
}))

const columns: ProTableColumnType[] = [
  { title: '序号', dataIndex: 'index', width: 80 },
  { title: '列1', dataIndex: 'col1', width: 120 },
  { title: '列2', dataIndex: 'col2', width: 120 },
  // ...更多列
]
</script>

<template>
  <ProTable
    :columns
    :dataSource="largeDataSet"
    :tool-bar="false"
    :search="false"
    :pagination="false"
    :scroll="{ y: 400 }"
    virtual
  />
</template>
```

## 固定列横向滚动对比

固定列 + 横向滚动示例（对应官方示例 `table/virtual-large`）：1000 行、8 列，左固定 Full Name/Age、右固定 Action，中间 Column 1-5 复用 address；`scroll={ x: 2000, y: 400 }`，开启 `show-header-scrollbar` 在表头也显示悬浮横向滚动条，用于同数据量下对比横向虚拟滚动、表头滚动条与固定列跟随。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: 'Full Name', dataIndex: 'name', fixed: 'left', width: 150 },
  { title: 'Age', dataIndex: 'age', fixed: 'left', width: 100 },
  { title: 'Column 1', dataIndex: 'address' },
  { title: 'Column 2', dataIndex: 'address' },
  { title: 'Column 3', dataIndex: 'address' },
  { title: 'Column 4', dataIndex: 'address' },
  { title: 'Column 5', dataIndex: 'address' },
  { title: 'Action', key: 'operation', fixed: 'right', width: 100 },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < 1000; i++) {
  data.push({ key: i, name: `Edrward ${i}`, age: i + 1, address: `London Park no. ${i}` })
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    virtual
    show-header-scrollbar
    row-key="key"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :scroll="{ x: 2000, y: 400 }"
    :dataSource
    :columns
  >
    <template #bodyCell="{ column }">
      <template v-if="column.key === 'operation'">
        <a>Action</a>
      </template>
    </template>
  </ProTable>
</template>
```

## 合并单元格 + 虚拟滚动（大数据量）

虚拟滚动下支持大跨度合并：

- **多行合并（`rowSpan`）**：即使合并的起始行已滚出可视区域，只要它的 `rowSpan` 仍覆盖视口，组件会自动把起始行补回渲染窗口；纵向探测按绝对行索引缓存，随数据/列变化失效，普通表格（无自定义渲染列）不受影响。
- **多列合并（`colSpan`）**：锚点列滚出横向可视区时，只要合并区域仍与视口相交，组件会自动回溯补回锚点单元格；锚点列与后续列需按约定由锚点返回 `colSpan: N`、被覆盖列返回 `colSpan: 0`。

### 竖向虚拟滚动 + 多列多行合并

5000 条数据、开启 `virtual` 纵向虚拟滚动；大区、类别列按 `rowSpan` 超长合并 20 行，子分组合并 10 行，多个列同时参与纵向合并，锚点行滚出视口仍正确渲染。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const ROW_SIZE = 20
const SUB_SIZE = 10
const TOTAL = 5000

/** 多列纵向合并，跨度超过可视行数（超长 rowSpan），锚点行滚出视口仍正确显示 */
function rowSpanRender(span: number) {
  return ({ index }: { index: number }) => ({
    props: { rowSpan: index % span === 0 ? span : 0 },
  })
}

const columns: ProTableColumnType[] = [
  {
    title: '大区',
    dataIndex: 'region',
    width: 120,
    fixed: 'left',
    customRender: rowSpanRender(ROW_SIZE),
  },
  {
    title: '类别',
    dataIndex: 'category',
    width: 120,
    customRender: rowSpanRender(ROW_SIZE),
  },
  {
    title: '子分组',
    dataIndex: 'subGroup',
    width: 120,
    customRender: rowSpanRender(SUB_SIZE),
  },
  { title: '序号', dataIndex: 'id', width: 80 },
  { title: '姓名', dataIndex: 'name', width: 140 },
  { title: '分数', dataIndex: 'score', width: 100 },
  { title: '地址', dataIndex: 'address', ellipsis: true },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < TOTAL; i++) {
  data.push({
    id: i + 1,
    region: `Region ${Math.floor(i / ROW_SIZE)}`,
    category: `Category ${Math.floor(i / ROW_SIZE)}`,
    subGroup: `Sub ${Math.floor(i / SUB_SIZE)}`,
    name: `User ${i}`,
    score: i % 100,
    address: `Address no. ${i}`,
  })
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    virtual
    bordered
    row-key="id"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :x-virtual="false"
    :scroll="{ y: 400 }"
    :dataSource
    :columns
  />
</template>
```

### 横向虚拟滚动 + 多组多列合并

30 列、开启 `xVirtual` 横向虚拟滚动（`scroll.x` 小于列总宽）；每行有两组独立的横向合并块，分布在不同列且跨度 3~5 列，锚点列滚出可视区后自动回溯补回。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const ROW_COUNT = 20
const COL_COUNT = 30
const COL_WIDTH = 120

/** 多个横向合并块，分布在不同列、不同行；每行有两组多列合并 */
const MERGE_BLOCKS: Array<{ start: number; span: number; parity: 0 | 1 }> = [
  { start: 2, span: 4, parity: 0 },
  { start: 9, span: 5, parity: 0 },
  { start: 18, span: 3, parity: 1 },
  { start: 24, span: 4, parity: 1 },
]

function makeCustomRender(colIndex: number) {
  return ({ index }: { index: number }) => {
    const block = MERGE_BLOCKS.find(
      (b) => colIndex >= b.start && colIndex < b.start + b.span && index % 2 === b.parity,
    )
    if (!block) return undefined
    return { props: { colSpan: colIndex === block.start ? block.span : 0 } }
  }
}

const columns: ProTableColumnType[] = Array.from({ length: COL_COUNT }, (_, i) => {
  const anchor = MERGE_BLOCKS.find((b) => b.start === i)
  return {
    title: anchor ? `Col ${i}（合并 ${anchor.span} 列）` : `Col ${i}`,
    dataIndex: `c${i}`,
    width: COL_WIDTH,
    customRender: makeCustomRender(i),
  }
})

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < ROW_COUNT; i++) {
  const record: Record<string, string | number> = { id: i + 1 }
  for (let j = 0; j < COL_COUNT; j++) record[`c${j}`] = `R${i}-C${j}`
  data.push(record)
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    bordered
    row-key="id"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :x-virtual="true"
    :scroll="{ x: 700 }"
    :dataSource
    :columns
  />
</template>
```

**使用建议**：`customRender` / `customCell` 应为纯函数；纵向探测范围默认可向前回溯至少 500 行（并随窗口行数增大），若 `rowSpan` 跨度超过该范围建议关闭 `virtual` 改用分页，或改用每行显示分组标识 + 隐藏相邻行边框的视觉合并方式。横向合并的锚点列与固定列之间不要跨分区合并（回溯遇固定列即停止）。

## 树形表格

```vue
<script setup lang="ts">
import type { ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '名称', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  { title: '地址', dataIndex: 'address' },
]

const dataSource = [
  {
    id: 1,
    name: '父节点1',
    age: 60,
    address: '杭州市',
    children: [
      { id: 11, name: '子节点1-1', age: 30, address: '西湖区' },
      { id: 12, name: '子节点1-2', age: 28, address: '滨江区' },
    ],
  },
  {
    id: 2,
    name: '父节点2',
    age: 50,
    address: '北京市',
    children: [{ id: 21, name: '子节点2-1', age: 25, address: '朝阳区' }],
  },
]
</script>

<template>
  <ProTable :columns :dataSource :tool-bar="false" :search="false" row-key="id" />
</template>
```

完整配置示例见 `docs/examples/table/expand-tree-config.vue`（`children-column-name`、`indent-size`、`expand-icon-column-index`、`default-expanded-row-keys`、`default-expand-all-rows`、`expand-row-by-click`）。
异步加载子节点示例见 `docs/examples/table/expand-tree-lazy.vue`（`load-data`、`isLeaf`）。

## 额外展开行

通过 `#expandedRowRender` 插槽或 `expanded-row-render` 属性渲染额外内容；支持 `v-model:expanded-row-keys` 受控与 `row-expandable` 按行禁用。树形数据（`children`）与额外展开行互斥，含嵌套子节点时优先按树形渲染。完整示例：`docs/examples/table/expand-row.vue`。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType, type ProTableKey } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '订单号', dataIndex: 'orderNo' },
  { title: '客户', dataIndex: 'customer' },
]

const dataSource = [
  { key: '1', orderNo: 'ORDER-001', customer: '王五', items: ['键盘 × 1', '鼠标 × 1'] },
  { key: '2', orderNo: 'ORDER-002', customer: '张三', items: ['显示器 × 1'] },
]

const expandedRowKeys = ref<ProTableKey[]>(['1'])
</script>

<template>
  <ProTable
    v-model:expanded-row-keys="expandedRowKeys"
    :columns
    :data-source="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    row-key="key"
  >
    <template #expandedRowRender="{ record }">
      <div>订单明细：{{ record.items.join('、') }}</div>
    </template>
  </ProTable>
</template>
```

## 自定义展开图标

内置图标样式由 `expand-icon-type` 控制（`default` / `arrow`）；完全自定义时使用 `expand-icon` 属性或 `#expandIcon` 插槽，在点击回调中调用 `onExpand(record)`。在额外展开行模式下还可通过 `expand-icon-column-index`、`expand-column-width`、`expand-fixed` 调整展开列位置、宽度与固定，`expand-row-by-click` 支持点击行展开。完整示例：`docs/examples/table/expand-icon.vue`。

```vue
<script setup lang="ts">
import { MinusOutlined, PlusOutlined } from '@ant-design/icons-vue'
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '角色', dataIndex: 'role' },
]

const dataSource = [
  { key: '1', name: '张伟', role: '负责人', projects: ['设计系统', '组件库'] },
  { key: '2', name: '李娜', role: '前端工程师', projects: ['表格组件'] },
]
</script>

<template>
  <ProTable
    :columns
    :data-source="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    row-key="key"
    :expand-icon-column-index="0"
    expand-fixed="left"
    expand-row-by-click
  >
    <template #expandedRowRender="{ record }">
      <div>参与项目：{{ record.projects.join('、') }}</div>
    </template>
    <template #expandIcon="{ expanded, expandable, onExpand, record }">
      <button v-if="expandable" type="button" @click="onExpand(record)">
        <MinusOutlined v-if="expanded" />
        <PlusOutlined v-else />
      </button>
    </template>
  </ProTable>
</template>
```

## 行选择与提示栏

选择配置集中在 `rowSelection`（`type` / `allowCancelRadio` / `selectRowByClick` / `columnWidth` / `columnTitle` / `fixed` / `renderCell` / `getCheckboxProps` / `hideSelectAll` / `selections` / `checkStrictly` / `defaultSelectedRowKeys` / `selectedRowKeys` / `onChange` / `onSelect` / `onSelectMultiple` / `onSelectNone`）。表格级属性为 `selected-row-keys`、`show-alert`、`always-show-alert`（启用开关，默认 `true`）、`highlight-select-row`。

提示栏插槽参数均为 `AlertArg`：`{ actionsRef, selectedRowKeys, selectedRows, onCleanSelected }`。`alertInfo` 自定义提示信息、`alertActions` 自定义操作区、`alert` 完全自定义提示栏（提供后前两个插槽不再渲染）；自定义 `alertInfo` 时不会自动显示「取消选择」，需自行调用 `onCleanSelected`。

```vue
<script setup lang="ts">
import { ProButton, ProTable, type ProTableColumnType } from 'pro-design-vue'

const dataSource = [{ id: 1, name: '张三', age: 18 }]

const batchDelete = (keys: (string | number)[]) => console.log(keys)

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
]

const rowSelection = {
  type: 'checkbox' as const,
  selectRowByClick: true,
  preserveSelectedRowKeys: true,
}
</script>

<template>
  <ProTable
    :columns
    :dataSource
    :rowSelection
    :tool-bar="false"
    highlight-select-row
    :always-show-alert="true"
  >
    <template #alertInfo="{ selectedRowKeys, selectedRows }">
      已选 {{ selectedRowKeys.length }} 项：{{ selectedRows.map((r) => r.name).join('、') }}
    </template>
    <!-- alert 操作区域 -->
    <template #alertActions="{ selectedRowKeys, onCleanSelected }">
      <a @click="onCleanSelected()">取消选择</a>
      <ProButton type="primary" @click="batchDelete(selectedRowKeys)">批量删除</ProButton>
    </template>
  </ProTable>
</template>
```

完全自定义提示栏用 `alert` 插槽（提供后 `alertInfo` / `alertActions` 不再渲染）：

```vue
<ProTable :columns="columns" :data-source="dataSource" :row-selection="{}">
  <template #alert="{ selectedRowKeys, selectedRows, onCleanSelected, actionsRef }">
    <div style="display:flex;justify-content:space-between;padding:8px 12px;background:#e6f4ff">
      <span>共 {{ selectedRowKeys.length }} 条待处理（{{ selectedRows.map((r) => r.name).join('、') }}）</span>
      <ProButton size="small" @click="onCleanSelected()">清空</ProButton>
    </div>
  </template>
</ProTable>
```

完整可运行示例（按 API 拆分）：`docs/examples/table/selection.vue`、`selection-type.vue`、`selection-column.vue`、`selection-checkbox-props.vue`、`selection-events.vue`、`controlled-selection.vue`、`selection-alert-display.vue`、`selection-instance-api.vue`、`selection-alert-info.vue`、`selection-alert-actions.vue`、`selection-alert.vue`、`selection-large-data.vue`（50,000 行前端分页 / 虚拟滚动与全选性能观测；均在 `docs/examples/table/` 下）。

## 列拖拽 / 列宽调整

`column-resizable` 开启后所有设置了 `width` 的叶子列可拖拽；`minWidth` / `maxWidth` 限制范围。拖拽触发 `resize-column(width, column, 'start' | 'move' | 'end')`，返回 `false` 可阻止内部写回；列宽/列序变化通过 `update:columns` 抛出。`wrap-text` 让单元格换行并撑开行高，开启后该列 `ellipsis` 不再生效。

列宽分配：未设置 `width` 的叶子列是自动列，会吸收固定列之外的剩余宽度（多个自动列平均分配）；显式设置 `width` 的列保持固定，不会拉伸。若所有列都设了固定宽度且之和小于容器宽度，右侧会留白，建议至少让一列不设 `width`，并用 `minWidth` / `maxWidth` 限制范围。

```vue
<template>
  <ProTable
    :columns
    :request="request"
    row-key="id"
    column-drag
    column-resizable
    :columns-state="{
      persistenceKey: 'user-table',
      persistenceType: 'localStorage',
    }"
  />
</template>
```

## 表头吸顶 / 分页与滚动条吸底

表格高度超过视口时才有吸顶吸底效果，示例数据要足够长。

```vue
<ProTable
  :dataSource="dataSource"
  :columns="columns"
  :pagination="{ pageSize: 20 }"
  :scroll="{ x: 1200 }"
  :sticky="{ offsetTop: 64, offsetBottom: 60 }"
/>
```

- `sticky` 默认 `true`（吸顶偏移 0）。`offsetTop` 对齐固定导航栏高度，`offsetBottom` 对齐固定底栏。
- 设置 `height` / `scroll.y` / `maxHeight` / `auto-height` 后表体内部滚动、表头常驻，吸顶吸底自动失效；全屏时同样失效。
- 吸顶失效先排查祖先元素的 `overflow`。

## 表尾总结栏

支持三种方式设置总结栏，**同时存在时优先级：插槽 `#summary` > `summary` prop > 列级 `column.summary`**。

- **列级 `column.summary`**：最简单，适合单行合计/平均值等，位置由 `summary-position` 统一控制。
- **表格级 `summary` prop**：支持多行、跨列合并，完全声明式。
- **`#summary` 插槽**：最灵活，使用 `ProTableSummaryRow` / `ProTableSummaryCell` 自定义。

```vue
<ProTable
  :dataSource="dataSource"
  :columns="[
    { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
    { title: '年龄', dataIndex: 'age', summary: true },
    { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
  ]"
  summary-position="bottom"
/>
```

`summary-position` 控制总结栏位置：

- 不设置：常驻表体底部，跟随滚动，不参与 `sticky` 吸附。
- `'bottom'`：排在表体之后，页面级滚动时吸底（由 `sticky.summary` 控制是否吸附，默认开启）。
- `'top'`：排在表体之前，页面级滚动时随表头吸顶（由 `sticky.summary` 控制是否吸附，默认开启）。
- 设置 `height` / `scroll.y` / `maxHeight` / `auto-height` 后表体内部滚动，`'top'` / `'bottom'` 自动常驻表体上/下边缘。

2.0 已移除 `sticky.topSummary` / `sticky.bottomSummary` 与 `summaryFixed`，统一由 `summaryPosition` + `sticky.summary` 控制。

开启 `column-resizable` 后拖拽列宽，总结栏单元格（含跨列合并）会同步跟随表头/表体列宽变化，吸顶/吸底场景一致。

## 查询参数预处理

`before-search-submit` 在查询表单提交后、发起 `request` 前改写参数，返回值经 `omitUndefined` 后作为 `request` 入参：

```vue
<script setup lang="ts">
const beforeSearchSubmit = (params) => {
  const { graduateDate, name, ...rest } = params
  const [startDate, endDate] = graduateDate ?? []
  return { ...rest, name: name?.trim() || undefined, startDate, endDate }
}
</script>

<template>
  <ProTable :columns="columns" :request="request" :before-search-submit="beforeSearchSubmit" />
</template>
```

## 受控选中与选择提示栏

```vue
<script setup lang="ts">
import { ref } from 'vue'
const tableRef = ref()
const selectedRowKeys = ref([1, 2])
const showAlert = ref(true)
</script>

<template>
  <ProTable
    ref="tableRef"
    v-model:selected-row-keys="selectedRowKeys"
    v-model:show-alert="showAlert"
    :columns="columns"
    :data-source="dataSource"
    :row-selection="{}"
  />
  <button @click="tableRef?.setSelectedRowKeys([...selectedRowKeys, 5, 6])">追加选中 5、6</button>
  <button @click="tableRef?.cleanSelected()">清空选中</button>
</template>
```

- `setSelectedRowKeys(keys, rows?)` 是覆盖式设置，与 `v-model:selectedRowKeys` 语义一致；`rows` 用于跨分页回显，追加需自行合并 keys。
- 两者都会触发 `update:selectedRowKeys` 与 `rowSelection.onChange`，受控用法同样生效。
- 选中项由空变非空时内部自动把 `showAlert` 置 true，清空时置 false。
- `v-model:selectedRowKeys` 优先级高于 `rowSelection.selectedRowKeys`。
- 自定义提示栏用 `alertInfo` / `alertActions` / `alert` 插槽，参数为 `{ actionsRef, selectedRowKeys, selectedRows, onCleanSelected }`。

## 可编辑表格（联动写入）

行编辑状态可在 `customRender` 的布尔参数 `isEditing` 读取：当前单元格或所在行处于编辑态时为 `true`，无需传 key。保存中状态可直接读取布尔参数 `saving`，用于给当前行保存按钮设置 loading。行编辑示例的 `onSave` 用 600ms 延迟模拟异步接口，`saveEdit` 会等待它完成后才写回并退出编辑。示例工具栏提供 `onlyOne` 开关，可在单行编辑和多行编辑间切换；切回单行会清空已有编辑行。`startEditRow(rowKey)` 只让已有行进入编辑，新增行必须用 `addEditRow(record)`，后者会先插入数据再进入编辑。cell 模式校验通过后立即写回内部数据，row 模式在保存时写回。父级通过 `v-model:data-source` 或 `@update:data-source` 回写表格抛出的同一个数组引用时，编辑态会保留；传入新数组引用会清空编辑态。

编辑器选择：内置编辑器（Input/InputNumber/Select 等 20 种）优先用 `editable.fieldType`，示例统一采用该写法；只有自定义 Vue 组件或按行动态选择编辑器时才用 `editable.component`（组件或 `(context) => Component`），自定义组件需遵循 `value` / `update:value` / `change` 契约并可 `expose focus()`。完整示例：`docs/examples/table/editable-custom-component.vue`、`docs/examples/table/editable-column-advanced.vue`。

`fieldProps.onChange` 的 `rest` 最后一项是 context，可用 `setFieldValue` 修改同行其他字段：

```vue
{ title: '城市', dataIndex: 'city', editable: { fieldType: 'select', fieldProps: { options: [{
label: '广州', value: 'gz' }], onChange: (value, ...rest) => { const context = rest[rest.length - 1]
context.setFieldValue('district', value === 'gz' ? '天河' : undefined) }, }, }, }
```

## 只读展示类型（valueType）

`valueType` 只控制只读单元格的展示方式，支持字符串或 `(record, type) => valueType` 函数；不影响搜索和编辑。完整示例见 `docs/examples/table/value-type.vue`。

| 分类       | valueType                                                                                               | 展示                                                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 文本与数值 | `text`、`textarea`、`password`、`digit`、`digitRange`、`percent`、`second`、`money`、`code`、`jsonCode` | 文本、掩码、千分位、区间、百分比、时长、¥ 金额、代码                                                                                                                                                                          |
| 选择类     | `select`、`radioGroup`、`checkboxGroup`、`switch`                                                       | valueEnum 反查、`是/否`                                                                                                                                                                                                       |
| 树与级联   | `treeSelect`、`cascader`                                                                                | 树节点文本、级联路径                                                                                                                                                                                                          |
| 日期时间   | `date`、`dateRange`、`dateTime`、`dateTimeRange`、`time`、`timeRange`、`fromNow`                        | `YYYY-MM-DD` / `YYYY-MM-DD HH:mm:ss` / `HH:mm:ss` 及区间，相对时间如 `3分钟前`                                                                                                                                                |
| 展示型     | `color`、`index`、`indexBorder`、`avatar`、`image`、`progress`、`rate`、`slider`                        | 18×18 色块 + 色值（不撑高单元格行高）、序号（跨页连续，不需要 `dataIndex`）、浅蓝 pill 序号（跨页连续，不需要 `dataIndex`）、头像、antdv `Image`（hover 只显示眼睛图标）、进度条、紧凑只读星级（支持半星）、只读进度条 + 数值 |

`fromNow` 相对时间、`money` 货币符号与千分位、数字格式和 `switch` / `second` 文案均跟随 `ProConfigProvider` 的 `locale` / `intl`，未配置时默认 `zh-CN`。

本轮视觉优化不改单元格左右 padding；星级尺寸与外边距收紧只作用于 valueType 的只读星级展示。

```vue
{ title: '创建时间', dataIndex: 'createdAt', valueType: 'date', }, { title: '完成率', dataIndex:
'percent', valueType: 'percent', }, { title: '级联', dataIndex: 'area', valueType: 'cascader',
valueEnum: [ { text: '广州', value: 'gz', children: [{ text: '天河', value: 'tianhe' }] }, ], }, {
title: '动态类型', dataIndex: 'value', valueType: (record) => (record.kind === 'percent' ? 'percent'
: 'text'), },
```

列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；日期时间类始终使用内置格式，`dateFormatter` 支持 `date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange`，`fromNow` 不受影响。

`index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽和 `customRender.children` 仍然优先。分页时使用跨页连续序号，无分页时等同于页内序号。

无显式 `key` 且 `dataIndex` 重复的列会自动生成唯一列标识（`dataIndex` + 列索引），无需强制指定 `key`。若需要稳定的持久化配置（列宽、显隐、排序），仍推荐显式指定 `key`。`index` / `indexBorder` 不需要 `dataIndex`。

```vue
{ title: '无 dataIndex 索引', key: 'plainIndex', valueType: 'index', },
```

## 一键复制

列配置 `copy: true` 后，只读单元格整格点击复制原始值；对象形式可开启图标复制或自定义复制内容。字符串原样，数字/布尔值用 `String`，dayjs 用 `YYYY-MM-DD HH:mm:ss`，数组/对象用 `JSON.stringify`。`renderText` 只影响展示，不影响复制。`bodyCell`、`customRender.children`、编辑态和序号列不启用复制。微前端复制复用 `ProClipboard` 的 `window.parent.navigator` 能力，并在跨域 iframe 中自动降级到当前窗口 navigator。

完整示例：`docs/examples/table/copy.vue`。

图标复制可与 `ellipsis`、`wrapText`、`tooltip` 组合使用，复制图标始终紧跟文本：单行省略时显示在省略号右侧且不被省略隐藏，多行省略时显示在最后一行省略号右侧，自动换行时显示在最后一行右侧、不会被挤到单独一行，两者都与最后一行文字垂直居中对齐；块级展示（`valueType: 'jsonCode'` 的 `<pre>`）时图标与内容同行并顶部对齐，不会被挤到下一行，多行 JSON 建议同时配置 `autoHeight: true` 让行高自适应；与 `column.tooltip` 同用时，文本被截断后只弹出一个提示，完整内容下方显示“点击图标复制”，点击后原位显示“已复制到剪切板”；文本未被截断时，仍只在悬停复制图标时显示“点击复制”。整格点击复制不在单元格内插入额外元素，不影响省略和换行。组合示例：`docs/examples/table/copy-ellipsis.vue`。

```vue
{ title: '邮箱', dataIndex: 'email', copy: true } { title: '链接', dataIndex: 'url', copy: { icon:
true, text: (text) => text?.replace(/^https?:\/\//, '') } } { title: '创建时间', dataIndex:
'createdAt', copy: { icon: true, text: (text) => (dayjs.isDayjs(text) ? text.format('YYYY-MM-DD
HH:mm:ss') : String(text)) } } { title: '配置', dataIndex: 'config', valueType: 'jsonCode',
autoHeight: true, copy: { icon: true, text: (text) => JSON.stringify(text) } } { title: '简介',
dataIndex: 'desc', width: 150, ellipsis: { showTitle: false }, tooltip: true, copy: { icon: true } }
```

## 日期格式化

`dateFormatter` 用于在只读展示层统一控制 `date` / `dateRange` / `time` / `timeRange` 的展示格式。支持列级、表格级和 `ProConfigProvider.table` 全局配置三级优先级：

```
column.dateFormatter
  > ProTable.dateFormatter
  > ProConfigProvider.table.dateFormatter
  > 'string'
```

```vue
<script setup lang="ts">
import { ProConfigProvider, ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '名称', dataIndex: 'name', width: 120 },
  { title: '创建时间', dataIndex: 'createdAt', valueType: 'date', width: 140 },
  {
    title: '更新时间（自定义）',
    dataIndex: 'updatedAt',
    valueType: 'date',
    width: 180,
    dateFormatter: (value) => value.format('YYYY-MM-DD HH:mm:ss'),
  },
  {
    title: '节假日标记',
    dataIndex: 'holidayAt',
    valueType: 'date',
    width: 160,
    dateFormatter: (value, _valueType, record) => {
      return record?.isHoliday ? value.format('[节假日]YYYY-MM-DD') : value.format('YYYY-MM-DD')
    },
  },
]

const dataSource = [
  {
    id: 1,
    name: '默认字符串',
    createdAt: '2026-12-08',
    updatedAt: '2026-12-08 10:11:12',
    holidayAt: '2026-12-08',
    isHoliday: false,
  },
  {
    id: 2,
    name: '时间戳',
    createdAt: 1760640000000,
    updatedAt: 1760640000000,
    holidayAt: '2026-10-01',
    isHoliday: true,
  },
]
</script>

<template>
  <ProConfigProvider :table="{ dateFormatter: 'string' }">
    <ProTable
      row-key="id"
      date-formatter="number"
      :columns
      :data-source="dataSource"
      :search="false"
      :tool-bar="false"
      :pagination="false"
    />
  </ProConfigProvider>
</template>
```

`dateFormatter` 类型：

```ts
type ProTableDateFormatter =
  | 'string'
  | 'number'
  | false
  | ((value: dayjs.Dayjs, valueType: string, record?: any, column?: any) => string | number)
```

完整示例：`docs/examples/table/date-formatter.vue`。

## 表格全局配置

```vue
<script setup lang="ts">
import { ProConfigProvider, ProTable } from 'pro-design-vue'

const tableConfig = {
  bordered: true,
  rowKey: 'id',
  columnDrag: true,
  columnResizable: true,
  pagination: {
    pageSize: 10,
  },
}
</script>

<template>
  <ProConfigProvider :table="tableConfig">
    <ProTable :columns :data-source="dataSource" />
  </ProConfigProvider>
</template>
```

注意：`pagination.fieldNames` 会改变 `request` 收到的分页参数名。
