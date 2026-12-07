<script setup lang="ts">
import { h, ref } from 'vue'
import { Button as AButton, Input, InputNumber, Select, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const editKeys = ref<(string | number)[]>([])
const validateResult = ref('')
const nextId = ref(4)
const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' },
]

const startEdit = (key: string | number) => {
  tableRef.value?.startEdit(key)
}

const stopEdit = (key: string | number) => {
  tableRef.value?.stopEdit(key)
}

const saveEdit = async (key: string | number) => {
  const result = await tableRef.value?.saveEdit(key)
  const [err] = result ?? []
  if (!err) validateResult.value = '保存成功'
  else if (!validateResult.value.startsWith('校验失败')) validateResult.value = '保存失败'
}

const addRow = () => {
  const success = tableRef.value?.addEditRow({
    id: nextId.value++,
    name: '新用户',
    age: 20,
    email: 'new@example.com',
    status: '1',
  })
  validateResult.value = success ? '已新增并进入编辑' : '请先保存或取消当前编辑行'
}

const actionButton = (label: string, onClick: () => void) =>
  h(AButton, { type: 'link', size: 'small', onClick }, { default: () => label })

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    editable: {
      component: Input,
      rules: [{ required: true, message: '请输入姓名' }],
    },
  },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 120,
    editable: {
      component: InputNumber,
      fieldProps: { min: 0, max: 120 },
    },
  },
  {
    title: '邮箱',
    dataIndex: 'email',
    editable: {
      component: Input,
      trigger: 'dblclick',
      rules: [{ pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' }],
    },
  },
  {
    title: '状态',
    dataIndex: 'status',
    width: 140,
    valueEnum: {
      '1': { text: '启用', status: 'success' },
      '0': { text: '禁用', status: 'error' },
    },
    editable: {
      component: Select,
      fieldProps: { options: statusOptions },
    },
  },
  {
    title: '操作',
    key: 'action',
    width: 180,
    fixed: 'right',
    customRender: ({ record }) => {
      const key = record.id as string | number
      if (editKeys.value.includes(key)) {
        return h('span', [
          actionButton('保存', () => void saveEdit(key)),
          actionButton('取消', () => stopEdit(key)),
        ])
      }
      return actionButton('编辑', () => startEdit(key))
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', status: '1' },
  { id: 2, name: '李四', age: 34, email: 'lisi@example.com', status: '0' },
  { id: 3, name: '王五', age: 23, email: 'wangwu@example.com', status: '1' },
])
</script>

<template>
  <ProTable
    ref="tableRef"
    row-key="id"
    :columns="columns"
    :data-source="dataSource"
    :editable="{
      mode: 'row',
      onlyOne: true,
      editKeys,
      onChange: (keys) => (editKeys = keys),
      onValidate: (result) => {
        validateResult = result.errors.length ? `校验失败：${result.errors.length} 项` : ''
      },
      onSave: (changes) => console.log('save', changes),
    }"
    :search="false"
    :pagination="false"
    @update:data-source="dataSource = $event"
  >
    <template #toolbarActions>
      <Space>
        <AButton type="primary" @click="addRow">新增行</AButton>
        <span>{{ validateResult }}</span>
      </Space>
    </template>
  </ProTable>
</template>
