<script setup lang="ts">
import { Space } from 'ant-design-vue'
import {
  ProTable,
  dayjs,
  type ProTableProps,
  type ProTableColumnType,
  type ProTableValueEnumType,
} from 'pro-design-vue'

const statusValueEnum: Record<string, ProTableValueEnumType> = {
  open: { text: '进行中' },
  closed: { text: '已关闭' },
}

const checkboxValueEnum: Record<string, ProTableValueEnumType> = {
  a: { text: '选项 A' },
  b: { text: '选项 B' },
  c: { text: '选项 C' },
}

const treeValueEnum: ProTableValueEnumType[] = [
  {
    text: '广东',
    value: 'gd',
    children: [
      { text: '广州', value: 'gz' },
      { text: '深圳', value: 'sz' },
    ],
  },
  {
    text: '浙江',
    value: 'zj',
    children: [{ text: '杭州', value: 'hz' }],
  },
]

const cascaderValueEnum: ProTableValueEnumType[] = [
  {
    text: '广州',
    value: 'gz',
    children: [
      { text: '天河', value: 'tianhe' },
      { text: '越秀', value: 'yuexiu' },
    ],
  },
  {
    text: '深圳',
    value: 'sz',
    children: [{ text: '南山', value: 'nanshan' }],
  },
]

const textColumns: ProTableColumnType[] = [
  { title: 'text', dataIndex: 'text', valueType: 'text', width: 120 },
  { title: 'password', dataIndex: 'password', valueType: 'password', width: 100 },
  { title: 'textarea', dataIndex: 'textarea', valueType: 'textarea', width: 200 },
  { title: 'digit', dataIndex: 'digit', valueType: 'digit', width: 120 },
  { title: 'digitRange', dataIndex: 'digitRange', valueType: 'digitRange', width: 160 },
  { title: 'percent', dataIndex: 'percent', valueType: 'percent', width: 100 },
  { title: 'second', dataIndex: 'second', valueType: 'second', width: 140 },
  { title: 'money', dataIndex: 'money', valueType: 'money', width: 140 },
  { title: 'code', dataIndex: 'code', valueType: 'code', width: 180 },
  { title: 'jsonCode', dataIndex: 'jsonCode', valueType: 'jsonCode', autoHeight: true, width: 220 },
]

const textData: ProTableProps['dataSource'] = [
  {
    id: 1,
    text: '普通文本',
    password: '123456',
    textarea: '这是一段较长的文本，用于演示 textarea 展示。',
    digit: 12345,
    digitRange: [1000, 2000],
    percent: 0.256,
    second: 3661,
    money: 12345.6,
    code: 'const value = 1',
    jsonCode: { name: 'ProTable', valueType: 'jsonCode' },
  },
]

const choiceColumns: ProTableColumnType[] = [
  {
    title: 'select',
    dataIndex: 'select',
    valueType: 'select',
    valueEnum: statusValueEnum,
    width: 100,
  },
  {
    title: 'checkboxGroup',
    dataIndex: 'checkboxGroup',
    valueType: 'checkboxGroup',
    valueEnum: checkboxValueEnum,
    width: 160,
  },
  {
    title: 'radioGroup',
    dataIndex: 'radioGroup',
    valueType: 'radioGroup',
    valueEnum: checkboxValueEnum,
    width: 120,
  },
  { title: 'switch', dataIndex: 'switch', valueType: 'switch', width: 80 },
  { title: 'rate', dataIndex: 'rate', valueType: 'rate', width: 140 },
  { title: 'slider', dataIndex: 'slider', valueType: 'slider', width: 140 },
]

const choiceData: ProTableProps['dataSource'] = [
  {
    id: 1,
    select: 'open',
    checkboxGroup: ['a', 'c'],
    radioGroup: 'b',
    switch: true,
    rate: 4.5,
    slider: 60,
  },
  {
    id: 2,
    select: 'closed',
    checkboxGroup: ['b'],
    radioGroup: 'a',
    switch: false,
    rate: 3,
    slider: 25,
  },
]

const treeColumns: ProTableColumnType[] = [
  {
    title: 'treeSelect',
    dataIndex: 'treeSelect',
    valueType: 'treeSelect',
    valueEnum: treeValueEnum,
    width: 120,
  },
  {
    title: 'cascader',
    dataIndex: 'cascader',
    valueType: 'cascader',
    valueEnum: cascaderValueEnum,
    width: 160,
  },
]

const treeData: ProTableProps['dataSource'] = [
  { id: 1, treeSelect: 'gz', cascader: ['gz', 'tianhe'] },
  { id: 2, treeSelect: 'hz', cascader: ['sz', 'nanshan'] },
]

const dateColumns: ProTableColumnType[] = [
  { title: 'date', dataIndex: 'date', valueType: 'date', width: 130 },
  {
    title: 'dateRange',
    dataIndex: 'dateRange',
    valueType: 'dateRange',
    width: 240,
  },
  {
    title: 'dateTime',
    dataIndex: 'dateTime',
    valueType: 'dateTime',
    width: 180,
  },
  {
    title: 'dateTimeRange',
    dataIndex: 'dateTimeRange',
    valueType: 'dateTimeRange',
    width: 340,
  },
  { title: 'time', dataIndex: 'time', valueType: 'time', width: 110 },
  {
    title: 'timeRange',
    dataIndex: 'timeRange',
    valueType: 'timeRange',
    width: 200,
  },
  { title: 'fromNow', dataIndex: 'fromNow', valueType: 'fromNow', width: 120 },
  {
    title: 'fieldProps.format 不参与展示',
    key: 'dateWithFieldProps',
    dataIndex: 'date',
    valueType: 'date',
    fieldProps: { format: 'YYYY/MM/DD' },
    width: 220,
  },
]

const dateData: ProTableProps['dataSource'] = [
  {
    id: 1,
    date: dayjs('2026-12-08 10:11:12'),
    dateRange: [dayjs('2026-12-01'), dayjs('2026-12-08')],
    dateTime: dayjs('2026-12-08 10:11:12'),
    dateTimeRange: [dayjs('2026-12-08 09:00:00'), dayjs('2026-12-08 18:30:00')],
    time: dayjs('2026-12-08 10:11:12'),
    timeRange: [dayjs('2026-12-08 09:00:00'), dayjs('2026-12-08 18:30:00')],
    fromNow: dayjs().subtract(3, 'minute'),
  },
]

const displayColumns: ProTableColumnType[] = [
  { title: 'index', valueType: 'index', width: 80 },
  { title: 'indexBorder', valueType: 'indexBorder', width: 110 },
  { title: 'color', dataIndex: 'color', valueType: 'color', width: 140 },
  { title: 'avatar', dataIndex: 'avatar', valueType: 'avatar', width: 90 },
  { title: 'image', dataIndex: 'image', valueType: 'image', width: 90 },
  { title: 'progress', dataIndex: 'progress', valueType: 'progress', width: 180 },
]

const displayData: ProTableProps['dataSource'] = [
  {
    id: 1,
    color: '#1677ff',
    avatar: '/logo.png',
    image: '/table.png',
    progress: 60,
  },
  {
    id: 2,
    color: '#52c41a',
    avatar: '/logo_small.png',
    image: '/table.png',
    progress: 35,
  },
]

const dynamicColumns: ProTableColumnType[] = [
  { title: '原始值', dataIndex: 'value', width: 140 },
  {
    title: '函数式 valueType',
    dataIndex: 'value',
    key: 'dynamicValueType',
    valueType: (record: any) => (record.kind === 'percent' ? 'percent' : 'text'),
    width: 180,
  },
]

const dynamicData: ProTableProps['dataSource'] = [
  { id: 1, kind: 'percent', value: 0.5 },
  { id: 2, kind: 'text', value: '普通文本' },
]
</script>

<template>
  <Space direction="vertical" size="large" style="display: flex; width: 100%">
    <div>
      <h4>文本与数值</h4>
      <ProTable
        row-key="id"
        size="small"
        :columns="textColumns"
        :data-source="textData"
        :search="false"
        :tool-bar="false"
        :pagination="false"
        :scroll="{ x: 1540 }"
      />
    </div>

    <div>
      <h4>选择类</h4>
      <ProTable
        row-key="id"
        size="small"
        :columns="choiceColumns"
        :data-source="choiceData"
        :search="false"
        :tool-bar="false"
        :pagination="false"
        :scroll="{ x: 900 }"
      />
    </div>

    <div>
      <h4>树与级联</h4>
      <ProTable
        row-key="id"
        size="small"
        :columns="treeColumns"
        :data-source="treeData"
        :search="false"
        :tool-bar="false"
        :pagination="false"
      />
    </div>

    <div>
      <h4>日期时间</h4>
      <ProTable
        row-key="id"
        size="small"
        :columns="dateColumns"
        :data-source="dateData"
        :search="false"
        :tool-bar="false"
        :pagination="false"
        :scroll="{ x: 1550 }"
      />
    </div>

    <div>
      <h4>展示型</h4>
      <ProTable
        row-key="id"
        size="small"
        :columns="displayColumns"
        :data-source="displayData"
        :search="false"
        :tool-bar="false"
        :pagination="false"
        :scroll="{ x: 800 }"
      />
    </div>

    <div>
      <h4>函数式 valueType</h4>
      <ProTable
        row-key="id"
        size="small"
        :columns="dynamicColumns"
        :data-source="dynamicData"
        :search="false"
        :tool-bar="false"
        :pagination="false"
      />
    </div>
  </Space>
</template>
