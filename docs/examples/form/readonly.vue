<script setup lang="ts">
import { computed, ref } from 'vue'
import { ProForm } from 'pro-design-vue'
import type { ProFormItemType, ProFormProps } from 'pro-design-vue'
import { message, RadioButton, RadioGroup, Space, Switch } from 'ant-design-vue'

const readonly = ref(true)
const copy = ref(true)
const autoLine = ref(false)
const customUi = ref(true)
const theme = ref<NonNullable<ProFormProps['readonlyProps']>['theme']>('default')

const readonlyProps = computed<ProFormProps['readonlyProps']>(() => ({
  copy: copy.value,
  tooltip: true,
  customUi: customUi.value,
  theme: theme.value,
  ellipsis: !autoLine.value,
  autoLine: autoLine.value,
  emptyText: '未填写',
}))

const items: ProFormItemType[] = [
  {
    name: 'name',
    title: '名称',
    fieldType: 'text',
    initialValue: 'Pro Design Vue',
    width: 'md',
  },
  {
    name: 'status',
    title: '状态',
    fieldType: 'select',
    initialValue: 'open',
    valueEnum: {
      open: { text: '开启' },
      closed: { text: '关闭' },
    },
    width: 'md',
  },
  {
    name: 'date',
    title: '日期',
    fieldType: 'date',
    initialValue: '2026-12-11',
    width: 'md',
  },
  {
    name: 'count',
    title: '数量',
    fieldType: 'digit',
    initialValue: 42,
    width: 'md',
  },
  {
    name: 'enabled',
    title: '开关',
    fieldType: 'switch',
    initialValue: true,
  },
  {
    name: 'agreed',
    title: '复选',
    fieldType: 'checkbox',
    initialValue: false,
  },
  {
    name: 'themeColor',
    title: '颜色',
    fieldType: 'color',
    initialValue: '#1677FF',
    width: 'md',
  },
  {
    name: 'empty',
    title: '空值字段',
    fieldType: 'text',
    width: 'md',
    tooltip: '未填写时展示 readonlyProps.emptyText',
  },
  {
    name: 'description',
    title: '描述',
    fieldType: 'textarea',
    initialValue:
      '只读模式下所有表单项渲染为 ProFieldReadonly 文本展示，支持复制、Tooltip、省略与自动换行。切换上方开关查看不同 readonlyProps 的效果。',
    width: 'xl',
  },
  {
    name: 'locked',
    title: '始终只读',
    fieldType: 'text',
    initialValue: '表单项 readonly 优先于表单级配置',
    readonly: true,
    readonlyProps: { copy: false, tooltip: false },
    width: 'md',
  },
  {
    name: 'editable',
    title: '始终可编辑',
    fieldType: 'text',
    initialValue: 'readonly: false 覆盖表单级只读',
    readonly: false,
    width: 'md',
  },
]

const onFinish = async (values: Record<string, any>) => {
  console.log('submit', values)
  message.success('提交成功')
}
</script>

<template>
  <Space style="margin-bottom: 16px" :size="16" wrap>
    <span>只读模式 <Switch v-model:checked="readonly" size="small" /></span>
    <span>可复制 <Switch v-model:checked="copy" size="small" /></span>
    <span>自动换行 <Switch v-model:checked="autoLine" size="small" /></span>
    <span>自定义 UI <Switch v-model:checked="customUi" size="small" /></span>
    <span>
      theme
      <RadioGroup v-model:value="theme" size="small" style="margin-left: 8px">
        <RadioButton value="default">default</RadioButton>
        <RadioButton value="custom">custom</RadioButton>
      </RadioGroup>
    </span>
  </Space>
  <ProForm
    grid
    :col-props="{ xs: 24, sm: 12, md: 8 }"
    :readonly="readonly"
    :readonly-props="readonlyProps"
    :items="items"
    :submitter="readonly ? false : {}"
    @finish="onFinish"
  />
</template>
