<script setup lang="ts">
import { ref } from 'vue'
import { Button, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableProps,
  type ProTableSorters,
} from 'pro-design-vue'

function createData(count: number) {
  const start = performance.now()
  const rows: Record<string, any>[] = new Array(count)
  for (let i = 0; i < count; i++) {
    rows[i] = {
      id: i + 1,
      name: `用户 ${String(i + 1).padStart(5, '0')}`,
      age: 18 + ((i * 13) % 50),
      score: (i * 37) % 101,
      date: `2024-${String((i % 12) + 1).padStart(2, '0')}-${String(((i * 7) % 28) + 1).padStart(2, '0')}`,
    }
  }
  return { rows, elapsed: performance.now() - start }
}

let compareCalls = 0
let compareCost = 0
function measureCompare(fn: (a: any, b: any) => number) {
  return (a: any, b: any) => {
    const t = performance.now()
    compareCalls += 1
    const result = fn(a, b)
    compareCost += performance.now() - t
    return result
  }
}

const rowCount = ref(20_000)
const initial = createData(rowCount.value)
const dataSource = ref<ProTableProps['dataSource']>(initial.rows)
const genCost = ref(initial.elapsed)
const sorters = ref<ProTableSorters>({})
const lastSort = ref({ calls: 0, cost: 0 })
const sortTimes = ref(0)

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 100 },
  { title: '姓名', dataIndex: 'name', width: 160, fixed: 'left' },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 120,
    sorter: {
      compare: measureCompare((a, b) => a.age - b.age),
      multiple: 1,
    },
  },
  {
    title: '分数',
    dataIndex: 'score',
    width: 120,
    sorter: {
      compare: measureCompare((a, b) => a.score - b.score),
      multiple: 2,
      directions: ['desc', 'asc'],
      showTooltip: true,
    },
  },
  {
    title: '日期',
    dataIndex: 'date',
    width: 150,
    sorter: measureCompare((a, b) => String(a.date).localeCompare(String(b.date))),
  },
]

function switchRowCount(count: number) {
  const next = createData(count)
  rowCount.value = count
  dataSource.value = next.rows
  genCost.value = next.elapsed
  sorters.value = {}
  lastSort.value = { calls: 0, cost: 0 }
  sortTimes.value = 0
  compareCalls = 0
  compareCost = 0
}

function applyMultipleSort() {
  sorters.value = { score: 'desc', age: 'asc' }
}

function clearSorters() {
  sorters.value = {}
}

function onSortersChange() {
  sortTimes.value += 1
  lastSort.value = { calls: compareCalls, cost: compareCost }
  compareCalls = 0
  compareCost = 0
}
</script>

<template>
  <div>
    <Space wrap style="margin-bottom: 12px">
      <span>数据量：</span>
      <Button
        :type="rowCount === 20_000 ? 'primary' : 'default'"
        size="small"
        @click="switchRowCount(20_000)"
      >
        20,000 行
      </Button>
      <Button
        :type="rowCount === 50_000 ? 'primary' : 'default'"
        size="small"
        @click="switchRowCount(50_000)"
      >
        50,000 行
      </Button>
      <Button size="small" style="margin-left: 12px" @click="applyMultipleSort"
        >多列排序（分数降序 → 年龄升序）</Button
      >
      <Button size="small" @click="clearSorters">清空排序</Button>
    </Space>
    <div style="margin-bottom: 12px; font-size: 12px; color: #666">
      生成 {{ rowCount.toLocaleString() }} 行耗时 {{ genCost.toFixed(1) }}ms · 排序次数
      {{ sortTimes }}
      <span v-if="lastSort.calls">
        · 最近一次排序比较 {{ lastSort.calls.toLocaleString() }} 次，耗时
        {{ lastSort.cost.toFixed(1) }}ms
      </span>
      · 当前排序：{{ JSON.stringify(sorters) }}
    </div>
    <ProTable
      virtual
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      :scroll="{ y: 420 }"
      v-model:sorters="sorters"
      @sorters-change="onSortersChange"
    />
  </div>
</template>
