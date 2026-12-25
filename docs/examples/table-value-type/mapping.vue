<script setup lang="ts">
import { Space } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const statusValueEnum = {
  open: { text: '进行中' },
  closed: { text: '已关闭' },
}

const choiceValueEnum = {
  a: { text: '选项 A' },
  b: { text: '选项 B' },
  c: { text: '选项 C' },
}

const columns: ProTableColumnType[] = [
  {
    title: 'select（三链路一致）',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: statusValueEnum,
    editable: true,
    autoHeight: true,
    filter: true,
    width: 190,
  },
  {
    title: 'radioGroup（三链路一致）',
    dataIndex: 'radio',
    valueType: 'radioGroup',
    valueEnum: choiceValueEnum,
    editable: true,
    autoHeight: true,
    filter: true,
    width: 200,
  },
  {
    title: 'checkboxGroup（三链路一致）',
    dataIndex: 'checkbox',
    valueType: 'checkboxGroup',
    valueEnum: choiceValueEnum,
    editable: true,
    autoHeight: true,
    filter: true,
    width: 210,
  },
  {
    title: 'color（筛选回退 text）',
    dataIndex: 'color',
    valueType: 'color',
    editable: true,
    autoHeight: true,
    filter: true,
    width: 190,
  },
  {
    title: 'rate（筛选回退 text）',
    dataIndex: 'rate',
    valueType: 'rate',
    editable: true,
    autoHeight: true,
    filter: true,
    width: 170,
  },
  {
    title: 'textarea',
    dataIndex: 'remark',
    valueType: 'textarea',
    editable: true,
    autoHeight: true,
    hideInSearch: true,
    width: 210,
  },
  {
    title: 'digitRange（三链路一致）',
    dataIndex: 'range',
    valueType: 'digitRange',
    editable: true,
    autoHeight: true,
    filter: true,
    width: 230,
  },
  {
    title: '显式覆盖 search.fieldType',
    dataIndex: 'override',
    valueType: 'text',
    editable: true,
    autoHeight: true,
    hideInSearch: false,
    search: {
      fieldType: 'select',
      fieldProps: {
        options: [
          { label: '全部', value: '' },
          { label: '仅看甲', value: '甲' },
        ],
      },
    },
    width: 210,
  },
]

const dataSource: ProTableProps['dataSource'] = [
  {
    id: 1,
    status: 'open',
    radio: 'a',
    checkbox: ['a', 'c'],
    color: '#1677ff',
    rate: 4.5,
    remark: '这是一段较长的备注文本',
    range: [1000, 2000],
    override: '甲',
  },
  {
    id: 2,
    status: 'closed',
    radio: 'b',
    checkbox: ['b'],
    color: '#52c41a',
    rate: 3,
    remark: '另一段备注文本',
    range: [3000, 4000],
    override: '乙',
  },
]
</script>

<template>
  <Space direction="vertical" size="large" style="display: flex; width: 100%">
    <p style="margin: 0; color: rgb(0 0 0 / 45%)">
      同一列配置
      <code>valueType</code>
      后，可编辑单元格、搜索表单、列头筛选各自按下表推导；点击单元格进入编辑，表头筛选图标可查看列头筛选控件。
    </p>
    <ProTable
      row-key="id"
      size="small"
      :columns="columns"
      :data-source="dataSource"
      :editable="true"
      :pagination="false"
      :tool-bar="false"
      :scroll="{ x: 1560 }"
    />
  </Space>
</template>
