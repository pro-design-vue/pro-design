<script setup lang="ts">
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  age: number
  score: number
  graduateDate: string
}

const dataSource: RecordType[] = [
  { key: 1, name: '张三', age: 28, score: 88, graduateDate: '2020-06-01' },
  { key: 2, name: '李四', age: 24, score: 92, graduateDate: '2021-07-15' },
  { key: 3, name: '王五', age: 31, score: 79, graduateDate: '2019-05-20' },
  { key: 4, name: '赵六', age: 26, score: 88, graduateDate: '2022-03-10' },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  // 函数写法：本地比较函数，点击表头在 asc / desc 间循环
  { title: '年龄', dataIndex: 'age', sorter: (a, b) => a.age - b.age },
  // 对象写法：可配置 directions / showTooltip
  {
    title: '分数',
    dataIndex: 'score',
    sorter: {
      compare: (a, b) => a.score - b.score,
      directions: ['desc', 'asc'],
      showTooltip: true,
    },
  },
  // sorter: true：把排序交给服务端（request 模式），本地不排序
  { title: '毕业日期', dataIndex: 'graduateDate', sorter: true },
]
</script>

<template>
  <ProTable row-key="key" :columns="columns" :data-source="dataSource" :pagination="false" />
</template>
