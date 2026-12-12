<script setup lang="ts">
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

// 图标复制可与省略、换行、单元格提示组合使用：图标始终可见，多行时与最后一行文字对齐；文本被截断时单元格提示与复制提示合并为一个
const columns: ProTableColumnType[] = [
  {
    title: '单行省略',
    dataIndex: 'text',
    key: 'ellipsis',
    width: 150,
    ellipsis: { showTitle: false },
    tooltip: true,
    copy: { icon: true },
  },
  {
    title: '多行省略',
    dataIndex: 'text',
    key: 'multi-ellipsis',
    width: 150,
    ellipsis: { line: 2, showTitle: false },
    copy: { icon: true },
  },
  {
    title: '自动换行',
    dataIndex: 'text',
    key: 'wrap',
    width: 150,
    wrapText: true,
    autoHeight: true,
    copy: { icon: true },
  },
  {
    title: '居中对齐',
    dataIndex: 'text',
    key: 'center',
    width: 150,
    align: 'center',
    ellipsis: { showTitle: false },
    tooltip: true,
    copy: { icon: true },
  },
  {
    title: '整格点击',
    dataIndex: 'text',
    key: 'cell-click',
    width: 150,
    ellipsis: { showTitle: false },
    tooltip: true,
    copy: true,
  },
]

const dataSource: ProTableProps['dataSource'] = [
  {
    id: 1,
    text: '文本未超出宽度',
  },
  {
    id: 2,
    text: '文本超出单元格宽度时显示省略号，复制图标紧跟在省略号右侧，悬停可查看完整内容。',
  },
  {
    id: 3,
    text: '自动换行的单元格，复制图标与最后一行文字对齐，行高随内容自适应。',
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
