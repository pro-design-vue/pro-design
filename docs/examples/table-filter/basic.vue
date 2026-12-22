<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType, type ProTableFilters } from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  age: number
  status: string
  date: string
  score: number
}

const dataSource: RecordType[] = [
  { key: 1, name: '张三', age: 28, status: 'active', date: '2024-01-15', score: 85 },
  { key: 2, name: '李四', age: 24, status: 'inactive', date: '2024-02-20', score: 72 },
  { key: 3, name: '王五', age: 31, status: 'active', date: '2024-03-10', score: 93 },
  { key: 4, name: '赵六', age: 26, status: 'inactive', date: '2024-04-05', score: 64 },
]

const statusEnum = {
  active: { text: '启用', color: 'success' },
  inactive: { text: '禁用', color: 'error' },
}

// 新版 filter 配置：函数简写 / 单值 / 多选 / 区间 / 日期等控件
const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    filter: (value, record) => String(record.name).startsWith(String(value)),
  },
  { title: '年龄', dataIndex: 'age', filter: { fieldType: 'digit' } },
  { title: '状态', dataIndex: 'status', valueEnum: statusEnum, filter: { fieldType: 'select' } },
  { title: '日期', dataIndex: 'date', valueType: 'date', filter: { fieldType: 'date' } },
  {
    title: '分数区间',
    dataIndex: 'score',
    // 区间过滤对外额外输出 { score: [s, e], minScore: s, maxScore: e }
    filter: { fieldType: 'digitRange', field: 'minScore|maxScore' },
  },
]

const filters = ref<ProTableFilters>({})
</script>

<template>
  <div>
    <ProTable
      row-key="key"
      :columns="columns"
      :data-source="dataSource"
      :pagination="false"
      v-model:filters="filters"
    />
    <pre>{{ JSON.stringify(filters, null, 2) }}</pre>
  </div>
</template>
