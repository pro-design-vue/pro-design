<script setup lang="ts">
import { ref } from 'vue'
import { Space, Switch, Typography } from 'ant-design-vue'
import {
  ProConfigProvider,
  ProTable,
  type ProTableColumnType,
  type ProTableValueEnumType,
} from 'pro-design-vue'

const dark = ref(false)
const viewTransition = ref(true)

const StatusValueEnum: Record<string, ProTableValueEnumType> = {
  0: { value: '0', text: '禁用', color: 'error' },
  1: { value: '1', text: '启用', color: 'success' },
}

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 80, fixed: 'left' },
  { title: '姓名', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80 },
  { title: '邮箱', dataIndex: 'email', width: 220 },
  { title: '部门', dataIndex: 'dept', width: 140 },
  { title: '状态', dataIndex: 'status', width: 120, valueEnum: StatusValueEnum },
  { title: '备注', dataIndex: 'remark' },
]

// 构造一张节点量较大的表格，便于感受 View Transition 整页快照的开销差异
const dataSource = ref(
  Array.from({ length: 300 }, (_, i) => ({
    id: i + 1,
    name: ['王五', '张三', '李四'][i % 3],
    age: [20, 31, 18, 45][i % 4],
    email: `user${i}@example.com`,
    dept: ['研发部', '产品部', '设计部', '运营部'][i % 4],
    status: `${i % 2}`,
    remark: '这是一段用于撑高行高的备注内容，便于观察大表格主题切换时的开销。',
  })),
)
</script>

<template>
  <ProConfigProvider :dark="dark" :view-transition="viewTransition">
    <Space direction="vertical" style="display: flex">
      <Space wrap>
        <span>暗黑模式：</span>
        <Switch v-model:checked="dark" />
        <span>View Transition：</span>
        <Switch v-model:checked="viewTransition" />
        <Typography.Text type="secondary">
          关闭后跳过整页快照、直接翻转主题，大表格切换更省
        </Typography.Text>
      </Space>
      <ProTable
        row-key="id"
        :tool-bar="false"
        :search="false"
        :dataSource
        :columns
        :pagination="false"
        :scroll="{ y: 360 }"
      />
    </Space>
  </ProConfigProvider>
</template>
