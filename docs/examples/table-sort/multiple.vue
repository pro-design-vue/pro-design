<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType, type ProTableSorters } from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  age: number
  score: number
}

const dataSource: RecordType[] = [
  { key: 1, name: '张三', age: 28, score: 88 },
  { key: 2, name: '李四', age: 28, score: 92 },
  { key: 3, name: '王五', age: 24, score: 79 },
  { key: 4, name: '赵六', age: 28, score: 88 },
]

// 只有给列配置了 sorter.multiple 才允许多列排序；数字越大优先级越高。
// 未配置 multiple 的列（如 name）即使写进 sorters，也只生效第一个有排序的列。
const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', sorter: true },
  { title: '年龄', dataIndex: 'age', sorter: { compare: (a, b) => a.age - b.age, multiple: 2 } },
  {
    title: '分数',
    dataIndex: 'score',
    sorter: { compare: (a, b) => a.score - b.score, multiple: 1 },
  },
]

const sorters = ref<ProTableSorters>({ age: 'asc', score: 'desc' })
</script>

<template>
  <div>
    <p>当前排序：{{ sorters }}</p>
    <p>
      说明：年龄与分数都配置了 multiple，可同时排序（年龄优先）；姓名列未配置，点击它只会单列排序。
    </p>
    <ProTable
      row-key="key"
      :columns="columns"
      :data-source="dataSource"
      :pagination="false"
      v-model:sorters="sorters"
    />
  </div>
</template>
