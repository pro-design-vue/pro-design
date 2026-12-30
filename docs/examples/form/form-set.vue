<script setup lang="ts">
import { ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType } from 'pro-design-vue'
import { message } from 'ant-design-vue'

const submitted = ref<Record<string, any>>()

const items: ProFormItemType[] = [
  {
    name: 'name',
    title: '名称',
    fieldType: 'text',
    initialValue: 'Pro Design',
    width: 'md',
  },
  {
    name: 'workTime',
    title: '工作时段',
    fieldType: 'formSet',
    spaceProps: { size: 16 },
    tooltip: 'formSet 把一组子项渲染在同一行，自身值为子项值按顺序组成的数组',
    initialValue: ['09:00:00', '18:00:00'],
    children: [
      { name: 'startTime', title: '开始', fieldType: 'time', width: 'sm' },
      { name: 'endTime', title: '结束', fieldType: 'time', width: 'sm' },
    ],
  },
  {
    name: 'pageSize',
    title: '页面尺寸',
    fieldType: 'formSet',
    initialValue: [210, 297],
    children: [
      {
        name: 'pageWidth',
        title: '宽',
        fieldType: 'digit',
        fieldProps: { min: 1, addonAfter: 'mm' },
        width: 'sm',
      },
      {
        name: 'pageHeight',
        title: '高',
        fieldType: 'digit',
        fieldProps: { min: 1, addonAfter: 'mm' },
        width: 'sm',
      },
    ],
  },
]

const onFinish = async (values: Record<string, any>) => {
  submitted.value = values
  message.success('提交成功，查看下方提交值')
}
</script>

<template>
  <ProForm :items="items" @finish="onFinish" />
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
