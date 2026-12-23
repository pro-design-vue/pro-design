<script setup lang="jsx">
import { ref } from 'vue'
import { Space, Tag } from 'ant-design-vue'
import { ProTable } from 'pro-design-vue'

// 纯 JS 项目使用 <script setup lang="jsx">，无需 TypeScript 类型标注，
// 其余写法与 lang="tsx" 完全一致。
const dataSource = ref([
  { id: 1, name: '张三', status: 'online' },
  { id: 2, name: '李四', status: 'offline' },
])

const columns = [
  {
    title: '姓名',
    dataIndex: 'name',
    customRender: ({ text }) => <strong>{text}</strong>,
  },
  {
    title: '状态',
    dataIndex: 'status',
    customRender: ({ text }) =>
      text === 'online' ? <Tag color="success">在线</Tag> : <Tag color="default">离线</Tag>,
  },
  {
    title: '操作',
    key: 'action',
    customRender: ({ record }) => (
      <Space>
        <a onClick={() => console.log('编辑', record.id)}>编辑</a>
        <a onClick={() => console.log('删除', record.id)}>删除</a>
      </Space>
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
