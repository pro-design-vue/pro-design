<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { Button, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableFilters,
  type ProTableProps,
} from 'pro-design-vue'

const statusEnum = {
  active: { text: '启用', color: 'success' },
  inactive: { text: '禁用', color: 'error' },
}

function createData(count: number) {
  const start = performance.now()
  const rows: Record<string, any>[] = new Array(count)
  for (let i = 0; i < count; i++) {
    rows[i] = {
      id: i + 1,
      name: `用户 ${String(i + 1).padStart(5, '0')}`,
      age: 18 + (i % 50),
      status: i % 2 === 0 ? 'active' : 'inactive',
      score: (i * 37) % 101,
      date: `2024-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
    }
  }
  return { rows, elapsed: performance.now() - start }
}

const rowCount = ref(20_000)
const initial = createData(rowCount.value)
const dataSource = ref<ProTableProps['dataSource']>(initial.rows)
const genCost = ref(initial.elapsed)
const filters = ref<ProTableFilters>({})
const filterCost = ref<number | null>(null)
const filterTimes = ref(0)

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 100 },
  {
    title: '姓名',
    dataIndex: 'name',
    width: 160,
    fixed: 'left',
    filter: (value, record) => String(record.name).includes(String(value)),
  },
  { title: '年龄', dataIndex: 'age', width: 120, filter: { fieldType: 'digit' } },
  {
    title: '状态',
    dataIndex: 'status',
    width: 120,
    valueEnum: statusEnum,
    filter: { fieldType: 'select' },
  },
  { title: '分数', dataIndex: 'score', width: 120, filter: { fieldType: 'digitRange' } },
  { title: '日期', dataIndex: 'date', width: 150, filter: { fieldType: 'date' } },
]

function switchRowCount(count: number) {
  const next = createData(count)
  rowCount.value = count
  dataSource.value = next.rows
  genCost.value = next.elapsed
  filters.value = {}
  filterCost.value = null
  filterTimes.value = 0
}

function applyCombination() {
  filters.value = {
    name: '用户 001',
    status: 'active',
    score: [20, 80],
  }
}

function clearFilters() {
  filters.value = {}
}

async function onFiltersChange() {
  const start = performance.now()
  await nextTick()
  filterCost.value = performance.now() - start
  filterTimes.value += 1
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
      <Button size="small" style="margin-left: 12px" @click="applyCombination">设置组合过滤</Button>
      <Button size="small" @click="clearFilters">清空过滤</Button>
    </Space>
    <div style="margin-bottom: 12px; font-size: 12px; color: #666">
      生成 {{ rowCount.toLocaleString() }} 行耗时 {{ genCost.toFixed(1) }}ms · 过滤次数
      {{ filterTimes }}
      <span v-if="filterCost !== null"> · 最近一次过滤响应 {{ filterCost.toFixed(1) }}ms</span>
      · 当前过滤：{{ JSON.stringify(filters) }}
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
      v-model:filters="filters"
      @filters-change="onFiltersChange"
    />
  </div>
</template>
