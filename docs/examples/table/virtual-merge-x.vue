<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

const ROW_COUNT = 20
const COL_COUNT = 30
const COL_WIDTH = 120

/** 多个横向合并块，分布在不同列、不同行；每行有两组多列合并 */
const MERGE_BLOCKS: Array<{ start: number; span: number; parity: 0 | 1 }> = [
  { start: 2, span: 4, parity: 0 },
  { start: 9, span: 5, parity: 0 },
  { start: 18, span: 3, parity: 1 },
  { start: 24, span: 4, parity: 1 },
]

function makeCustomRender(colIndex: number) {
  return ({ index }: { index: number }) => {
    const block = MERGE_BLOCKS.find(
      (b) => colIndex >= b.start && colIndex < b.start + b.span && index % 2 === b.parity,
    )
    if (!block) return undefined
    return { props: { colSpan: colIndex === block.start ? block.span : 0 } }
  }
}

const columns: ProTableColumnType[] = Array.from({ length: COL_COUNT }, (_, i) => {
  const anchor = MERGE_BLOCKS.find((b) => b.start === i)
  return {
    title: anchor ? `Col ${i}（合并 ${anchor.span} 列）` : `Col ${i}`,
    dataIndex: `c${i}`,
    width: COL_WIDTH,
    customRender: makeCustomRender(i),
  }
})

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < ROW_COUNT; i++) {
  const record: Record<string, string | number> = { id: i + 1 }
  for (let j = 0; j < COL_COUNT; j++) record[`c${j}`] = `R${i}-C${j}`
  data.push(record)
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    bordered
    row-key="id"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :x-virtual="true"
    :scroll="{ x: 700 }"
    :dataSource
    :columns
  />
</template>
