<script setup lang="ts">
import { ProConfigProvider, ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '名称', dataIndex: 'name', width: 120 },
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    valueType: 'date',
    width: 140,
  },
  {
    title: '更新时间（自定义）',
    dataIndex: 'updatedAt',
    valueType: 'date',
    width: 180,
    dateFormatter: (value) => value.format('YYYY-MM-DD HH:mm:ss'),
  },
  {
    title: '节假日标记',
    dataIndex: 'holidayAt',
    valueType: 'date',
    width: 160,
    dateFormatter: (value, _valueType, record) => {
      return record?.isHoliday ? value.format('[节假日]YYYY-MM-DD') : value.format('YYYY-MM-DD')
    },
  },
]

const dataSource = [
  {
    id: 1,
    name: '字符串输入',
    createdAt: '2026-12-08',
    updatedAt: '2026-12-08 10:11:12',
    holidayAt: '2026-12-08',
    isHoliday: false,
  },
  {
    id: 2,
    name: '时间戳',
    createdAt: 1760640000000,
    updatedAt: 1760640000000,
    holidayAt: '2026-10-01',
    isHoliday: true,
  },
]
</script>

<template>
  <ProConfigProvider :table="{ dateFormatter: 'string' }">
    <ProTable
      row-key="id"
      date-formatter="number"
      :columns
      :data-source="dataSource"
      :search="false"
      :tool-bar="false"
      :pagination="false"
    />
  </ProConfigProvider>
</template>
