<script setup lang="ts">
import { ref } from 'vue'
import { Switch as ASwitch } from 'ant-design-vue'
import { ProTable, dayjs, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const alwaysEdit = ref(true)

const selectOptions = [
  { label: '选项一', value: '1' },
  { label: '选项二', value: '2' },
  { label: '选项三', value: '3' },
  { label: '选项四', value: '4' },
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

const columns: ProTableColumnType[] = [
  {
    title: 'text',
    dataIndex: 'text',
    width: 160,
    valueType: 'text',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'digit',
    dataIndex: 'digit',
    width: 140,
    valueType: 'digit',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'digitRange',
    dataIndex: 'digitRange',
    width: 200,
    valueType: 'digitRange',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'textarea',
    dataIndex: 'textarea',
    width: 220,
    valueType: 'textarea',
    editable: { fieldProps: { autoSize: true } },
    autoHeight: true,
  },
  {
    title: 'password',
    dataIndex: 'password',
    width: 140,
    valueType: 'password',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'select',
    dataIndex: 'select',
    width: 160,
    valueType: 'select',
    editable: { fieldProps: { options: selectOptions } },
    autoHeight: true,
  },
  {
    title: 'multiSelect',
    dataIndex: 'multiSelect',
    width: 220,
    valueType: 'select',
    editable: { fieldProps: { mode: 'multiple', options: selectOptions } },
    autoHeight: true,
  },
  {
    title: 'treeSelect',
    dataIndex: 'treeSelect',
    width: 160,
    valueType: 'treeSelect',
    editable: { fieldProps: { treeData } },
    autoHeight: true,
  },
  {
    title: 'cascader',
    dataIndex: 'cascader',
    width: 160,
    valueType: 'cascader',
    editable: { fieldProps: { options: cascaderOptions } },
    autoHeight: true,
  },
  {
    title: 'autoComplete',
    dataIndex: 'autoComplete',
    width: 160,
    valueType: 'autoComplete',
    editable: { fieldProps: { options: selectOptions } },
    autoHeight: true,
  },
  {
    title: 'checkbox',
    dataIndex: 'checkbox',
    width: 100,
    valueType: 'checkbox',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'checkboxGroup',
    dataIndex: 'checkboxGroup',
    width: 220,
    valueType: 'checkboxGroup',
    editable: { fieldProps: { options: selectOptions } },
    autoHeight: true,
  },
  {
    title: 'radioGroup',
    dataIndex: 'radioGroup',
    width: 220,
    valueType: 'radioGroup',
    editable: { fieldProps: { options: selectOptions } },
    autoHeight: true,
  },
  {
    title: 'switch',
    dataIndex: 'switch',
    width: 90,
    valueType: 'switch',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'slider',
    dataIndex: 'slider',
    width: 160,
    valueType: 'slider',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'rate',
    dataIndex: 'rate',
    width: 150,
    valueType: 'rate',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'color',
    dataIndex: 'color',
    width: 140,
    valueType: 'color',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'date',
    dataIndex: 'date',
    width: 160,
    valueType: 'date',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'dateRange',
    dataIndex: 'dateRange',
    width: 220,
    valueType: 'dateRange',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'time',
    dataIndex: 'time',
    width: 140,
    valueType: 'time',
    editable: true,
    autoHeight: true,
  },
  {
    title: 'timeRange',
    dataIndex: 'timeRange',
    width: 220,
    valueType: 'timeRange',
    editable: true,
    autoHeight: true,
  },
]

const dataSource: ProTableProps['dataSource'] = [
  {
    id: 1,
    text: '张三',
    digit: 28,
    digitRange: [1000, 2000],
    textarea:
      '这是一段较长的备注，所有列均开启 autoHeight 后可观察各编辑器在自动行高模式下的高度与对齐表现。',
    password: '123456',
    select: '1',
    multiSelect: ['1', '2', '3', '4'],
    treeSelect: 'east',
    cascader: ['east', 'shanghai'],
    autoComplete: '自动补全',
    checkbox: true,
    checkboxGroup: ['1', '2', '3', '4'],
    radioGroup: '1',
    switch: true,
    slider: 50,
    rate: 4,
    color: '#1677ff',
    date: dayjs('2026-01-01'),
    dateRange: [dayjs('2026-01-01'), dayjs('2026-01-31')],
    time: dayjs('2026-01-01 10:00:00'),
    timeRange: [dayjs('2026-01-01 09:00:00'), dayjs('2026-01-01 18:00:00')],
  },
]
</script>

<template>
  <div>
    <p style="margin: 0 0 12px">
      所有可编辑列均开启
      <code>autoHeight: true</code>
      ，便于对照查看各编辑组件在自动行高模式下的高度与对齐样式。常驻编辑态展示全部控件；关闭开关后改为点击单元格进入编辑态，可观察退出编辑后的行高回退。全表开启会为每格挂载
      <code>ResizeObserver</code>，生产环境建议仅对内容会撑高的列开启。
    </p>
    <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 12px">
      <ASwitch v-model:checked="alwaysEdit" />
      <span>常驻编辑态（显示全部编辑组件）</span>
    </div>
    <ProTable
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="{ mode: 'cell', editMode: alwaysEdit ? 'always' : 'active', trigger: 'click' }"
      :scroll="{ x: 3700 }"
      :search="false"
      :pagination="false"
      bordered
    />
  </div>
</template>
