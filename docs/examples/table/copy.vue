<script setup lang="ts">
import { ProTable, dayjs, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '文本',
    dataIndex: 'text',
    copy: true,
  },
  {
    title: '数字',
    dataIndex: 'number',
    copy: true,
  },
  {
    title: '日期',
    dataIndex: 'date',
    copy: true,
  },
  {
    title: '对象',
    dataIndex: 'json',
    copy: true,
  },
  {
    title: '不可复制',
    key: 'text-no-copy',
    dataIndex: 'text',
  },
]

const dataSource: ProTableProps['dataSource'] = [
  {
    id: 1,
    text: 'hello',
    number: 12345,
    date: dayjs('2026-12-08 10:11:12'),
    json: { a: 1, b: [2, 3] },
  },
]
</script>

<template>
  <ProTable
    row-key="id"
    :columns="columns"
    :data-source="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
  />
</template>
