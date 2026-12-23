<script setup lang="ts">
import { ref } from 'vue'
import { Button as AButton, Form as AForm, FormItem as AFormItem, Space } from 'ant-design-vue'
import {
  ProTable,
  createProTableValidator,
  type ProTableColumnType,
  type ProTableInstance,
  type ProTableProps,
} from 'pro-design-vue'

const tableRef = ref<ProTableInstance>()
const result = ref('')
const dataSource = ref<ProTableProps['dataSource']>([
  { id: 1, name: '张三', age: 28 },
  { id: 2, name: '', age: 34 },
])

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
    editable: true,
  },
]

const validator = createProTableValidator(tableRef)

const onFinish = async () => {
  const saved = await tableRef.value?.saveEdit()
  const [err, data] = saved ?? []
  result.value = err ? `保存失败：${err.type}` : `已提交：${JSON.stringify(data)}`
}

const onFinishFailed = (info: any) => {
  const error = info.errors?.[0]
  result.value = error?.errors
    ? `校验失败：${error.errors.length} 项；errorMap=${JSON.stringify(error.errorMap)}（来自 createProTableValidator 抛出的 Error）`
    : '校验失败'
}
</script>

<template>
  <AForm layout="vertical" @finish="onFinish" @finish-failed="onFinishFailed">
    <AFormItem name="detail" label="明细表格" :rules="[{ validator }]" style="margin-bottom: 8px">
      <ProTable
        ref="tableRef"
        row-key="id"
        :columns="columns"
        :data-source="dataSource"
        :editable="{ mode: 'cell', trigger: 'click' }"
        :search="false"
        :pagination="false"
      />
    </AFormItem>
    <Space>
      <AButton html-type="submit" type="primary">提交表单</AButton>
      <span>{{ result }}</span>
    </Space>
  </AForm>
</template>
