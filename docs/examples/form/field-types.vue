<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'
import { message } from 'ant-design-vue'

const submitted = ref<Record<string, any>>()

const items: ProFormItemType[] = [
  {
    name: 'name',
    title: '文本 text',
    fieldType: 'text',
    initialValue: 'Pro Design',
    width: 'md',
  },
  {
    name: 'password',
    title: '密码 password',
    fieldType: 'password',
    initialValue: 'abc123456',
    placeholder: '请输入密码',
    width: 'md',
  },
  {
    name: 'count',
    title: '数字 digit',
    fieldType: 'digit',
    initialValue: 10,
    fieldProps: { min: 0, max: 100, precision: 0 },
    width: 'md',
  },
  {
    name: 'countRange',
    title: '数字区间 digitRange',
    fieldType: 'digitRange',
    initialValue: [1, 10],
    placeholder: ['最小值', '最大值'],
    width: 'md',
  },
  {
    name: 'status',
    title: '下拉 valueEnum',
    fieldType: 'select',
    initialValue: 'open',
    valueEnum: {
      open: { text: '开启', status: 'Success' },
      closed: { text: '关闭', status: 'Default' },
    },
    width: 'md',
  },
  {
    name: 'level',
    title: '单选 radioGroup',
    fieldType: 'radioGroup',
    initialValue: 'a',
    options: [
      { label: '选项 A', value: 'a' },
      { label: '选项 B', value: 'b' },
      { label: '选项 C', value: 'c' },
    ],
  },
  {
    name: 'tags',
    title: '多选 checkboxGroup',
    fieldType: 'checkboxGroup',
    initialValue: ['vue'],
    options: [
      { label: 'Vue', value: 'vue' },
      { label: 'React', value: 'react' },
      { label: 'Angular', value: 'angular' },
    ],
  },
  {
    name: 'agreed',
    title: '复选 checkbox',
    fieldType: 'checkbox',
    initialValue: true,
    tooltip: '单个复选框，值为布尔值',
  },
  {
    name: 'enabled',
    title: '开关 switch',
    fieldType: 'switch',
    initialValue: true,
  },
  {
    name: 'volume',
    title: '滑动 slider',
    fieldType: 'slider',
    initialValue: 30,
    fieldProps: { min: 0, max: 100 },
    width: 'md',
  },
  {
    name: 'score',
    title: '评分 rate',
    fieldType: 'rate',
    initialValue: 3,
  },
  {
    name: 'themeColor',
    title: '颜色 color',
    fieldType: 'color',
    initialValue: '#1677FF',
    width: 'md',
  },
  {
    name: 'remindTime',
    title: '时间 time',
    fieldType: 'time',
    initialValue: '09:30:00',
    width: 'md',
  },
  {
    name: 'workTime',
    title: '时间区间 timeRange',
    fieldType: 'timeRange',
    initialValue: ['09:00:00', '18:00:00'],
    width: 'md',
  },
]

const onFinish = async (values: Record<string, any>) => {
  submitted.value = values
  message.success('提交成功，查看下方提交值')
}
</script>

<template>
  <ProForm
    grid
    :col-props="{ xs: 24, sm: 12, md: 8 }"
    :items="items"
    :submitter="{ searchConfig: { submitText: '提交' } }"
    @finish="onFinish"
  />
  <pre v-if="submitted" class="demo-result">{{ JSON.stringify(submitted, null, 2) }}</pre>
</template>

<style scoped>
.demo-result {
  max-height: 320px;
  padding: 12px;
  margin-top: 16px;
  overflow: auto;
  font-size: 12px;
  background: rgb(127 127 127 / 8%);
  border-radius: 6px;
}
</style>
