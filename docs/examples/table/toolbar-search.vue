<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType, type ProTableRequest } from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 60, hideInSearch: true },
  { title: '姓名', dataIndex: 'name', hideInSearch: true },
  { title: '邮箱', dataIndex: 'email', hideInSearch: true },
  { title: '年龄', dataIndex: 'age', hideInSearch: true },
]

const allData = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四', '赵六'][i % 4],
  email: ['wang@demo.com', 'zhang@demo.com', 'li@demo.com', 'zhao@demo.com'][i % 4],
  age: [20, 31, 18, 45][i % 4],
}))

const lastQuery = ref('')

const request: ProTableRequest = async (params) => {
  // options.search.name 默认为 'keyword'，这里配置为 'searchKey'
  const keyword = params.searchKey || params.keyword
  const rows = keyword
    ? allData.filter(
        (item) =>
          item.name.includes(keyword) || item.email.toLowerCase().includes(keyword.toLowerCase()),
      )
    : [...allData]
  await sleep(200)
  const current = params.current ?? 1
  const pageSize = params.pageSize ?? 10
  lastQuery.value = JSON.stringify(params)
  return {
    success: true,
    data: rows.slice((current - 1) * pageSize, current * pageSize),
    total: rows.length,
  }
}
</script>

<template>
  <div>
    <p>
      工具栏搜索通过 <code>options.search</code> 开启，输入并搜索后关键词写入 request 第 1 参
      <code>params</code>（默认字段名 <code>keyword</code>，可用 <code>name</code> 修改）。
    </p>
    <p>最近一次 request 收到的 params：{{ lastQuery }}</p>
    <ProTable
      row-key="id"
      :columns="columns"
      :request="request"
      :options="{
        search: {
          name: 'searchKey',
          placeholder: '搜索姓名或邮箱',
          enterButton: true,
          onSearch: (keyword) => {
            // 返回 false 可拦截本次搜索，不触发 request
            return keyword.trim().length > 0
          },
        },
      }"
      :pagination="{ pageSize: 5 }"
      :search="false"
      :max-height="360"
    />
  </div>
</template>
