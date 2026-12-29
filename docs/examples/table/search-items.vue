<script setup lang="ts">
import { ref } from 'vue'
import { Space, TypographyParagraph } from 'ant-design-vue'
import {
  ProTable,
  ProButton,
  ProFieldType,
  type ProFormItemType,
  type ProTableColumnType,
  type ProTableExposeType,
  type ProTableRequest,
} from 'pro-design-vue'
import { sleep } from '@pro-design-vue/utils'

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 60, hideInSearch: true },
  { title: '姓名', dataIndex: 'name', hideInSearch: true },
  { title: '状态', dataIndex: 'status', hideInSearch: true },
  { title: '毕业日期', dataIndex: 'graduateDate', hideInSearch: true },
]

// 设置 search.items 后，查询表单不再由 columns 自动生成
const searchItems: ProFormItemType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    fieldType: ProFieldType.TEXT,
    fieldProps: { placeholder: '输入即自动查询' },
  },
  {
    title: '状态',
    dataIndex: 'status',
    fieldType: ProFieldType.SELECT,
    fieldProps: {
      placeholder: '请选择状态',
      options: [
        { label: '启用', value: '1' },
        { label: '禁用', value: '0' },
      ],
    },
  },
  {
    title: '毕业日期',
    dataIndex: 'graduateDate',
    fieldType: ProFieldType.DATE_RANGE,
  },
]

const data = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  name: ['王五', '张三', '李四', '赵六'][i % 4],
  status: (i % 2) + '',
  graduateDate: ['2024-01-01', '2012-02-01', '2025-03-01', '2002-04-01'][i % 4],
}))

const tableRef = ref<ProTableExposeType>()
const lastParams = ref('')
const submitLog = ref('')
const resetLog = ref('')

const request: ProTableRequest = async (params) => {
  await sleep(100)
  const list = data.filter((item) => {
    if (params.name && !item.name.includes(params.name)) return false
    if (params.status && item.status !== params.status) return false
    if (params.graduateDate?.length === 2) {
      const [start, end] = params.graduateDate as string[]
      if (item.graduateDate < start || item.graduateDate > end) return false
    }
    return true
  })
  const start = ((params.current ?? 1) - 1) * (params.pageSize ?? 5)
  const pageSize = params.pageSize ?? 5
  lastParams.value = JSON.stringify(params)
  return {
    success: true,
    data: list.slice(start, start + pageSize),
    total: list.length,
  }
}

const readSearchParams = () => {
  lastParams.value = `getSearchParams(): ${JSON.stringify(tableRef.value?.getSearchParams() ?? {})}`
}
</script>

<template>
  <div>
    <p>
      <code>search.items</code> 自定义查询表单项；<code>submitter: false</code>
      隐藏按钮并在值变化时自动查询， <code>debounce-time</code> 控制请求防抖（默认 30ms）。
    </p>
    <Space wrap style="margin-bottom: 12px">
      <ProButton @click="tableRef?.formSearchSubmit()">formSearchSubmit()</ProButton>
      <ProButton @click="tableRef?.reset()">reset()</ProButton>
      <ProButton @click="readSearchParams">getSearchParams()</ProButton>
    </Space>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :request="request"
      :search="{ items: searchItems, submitter: false, resetOnSubmit: true }"
      :debounce-time="300"
      :pagination="{ pageSize: 5 }"
      @submit="submitLog = JSON.stringify($event)"
      @reset="resetLog = JSON.stringify($event)"
    />
    <TypographyParagraph type="secondary" style="margin-top: 12px">
      最近一次 request：{{ lastParams }}
    </TypographyParagraph>
    <TypographyParagraph type="secondary" style="margin-top: 0">
      @submit：{{ submitLog || '-' }}；@reset：{{ resetLog || '-' }}
    </TypographyParagraph>
  </div>
</template>
