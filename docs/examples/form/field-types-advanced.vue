<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'
import { message } from 'ant-design-vue'

const submitted = ref<Record<string, any>>()

// valueEnum 支持 Map（可用数字等非字符串作为 key），也支持函数形式
const priorityMap = new Map<number, { text: string; status: string }>([
  [1, { text: '高', status: 'Error' }],
  [2, { text: '中', status: 'Warning' }],
  [3, { text: '低', status: 'Success' }],
])

const items: ProFormItemType[] = [
  {
    name: 'description',
    title: '文本域 textarea',
    fieldType: 'textarea',
    initialValue: '支持多行文本输入',
    width: 'xl',
  },
  {
    name: 'birthday',
    title: '日期 date',
    fieldType: 'date',
    initialValue: '2026-12-11',
    width: 'md',
  },
  {
    name: 'holiday',
    title: '日期区间 dateRange',
    fieldType: 'dateRange',
    initialValue: ['2026-01-01', '2026-01-03'],
    width: 'md',
  },
  {
    fieldType: 'divider',
    title: '以下演示 valueEnum Map、options 函数与 request',
  },
  {
    name: 'priority',
    title: 'valueEnum Map（数字 key）',
    fieldType: 'select',
    initialValue: 1,
    valueEnum: priorityMap,
    width: 'md',
  },
  {
    name: 'owner',
    title: 'options 函数（读取 formData）',
    fieldType: 'select',
    initialValue: 'alice',
    options: (formData) =>
      formData.priority === 1
        ? [
            { label: 'Alice（高优先级）', value: 'alice' },
            { label: 'Bob', value: 'bob' },
          ]
        : [
            { label: 'Bob', value: 'bob' },
            { label: 'Carol', value: 'carol' },
          ],
    width: 'md',
  },
  {
    name: 'city',
    title: 'request 分页响应格式',
    fieldType: 'select',
    dependencies: ['priority'],
    request: async (params) => {
      const suffix = params.priority === 1 ? '（高）' : ''
      return {
        success: true,
        total: 2,
        data: [
          { label: `北京${suffix}`, value: 'bj' },
          { label: `上海${suffix}`, value: 'sh' },
        ],
      }
    },
    width: 'md',
  },
  {
    name: 'tree',
    title: '树选择 treeSelect',
    fieldType: 'treeSelect',
    initialValue: 'leaf1',
    fieldProps: {
      treeData: [
        { title: '父节点', value: 'parent', children: [{ title: '子节点 1', value: 'leaf1' }] },
      ],
    },
    width: 'md',
  },
  {
    name: 'region',
    title: '级联选择 cascader',
    fieldType: 'cascader',
    initialValue: ['zj', 'hz'],
    options: [{ label: '浙江', value: 'zj', children: [{ label: '杭州', value: 'hz' }] }],
    width: 'md',
  },
]

const onFinish = async (values: Record<string, any>) => {
  submitted.value = values
  message.success('提交成功')
}
</script>

<template>
  <ProForm grid :col-props="{ xs: 24, sm: 12, md: 8 }" :items="items" @finish="onFinish" />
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
