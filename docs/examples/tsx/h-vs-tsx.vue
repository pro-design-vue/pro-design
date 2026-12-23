<script setup lang="tsx">
import { h, ref } from 'vue'
import { Space, Tag } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', status: 'online' },
  { id: 2, name: '李四', status: 'offline' },
])

// 同一个表格中混用 h() 与 TSX：两列渲染结果完全等价，按需选择风格。
const columns: ProTableColumnType[] = [
  {
    title: 'h() 写法',
    dataIndex: 'status',
    customRender: ({ text }) =>
      h(Space, null, {
        default: () => [
          h(Tag, { color: text === 'online' ? 'success' : 'default' }, () =>
            text === 'online' ? '在线' : '离线',
          ),
          h('span', { style: { color: '#999' } }, '（h）'),
        ],
      }),
  },
  {
    title: 'TSX 写法',
    dataIndex: 'status',
    customRender: ({ text }) => (
      <Space>
        <Tag color={text === 'online' ? 'success' : 'default'}>
          {text === 'online' ? '在线' : '离线'}
        </Tag>
        <span style={{ color: '#999' }}>（TSX）</span>
      </Space>
    ),
  },
  {
    title: '姓名',
    dataIndex: 'name',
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
