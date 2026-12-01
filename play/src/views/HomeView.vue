<!--
 * @Author: shen
 * @Date: 2026-11-27 13:33:03
 * @LastEditors: shen
 * @LastEditTime: 2026-12-01 08:35:50
 * @Description:
-->
<script setup lang="ts">
import { ref } from 'vue'
import { Button as AButton, Input, InputNumber, Select, Space } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from '@pro-design-vue/components'

const tableRef = ref<ProTableInstance>()
const validateResult = ref('')
const nextId = ref(4)
const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    editable: {
      component: Input,
      defaultEdit: true,
      rules: [{ required: true, message: '请输入姓名' }],
    },
  },
  {
    title: '年龄',
    dataIndex: 'age',
    width: 120,
    editable: {
      component: InputNumber,
      defaultEdit: true,
      props: { min: 0, max: 120 },
    },
  },
  {
    title: '邮箱',
    dataIndex: 'email',
    editable: {
      component: Input,
      defaultEdit: true,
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
      props: {
        allowClear: true,
      },
      defaultEdit: true,
      component: Select,
      rules: [{ required: true, message: '请选择状态' }],
    },
  },
]

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', status: '1' },
  { id: 2, name: '李四', age: 34, email: 'lisi@example.com', status: '0' },
  { id: 3, name: '王五', age: 23, email: 'wangwu@example.com', status: '1' },
])

const validateAll = async () => {
  const result = await tableRef.value?.validateEdit()
  validateResult.value = result?.errors.length ? `校验失败：${result.errors.length} 项` : '校验通过'
}

const saveAll = async () => {
  const result = await tableRef.value?.saveEdit()
  if (!result) return
  const [err, data] = result
  console.log('🚀 ~ saveAll ~ data:', data)
  validateResult.value = !err ? '已保存全部单元格' : '保存失败'
}

const addRow = () => {
  const success = tableRef.value?.addEditRow({
    id: nextId.value++,
    name: '',
    age: 20,
    email: 'new@example.com',
    status: '1',
  })
  validateResult.value = success ? '已新增并进入编辑' : '请先保存或取消当前编辑行'
}
</script>

<template>
  <ProTable
    ref="tableRef"
    row-key="id"
    :columns="columns"
    :data-source="dataSource"
    :editable="{ mode: 'cell', trigger: 'click' }"
    :search="false"
    :pagination="false"
  >
    <template #toolbarActions>
      <Space>
        <AButton type="primary" @click="addRow">新增行</AButton>
        <AButton type="primary" @click="validateAll">校验全部</AButton>
        <AButton @click="saveAll">保存全部</AButton>
        <span>{{ validateResult }}</span>
      </Space>
    </template>
  </ProTable>
</template>
