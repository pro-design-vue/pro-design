<script setup lang="ts">
import { ref } from 'vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableSorters,
  type ProTableRequest,
} from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  age: number
  score: number
}

const allData: RecordType[] = [
  { key: 1, name: '张三', age: 28, score: 88 },
  { key: 2, name: '李四', age: 24, score: 92 },
  { key: 3, name: '王五', age: 31, score: 79 },
  { key: 4, name: '赵六', age: 26, score: 88 },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', sorter: true },
  { title: '分数', dataIndex: 'score', sorter: true },
]

const lastRequestSorters = ref<ProTableSorters | undefined>()

// request 第 2 参 sorters 是与 v-model:sorters 相同结构的 map：{ [columnKey]: 'asc' | 'desc' }
// 键顺序按 sorter.multiple 优先级降序，便于服务端按优先级处理多列排序。
const request: ProTableRequest<RecordType> = async (params, sorters) => {
  lastRequestSorters.value = sorters
  const rows = [...allData]
  if (sorters) {
    Object.keys(sorters).forEach((key) => {
      const order = sorters[key]
      if (!order) return
      rows.sort((a, b) => {
        const av = (a as any)[key]
        const bv = (b as any)[key]
        return (av > bv ? 1 : av < bv ? -1 : 0) * (order === 'asc' ? 1 : -1)
      })
    })
  }
  return { data: rows, total: rows.length, success: true }
}
</script>

<template>
  <div>
    <p>最近一次 request 收到的 sorters：{{ lastRequestSorters }}</p>
    <ProTable row-key="key" :columns="columns" :request="request" />
  </div>
</template>
