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
]

const request = async (params: any, sorters: any, filter: any) => {
  // params: { current, pageSize, keyword, ... }
  // sorters: [{ field, order }]
  // filter: { fieldName: [values] }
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
  <ProTable ref="tableRef" :columns :request row-key="id" stripe />
</template>
```

## 查询表单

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

## 工具栏

```vue
<script setup lang="ts">
import { ProButton, ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
]

const request = async () => ({ data: [], success: true, total: 0 })

const options = {
  density: true, // 显示密度切换
  reload: true, // 显示刷新按钮
  setting: true, // 显示列设置
  search: true, // 显示搜索按钮（切换查询表单显示）
}
</script>

<template>
  <ProTable :columns :request="request" :options>
    <!-- 工具栏左侧操作按钮 -->
    <ProButton type="primary">新建</ProButton>
    <ProButton>导出</ProButton>
  </ProTable>
</template>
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

## 行选择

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
  preserveSelectedRowKeys: true,
}
</script>

<template>
  <ProTable
    :columns
    :dataSource
    :rowSelection
    :tool-bar="false"
    select-row-by-click
    highlight-select-row
    always-show-alert
  >
    <!-- alert 操作区域 -->
    <template #alertActions="{ selectedRowKeys, cleanSelected }">
      <a @click="cleanSelected">取消选择</a>
      <ProButton type="primary" @click="batchDelete(selectedRowKeys)">批量删除</ProButton>
    </template>
  </ProTable>
</template>
```

## 列拖拽 / 列宽调整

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

## 可编辑表格（联动写入）

`fieldProps.onChange` 的 `rest` 最后一项是 context，可用 `setFieldValue` 修改同行其他字段：

```vue
{ title: '城市', dataIndex: 'city', editable: { fieldType: 'select', fieldProps: { options: [{
label: '广州', value: 'gz' }], onChange: (value, ...rest) => { const context = rest[rest.length - 1]
context.setFieldValue('district', value === 'gz' ? '天河' : undefined) }, }, }, }
```

## 只读展示类型（valueType）

`valueType` 只控制只读单元格的展示方式，支持字符串或 `(record, type) => valueType` 函数；不影响搜索和编辑。完整示例见 `docs/examples/table/value-type.vue`。

| 分类       | valueType                                                                                      | 展示                                                                                                                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 文本与数值 | `text`、`textarea`、`password`、`digit`、`digitRange`、`percent`、`second`、`code`、`jsonCode` | 文本、掩码、千分位、区间、百分比、时长、代码                                                                                                                                                              |
| 选择类     | `select`、`radioGroup`、`checkboxGroup`、`switch`                                              | valueEnum 反查、`是/否`                                                                                                                                                                                   |
| 树与级联   | `treeSelect`、`cascader`                                                                       | 树节点文本、级联路径                                                                                                                                                                                      |
| 日期时间   | `date`、`dateRange`、`time`、`timeRange`                                                       | `YYYY-MM-DD` / `HH:mm:ss` 及区间                                                                                                                                                                          |
| 展示型     | `color`、`index`、`indexBorder`、`avatar`、`image`、`progress`、`rate`、`slider`               | 18×18 色块 + 色值、序号（跨页连续，不需要 `dataIndex`）、浅蓝 pill 序号（跨页连续，不需要 `dataIndex`）、头像、antdv `Image`（hover 只显示眼睛图标）、进度条、紧凑只读星级（支持半星）、只读进度条 + 数值 |

本轮视觉优化不改单元格左右 padding；星级尺寸与外边距收紧只作用于 valueType 的只读星级展示。

```vue
{ title: '创建时间', dataIndex: 'createdAt', valueType: 'date', }, { title: '完成率', dataIndex:
'percent', valueType: 'percent', }, { title: '级联', dataIndex: 'area', valueType: 'cascader',
valueEnum: [ { text: '广州', value: 'gz', children: [{ text: '天河', value: 'tianhe' }] }, ], }, {
title: '动态类型', dataIndex: 'value', valueType: (record) => (record.kind === 'percent' ? 'percent'
: 'text'), },
```

列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；日期时间类始终使用内置格式。

`index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽和 `customRender.children` 仍然优先。分页时使用跨页连续序号，无分页时等同于页内序号。

无显式 `key` 且 `dataIndex` 重复的列会自动生成唯一列标识（`dataIndex` + 列索引），无需强制指定 `key`。若需要稳定的持久化配置（列宽、显隐、排序），仍推荐显式指定 `key`。`index` / `indexBorder` 不需要 `dataIndex`。

```vue
{ title: '无 dataIndex 索引', key: 'plainIndex', valueType: 'index', },
```

## 一键复制

列配置 `copy: true` 后，只读单元格整格点击复制原始值；对象形式可开启图标复制或自定义复制内容。字符串原样，数字/布尔值用 `String`，dayjs 用 `YYYY-MM-DD HH:mm:ss`，数组/对象用 `JSON.stringify`。`renderText` 只影响展示，不影响复制。`bodyCell`、`customRender.children`、编辑态和序号列不启用复制。微前端复制复用 `ProClipboard` 的 `window.parent.navigator` 能力，并在跨域 iframe 中自动降级到当前窗口 navigator。

完整示例：`docs/examples/table/copy.vue`。

```vue
{ title: '邮箱', dataIndex: 'email', copy: true }
{ title: '链接', dataIndex: 'url', copy: { icon: true, text: (text) => text?.replace(/^https?:\/\//, '') } }
{ title: '创建时间', dataIndex: 'createdAt', copy: { icon: true, text: (text) => (dayjs.isDayjs(text) ? text.format('YYYY-MM-DD HH:mm:ss') : String(text)) } }
{ title: '配置', dataIndex: 'config', copy: { icon: true, text: (text) => JSON.stringify(text) } }
```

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
