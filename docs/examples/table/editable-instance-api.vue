<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Button as AButton, Space, Switch as ASwitch } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const nextId = ref(4)
const saveShouldFail = ref(false)
const logs = ref<string[]>([])

const pushLog = (text: string) => {
  logs.value = [`${new Date().toLocaleTimeString()} ${text}`, ...logs.value].slice(0, 14)
}

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    editable: {
      fieldType: 'text',
      rules: [{ required: true, message: '请输入姓名' }],
    },
  },
  {
    title: '年龄',
    dataIndex: 'age',
    editable: {
      fieldType: 'digit',
      rules: [{ required: true, message: '请输入年龄' }],
    },
  },
  {
    title: '操作',
    key: 'action',
    width: 200,
    customRender: ({ record, isEditing, saving, stopEdit }) =>
      h(Space, null, {
        default: () => [
          h(
            AButton,
            {
              type: 'link',
              size: 'small',
              onClick: () =>
                isEditing
                  ? tableRef.value?.saveEditRow(record.id)
                  : tableRef.value?.startEditRow(record.id),
              loading: isEditing && saving,
            },
            { default: () => (isEditing ? '保存' : '行编辑') },
          ),
          h(
            AButton,
            { type: 'link', size: 'small', onClick: () => stopEdit(record.id) },
            { default: () => '取消' },
          ),
        ],
      }),
  },
]

const editable = computed(() => ({
  mode: 'row' as const,
  onSave: async (row: Record<string, any>, changes: any[]) => {
    pushLog(`onSave：行=${JSON.stringify(row)}，changes=${JSON.stringify(changes)}`)
    if (saveShouldFail.value) return false
  },
  onValidate: (result: { errors: unknown[] }) => {
    pushLog(`onValidate：${result.errors.length} 个错误`)
  },
}))

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28 },
  { id: 2, name: '李四', age: 34 },
  { id: 3, name: '王五', age: 23 },
])

const describeError = (err: any) => {
  if (!err) return 'null'
  if (err.type === 'validate') return `validate（${err.errors.length} 个错误）`
  if (err.type === 'save') return `save（${JSON.stringify(err.reason)}）`
  if (err.type === 'row') return `row（${err.reason}）`
  return JSON.stringify(err)
}

const startRow = () => pushLog(`startEditRow(1) => ${tableRef.value?.startEditRow(1)}`)
const stopRow = () => pushLog(`stopEditRow(1) => ${tableRef.value?.stopEditRow(1)}`)

const saveRow = async () => {
  const [err, row] = (await tableRef.value?.saveEditRow(1)) ?? []
  pushLog(`saveEditRow(1) => [${describeError(err)}, ${JSON.stringify(row)}]`)
}

const saveAll = async () => {
  const [err, data] = (await tableRef.value?.saveEdit()) ?? []
  pushLog(`saveEdit() => [${describeError(err)}, ${JSON.stringify(data)}]`)
}

const getEditData = () => {
  pushLog(`getEditData() => ${JSON.stringify(tableRef.value?.getEditData())}`)
}

const validateRow = async () => {
  const result = await tableRef.value?.validateEdit({ rowKey: 1 })
  pushLog(`validateEdit({ rowKey: 1 }) => ${result?.errors.length ?? 0} 个错误`)
}

const validateCell = async () => {
  const result = await tableRef.value?.validateEdit({ rowKey: 1, columnKey: 'name' })
  pushLog(`validateEdit({ rowKey: 1, columnKey: 'name' }) => ${result?.errors.length ?? 0} 个错误`)
}

const validateAll = async () => {
  const result = await tableRef.value?.validateAll()
  pushLog(`validateAll() => ${result?.errors.length ?? 0} 个错误`)
}

const clearRowValidate = () => {
  tableRef.value?.clearValidate({ rowKey: 1 })
  pushLog('clearValidate({ rowKey: 1 })')
}

const addTop = () => {
  const ok = tableRef.value?.addEditRow(
    { id: nextId.value, name: `新用户${nextId.value}`, age: 20 },
    'top',
  )
  pushLog(`addEditRow(record, 'top') => ${ok}`)
  if (ok) nextId.value += 1
}

const removeRow = () => pushLog(`removeEditRow(3) => ${tableRef.value?.removeEditRow(3)}`)

const clearAllEdit = () => {
  tableRef.value?.clearEdit()
  pushLog('clearEdit()')
}
</script>

<template>
  <div>
    <Space wrap style="margin-bottom: 12px">
      <span>onSave 失败</span>
      <ASwitch v-model:checked="saveShouldFail" />
      <AButton size="small" @click="startRow">startEditRow(1)</AButton>
      <AButton size="small" @click="stopRow">stopEditRow(1)</AButton>
      <AButton size="small" @click="saveRow">saveEditRow(1)</AButton>
      <AButton size="small" type="primary" @click="saveAll">saveEdit()</AButton>
      <AButton size="small" @click="getEditData">getEditData()</AButton>
    </Space>
    <Space wrap style="margin-bottom: 12px">
      <AButton size="small" @click="validateRow">validateEdit(行)</AButton>
      <AButton size="small" @click="validateCell">validateEdit(单元格)</AButton>
      <AButton size="small" @click="validateAll">validateAll()</AButton>
      <AButton size="small" @click="clearRowValidate">clearValidate(行)</AButton>
      <AButton size="small" @click="addTop">addEditRow(top)</AButton>
      <AButton size="small" @click="removeRow">removeEditRow(3)</AButton>
      <AButton size="small" @click="clearAllEdit">clearEdit()</AButton>
    </Space>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :data-source="dataSource"
      :editable="editable"
      :search="false"
      :pagination="false"
      @update:data-source="dataSource = $event"
    />
    <pre class="editable-instance-api-log">{{ logs.join('\n') }}</pre>
  </div>
</template>

<style scoped>
.editable-instance-api-log {
  min-height: 140px;
  max-height: 240px;
  padding: 12px;
  margin: 12px 0 0;
  overflow: auto;
  font-size: 12px;
  white-space: pre-wrap;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}
</style>
