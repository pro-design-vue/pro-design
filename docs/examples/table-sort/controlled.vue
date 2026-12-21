<script setup lang="ts">
import { ref } from 'vue'
import { Button, Space } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableSorters } from 'pro-design-vue'

interface RecordType {
  key: number
  name: string
  age: number
  score: number
}

const dataSource: RecordType[] = [
  { key: 1, name: '张三', age: 28, score: 88 },
  { key: 2, name: '李四', age: 24, score: 92 },
  { key: 3, name: '王五', age: 31, score: 79 },
  { key: 4, name: '赵六', age: 26, score: 88 },
]

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', sorter: (a, b) => a.age - b.age },
  { title: '分数', dataIndex: 'score', sorter: (a, b) => a.score - b.score },
]

// 受控排序：用 v-model:sorters 双向绑定
// - 用户点击表头 → 表格 emit update:sorters → 写回该 ref → 表格生效
// - 外部代码改该 ref → 表格排序被覆盖
const sorters = ref<ProTableSorters>({ age: 'asc' })

const lastChanged = ref<string>('')

const setExternalSorters = () => {
  // 外部主动设置排序，覆盖用户当前操作
  sorters.value = { score: 'desc' }
}

const resetSorters = () => {
  sorters.value = {}
}
</script>

<template>
  <div>
    <Space style="margin-bottom: 12px">
      <Button @click="setExternalSorters">外部设置：分数降序</Button>
      <Button @click="resetSorters">清空排序</Button>
    </Space>
    <p>当前排序：{{ sorters }}</p>
    <p>最近一次操作列：{{ lastChanged }}</p>
    <ProTable
      row-key="key"
      :columns="columns"
      :data-source="dataSource"
      :pagination="false"
      v-model:sorters="sorters"
      @sorters-change="
        (s, states, changed) =>
          (lastChanged = changed ? `${changed.columnKey}: ${changed.sortOrder}` : '外部改值')
      "
    />
  </div>
</template>
