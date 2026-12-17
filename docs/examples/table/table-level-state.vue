<script setup lang="ts">
import { ref, watch } from 'vue'
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '名称',
    dataIndex: 'name',
    width: 150,
    valueType: 'text',
    // 本地数据使用函数排序；sorter: true 仅用于服务端排序
    sorter: (a: any, b: any) => a.name.localeCompare(b.name),
    filter: true,
  },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 120,
    valueType: 'digit',
    sorter: (a: any, b: any) => a.age - b.age,
    filter: true,
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 120,
    valueType: 'select',
    valueEnum: {
      active: { text: '启用' },
      inactive: { text: '禁用' },
    },
    filter: true,
  },
]

const dataSource = [
  { key: 1, name: 'Alice', age: 25, status: 'active' },
  { key: 2, name: 'Bob', age: 32, status: 'inactive' },
  { key: 3, name: 'Charlie', age: 28, status: 'active' },
  { key: 4, name: 'David', age: 45, status: 'inactive' },
  { key: 5, name: 'Eve', age: 30, status: 'active' },
]

const filters = ref<Record<string, any>>({})
const sortOrder = ref({ age: 'ascend' } as Record<string, any>)

watch(
  () => filters.value,
  (val) => {
    console.log('[example] filters changed:', JSON.stringify(val))
  },
  { deep: true },
)

function setFilters() {
  filters.value = { status: ['active'] }
}

function setSortOrder() {
  sortOrder.value = { name: 'ascend' }
}
</script>

<template>
  <div style="padding: 24px">
    <h2>Table 级受控过滤与排序</h2>
    <p>当前 filters: {{ filters }}</p>
    <p>当前 sortOrder: {{ sortOrder }}</p>
    <button @click="setFilters">设置 filters: status=active</button>
    <button @click="setSortOrder" style="margin-left: 8px">设置 sortOrder: name</button>
    <div style="margin-top: 16px">
      <ProTable
        :columns="columns"
        :data-source="dataSource"
        row-key="key"
        :search="false"
        :tool-bar="false"
        :pagination="false"
        :filters="filters"
        :sort-order="sortOrder"
        @update:filters="filters = $event"
        @update:sort-order="sortOrder = $event"
      />
    </div>
  </div>
</template>
