<script setup lang="ts">
import { ref } from 'vue'
import { Pagination } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableFilters,
  type ProTableSorters,
  type ProTableValueEnumType,
} from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

const StatusValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '禁用', color: 'error' },
  1: { value: '1', text: '启用', color: 'success' },
}

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 60 },
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', sorter: true },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: StatusValueEnum,
    filter: { fieldType: 'select', valueEnum: StatusValueEnum },
  },
]

const allData = Array.from({ length: 80 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四', '赵六'][i % 4],
  age: [20, 31, 18, 45][i % 4],
  status: i % 3 === 0 ? '0' : '1',
}))

const dataSource = ref<typeof allData>([])
const current = ref(1)
const pageSize = ref(5)
const total = ref(0)
const filters = ref<ProTableFilters>({})
const sorters = ref<ProTableSorters>({})
const lastQuery = ref('')

const load = async () => {
  let rows = [...allData]
  if (filters.value.status) {
    const status = Array.isArray(filters.value.status)
      ? filters.value.status
      : [filters.value.status]
    rows = rows.filter((item) => status.includes(item.status))
  }
  if (sorters.value.age) {
    rows.sort((a, b) => (a.age - b.age) * (sorters.value.age === 'asc' ? 1 : -1))
  }
  await sleep(200)
  total.value = rows.length
  dataSource.value = rows.slice(
    (current.value - 1) * pageSize.value,
    current.value * pageSize.value,
  )
  lastQuery.value = JSON.stringify({
    current: current.value,
    pageSize: pageSize.value,
    filters: filters.value,
    sorters: sorters.value,
  })
}

load()

const onTableChange = (
  pagination: any,
  nextFilters: ProTableFilters,
  nextSorters: ProTableSorters,
  extra: any,
) => {
  filters.value = nextFilters
  sorters.value = nextSorters
  if (extra.action === 'paginate') {
    current.value = pagination.current ?? 1
    pageSize.value = pagination.pageSize ?? pageSize.value
  } else {
    current.value = 1
  }
  load()
}

const onPageChange = (page: number, size: number) => {
  current.value = page
  pageSize.value = size
  load()
}
</script>

<template>
  <div>
    <p>
      <code>dataSource</code> + 外部分页 +
      <code>remote-query=true</code>：表格只负责抛出分页/过滤/排序状态，不做本地过滤、排序或切片；
      由外部 <code>onChange</code> 请求服务端后回传当前页数据。
    </p>
    <pre style="max-height: 140px; padding: 8px; overflow: auto; background: #fafafa">{{
      lastQuery
    }}</pre>
    <ProTable
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :remote-query="true"
      :pagination="false"
      :search="false"
      :tool-bar="false"
      :max-height="360"
      @change="onTableChange"
    />
    <div style="margin-top: 12px; text-align: right">
      <Pagination
        :current="current"
        :page-size="pageSize"
        :total="total"
        show-size-changer
        @change="onPageChange"
      />
    </div>
  </div>
</template>
