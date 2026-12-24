<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button as AButton } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const alwaysEdit = { keepEdit: true }

const selectOptions = [
  { label: '选项一', value: '1' },
  { label: '选项二', value: '2' },
]

const treeData = [
  {
    title: '华东',
    value: 'east',
    children: [
      { title: '上海', value: 'shanghai' },
      { title: '杭州', value: 'hangzhou' },
    ],
  },
]

const cascaderOptions = [
  {
    label: '华东',
    value: 'east',
    children: [{ label: '上海', value: 'shanghai' }],
  },
]

const testInvalid = ref(false)

const columns = computed<ProTableColumnType[]>(() => [
  {
    title: 'text',
    dataIndex: 'text',
    width: 160,
    editable: {
      ...alwaysEdit,
      fieldType: 'text',
      fieldProps: { placeholder: '自定义 placeholder' },
    },
  },
  {
    title: 'digit',
    dataIndex: 'digit',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'digit', fieldProps: { allowClear: false } },
  },
  {
    title: 'digitRange',
    dataIndex: 'digitRange',
    width: 200,
    editable: { ...alwaysEdit, fieldType: 'digitRange' },
  },
  {
    title: 'textarea',
    dataIndex: 'textarea',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'textarea' },
  },
  {
    title: 'password',
    dataIndex: 'password',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'password' },
  },
  {
    title: 'select',
    dataIndex: 'select',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'select', fieldProps: { options: selectOptions } },
  },
  {
    title: 'treeSelect',
    dataIndex: 'treeSelect',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'treeSelect', fieldProps: { treeData } },
  },
  {
    title: 'cascader',
    dataIndex: 'cascader',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'cascader', fieldProps: { options: cascaderOptions } },
  },
  {
    title: 'autoComplete',
    dataIndex: 'autoComplete',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'autoComplete', fieldProps: { options: selectOptions } },
  },
  {
    title: 'checkbox',
    dataIndex: 'checkbox',
    width: 120,
    editable: { ...alwaysEdit, fieldType: 'checkbox' },
  },
  {
    title: 'checkboxGroup',
    dataIndex: 'checkboxGroup',
    width: 180,
    editable: { ...alwaysEdit, fieldType: 'checkboxGroup', fieldProps: { options: selectOptions } },
  },
  {
    title: 'radioGroup',
    dataIndex: 'radioGroup',
    width: 180,
    editable: { ...alwaysEdit, fieldType: 'radioGroup', fieldProps: { options: selectOptions } },
  },
  {
    title: 'switch',
    dataIndex: 'switch',
    width: 100,
    editable: { ...alwaysEdit, fieldType: 'switch' },
  },
  {
    title: 'slider',
    dataIndex: 'slider',
    width: 160,
    editable: { ...alwaysEdit, fieldType: 'slider' },
  },
  { title: 'rate', dataIndex: 'rate', width: 160, editable: { ...alwaysEdit, fieldType: 'rate' } },
  {
    title: 'color',
    dataIndex: 'color',
    width: 120,
    editable: { ...alwaysEdit, fieldType: 'color' },
  },
  { title: 'date', dataIndex: 'date', width: 160, editable: { ...alwaysEdit, fieldType: 'date' } },
  {
    title: 'dateRange',
    dataIndex: 'dateRange',
    width: 220,
    editable: { ...alwaysEdit, fieldType: 'dateRange' },
  },
  { title: 'time', dataIndex: 'time', width: 140, editable: { ...alwaysEdit, fieldType: 'time' } },
  {
    title: 'timeRange',
    dataIndex: 'timeRange',
    width: 220,
    editable: { ...alwaysEdit, fieldType: 'timeRange' },
  },
  {
    title: 'kebab-case',
    dataIndex: 'kebab',
    width: 220,
    editable: { ...alwaysEdit, fieldType: 'date-range' },
  },
  {
    title: '非法值回退 text',
    dataIndex: 'invalid',
    width: 180,
    editable: { ...alwaysEdit, fieldType: testInvalid.value ? ('not-a-type' as any) : 'text' },
  },
  {
    title: 'valueType money→digit',
    dataIndex: 'money',
    width: 180,
    valueType: 'money',
    editable: { ...alwaysEdit },
  },
  {
    title: 'valueType dateTime→date',
    dataIndex: 'dateTime',
    width: 200,
    valueType: 'dateTime',
    editable: { ...alwaysEdit, fieldProps: { format: 'YYYY-MM-DD HH:mm:ss' } },
  },
  {
    title: 'format 覆盖',
    dataIndex: 'format',
    width: 180,
    editable: { ...alwaysEdit, fieldType: 'date', fieldProps: { format: 'YYYY/MM/DD' } },
  },
])

const dataSource = ref<ProTableProps['dataSource']>([
  {
    id: 1,
    text: '张三',
    digit: 28,
    digitRange: [1000, 2000],
    textarea: '备注信息',
    password: '123456',
    select: '1',
    treeSelect: 'east',
    cascader: ['east', 'shanghai'],
    autoComplete: '自动补全',
    checkbox: true,
    checkboxGroup: ['1'],
    radioGroup: '1',
    switch: true,
    slider: 50,
    rate: 4,
    color: '#1677ff',
    date: '2026-01-01',
    dateRange: ['2026-01-01', '2026-01-31'],
    time: '10:00:00',
    timeRange: ['09:00:00', '18:00:00'],
    kebab: ['2026-02-01', '2026-02-28'],
    invalid: '非法 fieldType 回退为 Input',
    money: 12345,
    dateTime: '2026-03-01 12:00:00',
    format: '2026/04/01',
  },
])
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      每列均通过 <code>editable.fieldType</code> 显式指定编辑器（含 <code>color</code> 与
      <code>digitRange</code>）。 <code>date-range</code> 演示 kebab-case；<code>money</code> /
      <code>dateTime</code> 演示 valueType 自动推断。digit 列演示
      <code>allowClear: false</code>，最后一列演示 <code>format</code> 覆盖。
    </p>
    <AButton size="small" style="margin-bottom: 12px" @click="testInvalid = true">
      演示非法 fieldType 回退 text（点击后会产生一条告警）
    </AButton>
    <ProTable
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="{ mode: 'cell', trigger: 'click' }"
      :scroll="{ x: 4400 }"
      :search="false"
      :pagination="false"
      bordered
    />
  </div>
</template>
