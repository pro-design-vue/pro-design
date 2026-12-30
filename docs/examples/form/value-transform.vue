<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType, ProFormProps } from 'pro-design-vue'
import { message, RadioButton, RadioGroup, Space, Switch } from 'ant-design-vue'

const formatterKey = ref<'string' | 'number' | 'false' | 'custom' | 'fn'>('string')
const dateFormatter = computed<ProFormProps['dateFormatter']>(() => {
  if (formatterKey.value === 'false') return false
  if (formatterKey.value === 'custom') return 'YYYY/MM/DD'
  if (formatterKey.value === 'fn') return (date) => date.format('YYYY')
  return formatterKey.value
})
const omitNil = ref(true)
const submitted = ref<Record<string, any>>()

const items: ProFormItemType[] = [
  {
    name: 'tags',
    title: '标签',
    fieldType: 'checkboxGroup',
    tooltip: '后端存逗号分隔字符串，回显拆数组、提交拼回字符串',
    initialValue: 'vue,react',
    options: [
      { label: 'Vue', value: 'vue' },
      { label: 'React', value: 'react' },
      { label: 'Angular', value: 'angular' },
    ],
    convertValue: (value) => (typeof value === 'string' ? value.split(',') : value),
    transform: (value) => (Array.isArray(value) ? value.join(',') : value),
  },
  {
    name: 'amount',
    title: '金额（元）',
    fieldType: 'digit',
    initialValue: 12.5,
    fieldProps: { min: 0, precision: 2 },
    tooltip: '提交时转换为分，并重命名为 amountFen',
    transform: (value) =>
      typeof value === 'number' ? { amountFen: Math.round(value * 100) } : value,
    width: 'md',
  },
  {
    name: 'date',
    title: '日期',
    fieldType: 'date',
    initialValue: '2026-12-11',
    fieldProps: { format: 'YYYY-MM-DD' },
    tooltip: '提交格式由表单级 dateFormatter 决定，可通过 fieldProps.format 覆盖字段格式',
    width: 'md',
  },
  {
    name: 'remark',
    title: '备注（可空）',
    fieldType: 'textarea',
    tooltip: 'omitNil 开启时，空值字段不会出现在提交值中',
    width: 'xl',
  },
]

const onFinish = async (values: Record<string, any>) => {
  submitted.value = {
    ...values,
    _dateType: values.date
      ? typeof values.date === 'object'
        ? 'dayjs 对象（dateFormatter: false）'
        : typeof values.date
      : '未填写',
  }
  message.success('提交成功，查看下方提交值')
}
</script>

<template>
  <Space style="margin-bottom: 16px" :size="16" wrap>
    <span>
      dateFormatter
      <RadioGroup v-model:value="formatterKey" size="small" style="margin-left: 8px">
        <RadioButton value="string">string</RadioButton>
        <RadioButton value="number">number</RadioButton>
        <RadioButton value="false">false</RadioButton>
        <RadioButton value="custom">YYYY/MM/DD</RadioButton>
        <RadioButton value="fn">函数</RadioButton>
      </RadioGroup>
    </span>
    <span>omitNil <Switch v-model:checked="omitNil" size="small" /></span>
  </Space>
  <ProForm
    grid
    :col-props="{ xs: 24, sm: 12 }"
    :items="items"
    :date-formatter="dateFormatter"
    :omit-nil="omitNil"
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
