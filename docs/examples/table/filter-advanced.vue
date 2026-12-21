<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '名称',
    dataIndex: 'name',
    width: 150,
    valueType: 'text',
    filter: {
      fieldProps: { placeholder: '请输入名称', allowClear: true },
      onFilter: (value, record) => record.name.toLowerCase().includes(value.toLowerCase()),
    },
  },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 120,
    valueType: 'digit',
    filter: {
      fieldProps: { placeholder: '请输入年龄', allowClear: true },
    },
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 160,
    valueType: 'select',
    valueEnum: {
      active: { text: '启用' },
      inactive: { text: '禁用' },
    },
    filter: {
      fieldProps: {
        mode: 'multiple',
        allowClear: true,
        placeholder: '请选择状态',
      },
      onFilter: (value, record) => value.includes(record.status),
    },
  },
  {
    title: '分数',
    dataIndex: 'score',
    width: 180,
    valueType: 'digit',
    filter: {
      fieldType: 'digitRange',
      fieldProps: { placeholder: ['最小值', '最大值'], allowClear: true },
      onFilter: (value, record) => {
        const [min, max] = value || []
        if (min != null && record.score < min) return false
        if (max != null && record.score > max) return false
        return true
      },
    },
  },
]

const dataSource = [
  { key: 1, name: 'Alice', age: 25, status: 'active', score: 85 },
  { key: 2, name: 'Bob', age: 32, status: 'inactive', score: 72 },
  { key: 3, name: 'Charlie', age: 28, status: 'active', score: 90 },
  { key: 4, name: 'David', age: 45, status: 'inactive', score: 68 },
  { key: 5, name: 'Eve', age: 30, status: 'active', score: 95 },
]

// 新版 filter 配置的过滤值为控件原始值：单值为基本类型，区间 / 多选为数组
const filters = ref<Record<string, any>>({
  age: 25,
  status: ['active'],
})

function clearAllFilters() {
  filters.value = {}
}
</script>

<template>
  <div style="padding: 24px">
    <h2>复杂 filter 配置示例</h2>
    <p>演示 fieldProps、onFilter 的使用，以及通过 v-model:filters 在代码中清除过滤。</p>
    <button @click="clearAllFilters">清除全部过滤</button>
    <div style="margin-top: 16px">
      <ProTable
        :columns="columns"
        :data-source="dataSource"
        row-key="key"
        :search="false"
        :tool-bar="false"
        :pagination="false"
        :filters="filters"
        @update:filters="filters = $event"
      />
    </div>
  </div>
</template>
