<script setup lang="ts">
import { ref } from 'vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableRequest,
  type ProTableFilters,
  type ProTableSorters,
  type ProTableValueEnumType,
} from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

const SexValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '未知' },
  1: { value: '1', text: '男' },
  2: { value: '2', text: '女' },
}
const StatusValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '禁用', color: 'error' },
  1: { value: '1', text: '启用', color: 'success' },
}

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 60, hideInSearch: true },
  { title: '姓名', dataIndex: 'name', hideInSearch: true },
  { title: '年龄', dataIndex: 'age', hideInSearch: true, sorter: true },
  { title: '性别', dataIndex: 'sex', valueType: 'select', valueEnum: SexValueEnum },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: StatusValueEnum,
    filter: { fieldType: 'select', valueEnum: StatusValueEnum },
  },
  { title: '毕业日期', dataIndex: 'graduateDate', valueType: 'dateRange' },
]

const allData = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四', '赵六'][i % 4],
  age: [20, 31, 18, 45][i % 4],
  sex: ['1', '2', '0'][i % 3],
  status: i % 3 === 0 ? '0' : '1',
  graduateDate: ['2024-01-01', '2012-02-01', '2025-03-01', '2002-04-01'][i % 4],
}))

const lastQuery = ref('')

// 默认服务端查询：params 含 current/pageSize/查询表单/工具栏 keyword，sorters 与 filters 为表头状态
const request: ProTableRequest = async (params, sorters, filters) => {
  let rows = [...allData]

  // 查询表单 + 工具栏搜索（keyword 由 options.search 注入 params）
  if (params.keyword) {
    rows = rows.filter((item) => item.name.includes(params.keyword))
  }
  if (params.sex) {
    rows = rows.filter((item) => item.sex === params.sex)
  }
  if (params.graduateDate?.length === 2) {
    const [start, end] = params.graduateDate
    rows = rows.filter((item) => item.graduateDate >= start && item.graduateDate <= end)
  }
  // 表头过滤（第 3 参 filters）
  if (filters?.status) {
    const status = Array.isArray(filters.status) ? filters.status : [filters.status]
    rows = rows.filter((item) => status.includes(item.status))
  }
  // 表头排序（第 2 参 sorters）
  if (sorters?.age) {
    rows.sort((a, b) => (a.age - b.age) * (sorters.age === 'asc' ? 1 : -1))
  }

  await sleep(200)
  const current = params.current ?? 1
  const pageSize = params.pageSize ?? 10
  const pageRows = rows.slice((current - 1) * pageSize, current * pageSize)
  lastQuery.value = JSON.stringify({ params, sorters, filters }, null, 2)
  return { success: true, data: pageRows, total: rows.length }
}

const onChange = (
  pagination: any,
  filters: ProTableFilters,
  sorters: ProTableSorters,
  extra: any,
) => {
  console.log('[remote-query-server] onChange', extra.action, { pagination, filters, sorters })
}
</script>

<template>
  <div>
    <p>服务端查询（默认）：分页、表头过滤、表头排序、查询表单与工具栏搜索全部透传给 request。</p>
    <pre style="max-height: 160px; padding: 8px; overflow: auto; background: #fafafa">{{
      lastQuery
    }}</pre>
    <ProTable
      row-key="id"
      :columns="columns"
      :request="request"
      :default-sorters="{ age: 'desc' }"
      :default-filters="{ status: '1' }"
      :options="{ search: { name: 'keyword', placeholder: '搜索姓名' } }"
      :pagination="{ pageSize: 5 }"
      :max-height="400"
      :search="{ resetOnSubmit: true }"
      @change="onChange"
    />
  </div>
</template>
