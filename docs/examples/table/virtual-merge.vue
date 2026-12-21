<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const GROUP_SIZE = 10
const TOTAL = 5000

const columns: ProTableColumnType[] = [
  {
    title: '类别',
    dataIndex: 'category',
    width: 120,
    fixed: 'left',
    customRender: ({ index }) => {
      if (index % GROUP_SIZE === 0) {
        return { props: { rowSpan: GROUP_SIZE } }
      }
      return { props: { rowSpan: 0 } }
    },
  },
  {
    title: '序号',
    dataIndex: 'id',
    width: 80,
  },
  {
    title: '姓名',
    dataIndex: 'name',
    width: 120,
  },
  {
    title: '分数',
    dataIndex: 'score',
    width: 100,
  },
  {
    title: '地址',
    dataIndex: 'address',
    ellipsis: true,
  },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < TOTAL; i++) {
  data.push({
    id: i + 1,
    category: `Category ${Math.floor(i / GROUP_SIZE)}`,
    name: `User ${i}`,
    score: i % 100,
    address: `Address no. ${i}`,
  })
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    virtual
    bordered
    row-key="id"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :scroll="{ y: 400 }"
    :dataSource
    :columns
  />
</template>
