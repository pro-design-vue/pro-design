<script setup lang="ts">
import { ref } from 'vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableProps,
} from 'pro-design-vue'

const StatusValueEnum = {
  0: { value: '0', text: '禁用' },
  1: { value: '1', text: '启用' },
}

const CityValueEnum = {
  beijing: { value: 'beijing', text: '北京' },
  shanghai: { value: 'shanghai', text: '上海' },
  guangzhou: { value: 'guangzhou', text: '广州' },
  shenzhen: { value: 'shenzhen', text: '深圳' },
}

const CategoryValueEnum = {
  phone: { value: 'phone', text: '手机' },
  pc: { value: 'pc', text: '电脑' },
  pad: { value: 'pad', text: '平板' },
}

const HobbyValueEnum = {
  read: { value: 'read', text: '阅读' },
  sport: { value: 'sport', text: '运动' },
  music: { value: 'music', text: '音乐' },
}

const TreeData = [
  {
    title: '电子产品',
    value: 'electronics',
    children: [
      { title: '手机', value: 'phone' },
      { title: '电脑', value: 'pc' },
    ],
  },
  {
    title: '服装',
    value: 'clothing',
    children: [
      { title: '男装', value: 'men' },
      { title: '女装', value: 'women' },
    ],
  },
]

const CascaderOptions = [
  {
    value: 'zhejiang',
    label: '浙江',
    children: [
      { value: 'hangzhou', label: '杭州' },
      { value: 'ningbo', label: '宁波' },
    ],
  },
  {
    value: 'jiangsu',
    label: '江苏',
    children: [
      { value: 'nanjing', label: '南京' },
      { value: 'suzhou', label: '苏州' },
    ],
  },
]

const columns: ProTableColumnType[] = [
  {
    title: '文本',
    dataIndex: 'text',
    width: 120,
    filter: {
      fieldType: 'text',
      fieldProps: { placeholder: '请输入文本' },
    },
  },
  {
    title: '密码',
    dataIndex: 'password',
    width: 120,
    filter: {
      fieldType: 'password',
      fieldProps: { placeholder: '请输入' },
    },
  },
  {
    title: '文本域',
    dataIndex: 'remark',
    width: 160,
    filter: {
      fieldType: 'textarea',
      fieldProps: { placeholder: '请输入' },
    },
  },
  {
    title: '时间',
    dataIndex: 'time',
    width: 120,
    valueType: 'time',
    filter: {
      fieldType: 'time',
      fieldProps: { placeholder: '选择时间' },
    },
  },
  {
    title: '时间区间',
    dataIndex: 'timeRange',
    width: 180,
    valueType: 'time',
    filter: {
      fieldType: 'timeRange',
      fieldProps: { placeholder: ['开始', '结束'] },
    },
  },
  {
    title: '数字',
    dataIndex: 'age',
    width: 100,
    valueType: 'digit',
    filter: {
      fieldType: 'digit',
      fieldProps: { placeholder: '请输入数字' },
    },
  },
  {
    title: '数字区间',
    dataIndex: 'score',
    width: 140,
    valueType: 'digit',
    filter: {
      fieldType: 'digitRange',
      fieldProps: { placeholder: ['最小值', '最大值'] },
    },
  },
  {
    title: '下拉单选',
    dataIndex: 'status',
    width: 120,
    valueType: 'select',
    valueEnum: StatusValueEnum,
    filter: {
      fieldType: 'select',
      valueEnum: StatusValueEnum,
      fieldProps: { allowClear: true },
    },
  },
  {
    title: '下拉多选',
    dataIndex: 'city',
    width: 140,
    valueType: 'select',
    valueEnum: CityValueEnum,
    filter: {
      fieldType: 'select',
      valueEnum: CityValueEnum,
      fieldProps: { mode: 'multiple', maxTagCount: 1 },
    },
  },
  {
    title: '单选框',
    dataIndex: 'category',
    width: 120,
    valueType: 'select',
    valueEnum: CategoryValueEnum,
    filter: {
      fieldType: 'radioGroup',
      valueEnum: CategoryValueEnum,
    },
  },
  {
    title: '复选框',
    dataIndex: 'hobby',
    width: 180,
    valueType: 'checkboxGroup',
    valueEnum: HobbyValueEnum,
    filter: {
      fieldType: 'checkboxGroup',
      valueEnum: HobbyValueEnum,
    },
  },
  {
    title: '开关',
    dataIndex: 'active',
    width: 100,
    valueType: 'switch',
    filter: {
      fieldType: 'switch',
      fieldProps: { checkedChildren: '开', unCheckedChildren: '关' },
    },
  },
  {
    title: '日期',
    dataIndex: 'date',
    width: 140,
    valueType: 'date',
    filter: {
      fieldType: 'date',
      fieldProps: { placeholder: '选择日期' },
    },
  },
  {
    title: '日期区间',
    dataIndex: 'dateRange',
    width: 180,
    valueType: 'date',
    filter: {
      fieldType: 'dateRange',
      fieldProps: { placeholder: ['开始', '结束'] },
    },
  },
  {
    title: '树选择',
    dataIndex: 'tree',
    width: 160,
    valueType: 'treeSelect',
    valueEnum: TreeData,
    filter: {
      fieldType: 'treeSelect',
      fieldProps: { treeData: TreeData, treeCheckable: true, multiple: true },
    },
  },
  {
    title: '级联',
    dataIndex: 'cascader',
    width: 160,
    valueType: 'cascader',
    valueEnum: CascaderOptions,
    filter: {
      fieldType: 'cascader',
      fieldProps: { options: CascaderOptions, changeOnSelect: true },
    },
  },
]

const data: ProTableProps['dataSource'] = []
for (let i = 0; i < 30; i++) {
  data.push({
    id: i + 1,
    text: ['ProTable 示例', '测试文本', 'Filter 演示'][i % 3],
    remark: ['备注一', '备注二', '备注三'][i % 3],
    password: ['abc123', 'xyz789', 'qwe456'][i % 3],
    age: [20, 31, 18, 45][i % 4],
    score: [60, 75, 88, 92][i % 4],
    time: ['09:00:00', '14:30:00', '18:00:00'][i % 3],
    timeRange: ['09:00:00', '18:00:00'],
    status: (i % 2) + '',
    city: ['beijing', 'shanghai', 'guangzhou', 'shenzhen'][i % 4],
    category: ['phone', 'pc', 'pad'][i % 3],
    hobby: [['read'], ['sport'], ['read', 'sport'], ['music']][i % 4],
    active: i % 2 === 0,
    date: ['2024-01-01', '2024-02-01', '2024-03-01', '2024-04-01'][i % 4],
    dateRange: ['2024-01-01', '2024-06-30'],
    tree: ['phone'],
    cascader: ['zhejiang', 'hangzhou'],
  })
}

const dataSource = ref(data)
</script>

<template>
  <ProTable
    :columns="columns"
    :dataSource="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
    :scroll="{ x: 1200, y: 400 }"
  />
</template>
