<template>
  <ProTable
    :columns="columns"
    :request="request"
    :options="options"
    :search="{ items: [{ name: 'name', label: '姓名' }] }"
    row-key="id"
  />
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { ProTable, type ProTableColumnType, type ProTableExportOptions } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
]

const request = async () => ({
  data: [{ id: 1, name: '张三', age: 28 }],
  total: 1,
  success: true,
})

// onClick 覆盖按钮点击，透传当前所有查询参数、排序/筛选与分页给服务端导出接口；
// 返回 Promise 期间按钮自动展示 loading 动画，无需手动管理。
const exportOptions = computed<ProTableExportOptions>(() => ({
  onClick: async (context) => {
    // 实际项目：调用后端导出接口并触发文件流下载，例如
    // const blob = await fetch('/api/export', {
    //   method: 'POST',
    //   body: JSON.stringify({
    //     params: context.searchParams,
    //     sorters: context.sorters,
    //     filters: context.filters,
    //     pagination: context.pagination,
    //     selectedRowKeys: context.selectedRowKeys,
    //   }),
    // }).then((res) => res.blob())
    void context
  },
}))

const options = computed(() => ({ export: exportOptions.value }))
</script>
