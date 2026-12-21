<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import {
  Button as AButton,
  Input,
  InputNumber,
  Select,
  Space,
  Switch as ASwitch,
} from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const validateResult = ref('')
const onlyOne = ref(true)
const nextId = ref(4)

watch(onlyOne, (enabled) => {
  if (enabled) tableRef.value?.clearEdit()
})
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

  if (err) {
    validateResult.value = '保存失败'
    return
  }

  validateResult.value = ''
}

const addRow = () => {
  const success = tableRef.value?.addEditRow({
    id: nextId.value,
    name: '新用户',
    age: 20,
    email: 'new@example.com',
    status: '1',
  })
  if (success) {
    nextId.value += 1
  }
  validateResult.value = success ? '已新增并进入编辑' : '请先保存或取消当前编辑行'
}

const actionButton = (label: string, onClick: () => void, loading = false) =>
  h(
    AButton,
    { type: 'link', size: 'small', loading, disabled: loading, onClick },
    { default: () => label },
  )

const editableConfig = computed(() => ({
  mode: 'row' as const,
  onlyOne: onlyOne.value,
  onValidate: (result: { errors: unknown[] }) => {
    validateResult.value = result.errors.length ? `校验失败：${result.errors.length} 项` : ''
  },
  onSave: async (row: any, changes: any[]) => {
    // 演示异步保存，真实场景替换为接口请求
    await new Promise((resolve) => setTimeout(resolve, 600))
    console.log('save', row, changes)
  },
}))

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
    customRender: ({ record, isEditing, saving }) => {
      const key = record.id as string | number
      if (isEditing) {
        return h('span', [
          actionButton('保存', () => void saveEdit(key), saving),
          actionButton('取消', () => stopEdit(key), saving),
        ])
      }
      return actionButton('编辑', () => startEdit(key))
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', status: '1' },
  { id: 2, name: '李四', age: 32, email: 'lisi@example.com', status: '0' },
  { id: 3, name: '王五', age: 26, email: 'wangwu@example.com', status: '1' },
])
</script>

<template>
  <ProTable
    ref="tableRef"
    row-key="id"
    :columns="columns"
    :data-source="dataSource"
    :editable="editableConfig"
    :search="false"
    :pagination="false"
    @update:data-source="dataSource = $event"
  >
    <template #toolbarActions>
      <Space>
        <AButton type="primary" @click="addRow">新增</AButton>
        <span>onlyOne</span>
        <ASwitch v-model:checked="onlyOne" checked-children="单行" un-checked-children="多行" />
        <span>{{ validateResult }}</span>
      </Space>
    </template>
  </ProTable>
</template>
