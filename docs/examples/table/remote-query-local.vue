<script setup lang="ts">
import { ref } from 'vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableRequest,
  type ProTableValueEnumType,
} from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

const StatusValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '禁用', color: 'error' },
  1: { value: '1', text: '启用', color: 'success' },
}

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 60, hideInSearch: true },
  { title: '姓名', dataIndex: 'name', hideInSearch: true },
  { title: '年龄', dataIndex: 'age', hideInSearch: true, sorter: (a, b) => a.age - b.age },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: StatusValueEnum,
    filter: { fieldType: 'select', valueEnum: StatusValueEnum },
  },
]

const allData = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四', '赵六'][i % 4],
  age: [20, 31, 18, 45][i % 4],
  status: i % 3 === 0 ? '0' : '1',
}))

const requestCount = ref(0)
const lastParams = ref('')

// remote-query=false：request 只取全量数据，不接收 current/pageSize/sorters/filters
// 工具栏 keyword 仍通过 params 透传，由 request 完成关键词过滤
const request: ProTableRequest = async (params) => {
  requestCount.value += 1
  lastParams.value = JSON.stringify(params)
  await sleep(200)
  const rows = params.keyword
    ? allData.filter((item) => item.name.includes(params.keyword))
    : [...allData]
  return { success: true, data: rows }
}
</script>

<template>
  <div>
    <p>
      <code>remote-query=false</code>：request
      拉取全量数据后，分页、表头过滤、表头排序全部在本地进行；
      翻页、点击表头过滤或排序不会重新请求。工具栏搜索的 keyword 仍由 request 处理。
    </p>
    <p>request 调用次数：{{ requestCount }}，最近一次 params：{{ lastParams }}</p>
    <ProTable
      row-key="id"
      :columns="columns"
      :request="request"
      :remote-query="false"
      :options="{ search: { name: 'keyword', placeholder: '搜索姓名' } }"
      :pagination="{ pageSize: 5 }"
      :max-height="400"
      :search="false"
    />
  </div>
</template>
