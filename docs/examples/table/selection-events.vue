<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button, Checkbox, Space, TypographyText } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableProps } from 'pro-design-vue'

type TreeNode = {
  id: number
  name: string
  role: string
  children?: TreeNode[]
}

const checkStrictly = ref(true)
const eventLog = ref('')
const dataSource = ref<TreeNode[]>([
  {
    id: 1,
    name: '王五',
    role: '前端组',
    children: [
      { id: 11, name: '张三', role: '前端工程师' },
      { id: 12, name: '李四', role: '前端工程师' },
    ],
  },
  {
    id: 2,
    name: '赵六',
    role: '后端组',
    children: [{ id: 21, name: '孙七', role: '后端工程师' }],
  },
  { id: 3, name: '周八', role: '设计师' },
])

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name', width: 180 },
  { title: '角色', dataIndex: 'role' },
]

const rowSelection = computed<ProTableProps['rowSelection']>(() => ({
  checkStrictly: checkStrictly.value,
  onChange: (keys) => {
    eventLog.value = `onChange：${JSON.stringify(keys)}`
  },
  onSelect: (record, selected, selectedRows) => {
    eventLog.value = `onSelect：${record.name} ${selected ? '选中' : '取消'}，共 ${selectedRows.length} 行`
  },
  onSelectMultiple: (selected, selectedRows, changeRows) => {
    eventLog.value = `onSelectMultiple（Shift 连选）：${selected ? '选中' : '取消'} ${changeRows.length} 行，共 ${selectedRows.length} 行`
  },
  onSelectNone: () => {
    eventLog.value = 'onSelectNone：清空选择'
  },
}))

const removeFirstGroup = () => {
  dataSource.value = dataSource.value.filter((row) => row.id !== 1)
  eventLog.value = '已移除「王五」分组（选中 key 由 preserveSelectedRowKeys 保留）'
}
</script>

<template>
  <Space direction="vertical" style="display: flex">
    <Space wrap>
      <Checkbox v-model:checked="checkStrictly" size="small">
        checkStrictly（true 父子独立，Shift 连选生效；false 父子联动）
      </Checkbox>
      <Button size="small" @click="removeFirstGroup">移除「王五」分组</Button>
    </Space>
    <ProTable
      :columns="columns"
      :data-source="dataSource"
      :row-selection="rowSelection"
      :search="false"
      :tool-bar="false"
      :pagination="false"
      row-key="id"
    />
    <TypographyText type="secondary">
      {{ eventLog || '勾选行、按住 Shift 连选，或通过表头下拉「清空选择」查看回调' }}
    </TypographyText>
  </Space>
</template>
