<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

// 固定列 + 横向滚动示例：
// 1000 行、8 列（左固定 Full Name/Age，右固定 Action，中间 Column 1-5 复用 address），
// scroll { x: 2000, y: 400 }，show-header-scrollbar 在表头也显示悬浮横向滚动条，
// 用于横向虚拟滚动、表头滚动条与固定列跟随对比。
const columns: ProTableColumnType[] = [
  { title: 'Full Name', dataIndex: 'name', fixed: 'left', width: 150 },
  { title: 'Age', dataIndex: 'age', fixed: 'left', width: 100 },
  { title: 'Column 1', dataIndex: 'address' },
  { title: 'Column 2', dataIndex: 'address' },
  { title: 'Column 3', dataIndex: 'address' },
  { title: 'Column 4', dataIndex: 'address' },
  { title: 'Column 5', dataIndex: 'address' },
  { title: 'Action', key: 'operation', fixed: 'right', width: 100 },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < 1000; i++) {
  data.push({
    key: i,
    name: `Edrward ${i}`,
    age: i + 1,
    address: `London Park no. ${i}`,
  })
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    virtual
    show-header-scrollbar
    row-key="key"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :scroll="{ x: 2000, y: 400 }"
    :dataSource
    :columns
  >
    <template #bodyCell="{ column }">
      <template v-if="column.key === 'operation'">
        <a>Action</a>
      </template>
    </template>
  </ProTable>
</template>
