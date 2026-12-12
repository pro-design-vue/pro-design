<script setup lang="ts">
import { sleep } from '@pro-design-vue/utils'
import { message } from 'ant-design-vue'
import { ProModalForm, ProButton, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'name',
    title: '名称',
    rules: [{ required: true, message: '请输入名称' }],
    width: 'md',
  },
  {
    name: 'remark',
    title: '备注',
    fieldType: 'textarea',
  },
]

const onFinish = async (values: Record<string, any>) => {
  await sleep(1500)
  message.success(`提交成功：${JSON.stringify(values)}`)
  return true
}
</script>

<template>
  <ProModalForm
    title="提交超时与关闭确认"
    :items="items"
    :width="600"
    :submit-timeout="3000"
    :close-on-finish="false"
    @finish="onFinish"
  >
    <template #trigger>
      <ProButton type="primary">打开表单</ProButton>
    </template>
  </ProModalForm>
</template>
