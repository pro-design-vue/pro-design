<script setup lang="ts">
import { ref } from 'vue'
import { Space, Button, Checkbox, TypographyParagraph } from 'ant-design-vue'
import {
  ProTable,
  type ProTableProps,
  type ProTableColumnType,
  type ProTableKey,
} from 'pro-design-vue'

const tableRef = ref()
const selectedRowKeys = ref<ProTableKey[]>([1, 2])
const showAlert = ref(true)

const columns: ProTableColumnType[] = [
  { title: 'ID', dataIndex: 'id', width: 80 },
  { title: '姓名', dataIndex: 'name' },
  { title: '邮箱', dataIndex: 'email' },
]

const dataSource = ref<ProTableProps['dataSource']>(
  Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    name: ['王五', '张三', '李四'][i % 3],
    email: ['wangwu@example.com', 'zhangsan@example.com', 'lisi@example.com'][i % 3],
  })),
)

const rowSelection: ProTableProps['rowSelection'] = {
  onChange: (keys) => {
    selectedRowKeys.value = keys
  },
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space>
      <Button size="small" @click="tableRef?.setSelectedRowKeys([...selectedRowKeys, 5, 6])">
        选中并追加 5、6
      </Button>
      <Button size="small" @click="tableRef?.cleanSelected()">清空选中</Button>
      <Checkbox v-model:checked="showAlert">显示选择提示栏</Checkbox>
    </Space>
    <ProTable
      ref="tableRef"
      v-model:selected-row-keys="selectedRowKeys"
      v-model:show-alert="showAlert"
      :tool-bar="false"
      :search="false"
      :pagination="{ pageSize: 5 }"
      :data-source="dataSource"
      :columns="columns"
      :row-selection="rowSelection"
    />
    <TypographyParagraph type="secondary">
      当前选中：{{ selectedRowKeys.join('、') || '无' }}
    </TypographyParagraph>
  </Space>
</template>
