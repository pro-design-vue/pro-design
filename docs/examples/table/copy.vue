<script setup lang="ts">
import { ProTable, dayjs, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  {
    title: '文本（整格点击）',
    dataIndex: 'text',
    copy: true,
  },
  {
    title: '数字（图标复制）',
    dataIndex: 'number',
    copy: { icon: true },
  },
  {
    title: '日期（自定义格式）',
    dataIndex: 'date',
    copy: {
      icon: true,
      text: (text: any) => {
        if (dayjs.isDayjs(text)) {
          return text.format('YYYY-MM-DD HH:mm:ss')
        }
        return String(text)
      },
    },
  },
  {
    title: '对象（JSON 字符串）',
    dataIndex: 'json',
    valueType: 'jsonCode',
    autoHeight: true,
    copy: { icon: true, text: (text: any) => JSON.stringify(text) },
  },
  {
    title: '组合文本',
    dataIndex: 'text',
    key: 'combined-copy',
    copy: {
      icon: true,
      text: (text: any, record: any, index: number) => `${index + 1}-${record.id}-${text}`,
    },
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
