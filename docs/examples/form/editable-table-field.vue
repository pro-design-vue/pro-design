<script setup lang="ts">
import { Button as AButton, Form, Input, Select } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableInstance } from 'pro-design-vue'
import { h, ref } from 'vue'

interface Member {
  id: number
  name: string
  role: string
  email: string
}

const props = defineProps<{
  value?: Member[]
  name?: string
}>()

const emit = defineEmits<{
  change: [value: Member[]]
  'update:value': [value: Member[]]
}>()

const formItemContext = Form.useInjectFormItemContext()
const tableRef = ref<ProTableInstance>()
const innerData = ref<Member[]>(props.value ? props.value.map((item) => ({ ...item })) : [])
const nextId = ref(100)

const roleOptions = [
  { label: '管理员', value: 'admin' },
  { label: '成员', value: 'member' },
]

const syncToForm = (data: Member[]) => {
  const next = data.map((item) => ({ ...item }))
  emit('change', next)
  emit('update:value', next)
  formItemContext.onFieldChange()
}

const onDataSourceChange = (data: Record<string, any>[]) => {
  // 表格内部已维护 rawData，这里只把数据同步给表单，避免回写 dataSource 触发 clearEdit
  syncToForm(data as Member[])
}

const validate = async () => {
  const result = await tableRef.value?.validateAll()
  if (!result?.errors?.length) return true
  const firstError = result.errors[0]
  throw new Error(firstError?.errorList?.[0]?.message || '表格校验未通过')
}

defineExpose({ validate })

const addRow = () => {
  tableRef.value?.addEditRow({
    id: nextId.value++,
    name: '',
    role: 'member',
    email: '',
  })
}

const removeRow = (id: number) => {
  tableRef.value?.removeEditRow(id)
  tableRef.value?.clearValidate({ rowKey: id })
}

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    editable: {
      component: Input,
      required: true,
      defaultEdit: true,
      rules: [{ required: true, message: '请输入姓名' }],
    },
  },
  {
    title: '角色',
    dataIndex: 'role',
    width: 140,
    valueEnum: {
      admin: { text: '管理员', status: 'success' },
      member: { text: '成员' },
    },
    editable: {
      component: Select,
      defaultEdit: true,
      fieldProps: { options: roleOptions },
    },
  },
  {
    title: '邮箱',
    dataIndex: 'email',
    editable: {
      component: Input,
      defaultEdit: true,
      rules: [{ type: 'email', message: '邮箱格式不正确' }],
    },
  },
  {
    title: '操作',
    key: 'action',
    width: 90,
    fixed: 'right',
    customRender: ({ record }) =>
      h(
        AButton,
        {
          type: 'link',
          size: 'small',
          danger: true,
          onClick: () => removeRow(record.id as number),
        },
        { default: () => '删除' },
      ),
  },
]
</script>

<template>
  <div>
    <AButton type="dashed" style="margin-bottom: 8px" @click="addRow">新增成员</AButton>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :data-source="innerData"
      :editable="{ mode: 'cell', trigger: 'click', editErrorDisplay: 'tooltip' }"
      :search="false"
      :pagination="false"
      @update:data-source="onDataSourceChange"
    />
  </div>
</template>
