<script setup lang="tsx">
import { ref } from 'vue'
import { Avatar, Button, Space, Tag } from 'ant-design-vue'
import { ProTable, type ProTableProps, type ProTableColumnType } from 'pro-design-vue'

// 示例数据
const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', status: 'online' },
  { id: 2, name: '李四', age: 32, email: 'lisi@example.com', status: 'offline' },
  { id: 3, name: '王五', age: 45, email: 'wangwu@example.com', status: 'online' },
])

// 下面列配置全部使用 JSX 编写（<script setup lang="tsx">），
// 与 custom-render.vue / 可编辑表格示例里的 h() 写法等价，可选另一种风格。
const columns: ProTableColumnType[] = [
  {
    title: () => (
      <span>
        姓名 <span style={{ color: '#999', fontWeight: 'normal' }}>（JSX 表头）</span>
      </span>
    ),
    dataIndex: 'name',
    // customRender 直接返回 JSX，等价于 h()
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
    title: '邮箱',
    dataIndex: 'email',
  },
  {
    title: '操作',
    key: 'action',
    width: 160,
    // 多按钮 / 事件绑定同样可用 JSX 表达
    customRender: ({ record }) => (
      <Space>
        <Button type="link" size="small" onClick={() => console.log('查看', record.id)}>
          查看
        </Button>
        <Button type="link" size="small" onClick={() => console.log('编辑', record.id)}>
          编辑
        </Button>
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
