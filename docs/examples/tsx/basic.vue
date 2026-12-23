<script setup lang="tsx">
import { ref } from 'vue'
import { Avatar, Space, Tag } from 'ant-design-vue'
import { ProButton, ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, status: 'online' },
  { id: 2, name: '李四', age: 32, status: 'offline' },
  { id: 3, name: '王五', age: 45, status: 'online' },
])

// <script setup lang="tsx"> 下，title 与 customRender 可直接写 TSX，
// 同时保留完整的 TypeScript 类型推导（ProTableColumnType[]）。
const columns: ProTableColumnType[] = [
  {
    title: () => (
      <span>
        姓名 <span style={{ color: '#999', fontWeight: 'normal' }}>（TSX 表头）</span>
      </span>
    ),
    dataIndex: 'name',
    customRender: ({ text, record }) => (
      <Space>
        <Avatar size="small" style={{ backgroundColor: '#1677ff' }}>
          {String(text).slice(0, 1)}
        </Avatar>
        <span style={{ color: Number(record.age) > 30 ? '#f00' : 'inherit' }}>{text}</span>
      </Space>
    ),
  },
  {
    title: '状态',
    dataIndex: 'status',
    customRender: ({ text }) =>
      text === 'online' ? <Tag color="success">在线</Tag> : <Tag color="default">离线</Tag>,
  },
  {
    title: '年龄',
    dataIndex: 'age',
  },
  {
    title: '操作',
    key: 'action',
    width: 120,
    customRender: ({ record }) => (
      <ProButton type="link" size="small" onClick={() => console.log('查看', record.id)}>
        查看
      </ProButton>
    ),
  },
]
</script>

<template>
  <ProTable
    :columns="columns"
    :data-source="dataSource"
    :search="false"
    :tool-bar="false"
    :pagination="false"
  />
</template>
