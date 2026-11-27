<script setup lang="ts">
import { ref } from 'vue'
import { Input, InputNumber, Select, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const editKeys = ref<(string | number)[]>([])
const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' },
]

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
      props: { min: 0, max: 120 },
    },
  },
  {
    title: '邮箱',
    dataIndex: 'email',
    editable: {
      component: Input,
      trigger: 'dblclick',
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
      props: { options: statusOptions },
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', status: '1' },
  { id: 2, name: '李四', age: 34, email: 'lisi@example.com', status: '0' },
  { id: 3, name: '王五', age: 23, email: 'wangwu@example.com', status: '1' },
])

const startEdit = (key: string | number) => {
  tableRef.value?.startEdit(key)
}

const stopEdit = (key: string | number) => {
  tableRef.value?.stopEdit(key)
}

const saveEdit = async (key: string | number) => {
  await tableRef.value?.saveEdit(key)
}

const validateAll = () => {
  tableRef.value?.validateEdit()
}
</script>

<template>
  <ProTable
    ref="tableRef"
    row-key="id"
    :columns="columns"
    :data-source="dataSource"
    :editable="{
      mode: 'row',
      editKeys,
      onChange: (keys) => (editKeys = keys),
      onSave: (changes) => console.log('save', changes),
    }"
    :search="false"
    :tool-bar="false"
    :pagination="false"
  >
    <template #toolbarActions>
      <Space>
        <a-button type="primary" @click="startEdit(1)">编辑张三</a-button>
        <a-button @click="saveEdit(1)">保存</a-button>
        <a-button @click="stopEdit(1)">取消</a-button>
        <a-button @click="validateAll">校验全部</a-button>
      </Space>
    </template>
  </ProTable>
</template>
