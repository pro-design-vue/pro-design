<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import { Button as AButton, Space, Switch as ASwitch } from 'ant-design-vue'
import {
  ProTable,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const editKeys = ref<(string | number)[]>([])
const onlyOne = ref(true)
const saveShouldFail = ref(false)
const controlled = ref(true)
const logs = ref<string[]>([])

const pushLog = (text: string) => {
  logs.value = [`${new Date().toLocaleTimeString()} ${text}`, ...logs.value].slice(0, 10)
}

watch(controlled, (value) => {
  tableRef.value?.clearEdit()
  editKeys.value = []
  pushLog(value ? '切换为受控 editKeys' : '切换为非受控 defaultEditKeys: [1]')
})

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
    width: 120,
    editable: {
      fieldType: 'digit',
      fieldProps: { min: 0, max: 120 },
    },
  },
  {
    title: '操作',
    key: 'action',
    width: 200,
    customRender: ({ record, isEditing, saving, startEdit, stopEdit, saveEdit }) =>
      isEditing
        ? h(Space, null, {
            default: () => [
              h(
                AButton,
                {
                  type: 'link',
                  size: 'small',
                  loading: saving,
                  onClick: () => saveEdit(record.id),
                },
                { default: () => '保存' },
              ),
              h(
                AButton,
                { type: 'link', size: 'small', onClick: () => stopEdit(record.id) },
                { default: () => '取消' },
              ),
            ],
          })
        : h(
            AButton,
            { type: 'link', size: 'small', onClick: () => startEdit(record.id) },
            { default: () => '编辑' },
          ),
  },
]

const editable = computed(() => {
  const base = {
    mode: 'row' as const,
    onlyOne: onlyOne.value,
    onOnlyOneReject: (keys: (string | number)[]) => {
      pushLog(`onOnlyOneReject：编辑中的行 ${JSON.stringify(keys)}，已阻止切换`)
    },
    onChange: (keys: (string | number)[]) => {
      if (controlled.value) editKeys.value = keys
      pushLog(`onChange：编辑行 ${JSON.stringify(keys)}`)
    },
    onCancel: (keys: (string | number)[]) => {
      pushLog(`onCancel：取消后编辑行 ${JSON.stringify(keys)}`)
    },
    onValidate: (result: { errors: unknown[]; errorMap: Record<string, unknown> }) => {
      pushLog(
        `onValidate：${result.errors.length} 个错误，errorMap=${JSON.stringify(result.errorMap)}`,
      )
    },
    onSave: async (row: Record<string, any>, changes: any[]) => {
      if (saveShouldFail.value) {
        pushLog(`onSave：返回 false 中止写回，行=${JSON.stringify(row)}`)
        return false
      }
      pushLog(`onSave：行=${JSON.stringify(row)}，changes=${JSON.stringify(changes)}`)
    },
  }
  return controlled.value
    ? { ...base, editKeys: editKeys.value }
    : { ...base, defaultEditKeys: [1] }
})

const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28 },
  { id: 2, name: '李四', age: 34 },
  { id: 3, name: '王五', age: 23 },
])
</script>

<template>
  <div>
    <Space wrap style="margin-bottom: 12px">
      <span>受控 editKeys</span>
      <ASwitch v-model:checked="controlled" />
      <span>onlyOne</span>
      <ASwitch v-model:checked="onlyOne" />
      <span>onSave 失败</span>
      <ASwitch v-model:checked="saveShouldFail" />
      <AButton size="small" @click="editKeys = [1]">外部设置 editKeys=[1]</AButton>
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
      @data-change="pushLog(`data-change：${JSON.stringify($event)}`)"
    />
    <pre class="editable-lifecycle-log">{{ logs.join('\n') }}</pre>
  </div>
</template>

<style scoped>
.editable-lifecycle-log {
  min-height: 120px;
  max-height: 200px;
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
