<script setup lang="ts">
import { ref } from 'vue'
import { TypographyParagraph } from 'ant-design-vue'
import {
  ProTable,
  ProFieldType,
  type ProTableProps,
  type ProTableColumnType,
  type ProTableRequest,
} from 'pro-design-vue'

const finalParams = ref<Record<string, any>>({})

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  {
    title: '毕业日期',
    dataIndex: 'graduateDate',
    fieldType: ProFieldType.DATE_RANGE,
    hideInTable: true,
  },
  { title: '毕业日期', dataIndex: 'graduateDateText', hideInSearch: true },
]

const data = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四'][i % 3],
  graduateDate: ['2024-01-01', '2012-02-01', '2025-03-01', '2002-04-01'][i % 4],
}))

// 把日期区间拆成后端需要的 startDate / endDate，并去掉空白关键字
const beforeSearchSubmit: ProTableProps['beforeSearchSubmit'] = (params) => {
  const { graduateDate, name, ...rest } = params as Record<string, any>
  const [startDate, endDate] = graduateDate ?? []
  const result = {
    ...rest,
    name: typeof name === 'string' ? name.trim() || undefined : name,
    startDate,
    endDate,
  }
  finalParams.value = result
  return result
}

const request: ProTableRequest = async (params) => {
  const list = data.filter((item) => {
    if (params.name && !item.name.includes(params.name)) return false
    if (params.startDate && item.graduateDate < params.startDate) return false
    if (params.endDate && item.graduateDate > params.endDate) return false
    return true
  })
  const start = (params.current! - 1) * params.pageSize!
  return {
    success: true,
    data: list.slice(start, start + params.pageSize!).map((item) => ({
      ...item,
      graduateDateText: item.graduateDate,
    })),
    total: list.length,
  }
}
</script>

<template>
  <ProTable
    :columns="columns"
    :request="request"
    :tool-bar="false"
    :pagination="{ pageSize: 5 }"
    :before-search-submit="beforeSearchSubmit"
  />
  <TypographyParagraph type="secondary" style="margin-top: 12px">
    最终提交参数：{{ JSON.stringify(finalParams) }}
  </TypographyParagraph>
</template>
