<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const ROW_SIZE = 20
const SUB_SIZE = 10
const TOTAL = 5000

/** 多列纵向合并，跨度超过可视行数（超长 rowSpan），锚点行滚出视口仍正确显示 */
function rowSpanRender(span: number) {
  return ({ index }: { index: number }) => ({
    props: { rowSpan: index % span === 0 ? span : 0 },
  })
}

const columns: ProTableColumnType[] = [
  {
    title: '大区',
    dataIndex: 'region',
    width: 120,
    fixed: 'left',
    customRender: rowSpanRender(ROW_SIZE),
  },
  {
    title: '类别',
    dataIndex: 'category',
    width: 120,
    customRender: rowSpanRender(ROW_SIZE),
  },
  {
    title: '子分组',
    dataIndex: 'subGroup',
    width: 120,
    customRender: rowSpanRender(SUB_SIZE),
  },
  { title: '序号', dataIndex: 'id', width: 80 },
  { title: '姓名', dataIndex: 'name', width: 140 },
  { title: '分数', dataIndex: 'score', width: 100 },
  { title: '地址', dataIndex: 'address', ellipsis: true },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < TOTAL; i++) {
  data.push({
    id: i + 1,
    region: `Region ${Math.floor(i / ROW_SIZE)}`,
    category: `Category ${Math.floor(i / ROW_SIZE)}`,
    subGroup: `Sub ${Math.floor(i / SUB_SIZE)}`,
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
    :x-virtual="false"
    :scroll="{ y: 400 }"
    :dataSource
    :columns
  />
</template>
