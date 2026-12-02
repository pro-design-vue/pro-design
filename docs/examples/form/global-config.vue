<script setup lang="ts">
import { ProConfigProvider, ProForm, type ProFormItemType } from 'pro-design-vue'

const formConfig = {
  validateMessages: {
    required: '${label}不能为空',
  },
  requiredMark: true,
  colon: true,
  resetOnSubmit: true,
  labelWidth: 100,
  searchText: '查询',
  resetText: '重置',
  labelAlign: 'right' as const,
  labelCol: { span: 5 },
  wrapperCol: { span: 16 },
}

const items: ProFormItemType[] = [
  { name: 'name', title: '姓名', formItemProps: { required: true } },
  { name: 'age', title: '年龄' },
]
</script>

<template>
  <ProConfigProvider :form="formConfig">
    <ProForm layout-type="QueryFilter" :items />
  </ProConfigProvider>
</template>
