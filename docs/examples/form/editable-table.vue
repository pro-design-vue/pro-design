<script setup lang="ts">
import { message } from 'ant-design-vue'
import { ProForm, type ProFormItemType } from 'pro-design-vue'
import { ref, useTemplateRef } from 'vue'
import EditableTableField from './editable-table-field.vue'

interface Member {
  id: number
  name: string
  role: string
  email: string
}

interface TableFieldExpose {
  validate: () => Promise<boolean>
}

const submitted = ref<Member[]>([])
const tableFieldRef = useTemplateRef<TableFieldExpose>('tableField')

const initialMembers: Member[] = [
  { id: 1, name: '张三', role: 'admin', email: 'zhangsan@example.com' },
  { id: 2, name: '李四', role: 'member', email: 'lisi@example.com' },
]

const formItems: ProFormItemType[] = [
  {
    name: 'projectName',
    title: '项目名称',
    width: 'md',
    rules: [{ required: true, message: '请输入项目名称' }],
  },
  {
    name: 'members',
    title: '项目成员',
    renderFormItem: '::editableTable',
  },
]

const handleSubmit = async (values: Record<string, any>) => {
  try {
    await tableFieldRef.value?.validate()
  } catch {
    return false
  }
  submitted.value = values.members ?? []
  console.log('submit', values)
  message.success(`提交成功：${values.projectName}，共 ${submitted.value.length} 位成员`)
  return false
}
</script>

<template>
  <ProForm
    :items="formItems"
    layout="vertical"
    :initial-values="{ members: initialMembers }"
    :submitter="{ onSubmit: handleSubmit }"
  >
    <template #editableTable="{ value, onChange }">
      <EditableTableField ref="tableField" name="members" :value="value" @change="onChange" />
    </template>
  </ProForm>
  <pre v-if="submitted.length">{{ submitted }}</pre>
</template>
