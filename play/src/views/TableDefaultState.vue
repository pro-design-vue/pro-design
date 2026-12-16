<script setup lang="ts">
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '名称',
    dataIndex: 'name',
    width: 150,
    sorter: (a: any, b: any) => a.name.localeCompare(b.name),
    filter: { fieldType: 'text' },
  },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 120,
    sorter: (a: any, b: any) => a.age - b.age,
    filter: { fieldType: 'digit' },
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
    filter: { fieldType: 'select' },
  },
]

const dataSource = [
  { key: 1, name: 'Alice', age: 25, status: 'active' },
  { key: 2, name: 'Bob', age: 32, status: 'inactive' },
  { key: 3, name: 'Charlie', age: 28, status: 'active' },
  { key: 4, name: 'David', age: 45, status: 'inactive' },
  { key: 5, name: 'Eve', age: 30, status: 'active' },
]
</script>

<template>
  <div style="padding: 24px">
    <h2>Table 级默认过滤与排序</h2>
    <p>默认 filters: { status: ['active'] }</p>
    <p>默认 sortOrder: { name: 'ascend' }</p>
    <div style="margin-top: 16px">
      <ProTable
        :columns="columns"
        :data-source="dataSource"
        row-key="key"
        :pagination="false"
        :default-filters="{ status: ['active'] }"
        :default-sort-order="{ name: 'ascend' }"
      />
    </div>
  </div>
</template>
