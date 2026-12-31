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
